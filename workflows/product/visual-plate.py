"""Offline diffusion for a defocused, product-free background plate."""
from pathlib import Path
from time import perf_counter
import os,sys,tempfile,json

cache=Path(os.getenv("PRODUCT_VISUAL_HOME",Path(tempfile.gettempdir())/"ainav-product"/"visual"))
sys.path.insert(0,str(cache/"extra"))
os.environ["OPENVINO_TELEMETRY_ENABLED"]="0"
os.environ["DO_NOT_TRACK"]="1"
import re
import numpy as np
sys.modules["openvino_telemetry"]=None
import openvino as ov

def tokenize(prompt):
    """CLIP BPE for the two fixed ASCII-only studio prompts."""
    directory=cache/"dream"/"tokenizer"
    vocab=json.loads((directory/"vocab.json").read_text(encoding="utf-8"))
    ranks={tuple(p.split()):i for i,p in enumerate((directory/"merges.txt").read_text(encoding="utf-8").splitlines()[1:])}
    ids=[49406]
    for word in re.findall(r"[a-z]+|[,\.]",prompt.lower()):
        parts=list(word[:-1])+[word[-1]+"</w>"]
        while len(parts)>1:
            rank,index=min((ranks.get(pair,999999),i) for i,pair in enumerate(zip(parts,parts[1:])))
            if rank==999999:
                break
            parts[index:index+2]=[parts[index]+parts[index+1]]
        ids.extend(vocab[p] for p in parts)
    return np.array([ids[:76]+[49407]*(77-len(ids[:76]))],dtype=np.int64)

def diffusion(prompt,size,seed):
    core=ov.Core()
    def load(name,shapes):
        t=perf_counter()
        m=core.read_model(str(cache/"dream"/name/"openvino_model.xml"))
        m.reshape(shapes)
        model=core.compile_model(m,"CPU",{"INFERENCE_NUM_THREADS":min(24,os.cpu_count() or 4),"NUM_STREAMS":"1"})
        print("loaded",name,round(perf_counter()-t,2),flush=True)
        return model
    begin=perf_counter()
    shape=[1,4,size//8,size//8]
    enc=load("text_encoder",{"input_ids":[1,77]})
    unet=load("unet",{"sample":shape,"timestep":[1],"encoder_hidden_states":[1,77,768],"timestep_cond":[1,256]})
    vae=load("vae_decoder",{"latent_sample":shape})
    init=perf_counter()-begin
    feature=enc({"input_ids":tokenize(prompt)})[0].copy()
    omega=7000.*np.exp(-np.arange(128)*np.log(10000.)/127)
    condition=np.concatenate((np.sin(omega),np.cos(omega)))[None].astype(np.float32)
    rng=np.random.default_rng(seed)
    sample=rng.standard_normal(shape,dtype=np.float32)
    # LCMScheduler, scaled-linear beta schedule of this DreamShaper checkpoint.
    schedule=np.cumprod(1-np.linspace(np.sqrt(.00085),np.sqrt(.012),1000)**2)
    steps=[999,759,499,259]
    for index,t in enumerate(steps):
        result=unet({"sample":sample,"timestep":np.array([t],np.int64),"encoder_hidden_states":feature,"timestep_cond":condition})
        alpha=schedule[t]
        estimate=(sample-np.sqrt(1-alpha)*result[0])/np.sqrt(alpha)
        denoised=estimate*(10*t)/np.sqrt((10*t)**2+.25)+sample*.25/((10*t)**2+.25)
        print("step",t,round(perf_counter()-begin,2),flush=True)
        if index+1<len(steps):
            a=schedule[steps[index+1]]
            sample=(denoised*np.sqrt(a)+rng.standard_normal(shape,dtype=np.float32)*np.sqrt(1-a)).astype(np.float32)
    rgb=vae({"latent_sample":(denoised/.18215).astype(np.float32)})[0][0]
    if not np.isfinite(rgb).all():
        raise ValueError("invalid LCM output")
    return np.clip(127.5*(rgb.transpose(1,2,0)+1),0,255).astype(np.uint8),init

def generate(kind,dest):
    prompt={
        "garden":"photo, soft focus citrus grove, dreamy green leaves along the edges, warm morning sunshine, outdoor garden, circular shimmering golden light bokeh, bright and airy, botanical background, shallow depth of field, lush pastel greens, backlit",
        "studio":"photo, minimalist modern sunlit interior, sculptural arched window, beige plaster wall, golden sunlight, a hint of green leaves on the left, high ceiling, soft shadows, diffused light, empty architectural space",
    }[kind]
    start=perf_counter()
    size=384
    out,init=diffusion(prompt,size,907)
    if out.shape!=(size,size,3):
        raise ValueError("Unexpected backplate shape")
    out.tofile(dest/"plate.raw")
    report=dict(model="LCM DreamShaper v7 INT8",device="OpenVINO Runtime CPU",width=size,steps=4,seed=907,
        guidance=8,prompt=prompt,compileSeconds=round(init,4),inferenceSeconds=round(perf_counter()-start-init,4))
    (dest/"plate.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
    print(json.dumps(report,ensure_ascii=False))

if __name__=="__main__":
    generate(sys.argv[1],Path(sys.argv[2]))
