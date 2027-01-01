"""Offline retrieval audit for the simulated T1 / T2 support manuals."""
import argparse
import csv
from datetime import datetime
import hashlib
import json
import os
from pathlib import Path
from time import perf_counter


INPUT = Path(__file__).resolve().parents[2] / "studio-examples" / "knowledge"
MODEL = "onnx-community/Qwen3-Embedding-0.6B-ONNX"
WEIGHTS = "onnx/model_int8.onnx"
INSTRUCTION = "Given a customer support question, retrieve the relevant manual passage that answers it."
BATCH = 4


def timestamp():
    return datetime.now().astimezone().isoformat(timespec="milliseconds")


def seconds(start):
    return round(perf_counter() - start, 6)


def digest(path):
    sha = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            sha.update(chunk)
    return sha.hexdigest()


def read_csv(name):
    with (INPUT / name).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, rows):
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def load_inputs():
    docs = [{
        "型号": r["型号"], "常见问题": r["常见问题"], "条款原文": r["条款原文"],
        "出处": f"{r['文件']} v{r['版次']} · 第 {r['页码']} 页",
    } for r in read_csv("faq.csv")]
    questions = [{k: r[k] for k in ("编号", "型号", "验收题")}
                 for r in read_csv("acceptance.csv") if r["类型"] == "有依据"]
    for items, count in ((docs, 15), (questions, 10)):
        if len(items) != 2 * count or any(
                sum(r["型号"] == sku for r in items) != count for sku in ("T1", "T2")):
            raise ValueError("Unexpected T1/T2 fixture counts")
    if len({q["编号"] for q in questions}) != len(questions):
        raise ValueError("Duplicate question ID")
    return docs, questions


def tokenize(tokenizer, docs, questions):
    passages = [d["常见问题"] + "\n" + d["条款原文"] for d in docs]
    prompts = [f"Instruct: {INSTRUCTION}\nQuery: {q['验收题']}" for q in questions]
    return [[item.ids for item in tokenizer.encode_batch(group)] for group in (passages, prompts)]


def embed(np, session, sequences, config):
    # Left padding keeps the final EOS at the same index for every row.
    specs = session.get_inputs()
    vectors = []
    for start in range(0, len(sequences), BATCH):
        batch = sequences[start:start + BATCH]
        shape = len(batch), max(map(len, batch))
        ids = np.full(shape, config["eos_token_id"], dtype=np.int64)
        mask = np.zeros(shape, dtype=np.int64)
        for i, tokens in enumerate(batch):
            if tokens[-1] != config["eos_token_id"]:
                raise ValueError("Expected Qwen3 tokenizer with EOS post-processing")
            ids[i, -len(tokens):] = tokens
            mask[i, -len(tokens):] = 1
        feed = {"input_ids": ids, "attention_mask": mask}
        for spec in specs:
            if spec.name == "position_ids":
                feed[spec.name] = np.maximum(mask.cumsum(axis=1) - 1, 0)
            elif spec.name.startswith("past_key_values."):
                feed[spec.name] = np.empty(
                    (len(batch), config["num_key_value_heads"], 0, config["head_dim"]), np.float32)
            elif spec.name not in feed:
                raise ValueError(f"Unexpected ONNX input {spec.name}")
        hidden, = session.run(["last_hidden_state"], feed)
        last = hidden[:, -1, :].astype(np.float32)
        norms = np.linalg.norm(last, axis=1, keepdims=True)
        if not np.all(np.isfinite(norms) & (norms > 0)):
            raise ValueError("Invalid embedding")
        vectors.append(last / norms)
    return np.concatenate(vectors)


def evaluate(docs, questions, scores):
    # Load answer keys only after retrieval. Ignore any previous run's predictions.
    labels = {r["编号"]: (r["预期原文或原因关键词"], r["预期出处"])
              for r in read_csv("acceptance.csv") if r["类型"] == "有依据"}
    results = []
    for q, row in zip(questions, scores, strict=True):
        indices = [i for i, d in enumerate(docs) if d["型号"] == q["型号"]]
        ranked = sorted(indices, key=lambda i: -float(row[i]))
        gold = labels[q["编号"]]
        matches = [rank for rank, i in enumerate(ranked, 1)
                   if (docs[i]["条款原文"], docs[i]["出处"]) == gold]
        if len(matches) != 1:
            raise ValueError(f"Expected one exact reference for {q['编号']}")
        rank = matches[0]
        result = {**q, "Top1命中": int(rank == 1), "Top3命中": int(rank <= 3),
                  "正确条款排名": rank, "预期原文": gold[0], "预期出处": gold[1]}
        for pos, i in enumerate(ranked[:3], 1):
            result[f"第{pos}条原文"] = docs[i]["条款原文"]
            result[f"第{pos}条出处"] = docs[i]["出处"]
            result[f"第{pos}条余弦相似度"] = round(float(row[i]), 6)
        results.append(result)
    return results


def main(model, out, threads):
    start = perf_counter()
    started = timestamp()
    os.environ.update(CUDA_VISIBLE_DEVICES="-1", TOKENIZERS_PARALLELISM="false",
                      OPENBLAS_NUM_THREADS="1")
    import numpy as np
    import onnxruntime as ort
    import tokenizers

    stages = {"imports": seconds(start)}
    then = perf_counter()
    config = json.loads((model / "config.json").read_text("utf-8"))
    tokenizer = tokenizers.Tokenizer.from_file(str(model / "tokenizer.json"))
    tokenizer.no_padding()
    tokenizer.no_truncation()
    options = ort.SessionOptions()
    options.intra_op_num_threads = threads
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model / WEIGHTS), options, providers=["CPUExecutionProvider"])
    if session.get_providers() != ["CPUExecutionProvider"]:
        raise RuntimeError("Expected CPU inference only")
    stages["load"] = seconds(then)
    then = perf_counter()
    docs, questions = load_inputs()
    passages, prompts = tokenize(tokenizer, docs, questions)
    stages["prepare"] = seconds(then)
    then = perf_counter()
    index = embed(np, session, passages, config)
    queries = embed(np, session, prompts, config)
    stages["infer"] = seconds(then)
    then = perf_counter()
    rows = evaluate(docs, questions, queries @ index.T)
    total = len(rows)
    top1 = sum(r["Top1命中"] for r in rows)
    top3 = sum(r["Top3命中"] for r in rows)
    misses = [r["编号"] for r in rows if not r["Top1命中"]]
    out.mkdir(parents=True, exist_ok=True)
    write_csv(out / "queries.csv", questions)
    write_csv(out / "candidates.csv", docs)
    write_csv(out / "results.csv", rows)
    (out / "README.md").write_text(
        "# 模拟售后知识库检索验收\n\n"
        f"松石 T1、T2 各 15 条候选。首条命中 {top1}/{total}，前三条命中 {top3}/{total}。"
        f"首条未命中题号为 {'、'.join(misses) or '无'}。\n\n"
        "queries.csv 仅含编号、已知型号和问题。检索输入为以下指令和问题正文。\n\n"
        f"    Instruct: {INSTRUCTION}\n    Query: <验收题>\n\n"
        "candidates.csv 中每条用常见问题、换行和条款原文生成向量。"
        "取最后一个词元的隐藏状态并做 L2 归一化，按指定型号内的余弦相似度降序排列。"
        "相似度不能当作答对概率。\n\n"
        "results.csv 保留前三条原文、出处、相似度和正确条款排名。"
        "与验收参考原文、手册、版次和页码全部匹配才计命中，1 表示命中，0 表示未命中。"
        "请优先复核错例，确认引用和适用型号后再答复客户。\n\n"
        "仅测试 20 道已有依据的模拟题。其余 10 道边界题不计分，"
        "未测试拒答、自动识别型号、真实客户满意度或回答生成。\n\n"
        f"[模型来源](https://huggingface.co/{MODEL})\n", encoding="utf-8")
    stages["score_export"] = seconds(then)
    record = {
        "started": started, "finished": timestamp(), "seconds": seconds(start), "stages": stages,
        "model": MODEL, "file": WEIGHTS, "onnxruntime": ort.__version__,
        "provider": session.get_providers()[0], "threads": threads, "batchSize": BATCH,
        "numpy": np.__version__, "tokenizers": tokenizers.__version__,
        "documents": len(docs), "total": total, "top1": top1, "top3": top3, "misses": misses,
        "dimensions": index.shape[1], "pooling": "last_token", "metric": "cosine",
        "instruction": INSTRUCTION, "filter": "supplied_model",
    }
    # Match the ASR benchmark convention: hash and write metadata outside stage timings.
    record["sha256"] = digest(model / WEIGHTS)
    record["tokenizerSha256"] = digest(model / "tokenizer.json")
    record["configSha256"] = digest(model / "config.json")
    record["files"] = {name: digest(out / name) for name in
                       ("queries.csv", "candidates.csv", "results.csv", "README.md")}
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
