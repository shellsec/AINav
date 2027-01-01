"""Run two isolated, offline CPU checks on built-in fictional support records."""
import argparse
import csv
from datetime import datetime
import hashlib
import json
from pathlib import Path
import time

MODELS = {
    'mail': ('Project-Bastion/phishing-email-classifier', 'model_quantized.onnx'),
    'pii': ('openai/privacy-filter', 'model_q4.onnx'),
}
# The reference is a business decision, NOT a phishing ground truth.
MESSAGES = [
    ('Clay samples', 'Do you have the blue cup available for a photo shoot?', False),
    ('Concern about invoice', 'A customer reported suspected impersonation in an invoice thread.', True),
    ('Return request', 'One cup arrived with a broken handle. Can we get a replacement?', False),
    ('Brand report', 'The caller said a fake store was using our trade name.', True),
    ('Order recap', 'We counted twenty mugs at the studio yesterday.', False),
    ('Service complaint', 'Our buyer reported an unexpected change to the beneficiary on a receipt.', True),
    ('New colour', 'Will there be a smaller mug in the spring collection?', False),
    ('Refund ticket', 'The support team recorded a fraud complaint about a refund.', True),
    ('Printing costs', 'What is the minimum quantity for custom packaging?', False),
    ('Safety concern', 'A buyer thinks a message signed by the shop was forged.', True),
    ('Invoice copy', 'Could you send a second copy of our April invoice?', False),
    ('Meeting', 'Monday afternoon works for the catalogue review.', False),
    ('Ticket follow up', 'The shop owner confirmed a report of a counterfeit support account.', True),
    ('Safety training', 'The staff fraud prevention workshop starts next week.', False),
    ('Stock check', 'Are the orange gift boxes still in stock?', False),
    ('Buyer concern', 'The customer reported a suspicious message about their shipment.', True),
    ('Callback', 'The parcel arrived. Thank you for checking.', False),
    ('Workshop', 'Will the ceramics course include a glazing demo?', False),
    ('Ticket handover', 'A buyer reported an unknown sender posing as our supplier.', True),
    ('Packaging', 'Can we use recycled cartons for the next shipment?', False),
]
RULES = ('impersonation', 'fake', 'fraud', 'suspicious', 'counterfeit', 'forged', 'posing as')
# Structured fields are public-safe enum values. Only fictional free text goes to NER.
RECORDS = [
    ('账号复核', '运维', '存档回执', 'E01', 'Reviewer Mina Alder sent the receipt from mina@example.org.', ['Mina Alder', 'mina@example.org']),
    ('变更记录', '研发', '审批流水', '', 'For the pending approval, contact Drew Cove at 202-555-0125.', ['Drew Cove', '202-555-0125']),
    ('日志留存', '运维', '留存记录', 'E03', '交接人林小溪已提交留存记录，邮箱 creek@example.com。', ['林小溪', 'creek@example.com']),
    ('备份归档', '运维', '备份回执', 'E04', 'Receipt filed by Kai Harbor. Phone: +1 202-555-0137.', ['Kai Harbor', '+1 202-555-0137']),
    ('权限审批', '业务', '审批单', '', '负责人程雨舟尚未补交材料，请联系 boat@example.net。', ['程雨舟', 'boat@example.net']),
    ('资料清理', '客服', '清理记录', 'E06', 'Contact: Rue Alder, rue@example.com, 202-555-0184.', ['Rue Alder', 'rue@example.com', '202-555-0184']),
    ('培训记录', '业务', '签到回执', '', '培训签到表由叶小舟整理，回拨电话 202-555-0107。', ['叶小舟', '202-555-0107']),
    ('归档检查', '审计', '归档清单', 'E08', 'Morgan Clearwater filed the index. Contact index@example.org for changes.', ['Morgan Clearwater', 'index@example.org']),
    ('交接确认', '客服', '交接单', '', '交接备注已登记，等待补件。', []),
    ('审批归档', '审计', '归档回执', 'E10', 'The review receipt was filed with the control owner.', []),
]


def save(path, headers, rows):
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow(headers)
        writer.writerows(rows)


def mail(out, encoded, scores, _):
    rows, tp, tn, fp, fn, added, misses, noise = [], 0, 0, 0, 0, 0, 0, 0
    for i, ((subject, body, wanted), logits) in enumerate(zip(MESSAGES, scores), 1):
        margin = float(logits[1] - logits[0])
        flag = margin > 0
        rules = [word for word in RULES if word in (subject + ' ' + body).lower()]
        priority = flag or bool(rules)
        tp += int(flag and wanted)
        tn += int(not flag and not wanted)
        fp += int(flag and not wanted)
        fn += int(not flag and wanted)
        added += int(priority and wanted and not flag)
        misses += int(not priority and wanted)
        noise += int(priority and not wanted)
        rows.append([f'M{i:02}', subject, body, int(wanted), round(margin, 5), int(flag),
                     ' / '.join(rules), '优先复核' if priority else '常规复核'])
    save(out/'review.csv', ['编号','模拟主题','模拟正文','业务需优先','模型分差','模型标记','附加规则命中','综合队列'], rows)
    note = ('20 条虚构英文客服工单，含 8 条风险转述。业务参考标签只参与计分。模型读取主题、换行和正文，'
            '最多 256 个 token。模型分差为两类原始分数之差，大于零标记。业务标签与模型的钓鱼分类任务不同。'
            '附加规则为模拟提醒词，命中任一或模型标记即优先复核。规则与样本同时设计，未做独立验证。'
            '每条都需人工检查，禁止据此删信或自动放行。')
    return dict(total=len(encoded), tp=tp, tn=tn, fp=fp, fn=fn,
                added=added, combinedMiss=misses, combinedFalse=noise), note


def decode(logits, labels, np):
    """BIOES Viterbi, valid paths only. The model's default transition biases are zero."""
    def follow(a, b):
        if a[0] in 'BI':
            return b[0] in 'IE' and a[2:] == b[2:]
        return b[0] in 'OBS'
    transition = np.array([[0.0 if follow(a,b) else -np.inf for b in labels] for a in labels])
    state = logits[0] + transition[0]
    history = []
    for step in logits[1:]:
        paths = state[:, None] + transition
        history.append(paths.argmax(axis=0))
        state = paths.max(axis=0) + step
    path = [int((state + transition[:,0]).argmax())]
    for prev in reversed(history):
        path.append(int(prev[path[-1]]))
    return list(reversed(path))


def pii(out, encoded, scores, labels):
    import numpy as np
    ledger, internal = [], []
    total = covered = over = pending = 0
    for i, (record, enc, logits) in enumerate(zip(RECORDS, encoded, scores), 1):
        item, dept, needed, receipt, text, gold = record
        masked = set()
        assert len(logits) == len(enc.offsets)
        for label, (left, right) in zip(decode(logits, labels, np), enc.offsets):
            if label:
                masked.update(range(left,right))
        expected = [set(range(text.index(s), text.index(s)+len(s))) for s in gold]
        extra = sum(1 for k in masked - set().union(*expected) if not text[k].isspace())
        hits = sum(s.issubset(masked) for s in expected)
        total += len(expected)
        covered += hits
        over += extra
        pending += int(not receipt)
        preview = ''.join('█' if j in masked else c for j,c in enumerate(text))
        internal.append([f'R{i:02}', text, ' / '.join(gold), preview, hits, len(expected), extra])
        ledger.append([f'R{i:02}', item, dept, needed, receipt or '待补', '待复核' if receipt else '待补件'])
    save(out/'ledger.csv', ['编号','事项','责任组','需提交材料','回执编号','资料状态'], ledger)
    save(out/'synthetic-audit.csv', ['编号','虚构原文','标注片段','模型遮盖草稿','完整覆盖数','标注数','多遮非空字符'], internal)
    note = ('10 条模拟授权评估后的资料交接记录。ledger.csv 仅导出预先定义的结构化字段，舍弃全部自由文本。'
            '有回执即待复核，缺回执即待补件。回执只表示收到材料，不判定问题是否解决。'
            '另存的演示审计表只供本站解释模型表现，不随交付包分发。按合法 BIOES 路径解码，'
            '标注片段每个字符都被遮盖才计命中，额外遮盖不含空白。真实报告需逐行复核，核对授权、接收者和留存期限。')
    return dict(total=total, covered=covered, extraChars=over, records=len(ledger), pending=pending), note


def main():
    p = argparse.ArgumentParser()
    p.add_argument('job', choices=MODELS)
    p.add_argument('--model', type=Path, required=True)
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--threads', type=int, default=8)
    args = p.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    if any(args.out.iterdir()):
        p.error('Use an empty output directory.')
    started = datetime.now().astimezone().isoformat(timespec='milliseconds')
    begin = time.perf_counter()
    stages = {}
    import numpy as np
    import onnxruntime as ort
    import tokenizers
    t = time.perf_counter()
    stages['imports'] = t - begin
    repo, filename = MODELS[args.job]
    model = args.model / 'onnx' / filename
    labels = json.loads((args.model/'config.json').read_text(encoding='utf8'))['id2label']
    labels = [labels[str(i)] for i in range(len(labels))]
    tok = tokenizers.Tokenizer.from_file(str(args.model/'tokenizer.json'))
    tok.no_padding()
    tok.enable_truncation(max_length=256)
    options = ort.SessionOptions()
    options.intra_op_num_threads = args.threads
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model), options, providers=['CPUExecutionProvider'])
    assert session.get_providers() == ['CPUExecutionProvider']
    stages['load'] = time.perf_counter()-t
    t = time.perf_counter()
    texts = [s+'\n'+b for s,b,_ in MESSAGES] if args.job == 'mail' else [r[4] for r in RECORDS]
    encoded = tok.encode_batch(texts)
    feeds = []
    for e in encoded:
        values = dict(input_ids=e.ids, attention_mask=e.attention_mask, token_type_ids=e.type_ids,
                      position_ids=list(range(len(e.ids))))
        feeds.append({i.name:np.asarray([values[i.name]], dtype=np.int64) for i in session.get_inputs()})
    stages['prepare'] = time.perf_counter()-t
    t = time.perf_counter()
    scores = [session.run(None, feed)[0][0] for feed in feeds]
    assert all(np.isfinite(s).all() and s.shape[-1] == len(labels) for s in scores)
    stages['infer'] = time.perf_counter()-t
    t = time.perf_counter()
    summary, note = (mail if args.job == 'mail' else pii)(args.out, encoded, scores, labels)
    (args.out/'README.md').write_text('# '+repo+'\n\n'+note+'\n', encoding='utf8')
    hashes = {}
    weights = [model]
    if args.job == 'pii':
        weights.append(model.with_name(model.name+'_data'))
    for path in weights:
        h = hashlib.sha256()
        with path.open('rb') as stream:
            for block in iter(lambda:stream.read(2**20), b''):
                h.update(block)
        hashes[path.name] = h.hexdigest()
    stages['score_export'] = time.perf_counter()-t
    result = dict(started=started, finished=datetime.now().astimezone().isoformat(timespec='milliseconds'),
                  seconds=round(time.perf_counter()-begin,6), stages={k: round(v,6) for k,v in stages.items()},
                  model=repo, hashes=hashes, threads=args.threads, provider=session.get_providers()[0],
                  numpy=np.__version__, tokenizers=tokenizers.__version__, onnxruntime=ort.__version__, **summary)
    (args.out/'run.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
    print(summary)


if __name__ == '__main__':
    main()
