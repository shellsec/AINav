"""One command to start or check the isolated Windows/CPU studio on this computer."""
from pathlib import Path
import os, shutil, subprocess, sys, tempfile, time
import requests

HERE=Path(__file__).resolve().parent
BASE=Path(tempfile.gettempdir())/"ainav-product"
BASE.mkdir(exist_ok=True)
host="http://127.0.0.1:8791"
http=requests.Session()
http.trust_env=False

def ready():
    try:
        return http.get(host+"/api/status",timeout=3).json().get("app")=="AINav-product"
    except (ValueError,requests.RequestException):
        return False

def mobius_ready():
    try:
        result=http.get("http://127.0.0.1:8899/health",timeout=2,allow_redirects=False).json()
        return result.get("model")=="vllm-sr/mobius-1-flash-INT4" and result.get("loaded") is True
    except (ValueError,AttributeError,requests.RequestException):
        return False

def start_mobius():
    if mobius_ready():
        return
    home=Path(os.getenv("MOBIUS_HOME",BASE/"mobius")).resolve()
    py=home/"venv"/("Scripts/python.exe" if os.name=="nt" else "bin/python")
    if not py.is_file():
        raise SystemExit("See workflows/product/mobius-local.md to prepare the separate environment.")
    flags={"creationflags":subprocess.CREATE_NO_WINDOW|subprocess.CREATE_NEW_PROCESS_GROUP} if os.name=="nt" else {"start_new_session":True}
    env=os.environ.copy()
    env.pop("DEEPSEEK_API_KEY",None)
    with (home/"mobius-service.log").open("ab") as log:
        proc=subprocess.Popen([str(py),"-I","-B","-X","utf8",str(HERE/"mobius_api.py")],cwd=HERE,
            env=env,stdin=subprocess.DEVNULL,stdout=log,stderr=log,**flags)
    (home/"mobius.pid").write_text(str(proc.pid))
    for _ in range(180):
        time.sleep(1)
        if proc.poll() is not None:break
        if mobius_ready():return
    raise SystemExit("MOBIUS not ready. See mobius-service.log in the model directory.")

def setup():
    if os.name=="nt":
        for cmd,pattern in (("ffmpeg","ApowerREC/App/ApowerREC/x64/ffmpeg.exe"),
                            ("ffprobe","Tencent/QQBrowser/*/ffmpeg/ffprobe.exe")):
            if not shutil.which(cmd):
                options=sorted(Path("D:/Program Files").glob(pattern))
                if options:
                    os.environ["PATH"]+=os.pathsep+str(options[-1].parent)
    for exe in ("node","ffmpeg","ffprobe","g++"):
        if not shutil.which(exe):
            raise SystemExit("Missing "+exe+". See workflows/product/README.md")
    os.environ.setdefault("FFMPEG",shutil.which("ffmpeg"))

def main():
    setup()
    if "--mobius" in sys.argv:
        start_mobius()
    if "--direct" not in sys.argv:
        subprocess.run(["node",str(HERE/"n8n/start.cjs")],check=True)
    if not ready():
        flags={"creationflags":subprocess.CREATE_NO_WINDOW|subprocess.CREATE_NEW_PROCESS_GROUP} if os.name=="nt" else {"start_new_session":True}
        with (BASE/"studio.log").open("ab") as log:
            proc=subprocess.Popen([sys.executable,"-X","utf8",str(HERE/"server.py")],cwd=HERE,
                stdin=subprocess.DEVNULL,stdout=log,stderr=log,**flags)
        for _ in range(25):
            time.sleep(.4)
            if proc.poll() is not None: break
            if ready():
                (BASE/"studio.pid").write_text(str(proc.pid))
                break
        else:raise SystemExit("See "+str(BASE/"studio.log"))
        if not ready():raise SystemExit("See "+str(BASE/"studio.log"))
    print(host+"/studio-lab.html",flush=True)
    if "--open" in sys.argv:
        import webbrowser
        webbrowser.open(host+"/studio-lab.html")

if __name__=="__main__":main()
