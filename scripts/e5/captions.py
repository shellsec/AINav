"""CPU-only transcription of two AINav voice tracks with supplied SRT cues.

Python 3.10, NumPy, SciPy, onnxruntime. No download or network access.
Pass --model pointing at the extracted ModelScope model named below.
"""
import argparse
import csv
from datetime import datetime
import hashlib
import json
import os
from pathlib import Path
import re
from time import perf_counter
import wave

ROOT = Path(__file__).resolve().parents[2]
MODEL = "iic/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-onnx"
CASES = {"cup": "case399", "citrus": "case-citrus"}


def timestamp():
    return datetime.now().astimezone().isoformat(timespec="milliseconds")


def seconds(start):
    return round(perf_counter() - start, 6)


def make_frontend(folder):
    """Reproduce the local model's 16 kHz, 80-bin Hamming fbank and 7/6 LFR."""
    import numpy as np

    numbers = re.findall(r"<LearnRateCoef>\s+0\s+\[([^\]]+)\]", (folder / "am.mvn").read_text())
    offset, scale = [np.fromstring(line, sep=" ", dtype=np.float32) for line in numbers]
    if len(offset) != 560 or len(scale) != 560:
        raise ValueError("Unexpected acoustic normalization coefficients")
    hz = np.fft.rfftfreq(512, 1 / 16000)
    points = np.linspace(np.log1p(20/700), np.log1p(8000/700), 82)
    mel = np.log1p(hz/700)[None, :]
    filters = np.maximum(0, 1 - np.abs(mel - points[1:-1, None]) / (points[1]-points[0]))
    window = np.hamming(400)

    def features(pcm):
        frames = np.lib.stride_tricks.sliding_window_view(pcm, 400)[::160]
        centered = frames - frames.mean(axis=1, keepdims=True)
        emphasized = centered - 0.97 * np.pad(centered[:, :-1], ((0, 0), (1, 0)), mode="edge")
        power = np.abs(np.fft.rfft(emphasized * window, n=512)) ** 2
        banks = np.log(np.maximum(power @ filters.T, np.finfo(np.float32).eps))
        indexes = np.arange(0, len(banks), 6)[:, None] + np.arange(-3, 4)
        stacked = banks[indexes.clip(0, len(banks)-1)].reshape(-1, 560)
        return ((stacked + offset) * scale).astype(np.float32)[None, :, :]

    return features


def audio_and_cues(folder):
    import numpy as np
    from scipy.signal import resample_poly

    with wave.open(str(folder / "voice.wav"), "rb") as wav:
        if (wav.getnchannels(), wav.getsampwidth()) != (1, 2):
            raise ValueError("Expected mono 16-bit PCM")
        rate = wav.getframerate()
        samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2")
    audio = resample_poly(samples.astype(np.float32), 16000, rate)
    # Only parse the timecode lines here. Reference text is read after all inference.
    lines = (folder / "captions.srt").read_text("utf-8-sig").splitlines()
    cues = [line.strip() for line in lines if " --> " in line]
    if not cues:
        raise ValueError("No SRT timecodes")
    return audio, cues


def sample_index(mark):
    h, m, s, ms = map(int, re.split("[:,]", mark))
    return ((h * 3600 + m * 60 + s) * 1000 + ms) * 16


def cleaned(s):
    return "".join(c for c in s.casefold() if c.isalnum())


def distance(left, right):
    row = list(range(len(right)+1))
    for i, a in enumerate(left, 1):
        new = [i]
        for j, b in enumerate(right, 1):
            new.append(min(row[j]+1, new[j-1]+1, row[j-1]+(a != b)))
        row = new
    return row[-1]


def main(model, out, threads):
    started = timestamp()
    start = perf_counter()
    os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
    os.environ["OPENBLAS_NUM_THREADS"] = "1"
    import numpy as np
    import onnxruntime as ort
    import scipy.signal

    out.mkdir(parents=True, exist_ok=True)
    stages = {"imports": seconds(start)}
    then = perf_counter()
    tokens = json.loads((model / "tokens.json").read_text("utf-8"))
    features = make_frontend(model)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = threads
    opts.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model / "model_quant.onnx"), opts, providers=["CPUExecutionProvider"])
    if session.get_providers() != ["CPUExecutionProvider"]:
        raise RuntimeError("Expected CPU only")
    stages["load"] = seconds(then)
    then = perf_counter()
    batches, duration, voiced = {}, 0, 0
    for slug, folder in CASES.items():
        signal, cues = audio_and_cues(ROOT / folder)
        duration += len(signal) / 16000
        batches[slug] = []
        for cue in cues:
            begin, end = map(sample_index, cue.split(" --> "))
            if not 0 <= begin < end <= len(signal):
                raise ValueError("Cue outside audio")
            voiced += (end - begin) / 16000
            # Keep a short silence margin on each cut to avoid clipped syllables.
            batches[slug].append((cue, features(signal[max(0, begin-3200):end+3200])))
    stages["prepare"] = seconds(then)
    then = perf_counter()
    predictions = {}
    for slug, batch in batches.items():
        predictions[slug] = []
        for cue, matrix in batch:
            logits, length = session.run(["logits", "token_num"], {
                "speech": matrix, "speech_lengths": np.array([matrix.shape[1]], dtype=np.int32)
            })
            ids = logits[0, :int(length[0])].argmax(axis=-1)
            text = "".join(tokens[i] for i in ids if i > 2).replace("@@", "")
            predictions[slug].append((cue, text))
    stages["infer"] = seconds(then)
    then = perf_counter()
    rows = []
    for slug, results in predictions.items():
        srt = "".join(f"{i}\n{cue}\n{text}\n\n" for i, (cue, text) in enumerate(results, 1))
        (out / (slug + ".srt")).write_text(srt, encoding="utf-8")
        reference = (ROOT / CASES[slug] / "captions.srt").read_text("utf-8-sig").strip()
        blocks = re.split(r"\n\s*\n", reference)
        for i, ((cue, text), block) in enumerate(zip(results, blocks, strict=True), 1):
            _, ref_cue, ref = block.split("\n", 2)
            if cue != ref_cue:
                raise ValueError("Cue mismatch")
            edits = distance(cleaned(ref), cleaned(text))
            rows.append([slug, i, cue, text, ref, len(cleaned(ref)), edits, "复听" if edits else "文字相符"])
    chars = sum(r[5] for r in rows)
    errors = sum(r[6] for r in rows)
    matched = sum(r[6] == 0 for r in rows)
    cer = errors / chars
    with (out / "review.csv").open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["素材", "段号", "已有时间码", "机器识别原文", "验收参考", "参考字数", "编辑距离", "核对"])
        writer.writerows(rows)
    (out / "README.md").write_text(
        "# 中文商品录音复核样例\n\n"
        "cup.srt 对应晨蓝陶杯，citrus.srt 对应蜜橘。两份均为机器初稿，保留错字供验收。"
        "请结合原录音与 review.csv 复听、校对商品名并补标点后再发布。\n\n"
        f"本站两段样片共 {duration:.1f} 秒，复用已有 {len(rows)} 段时间码，每段前后各扩 0.2 秒取音。"
        "本次只做分段转写，不含自动切句和时间轴生成。模型未输入参考文字。\n\n"
        f"去除标点和空格后，逐段编辑距离合计 {errors}，参考共 {chars} 字，字错率 {cer:.2%}。"
        f"{matched}/{len(rows)} 段文字完全相符。短样片成绩不代表长录音或多人会议。\n\n"
        f"[模型来源](https://modelscope.cn/models/{MODEL})", encoding="utf-8")
    stages["score_export"] = seconds(then)
    record = {
        "started": started, "finished": timestamp(), "seconds": seconds(start), "stages": stages,
        "model": MODEL, "file": "model_quant.onnx", "onnxruntime": ort.__version__,
        "provider": session.get_providers()[0], "threads": threads,
        "audioSeconds": duration, "cueSeconds": round(voiced, 3), "segments": len(rows),
        "matched": matched, "edits": errors, "characters": chars, "cer": round(cer, 6),
        "timecodes": "supplied", "numpy": np.__version__, "scipy": scipy.__version__
    }
    # Integrity metadata is prepared outside the timed interval.
    sha = hashlib.sha256()
    with (model / "model_quant.onnx").open("rb") as f:
        for data in iter(lambda: f.read(1024 * 1024), b""):
            sha.update(data)
    record["sha256"] = sha.hexdigest()
    result = json.dumps(record, ensure_ascii=False, indent=2)
    (out / "run.json").write_text(result + "\n", encoding="utf-8")
    print(result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--threads", type=int, default=8)
    opts = parser.parse_args()
    main(opts.model, opts.out, opts.threads)
