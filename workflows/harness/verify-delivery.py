"""Offline integrity check for an AINav 399 CNY product order.

Usage: python verify-delivery.py report.json delivery.zip [--json]
Exit 0 means the technical checks pass and human review is still required.
No archive extraction, external commands, network requests, or report updates.
"""
import argparse
from hashlib import sha256
from io import BytesIO
import json
import math
from pathlib import Path
import re
import stat
import struct
import sys
import wave
from zipfile import BadZipFile, ZipFile, ZIP_STORED, ZIP_DEFLATED
from zlib import error as ZlibError

PHOTOS = [f"photos/{i:02d}.jpg" for i in range(1, 7)]
FILES = {"quote.txt", "copy.txt", *PHOTOS, "video.mp4", "voice.wav", "captions.srt"}
STAGES = ["plan", "visual", "voice", "video", "pack"]
MIB = 1024 * 1024
MAX_ZIP = 128 * MIB
MANUAL = "仍需人审商品外观、文案依据、音画同步、授权和交付范围。通过校验不代表已获交付许可。"


class Rejected(ValueError):
    pass


def check(ok, message):
    if not ok:
        raise Rejected(message)


def unique_keys(items):
    result = dict(items)
    check(len(result) == len(items), "报告存在重复字段。")
    return result


def finite(text):
    value = float(text)
    check(math.isfinite(value), "报告含无效数值。")
    return value


def load(path, limit):
    path = Path(path)
    check(path.is_file(), "请提供现有的本地报告和 ZIP 文件。")
    check(path.stat().st_size <= limit, "输入超过本工具的体积限制。")
    with path.open("rb") as f:
        data = f.read(limit + 1)
    check(0 < len(data) <= limit, "输入为空或超过体积限制。")
    return data


def probability(value):
    return type(value) in (int, float) and 0 <= value <= 1


def validate_decision(data, expected):
    check(isinstance(data, dict) and data.get("route") == "product"
          and data.get("action") == "produce" and data.get("reasons") == [],
          "判单结果未明确允许制作商品。")
    checks = data.get("checks")
    check(isinstance(checks, dict) and checks.get("unverified") == [], "判单存在未核实事项。")
    name = data.get("engine")
    check(isinstance(name, str) and name.strip(), "缺少判单引擎。")
    if expected == "mobius" or "mobius" in name.lower():
        check(expected != "qwen" and "mobius" in name.lower(), "判单引擎与订单不符。")
        check(checks.get("modelRoute") == "product" and probability(data.get("score"))
              and data["score"] >= 0.85, "MOBIUS 分类或置信度未通过。")
        for key in ("unsupported", "extra"):
            check(probability(checks.get(key)) and checks[key] < 0.5, "MOBIUS 提示内容或额外需求待复核。")
    else:
        check("qwen" in name.lower() and checks.get("unsupported") is False, "千问未通过文案核对。")


def validate_report(r):
    check(isinstance(r, dict) and r.get("status") == "done" and r.get("active") is None
          and not r.get("error"), "订单未成功完成。")
    steps = r.get("steps")
    check(isinstance(steps, list) and all(isinstance(s, dict) for s in steps)
          and [s.get("name") for s in steps] == STAGES, "五道工序缺失或顺序不符。")
    plan = r.get("plan")
    check(isinstance(plan, dict) and plan.get("status") == "待终审"
          and plan.get("warnings") == [] and r.get("warnings", []) == [], "仍有告警或未进入终审。")
    scope = plan.get("scope")
    check(isinstance(scope, dict) and scope.get("images") == 6 and scope.get("duration") == 15
          and scope.get("ratio") == "9:16" and scope.get("voice") == "普通话"
          and type(scope.get("revisions")) is int and scope["revisions"] == 1
          and scope.get("days") == 3 and plan.get("price") == 399, "报告不属于 399 元上新规格。")
    check(r.get("mode") in ("local", "hybrid"), "无法确认制作模式。")
    has_decision = "decisionEngine" in r or any(k in plan for k in ("decision", "revisedDecision", "localCopy"))
    if has_decision or r["mode"] == "hybrid":
        expected = r.get("decisionEngine")
        check(expected in ("qwen", "mobius"), "判单引擎缺失或未知。")
        validate_decision(plan.get("decision"), expected)
        if r["mode"] == "hybrid" or "localCopy" in plan or "revisedDecision" in plan:
            validate_decision(plan.get("revisedDecision"), expected)
    pack = r.get("pack")
    check(isinstance(pack, dict) and isinstance(pack.get("files"), dict)
          and set(pack["files"]) == FILES, "报告必须列出约定的 11 个交付文件。")
    for digest in [pack.get("sha256"), *pack["files"].values()]:
        check(isinstance(digest, str) and re.fullmatch("[a-f0-9]{64}", digest), "报告内的 SHA-256 格式不正确。")
    check(len({pack["files"][name] for name in PHOTOS}) == 6, "报告内有重复的商品图。")
    return "verified" if has_decision else "legacy_missing"


def check_contents(name, data, plan):
    if name in PHOTOS:
        check(data.startswith(b"\xff\xd8\xff") and data.endswith(b"\xff\xd9"), "商品图缺少 JPEG 文件标记。")
    elif name == "video.mp4":
        check(data[4:8] == b"ftyp", "视频缺少 MP4 文件标记。")
    elif name == "voice.wav":
        with wave.open(BytesIO(data)) as audio:
            check(audio.getframerate() == 48000 and audio.getnchannels() == 1 and audio.getsampwidth() == 2
                  and audio.getnframes() == 720000 and len(audio.readframes(720000)) == 1440000,
                  "配音与 15 秒、48 kHz 单声道 PCM 规格不符。")
    else:
        text = data.decode("utf-8-sig").replace("\r\n", "\n").strip()
        if name == "quote.txt":
            product = plan.get("product")
            check(isinstance(product, str) and product.strip() and text.splitlines()[:3] ==
                  [product + " · 商品上新报价草案", "", "整单 ¥399"], "报价与报告的商品或价格不符。")
            return
        captions = plan.get("captions")
        check(isinstance(captions, list) and len(captions) == 3
              and all(isinstance(x, str) and x.strip() for x in captions), "报告口播文本不完整。")
        if name == "copy.txt":
            lines = [plan.get("headline"), plan.get("copy"), "普通话口播"]
            check(all(isinstance(s, str) and s.strip() for s in lines), "报告未列出完整文案。")
            spoken = "\n".join(f"{i*5:02}–{i*5+5:02} 秒　{s}" for i, s in enumerate(captions))
            check(text == "\n\n".join(lines)+"\n"+spoken, "文案与报告不符。")
            return
        blocks = text.split("\n\n")
        check(len(blocks) == 3, "字幕必须有三段。")
        for index, block in enumerate(blocks):
            lines = block.splitlines()
            check(len(lines) == 3 and lines[0] == str(index + 1) and lines[2] == captions[index],
                  "字幕序号或台词与报告不符。")
            match = re.fullmatch(r"00:00:(\d{2}),(\d{3}) --> 00:00:(\d{2}),(\d{3})", lines[1])
            check(match, "字幕时间格式不符。")
            a, b, c, d = map(int, match.groups())
            check(index*5000 <= a*1000+b < c*1000+d <= (index+1)*5000, "字幕超出对应的五秒镜头。")


def validate_archive(payload, plan, files, result):
    # Current producer writes small, single-disk, comment-free ZIPs with 11 files.
    # Bound the directory before zipfile creates member objects. Never extract.
    check(payload.startswith(b"PK\x03\x04") and len(payload) >= 22, "文件缺少 ZIP 标记。")
    sig, disk, directory, count, total, size, offset, comment = struct.unpack("<4s4H2IH", payload[-22:])
    check(sig == b"PK\x05\x06" and disk == directory == comment == 0
          and count == total == len(FILES) and size <= 65536 and offset + size + 22 == len(payload),
          "交付包目录不完整、数量不符或包含额外数据。")
    with ZipFile(BytesIO(payload)) as archive:
        entries = archive.infolist()
        check(len(entries) == len(FILES) and {x.orig_filename for x in entries} == FILES,
              "ZIP 文件清单不符，含重复、遗漏或未授权路径。")
        check(sum(x.file_size for x in entries) <= MAX_ZIP, "解压后体积超过限制。")
        for item in entries:
            name = item.filename
            check(name == item.orig_filename and stat.S_IFMT(item.external_attr >> 16) in (0, stat.S_IFREG)
                  and not (item.external_attr & 0x10) and not (item.flag_bits & 1)
                  and item.compress_type in (ZIP_STORED, ZIP_DEFLATED), "不支持目录、链接、加密或特殊压缩条目。")
            limit = (96 if name == "video.mp4" else 8 if name in PHOTOS else 2)*MIB
            check(0 < item.file_size <= limit, "交付文件为空或体积异常。")
            with archive.open(item) as stream:
                data = stream.read(item.file_size)
            check(len(data) == item.file_size and sha256(data).hexdigest() == files[name], name+" 的 SHA-256 不符。")
            check_contents(name, data, plan)
            result["filesVerified"] += 1


def verify(report_path, zip_path):
    result = dict(ok=False, status="blocked", humanReviewRequired=True, filesVerified=0,
                  decision="unchecked", errors=[], notes=[MANUAL])
    try:
        raw = load(report_path, 4*MIB)
        result["reportSha256"] = sha256(raw).hexdigest()
        report = json.loads(raw.decode("utf-8-sig"), object_pairs_hook=unique_keys,
                            parse_constant=finite, parse_float=finite)
        result["decision"] = validate_report(report)
        if result["decision"] == "legacy_missing":
            result["notes"].append("旧版报告没有独立判单记录，需人工复核业务类型与承诺。")
        payload = load(zip_path, MAX_ZIP)
        result["zipSha256"] = sha256(payload).hexdigest()
        result["zipBytes"] = len(payload)
        pack = report["pack"]
        check(type(pack.get("bytes")) is int and pack["bytes"] == len(payload), "ZIP 字节数与报告不符。")
        check(result["zipSha256"] == pack["sha256"], "ZIP 的 SHA-256 与报告不符。")
        validate_archive(payload, report["plan"], pack["files"], result)
        result.update(ok=True, status="machine_pass")
        result["notes"].append("仅核对文件、文本与技术记录。未重新解码视频、核验报告来源或发送交付件。")
    except Rejected as exc:
        result["errors"].append(str(exc))
    except (OSError, ValueError, RecursionError, BadZipFile, RuntimeError,
            wave.Error, EOFError, struct.error, ZlibError, OverflowError):
        result["errors"].append("无法读取报告或交付文件，格式、编码或压缩数据异常。")
    return result


def main():
    parser = argparse.ArgumentParser(description="离线核对 399 元上新工单与交付包，仅使用 Python 标准库。")
    parser.add_argument("report", help="已保存的 report.json")
    parser.add_argument("archive", help="与报告同一批次的 delivery.zip")
    parser.add_argument("--json", action="store_true", help="输出机器可读的 JSON")
    args = parser.parse_args()
    result = verify(args.report, args.archive)
    if args.json:
        print(json.dumps(result, ensure_ascii=True))
    else:
        print("机器校验通过 · 待人工确认" if result["ok"] else "机器校验未通过 · 暂停交付")
        print(f"文件校验 {result['filesVerified']} / {len(FILES)}")
        for key in ("reportSha256", "zipSha256"):
            if key in result:
                print(key, result[key])
        for line in result["errors"]+result["notes"]:
            print(line)
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
