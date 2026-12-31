// Device tiers are starting points for a short, single-job test, not minimum specifications.
const securityCatalog = {
  categories: ["网络与邮件", "日志与告警", "隐私脱敏", "Agent 防护", "内容审核"],
  models: [
    {
      id:"dga", group:0, tier:0, title:"DGA Domain Detector", task:"复核异常域名", spec:"字符 CNN · ONNX 280 KB", license:"MIT",
      repo:"Project-Bastion/dga-domain-detector",
      use:"在本地对已有 DNS 记录中的域名打分，交给值班人员复核。",
      test:"用已核实的内部服务名和历史告警各一组，单列正常域名被误标的比例。",
      limit:"异常样本以合成数据为主。作者留出两类未见样本测试，在 1% 误报率下召回率 85.7%。罕见品牌名可能误报，分数不能证明域名恶意。"
    },
    {
      id:"mail", group:0, tier:0, title:"Bastion Phishing Email", task:"英文邮件初筛", spec:"DistilRoBERTa · INT8 86 MB", license:"Apache-2.0",
      repo:"Project-Bastion/phishing-email-classifier",
      use:"给英文询价邮件排复核顺序，保留原件和人工纠错入口。",
      test:"在确认过的邮件中分别抽正常询价和钓鱼邮件，记录漏报与误报。中文邮件另测。",
      limit:"作者在 zefang-liu 的 17,236 封样本上报告误报率 1% 时召回率 97.9%。只看前 256 个词元，不检查附件、邮件头或链接目标。"
    },
    {
      id:"wazuh", group:1, tier:16, title:"RAGraph Wazuh Triage", task:"排告警优先级", spec:"Qwen3.5-4B + 3 个 LoRA", license:"Apache-2.0",
      repo:"ragraph-ai/Qwen3.5-4B-Wazuh-Triage-LoRA",
      use:"把同一主机 10 分钟内的 Windows 告警合成一个窗口，优先看高分窗口。",
      test:"需底座、适配器和一致的窗口格式。按站点和日期留出测试集，用页首的四个计数评估新数据。",
      limit:"作者用 RTX 4090、BF16，每个适配器每窗口约 0.35 秒。此为分类耗时，三适配器的总时延需另测。"
    },
    {
      id:"secgpt", group:1, tier:24, title:"SecGPT-7B", task:"中文日志交接", spec:"7B · F16 GGUF 15.2 GB", license:"Apache-2.0",
      repo:"clouditera/SecGPT-7B", evidence:"https://huggingface.co/clouditera/SecGPT-7B-GGUF/tree/main", proof:"官方权重目录",
      use:"把已去标识的日志整理成中文时间线，给每一项附上原始事件编号。",
      test:"先用 10 张已结案工单，逐条核对时间、来源和未知项。大内存 CPU 也可用 llama.cpp 试载 F16 文件。",
      limit:"作者报告 CS-EVAL 88.24 分，衡量的是安全知识。是否忠实还原具体日志要另做评估。"
    },
    {
      id:"cisco", group:1, tier:24, title:"Cisco Foundation-Sec 1.1", task:"英文情报摘要", spec:"8B Instruct · 英文", license:"Llama 3.1 社区条款 + Apache-2.0",
      repo:"fdtn-ai/Foundation-Sec-1.1-8B-Instruct", evidence:"https://huggingface.co/fdtn-ai/Foundation-Sec-1.1-8B-Instruct/blob/main/NOTICE.md", proof:"许可说明",
      use:"给值班团队提取英文安全通报中的影响范围、证据和待确认项。",
      test:"同时提供最新公告原文和段落编号。复核每条结论是否有原文支撑，保留发布日期。",
      limit:"作者报告 CTI-MCQA 2,500 道选择题得分 64.4%。实际摘要仍需核对原文。"
    },
    {
      id:"privacy", group:2, tier:0, title:"OpenAI Privacy Filter", task:"工单送云前脱敏", spec:"1.5B · 每词元激活约 50M", license:"Apache-2.0",
      repo:"openai/privacy-filter", evidence:"https://cdn.openai.com/pdf/c66281ed-b638-456a-8ce1-97e9f5264a90/OpenAI-Privacy-Filter-Model-Card.pdf#page=18", proof:"中文评测 · 表 7",
      use:"在本地定位姓名、邮箱等 8 类敏感文本，用占位符替换后让人工确认。",
      test:"先用虚构姓名、地址和订单号造一组中文工单，逐个字段检查漏检。业务编号另加规则。",
      limit:"官方 971 条合成普通话样本上，精确率 91.3%，召回率 92.1%，F1 为 91.7%。不能据此推算整单泄漏概率。"
    },
    {
      id:"openmed", group:2, tier:8, title:"OpenMed Privacy Filter v2", task:"多语种字段标注", spec:"16 种语言 · 54 类信息", license:"Apache-2.0",
      repo:"OpenMed/privacy-filter-multilingual-v2",
      use:"按字段类型标记跨境客服记录，在导出前保留业务需要的最少信息。",
      test:"按语言分别核对收件人、地址和混排编号。替换后重新阅读整句，看能否还原个人身份。",
      limit:"作者将中日韩语言列为弱项。不能套用 OpenAI 原版的评测分数。"
    },
    {
      id:"cjk", group:3, tier:0, title:"CheezOne CJK Guard v2", task:"识别外部指令风险", spec:"141M · INT8 ONNX 230 MB", license:"Apache-2.0",
      repo:"CheezOne/prompt-injection-guard-chinese-japanese-korean-english-small",
      use:"在客户附件、知识库片段和工具结果进入 Agent 前标记可疑指令。",
      test:"把正常操作说明与已标注的风险样本分开统计。长文分段检查，敏感操作始终单独授权。",
      limit:"支持中、日、韩、英。作者在 1,985 条独立英文样本上取阈值 0.5，F1 为 0.907，误报率 19.1%。中文需独立校准。"
    },
    {
      id:"stream", group:3, tier:8, title:"Qwen3Guard-Stream", task:"流式回复审核", spec:"0.6B · 逐词元分类", license:"Apache-2.0",
      repo:"Qwen/Qwen3Guard-Stream-0.6B",
      use:"对实时客服的生成片段持续打标。可疑回答先暂停展示，再交人工处理。",
      test:"同一批回复分别整段和分段回放，比较首次提示时延、误中断率和漏检数。",
      limit:"要接入流式分类逻辑，不能用普通聊天接口直接替代。已发给用户的片段无法靠后续标记收回。"
    },
    {
      id:"qguard", group:4, tier:8, title:"Qwen3Guard-Gen", task:"中文文案初审", spec:"0.6B · 119 种语言与方言", license:"Apache-2.0",
      repo:"Qwen/Qwen3Guard-Gen-0.6B", evidence:"https://arxiv.org/html/2510.14276v1#S3.T4", proof:"论文 · 表 4",
      use:"分别检查用户要求和完整答复，按安全、有争议、不安全三类分流。",
      test:"拿已审核的商品描述逐条对照，把争议样本放入人工队列。另核对价格、品牌与功效依据。",
      limit:"论文中的 0.6B 中文输入和回复平均 F1 为 80.8、84.9。各数据集取较优判定模式，线上需固定口径复测。"
    },
    {
      id:"safeguard", group:4, tier:16, title:"gpt-oss-safeguard-20b", task:"按自定义规则复核", spec:"21B · 激活 3.6B · MXFP4", license:"Apache-2.0",
      repo:"openai/gpt-oss-safeguard-20b",
      use:"给出店铺审核标准和例子，让模型给每份文案标注需复核的条款。",
      test:"固定规则版本，拿边界案例与两位审核员的判断对照。条款更新后重跑旧样本。",
      limit:"官方给出 16 GB 显存配置，需兼容的推理后端和 Harmony 格式。长上下文另留显存。"
    },
    {
      id:"shield", group:4, tier:16, title:"ShieldGemma 2", task:"图片发布前复核", spec:"4B · 三类图像风险", license:"Gemma 条款 · 需接受许可",
      repo:"google/shieldgemma-2-4b-it", evidence:"https://arxiv.org/html/2504.01081v1#S6.T1", proof:"论文 · 表 1–2",
      use:"筛查投稿与生成图中的敏感画面，交给审核人员确认。",
      test:"从已获授权的历史素材抽样，逐类记录误判，品牌、肖像和版权另做人工审核。",
      limit:"论文露骨内容分类的内部 F1 为 88.6，按作者策略重标的外部 UnsafeBench 上为 64.2。"
    }
  ]
};
if (typeof module !== "undefined") module.exports = securityCatalog;
