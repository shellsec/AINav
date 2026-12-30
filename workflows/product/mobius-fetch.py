"""Install the pinned INT4 text core. Executing model code is a separate step."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request,urlopen

HERE=Path(__file__).resolve().parent
MANIFEST=json.loads((HERE/"mobius-int4.json").read_text("utf-8"))
HOME=Path(os.getenv("MOBIUS_HOME",Path(tempfile.gettempdir())/"ainav-product"/"mobius")).resolve()
MODEL=MANIFEST["model"]
SOURCES={
    "modelscope":"https://modelscope.cn/models/"+MODEL+"/resolve/"+MANIFEST["modelscopeRevision"]+"/",
    "hf":"https://huggingface.co/"+MODEL+"/resolve/"+MANIFEST["huggingfaceRevision"]+"/",
}
CHUNK=4*1024*1024
SPAN=12*CHUNK


def valid(path,meta):
    if not path.is_file() or path.stat().st_size!=meta["bytes"]:
        return False
    digest=hashlib.sha256()
    with path.open("rb") as f:
        for part in iter(lambda:f.read(CHUNK),b""):
            digest.update(part)
    return digest.hexdigest()==meta["sha256"]


def install(name,meta,directory,pool,source):
    path=directory/name
    if path.exists():
        if not valid(path,meta):
            raise ValueError("Unexpected content at "+str(path)+". Keep this file separate from the pinned cache.")
        print("Verified",name,flush=True)
        return
    size=meta["bytes"]
    parts=directory/".parts"/name
    parts.mkdir(exist_ok=True,parents=True)
    print("Fetching",name,size,"bytes",flush=True)
    def fetch(start):
        end=min(size,start+SPAN)
        for attempt in range(5):
            while start<end:
                part=parts/str(start)
                if not part.exists() or part.stat().st_size!=min(end-start,CHUNK):
                    break
                start+=CHUNK
            if start>=end:
                return
            try:
                req=Request(SOURCES[source]+name)
                partial=(start>0 or end<size)
                if partial:
                    req.add_header("Range",f"bytes={start}-{end-1}")
                with urlopen(req,timeout=90) as result:
                    if partial and (result.status!=206 or result.headers.get("Content-Range")!=f"bytes {start}-{end-1}/{size}"):
                        raise ValueError("Server did not honor requested range")
                    while start<end:
                        part=parts/str(start)
                        wanted=min(end-start,CHUNK)
                        data=result.read(wanted)
                        if len(data)!=wanted:
                            raise IOError("Truncated range")
                        temp=part.with_suffix(".tmp")
                        temp.write_bytes(data)
                        temp.replace(part)
                        start+=len(data)
                return
            except (ValueError,OSError):
                if attempt==4:
                    raise
                time.sleep(1+attempt)
    list(pool.map(fetch,range(0,size,SPAN)))
    temp=path.with_suffix(path.suffix+".assembling")
    with temp.open("wb") as output:
        for i in range(0,size,CHUNK):
            output.write((parts/str(i)).read_bytes())
    if not valid(temp,meta):
        raise ValueError(f"{name} failed SHA-256 verification. Check the selected source and the pinned revision.")
    temp.replace(path)
    for i in range(0,size,CHUNK):
        (parts/str(i)).unlink()
    print("Installed",name,flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--source",choices=list(SOURCES),default="modelscope")
    parser.add_argument("--workers",type=int,default=8)
    args=parser.parse_args()
    directory=HOME/"int4"
    directory.mkdir(exist_ok=True,parents=True)
    with ThreadPoolExecutor(max_workers=min(16,max(args.workers,1))) as pool:
        for name,meta in sorted(MANIFEST["files"].items(), key=lambda pair:pair[1]["bytes"]):
            install(name,meta,directory,pool,args.source)


if __name__=="__main__":
    main()
