"""Reproduce the offline, single-process CPU trial. The three SKUs are fictional.

Python 3.13 with chronos-forecasting 3.0.0. Supply a local amazon/chronos-3-tiny
directory containing config.json and model.safetensors. No Hub download is made.
"""
import argparse
import csv
import hashlib
import json
import math
import os
import random
import sys
import time
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from importlib.metadata import version
from pathlib import Path


SEED = 270101
START = date(2026, 10, 5)  # Monday
HORIZON = 7
WEEKS = 12
EVAL_WEEKS = range(9, 13)
PRODUCTS = (
    ("ORANGE", "带叶小蜜橘", "袋", 26, 0.70),
    ("PEAR", "青皮香梨", "盒", 18, -0.25),
    ("PEACH", "软心蜜桃", "盒", 14, 0.35),
)


def stamp():
    return datetime.now().astimezone().isoformat(timespec="milliseconds")


@contextmanager
def step(receipt, key, label):
    start = stamp()
    t0 = time.perf_counter()
    yield
    sec = time.perf_counter() - t0
    receipt["steps"].append(dict(id=key, name=label, started=start, ended=stamp(),
                                 seconds=round(sec, 6)))


def generate_sales():
    """Fixed simulation defined without reference to the trial's predictions."""
    rng = random.Random(SEED)
    weekdays = (0.85, 0.82, 0.92, 0.98, 1.08, 1.38, 1.27)
    result = {}
    for sku, _, _, base, slope in PRODUCTS:
        daily = []
        for day in range(WEEKS * HORIZON):
            week, dow = divmod(day, HORIZON)
            promo = sku == "ORANGE" and week + 1 in (4, 11) and dow >= 4
            mean = (base + slope * week) * weekdays[dow] * (1.60 if promo else 1.0)
            daily.append((max(1, round(mean + rng.randint(-3, 3))), promo))
        result[sku] = daily
    return result


def calendar(day):
    return (START + timedelta(days=day)).isoformat()


def save_csv(path, headings, rows):
    with path.open("w", encoding="utf-8-sig", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(headings)
        writer.writerows(rows)


def backtest(sales, predict):
    rows, windows = [], []
    for week in EVAL_WEEKS:
        stop = (week - 1) * HORIZON
        # Only pass observations available at the Sunday close. The model never
        # sees the simulation flags, price, SKU label, future sales or later folds.
        history = [[n for n, _ in sales[sku][:stop]] for sku, *_ in PRODUCTS]
        t0 = time.perf_counter()
        outputs = predict(history)
        seconds = time.perf_counter() - t0
        if len(outputs) != len(PRODUCTS) or any(len(q) != HORIZON for q in outputs):
            raise ValueError("Unexpected number of SKUs or forecast steps")
        windows.append(dict(week=week, historyDays=stop, historyEnd=calendar(stop - 1),
                            firstDay=calendar(stop), lastDay=calendar(stop + HORIZON - 1),
                            seconds=round(seconds, 6)))
        for idx, (sku, name, unit, *_rest) in enumerate(PRODUCTS):
            for ahead, (low, mid, high) in enumerate(outputs[idx]):
                if not all(math.isfinite(x) for x in (low, mid, high)):
                    raise ValueError("Non-finite forecast")
                day = stop + ahead
                baseline = history[idx][-HORIZON + ahead]
                actual, promo = sales[sku][day]
                rows.append(dict(week=week, date=calendar(day), sku=sku, name=name,
                                 unit=unit, historyEnd=calendar(stop - 1), promo=promo,
                                 actual=actual, baseline=baseline, p10=low, p50=mid,
                                 p90=high, modelAbs=abs(actual - mid),
                                 baselineAbs=abs(actual - baseline)))
    return rows, windows


def score(rows):
    actual = sum(r["actual"] for r in rows)
    model = math.fsum(r["modelAbs"] for r in rows)
    baseline = sum(r["baselineAbs"] for r in rows)
    if not rows or actual <= 0:
        raise ValueError("WAPE requires positive total demand")
    return dict(count=len(rows), actual=actual, modelAbs=model, baselineAbs=baseline,
                wapePct=100 * model / actual, baselineWapePct=100 * baseline / actual,
                deltaPp=100 * (baseline - model) / actual)


def summarize(report, rows):
    report["overall"] = score(rows)
    report["bySku"] = [
        dict(sku=sku, name=name, **score([r for r in rows if r["sku"] == sku]))
        for sku, name, *_ in PRODUCTS
    ]
    report["byWeek"] = [
        dict(week=w, **score([r for r in rows if r["week"] == w]))
        for w in EVAL_WEEKS
    ]


def deliver(folder, rows, report):
    headings = ("回测周", "日期", "SKU", "品名", "单位", "历史截止日", "实际促销",
                "实际销量", "上周同日", "P10", "P50", "P90", "模型绝对误差", "基线绝对误差")
    keys = ("week", "date", "sku", "name", "unit", "historyEnd", "promo", "actual",
            "baseline", "p10", "p50", "p90", "modelAbs", "baselineAbs")
    save_csv(folder / "predictions.csv", headings,
             ([("是" if r[k] else "否") if k == "promo" else r[k] for k in keys] for r in rows))
    groups = [("全部", report["overall"])]
    groups += [(s["name"], s) for s in report["bySku"]]
    groups += [(f"第{w['week']}周", w) for w in report["byWeek"]]
    save_csv(folder / "scorecard.csv",
             ["分组", "预测条数", "实际销量", "模型绝对误差合计", "基线绝对误差合计",
              "模型WAPE(%)", "基线WAPE(%)", "基线减模型(百分点)"],
             ([label, s["count"], s["actual"], s["modelAbs"], s["baselineAbs"],
               s["wapePct"], s["baselineWapePct"], s["deltaPp"]] for label, s in groups))
    overall = report["overall"]
    difference = overall["deltaPp"]
    better = "模型总误差较小" if difference > 0 else "上周同日总误差较小" if difference < 0 else "两者总误差相同"
    note = f"""# 巷口果铺 · 每周销量预测回测

三款虚构商品共 12 周、252 条日销量，演示如何验收预测。没有接入商户系统或下采购单。

## 回测结论

第 9 至 12 周的 84 条逐日预测中，模型 WAPE 为 {overall['wapePct']:.2f}%，上周同日为 {overall['baselineWapePct']:.2f}%，{better}。两者相差 {abs(difference):.2f} 个百分点。
先按 SKU 和周查看差异。第 11 周末蜜橘有促销，核对促销前后偏差。历史回测结果不能保证下一周的表现。

## 打开文件

- sales.csv 为固定种子 {SEED} 生成的历史销量，含周内变化、缓慢趋势、随机扰动和第 4、11 周蜜橘促销。
- predictions.csv 逐日列出模型的第 10、50、90 百分位、上周同日基线、实销量与两组误差。按历史截止日核对输入范围，促销只作事后解释。
- scorecard.csv 按总体、SKU、周分别计算指标。三组汇总相互重叠，不能再次合计。

## 验收口径

使用 Amazon Chronos-3 Tiny 在 CPU 上离线推理。每周日收盘后预测下周 7 天，依次仅使用此前 56、63、70、77 天销量，按 SKU 独立预测。每次推进一周才允许使用上周实际值。
WAPE 等于逐行绝对误差之和除以同组实际销量之和，再乘 100%。使用 P50 原值计算，不先取整。最后一列为基线减模型，正数表示模型误差较低。
实单交付前核对单位、断货和活动记录。预测销量不等于建议订货量，还需结合现有库存、在途量和保鲜期限，由门店最终决定。
"""
    (folder / "README.md").write_text(note, encoding="utf-8")


def run(model, folder, threads):
    if threads < 1:
        raise ValueError("threads must be positive")
    if not all((model / p).is_file() for p in ("config.json", "model.safetensors")):
        raise FileNotFoundError("Missing local model files")
    folder.mkdir(parents=True, exist_ok=True)
    if any(folder.iterdir()):
        raise FileExistsError("Use an empty output directory")
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", CUDA_VISIBLE_DEVICES="",
                      OMP_NUM_THREADS=str(threads), MKL_NUM_THREADS=str(threads),
                      HF_HUB_DISABLE_TELEMETRY="1", HF_HUB_DISABLE_PROGRESS_BARS="1")
    report = dict(model="amazon/chronos-3-tiny", device="cpu", dtype="float32", seed=SEED,
                  synthetic=True, started=stamp(), threads=threads, steps=[], apiCostCny=0)
    t0 = time.perf_counter()
    with step(report, "input", "生成并导出 252 条模拟日销量"):
        sales = generate_sales()
        save_csv(folder / "sales.csv", ["日期", "周", "SKU", "品名", "单位", "销量", "促销"],
                 ([calendar(i), i // 7 + 1, sku, name, unit, n, "是" if promo else "否"]
                  for sku, name, unit, *_ in PRODUCTS for i, (n, promo) in enumerate(sales[sku])))
    with step(report, "imports", "初始化 PyTorch 与 Chronos"):
        import torch
        torch.set_num_threads(threads)
        torch.set_num_interop_threads(1)
        from chronos import Chronos3Pipeline
        report["python"] = sys.version.split()[0]
        report["libraries"] = {pkg: version(pkg) for pkg in
                               ("torch", "chronos-forecasting", "transformers", "numpy", "pandas")}
    with step(report, "load", "读取本地权重并加载 CPU 模型"):
        pipe = Chronos3Pipeline.from_pretrained(str(model.resolve()), device_map="cpu",
                                               local_files_only=True, dtype=torch.float32)
        pipe.model.eval()
        if any(p.device.type != "cpu" for p in pipe.model.parameters()):
            raise RuntimeError("Trial requires CPU-only inference")

    def predict(history):
        data = torch.tensor(history, dtype=torch.float32).unsqueeze(1)
        with torch.inference_mode():
            quantiles, _ = pipe.predict_quantiles(
                data, prediction_length=HORIZON, quantile_levels=[0.1, 0.5, 0.9],
                cross_learning=False)
        return [q[0].tolist() for q in quantiles]

    with step(report, "forecast", "四次逐周预测与基线配对"):
        rows, report["windows"] = backtest(sales, predict)
    with step(report, "export", "核算误差并生成交付文件"):
        summarize(report, rows)
        deliver(folder, rows, report)
    report["ended"] = stamp()
    report["wallSeconds"] = round(time.perf_counter() - t0, 6)
    report["activeSeconds"] = round(sum(s["seconds"] for s in report["steps"]), 6)
    report["inferenceSeconds"] = round(sum(w["seconds"] for w in report["windows"]), 6)
    report["exclusions"] = "环境安装、下载、外层 Python 进程启动与退出、校验值、计时记录写入、压缩和人工复核"
    report["files"] = {p.name: dict(bytes=p.stat().st_size, sha256=hashlib.sha256(p.read_bytes()).hexdigest())
                       for p in sorted(folder.iterdir())}
    report["modelSha256"] = hashlib.sha256((model / "model.safetensors").read_bytes()).hexdigest()
    (folder / "run.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n",
                                     encoding="utf-8")
    print(json.dumps(report["overall"], ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--threads", type=int, default=8)
    args = parser.parse_args()
    run(args.model, args.out, args.threads)
