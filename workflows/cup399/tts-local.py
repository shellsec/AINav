"""Generate the three-line 15-second sample in Windows, entirely offline.

For local neural generation use python workflows/cup399/tts-local.py --neural.
First place the three files listed in neural_voice() in %TEMP%/ainav-cup399/tts/
or the directory named by CUP399_TTS_MODELS. Requires ONNX Runtime, NumPy, SciPy,
and ffmpeg on PATH (or point FFMPEG to a local copy).
Without --neural, the alternate Windows voice uses Microsoft Huihui Desktop.
"""
import argparse
import hashlib
from pathlib import Path
from datetime import datetime, timedelta, timezone
import json
import os
import subprocess
import tempfile
import time

for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[key] = "4"
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly


ROOT = Path(__file__).resolve().parents[2]
TEMP = Path(os.environ.get("CUP_TTS_TMP", Path(tempfile.gettempdir()) / "ainav-cup399" / "tts"))
OUTPUT = ROOT / "case399"
STAMPS = (0.45, 5.25, 10.30)
RATE = 48000
SCRIPT = [
    "清晨的第一束光，落进一抹蓝。",
    "圆圆的杯耳，映着咖啡的暖。",
    "晨蓝陶杯，陪你慢慢醒来。",
]


def timestamp():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def mix(source, files, info, destination):
    result = np.zeros(15 * RATE, dtype=np.float32)
    info["segments"] = []
    for i, (text, start, path) in enumerate(zip(SCRIPT, STAMPS, files)):
        hz, samples = wavfile.read(path)
        assert samples.ndim == 1 and hz == source and samples.dtype == np.int16
        signal = samples.astype(np.float32) / 32768
        voiced = np.flatnonzero(np.abs(signal) > 0.0025)
        trim = signal[max(0, voiced[0] - int(.03 * hz)):voiced[-1] + int(.08 * hz)]
        mono = resample_poly(trim, RATE, hz)
        fade = int(.01 * RATE)
        mono[:fade] *= np.linspace(0, 1, fade)
        mono[-fade:] *= np.linspace(1, 0, fade)
        mono *= .80 / np.max(np.abs(mono))
        begin = round(start * RATE)
        stop = begin + mono.size
        assert stop <= (STAMPS + (15,))[i + 1] * RATE
        result[begin:stop] = mono
        info["segments"].append({
            "text": text, "start": start, "end": round(stop / RATE, 4),
            "rawS": round(samples.size / hz, 4), "startSample": begin, "endSample": stop,
        })
    assert len(info["segments"]) == 3
    wavfile.write(destination, RATE, np.round(result * 32767).astype(np.int16))
    out_rate, check = wavfile.read(destination)
    assert out_rate == RATE and check.size == RATE * 15 and 0 < np.max(np.abs(check)) < 32767
    info.update({"output": destination.name, "sampleRateHz": RATE, "channels": 1, "seconds": 15,
                 "sampleCount": int(check.size), "bytes": destination.stat().st_size,
                 "peakDbFS": round(float(20 * np.log10(np.max(np.abs(check)) / 32768)), 2)})


def windows_voice():
    (OUTPUT / "trace").mkdir(parents=True, exist_ok=True)
    TEMP.mkdir(parents=True, exist_ok=True)
    ps = TEMP / "local.ps1"
    (TEMP / "speech.json").write_text(json.dumps(SCRIPT, ensure_ascii=False), encoding="utf-8-sig")
    ps.write_text(r"""
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$lines=Get-Content -LiteralPath 'speech.json' -Raw -Encoding utf8 | ConvertFrom-Json
$start=[DateTime]::UtcNow
$voice=New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice.SelectVoice("Microsoft Huihui Desktop")
$voice.Rate=-2
$parts=@()
for ($i=0;$i -lt $lines.Count;$i++) {
    $ts=[DateTime]::UtcNow
    $voice.SetOutputToWaveFile((Join-Path $pwd.Path "phrase$i.wav"))
    $voice.Speak($lines[$i])
    $voice.SetOutputToNull()
    $parts+=@{index=$i;start=$ts.ToString("o");end=[DateTime]::UtcNow.ToString("o")}
}
$voice.Dispose()
@{start=$start.ToString("o");end=[DateTime]::UtcNow.ToString("o");parts=$parts;
  os=[Environment]::OSVersion.Version.ToString();
  engine=[System.Speech.Synthesis.SpeechSynthesizer].Assembly.GetName().Version.ToString()
} | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 -LiteralPath 'sapi.json'
""", encoding="utf-8-sig")
    t = time.perf_counter()
    timing = {"start": timestamp(), "engine": "Windows System.Speech / SAPI", "rate": -2,
              "voice": "Microsoft Huihui Desktop", "device": "CPU",
              "source": "https://learn.microsoft.com/en-us/dotnet/api/system.speech.synthesis.speechsynthesizer.setoutputtowavefile",
              "usage": "本机安装的微软简体中文音色，限本案例演练。对外商用前另核相应授权。"}
    subprocess.run(["powershell.exe", "-NoProfile", "-File", str(ps)], check=True, cwd=TEMP, timeout=60)
    timing["processS"] = round(time.perf_counter()-t, 4)
    timing["sapi"] = sapi = json.loads((TEMP / "sapi.json").read_text(encoding="utf-8-sig"))
    parse = lambda k: datetime.fromisoformat(sapi[k].split(".")[0]) + timedelta(
        microseconds=int(sapi[k].split(".")[1][:6]))
    timing["synthesisS"] = (parse("end")-parse("start")).total_seconds()
    tx = time.perf_counter()
    mix(22050, [TEMP / f"phrase{i}.wav" for i in range(3)], timing, OUTPUT / "voice-local.wav")
    timing["mixS"] = round(time.perf_counter()-tx, 4)
    timing.update({"end": timestamp(), "elapsedS": round(time.perf_counter()-t, 4)})
    doc = json.dumps(timing, ensure_ascii=False, indent=2)
    (OUTPUT / "trace" / "tts.json").write_text(doc + "\n", encoding="utf-8")
    print(doc)


def neural_voice():
    """Use reviewed Mandarin phonemes for these exact three lines only."""
    import onnxruntime as ort
    TEMP.mkdir(parents=True, exist_ok=True)
    (OUTPUT / "trace").mkdir(parents=True, exist_ok=True)
    model_dir = Path(os.environ.get("CUP399_TTS_MODELS", TEMP))
    symbols = [
        "ʨʰi→ŋꭧʰə↗n tɤ ti↘i→ ʂu↘ kwa→ŋ, lwo↘ʨi↘n i↘mwo↓ la↗n.",
        "ɥɛ↗nɥɛ↗n tɤ pei→ɚ↓, i↘ŋꭧɤ kʰa→fei→ tɤ nwa↓n.",
        "ꭧʰə↗nla↗n tʰau↗pei→, pʰei↗ni↓ ma↘nma↘n ɕi↓ŋlai↗.",
    ]
    # Download only these three original model assets. Inference is entirely offline.
    files = {
        "onnx/model_quantized.onnx": "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478",
        "tokenizer.json": "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
        "voices/zf_xiaoxiao.bin": "03adb5d5e3ddd88b047954e974e651cb0a4b524c985057e5d872e962c7be1169",
    }
    start = time.perf_counter()
    timing = {
        "start": timestamp(), "device": "CPU", "threads": 6, "voice": "zf_xiaoxiao",
        "speed": 0.93, "model": "Kokoro-82M-v1.0-ONNX / model_quantized.onnx",
        "engine": "ONNX Runtime " + ort.__version__, "license": "Apache-2.0 (model)",
        "source": "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX",
        "download": "https://modelscope.cn/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/master/",
        "filesSha256": files, "parts": [], "phonemes": symbols,
        "usage": "本机推理，使用模型内置普通话音色。逐句标音后生成，第二句去掉开头轻微多余擦音，FFmpeg 保持音高减速。",
        "tempo": 0.9, "trimSecondLineAtS": 0.47,
    }
    for path, digest in files.items():
        data = model_dir / Path(path).name
        if hashlib.sha256(data.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Unexpected model file: {data.name}")
    vocab = json.loads((model_dir / "tokenizer.json").read_text(encoding="utf-8"))["model"]["vocab"]
    vec = np.fromfile(model_dir / "zf_xiaoxiao.bin", dtype="float32").reshape(-1, 1, 256)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 6
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model_dir / "model_quantized.onnx"),
                                   sess_options=options, providers=["CPUExecutionProvider"])
    timing["loadS"] = round(time.perf_counter()-start, 4)
    outputs = []
    for i, symbols_i in enumerate(symbols):
        stamp = timestamp()
        t = time.perf_counter()
        ids = [vocab[c] for c in symbols_i]
        x = session.run(None, {
            "input_ids": np.array([[0, *ids, 0]], dtype="int64"),
            "style": vec[len(ids)], "speed": np.array([timing["speed"]], dtype="float32"),
        })[0].ravel()
        timing["parts"].append({"start": stamp, "end": timestamp(),
                                "elapsedS": round(time.perf_counter()-t, 4), "text": SCRIPT[i]})
        assert np.all(np.isfinite(x)) and np.max(np.abs(x)) > 0
        filename = TEMP / f"neural{i}.wav"
        wavfile.write(filename, 24000, np.int16(x / np.max(np.abs(x))*25000))
        outputs.append(filename)
    timing["synthesisS"] = round(sum(p["elapsedS"] for p in timing["parts"]), 4)
    tx = time.perf_counter()
    paced = []
    for i, src in enumerate(outputs):
        if i == 1:
            # This fixed offset is specific to this model, script and speed.
            # Re-audition if the text or speaker changes.
            rate, second = wavfile.read(src)
            src = TEMP / "trimmed.wav"
            wavfile.write(src, rate, second[int(rate * timing["trimSecondLineAtS"]):])
        dst = TEMP / f"paced{i}.wav"
        subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-nostdin", "-loglevel", "error", "-i",
                        str(src), "-af", "atempo=0.90", "-y", str(dst)], check=True, timeout=30)
        paced.append(dst)
    mix(24000, paced, timing, OUTPUT / "voice.wav")
    timing["mixS"] = round(time.perf_counter() - tx, 4)
    timing.update({"end": timestamp(), "elapsedS": round(time.perf_counter()-start, 4)})
    doc = json.dumps(timing, ensure_ascii=False, indent=2)
    (OUTPUT / "trace" / "tts-neural.json").write_text(doc + "\n", encoding="utf-8")
    print(doc)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--neural", action="store_true")
    if parser.parse_args().neural:
        neural_voice()
    else:
        windows_voice()
