"""Local Mandarin narration from the current order. Run voice.py <jobdir>."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone

def now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")

def elapsed(t):
    return round(time.perf_counter() - t, 4)

t0 = time.perf_counter()
start = now()
temp = Path(tempfile.gettempdir())
sys.path.insert(0, os.environ.get("PRODUCT_VOICE_LIB", str(temp / "ainav-product/voice")))
for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[key] = "4"

import numpy as np
from scipy.io import wavfile
import onnxruntime as ort
from misaki.zh import ZHG2P
import jieba
from pypinyin import lazy_pinyin, Style

RATE = 48000
HASHES = {
    "model_quantized.onnx": "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478",
    "tokenizer.json": "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
    "zf_xiaoxiao.bin": "03adb5d5e3ddd88b047954e974e651cb0a4b524c985057e5d872e962c7be1169",
}


def phonemes(line):
    # Pinyin in sentence context, with the common 一 / 不 and third-tone changes.
    symbols = []
    for phrase in re.findall(r"[\u4e00-\u9fff]+|[，。！？、]", line):
        if not "\u4e00" <= phrase[0] <= "\u9fff":
            symbols.append(ZHG2P.map_punctuation(phrase) + " ")
            continue
        syllables = lazy_pinyin(phrase, style=Style.TONE3, neutral_tone_with_five=True)
        if len(syllables) != len(phrase):
            raise ValueError("口播含无法标音的字，请改用常见汉字。")
        for i, char in enumerate(phrase[:-1]):
            following = syllables[i+1][-1]
            if char == "一" and not (i and phrase[i-1] == "第") and following in "1234":
                syllables[i] = "yi2" if following == "4" else "yi4"
            elif char == "不" and following == "4":
                syllables[i] = "bu2"
            elif syllables[i].endswith("3") and following == "3":
                syllables[i] = syllables[i][:-1] + "2"
        words = []
        offset = 0
        for word in jieba.lcut(phrase):
            words.append("".join(ZHG2P.py2ipa(py) for py in syllables[offset:offset+len(word)]))
            offset += len(word)
        symbols.append(" ".join(words))
    return "".join(symbols).replace(chr(815), "").strip().rstrip(".,?!") + "."


def tempo(x):
    # Trim only silence. Use pitch-preserving time stretch to keep each line
    # inside its own five-second shot without cutting the final syllable.
    if not np.isfinite(x).all() or np.max(np.abs(x)) < .002:
        raise ValueError("语音为空或有非数值样本。")
    x = x / np.max(np.abs(x))
    active = np.flatnonzero(np.abs(x) > .006)
    x = x[max(0, active[0]-1200):active[-1]+2400]
    pace = round(max(.91, len(x)/24000 / 4.05), 4)
    with tempfile.TemporaryDirectory(prefix="product-pace-") as work:
        wavfile.write(Path(work)/"phrase.wav", 24000, np.int16(x*29000))
        subprocess.run([
            os.environ.get("FFMPEG", "ffmpeg"), "-nostdin", "-v", "error",
            "-i", "phrase.wav", "-af", "atempo="+str(pace), "-ar", str(RATE), "paced.wav"
        ], cwd=work, stdout=subprocess.DEVNULL, check=True, timeout=30)
        samples = wavfile.read(Path(work)/"paced.wav")[1].astype(np.float32)/32768
    if not .35*RATE < samples.size < 4.45*RATE or np.max(np.abs(samples)) < .01:
        raise ValueError("口播时间不合适，需检查台词。")
    fade = int(.012 * RATE)
    samples[:fade] *= np.linspace(0, 1, fade)
    samples[-fade:] *= np.linspace(1, 0, fade)
    return samples * (.81 / np.max(np.abs(samples))), pace


def srt_time(sec):
    whole, frac = divmod(round(sec*1000), 1000)
    return f"00:00:{whole:02},{frac:03}"


def generate(root):
    lines = json.loads((root / "plan.json").read_text(encoding="utf-8-sig"))["captions"]
    if not isinstance(lines, list) or len(lines) != 3 or not all(
        isinstance(s, str) and re.fullmatch(r"[\u4e00-\u9fff，。！？、]{1,13}", s) for s in lines
    ):
        raise ValueError("需要三句普通话，每句最多 13 个字，含标点。")
    model_dir = Path(os.environ.get("PRODUCT_TTS_MODELS") or os.environ.get("CUP399_TTS_MODELS")
                     or temp / "ainav-cup399/tts")
    trace = {"start": start, "model": "Kokoro-82M v1.0 ONNX INT8", "voice": "zf_xiaoxiao",
             "engine": "ONNX Runtime "+ort.__version__, "device": "CPU", "threads": 6,
             "frontend": "Misaki zh + jieba + pypinyin", "speed": .93, "parts": [], "segments": []}
    t = time.perf_counter()
    jieba.setLogLevel(40)
    symbols = [phonemes(line) for line in lines]
    trace["phonemeS"] = elapsed(t)
    t = time.perf_counter()
    for filename, digest in HASHES.items():
        if hashlib.sha256((model_dir / filename).read_bytes()).hexdigest() != digest:
            raise ValueError(f"模型文件校验失败 {filename}")
    vocab = json.loads((model_dir / "tokenizer.json").read_text(encoding="utf-8"))["model"]["vocab"]
    vec = np.fromfile(model_dir / "zf_xiaoxiao.bin", dtype="float32").reshape(-1, 1, 256)
    options = ort.SessionOptions()
    options.intra_op_num_threads = trace["threads"]
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model_dir / "model_quantized.onnx"),
                                   sess_options=options, providers=["CPUExecutionProvider"])
    trace["loadS"] = elapsed(t)
    result = np.zeros(15*RATE, dtype=np.float32)
    subtitles = []
    for i, phone in enumerate(symbols):
        ids = [vocab[c] for c in phone]
        stamp = now()
        t = time.perf_counter()
        x = session.run(None, {"input_ids": np.array([[0, *ids, 0]], dtype="int64"),
                              "style": vec[len(ids)], "speed": np.array([trace["speed"]], dtype="float32")})[0].ravel()
        trace["parts"].append({"start": stamp, "end": now(), "elapsedS": elapsed(t),
                               "text": lines[i], "phonemes": phone})
        t = time.perf_counter()
        samples, pace = tempo(x)
        begin = i*5 + .36
        end = begin + len(samples)/RATE
        first = round(begin*RATE)
        result[first:first+len(samples)] = samples
        cue_end = min(i*5+4.85, max(i*5+3.35, end+.28))
        subtitles.append(f"{i+1}\n{srt_time(begin-.1)} --> {srt_time(cue_end)}\n{lines[i]}\n")
        trace["segments"].append({"text": lines[i], "start": begin, "end": round(end, 4),
                                  "rawS": round(len(x)/24000, 4), "mixS": elapsed(t), "tempo": pace})
    wavfile.write(root / "voice.wav", RATE, np.round(result * 32767).astype(np.int16))
    (root / "captions.srt").write_text("\n".join(subtitles), encoding="utf-8")
    trace.update({"sampleRateHz": RATE, "channels": 1, "seconds": 15, "sampleCount": result.size,
                  "synthesisS": round(sum(p["elapsedS"] for p in trace["parts"]), 4),
                  "mixS": round(sum(p["mixS"] for p in trace["segments"]), 4),
                  "end": now(), "elapsedS": elapsed(t0)})
    (root / "voice.json").write_text(json.dumps(trace, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print("voice", trace["elapsedS"], "s")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("用法 python -X utf8 voice.py <任务目录>")
    generate(Path(sys.argv[1]).resolve())
