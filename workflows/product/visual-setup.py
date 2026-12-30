"""Fetch local visual weights once, verify SHA256. No input images or job IDs."""
import argparse
import hashlib
import os
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

ROOT = Path(os.getenv("PRODUCT_VISUAL_HOME",Path(tempfile.gettempdir())/"ainav-product"/"visual"))
HF = "https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov/resolve/main/"
MS = "https://modelscope.cn/models/OpenVINO/LCM_Dreamshaper_v7-int8-ov/resolve/master/"
VISION = {
    "u2netp.onnx": (4574861, "309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8",
        "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx"),
    "depth/onnx/model_quantized.onnx": (27258801, "fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d",
        "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx")
}
LCM = {
    "text_encoder/openvino_model.bin": (123822579,"d956758485dfbf416f58369beb4ee4524339fd299abd827993f77858d153d577"),
    "text_encoder/openvino_model.xml": (612576,"821fe5962a8fdb5a034bb90226a73389a831ae9f96cf9a47ddff9073bb651467"),
    "tokenizer/merges.txt": (524619,"9fd691f7c8039210e0fced15865466c65820d09b63988b0174bfe25de299051a"),
    "tokenizer/vocab.json": (1059962,"e089ad92ba36837a0d31433e555c8f45fe601ab5c221d4f607ded32d9f7a4349"),
    "unet/openvino_model.bin": (861891688,"5502e0cd53ac86125bbce5fd950592342f9e12ad02c429c137bd2c211dc231cf"),
    "unet/openvino_model.xml": (2351105,"abf530a9ddfb966413508ca541b1b2ee3f646e66e0c85e1e03468e54b61f7ce5"),
    "vae_decoder/openvino_model.bin": (49647853,"fd96c8fece425f22239b8c328ed3e3d580b506352d6f8b3192a17b9a85f03f7b"),
    "vae_decoder/openvino_model.xml": (323984,"e2ecdeba4a9ead4d63386108bee9e866b2cffaaacbf0ddefeb3a7e075c0bc6be")
}


def verify(path,size,digest):
    if not path.is_file() or path.stat().st_size!=size:
        return False
    sha=hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda:stream.read(2**20),b""):
            sha.update(chunk)
    return sha.hexdigest()==digest


def fetch(name,size,digest,url,check_only):
    path=ROOT/name
    if verify(path,size,digest):
        print("Verified",name,flush=True)
        return
    if check_only or path.exists():
        raise ValueError("Missing or different model file: "+name)
    path.parent.mkdir(parents=True,exist_ok=True)
    print("Downloading",name,flush=True)
    with tempfile.TemporaryDirectory(prefix="visual-parts-",dir=path.parent) as tmp:
        folder=Path(tmp)
        step=4*1024*1024
        def get(start):
            end=min(size,start+step)
            for attempt in range(4):
                try:
                    headers={"Range":f"bytes={start}-{end-1}"} if size>step else {}
                    with requests.get(url,headers=headers,timeout=(20,90),stream=True) as r:
                        r.raise_for_status()
                        if headers and (r.status_code!=206 or not r.headers.get("Content-Range","").startswith(f"bytes {start}-{end-1}/")):
                            raise ValueError("Bad byte range for "+name)
                        data=next(r.iter_content(chunk_size=end-start+1))
                        if len(data)!=end-start:
                            raise IOError("Wrong length for "+name)
                        (folder/str(start)).write_bytes(data)
                        return
                except (requests.RequestException,StopIteration,ValueError,OSError):
                    if attempt==3:
                        raise
                    time.sleep(1+attempt)
        offsets=range(0,size,step)
        with ThreadPoolExecutor(max_workers=8) as workers:
            list(workers.map(get,offsets))
        temp=folder/"assembled"
        with temp.open("wb") as stream:
            for start in offsets:
                stream.write((folder/str(start)).read_bytes())
        if not verify(temp,size,digest):
            raise ValueError("Hash mismatch: "+name)
        temp.replace(path)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true",help="Offline verification only")
    parser.add_argument("--basic",action="store_true",help="Only masks and depth")
    parser.add_argument("--hf",action="store_true",help="Download LCM from Hugging Face instead of ModelScope")
    options=parser.parse_args()
    for name,args in VISION.items():
        fetch(name,*args,options.check)
    if not options.basic:
        for name,args in LCM.items():
            fetch("dream/"+name,*args,(HF if options.hf else MS)+name,options.check)
