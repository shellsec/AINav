"""Loopback-only text adapter for the reviewed MOBIUS-1 Flash INT4 CPU package.

Supports the choice and noul subset used by decision.py. No automatic downloads.
"""
import argparse
import hashlib
import importlib
import json
import os
import re
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from time import perf_counter

HERE=Path(__file__).resolve().parent
META=json.loads((HERE/"mobius-int4.json").read_text(encoding="utf-8"))
MODEL=META["model"]
HOME=Path(os.getenv("MOBIUS_HOME",Path(tempfile.gettempdir())/"ainav-product"/"mobius")).resolve()
CACHE=HOME/"int4"
HOST,PORT="127.0.0.1",8899
LIMIT=32*1024
CAPACITY=threading.BoundedSemaphore(1)


def verified(root,name):
    path=root/name
    expected=META["files"][name]
    if not path.is_file() or path.stat().st_size!=expected["bytes"]:
        raise FileNotFoundError("Missing or incomplete model file: "+name)
    sha=hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda:stream.read(4*1024*1024),b""):
            sha.update(chunk)
    if sha.hexdigest()!=expected["sha256"]:
        raise ValueError("Hash mismatch for "+name)
    return path


def validate_files(imports_only=False):
    if os.getenv("MOBIUS_MODEL",MODEL)!=MODEL:
        raise ValueError("This adapter only serves "+MODEL)
    for name in META["files"]:
        if not imports_only or name.endswith(".py"):
            verified(CACHE,name)
    if not imports_only:
        if (CACHE/"vision").exists() or (CACHE/"extensions").exists():
            raise ValueError("Use an isolated text-only cache without visual or extension weights.")


def load_model(imports_only=False):
    start=perf_counter()
    validate_files(imports_only)
    checked=perf_counter()
    # Use an isolated subprocess environment (-I -B). Import only checksum-pinned sources.
    os.environ.update(HF_HUB_OFFLINE="1",TRANSFORMERS_OFFLINE="1",HF_HUB_DISABLE_TELEMETRY="1",
                      TOKENIZERS_PARALLELISM="false",DO_NOT_TRACK="1")
    import torch
    import transformers
    from packaging.version import Version
    if Version(transformers.__version__)<Version("5.17.0"):
        raise RuntimeError("Requires transformers >= 5.17")
    threads=max(1,min(int(os.getenv("MOBIUS_THREADS","24")),os.cpu_count() or 1))
    torch.set_num_threads(threads)
    torch.set_num_interop_threads(1)
    with tempfile.TemporaryDirectory(prefix="ainav-mobius-code-") as temp:
        package=Path(temp)/"verified_mobius"
        package.mkdir()
        (package/"__init__.py").write_text("",encoding="utf-8")
        for name,meta in META["files"].items():
            if name.endswith(".py"):
                source=(CACHE/name).read_bytes()
                if hashlib.sha256(source).hexdigest()!=meta["sha256"]:
                    raise ValueError("Changed model code: "+name)
                (package/name).write_bytes(source)
        sys.path.insert(0,temp)
        try:
            cls=importlib.import_module("verified_mobius.modeling_mobius").MobiusModel
        finally:
            sys.path.remove(temp)
    ready=perf_counter()
    model=None if imports_only else cls.from_pretrained(
        str(CACHE),device_map="cpu",dtype=torch.float32,extensions=False,local_files_only=True)
    report=dict(model=MODEL,device="cpu",precision="INT4 weights with FP32 compute",
        torch=torch.__version__,transformers=transformers.__version__,threads=threads,
        hashesS=round(checked-start,4),importsS=round(ready-checked,4),loadS=round(perf_counter()-ready,4),
        loaded=bool(model is not None),reference_check="unverified")
    return model,report


def valid_text(value,limit):
    return isinstance(value,str) and 0<len(value)<=limit and bool(value.strip())


def validate_request(body):
    # A string stays plain text. Never accept assets that the model could try to open.
    if not isinstance(body,dict) or set(body)-{"model","state","questions"}:
        raise ValueError("Invalid request keys")
    if body.get("model",MODEL)!=MODEL or not valid_text(body.get("state"),4096):
        raise ValueError("Wrong model or invalid state")
    questions=body.get("questions")
    if not isinstance(questions,dict) or not 1<=len(questions)<=4:
        raise ValueError("Expect 1 to 4 questions")
    for name,q in questions.items():
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{0,48}",name) or not isinstance(q,dict):
            raise ValueError("Invalid question")
        if set(q)-{"type","instructions","criteria"} or not valid_text(q.get("instructions"),256):
            raise ValueError("Invalid instructions")
        if q.get("type")=="noul" and "criteria" not in q:
            continue
        criteria=q.get("criteria")
        if q.get("type")!="choice" or not isinstance(criteria,dict) or not 2<=len(criteria)<=8:
            raise ValueError("Unsupported question type or invalid criteria")
        if not all(valid_text(k,40) and valid_text(v,120) for k,v in criteria.items()):
            raise ValueError("Invalid criteria")
    return body["state"],questions


def decide(model,body):
    state,questions=validate_request(body)
    start=perf_counter()
    result=model.decide(state,questions)
    if any("error" in answer for answer in result["answers"].values()):
        raise ValueError("One or more questions were not answered")
    return dict(result,model=MODEL,seconds=round(perf_counter()-start,4))


class Handler(BaseHTTPRequestHandler):
    server_version="AINav-local-CPU"
    def log_message(self,*args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def reply(self,status,payload):
        raw=json.dumps(payload,ensure_ascii=False,allow_nan=False).encode("utf8")
        self.send_response(status)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(raw)))
        self.end_headers()
        try:
            self.wfile.write(raw)
        except (ConnectionError,TimeoutError):
            pass

    def local_only(self):
        return self.headers.get("Host") in {f"{HOST}:{PORT}",f"localhost:{PORT}"} and not self.headers.get("Origin")

    def do_GET(self):
        if not self.local_only():
            return self.reply(403,{"error":"loopback clients only"})
        if self.path=="/health":
            return self.reply(200,self.server.report)
        if self.path=="/v1/models":
            return self.reply(200,{"object":"list","data":[{"id":MODEL,"object":"model"}]})
        self.reply(404,{"error":"unknown path"})

    def do_POST(self):
        if not self.local_only():
            return self.reply(403,{"error":"loopback clients only"})
        if self.path!="/v1/decisions":
            return self.reply(404,{"error":"unknown path"})
        if self.headers.get_content_type()!="application/json" or self.headers.get("Transfer-Encoding"):
            return self.reply(415,{"error":"expected JSON"})
        length=self.headers.get("Content-Length","")
        if not re.fullmatch("[0-9]{1,5}",length) or not 1<=int(length)<=LIMIT:
            return self.reply(413,{"error":"invalid request size"})
        if not CAPACITY.acquire(blocking=False):
            return self.reply(429,{"error":"busy"})
        try:
            raw=self.rfile.read(int(length))
            body=json.loads(raw.decode("utf8"))
            result=decide(self.server.model,body)
            self.reply(200,result)
        except (TypeError,ValueError,UnicodeError,RecursionError):
            self.reply(400,{"error":"invalid or unsupported request"})
        except Exception as exc:
            print("Inference error",type(exc).__name__,flush=True)
            self.reply(500,{"error":"inference failed"})
        finally:
            CAPACITY.release()


def main():
    parser=argparse.ArgumentParser()
    group=parser.add_mutually_exclusive_group()
    group.add_argument("--imports",action="store_true",help="Verify and import reviewed Python files only")
    group.add_argument("--check",action="store_true",help="Verify all pinned files without model loading")
    group.add_argument("--once",action="store_true",help="Read a single JSON request from standard input")
    args=parser.parse_args()
    if args.check:
        validate_files()
        print("Verified",MODEL)
        return
    model,report=load_model(args.imports)
    print(json.dumps(report,ensure_ascii=False),file=sys.stderr,flush=True)
    if args.imports:
        return
    if args.once:
        raw=sys.stdin.buffer.read(LIMIT+1)
        if len(raw)>LIMIT:
            parser.error("JSON request exceeds 32 KiB")
        body=json.loads(raw.decode("utf-8-sig"))
        print(json.dumps(decide(model,body),ensure_ascii=False,allow_nan=False))
        return
    with ThreadingHTTPServer((HOST,PORT),Handler) as server:
        server.model,server.report=model,report
        print(f"Listening http://{HOST}:{PORT}/v1/decisions",flush=True)
        server.serve_forever()


if __name__=="__main__":
    main()
