// Device tiers describe suggested pilot setups. Download sizes are not VRAM requirements.
const specialistCatalog = {
  categories: ["文档识别", "检索与重排", "语音与翻译", "图像与三维", "时序预测"],
  models: [
    {
      id:"paddle", group:0, tier:8, title:"PaddleOCR-VL 1.8", task:"把扫描报价单转为表格", spec:"0.9B 识别器 + 版面模型", license:"Apache-2.0",
      repo:"PaddlePaddle/PaddleOCR-VL-1.8",
      use:"先用 PP-DocLayoutV4 找版面，再识别文字与表格。保留页码，导出带来源的报价明细。",
      test:"用手机拍 10 页弯曲或倾斜的报价单。把型号、单位和小数点逐格对照，再核总金额。",
      limit:"作者报告 OmniDocBench v1.6 总分 97.44，A100 上每秒 4.34 页。文档总分无法代替金额字段正确率。"
    },
    {
      id:"deepocr", group:0, tier:16, title:"DeepSeek-OCR 2", task:"还原多栏说明书", spec:"1024 全图 + 768 局部切片", license:"Apache-2.0",
      repo:"deepseek-ai/DeepSeek-OCR-2",
      use:"将带脚注和双栏排版的说明书整理成 Markdown，保留每页原图用于追溯。",
      test:"抽 5 页混合图文，按阅读顺序逐段编号，检查跨栏跳读、脚注遗漏和单位混淆。",
      limit:"官方示例按版面用 0–6 个局部切片。长文逐页测显存，先审查仓库自定义代码。"
    },
    {
      id:"emb", group:1, tier:0, title:"Qwen3-Embedding 0.6B", task:"在说明书里找依据", spec:"0.6B · 最高 1024 维", license:"Apache-2.0",
      repo:"Qwen/Qwen3-Embedding-0.6B",
      use:"给每段说明书和常见问题建立向量索引。保留型号、版本和页码，返回相关段落。",
      test:"准备 20 个有标准出处的问题，统计正确页进入前 5 条的次数。新旧版文档分开统计。",
      limit:"只返回表示向量。更改权重、向量维数或分段策略后，重建相应索引再比较。"
    },
    {
      id:"rank", group:1, tier:0, title:"Qwen3-Reranker 0.6B", task:"让准确条款排在前面", spec:"0.6B · 问句与段落配对", license:"Apache-2.0",
      repo:"Qwen/Qwen3-Reranker-0.6B",
      use:"让初检先找 20 个候选段落，再把与问题最相关的 3 条送进客服草稿。",
      test:"比较重排前后的首条命中数和每次回答多等的时间，保留问题清单。",
      limit:"如果初检漏掉正确段落，重排也找不回来。先查候选，再调整排序。"
    },
    {
      id:"vemb", group:1, tier:8, title:"Qwen3-VL-Embedding 2B", task:"凭照片找相似商品", spec:"2B · 64–2048 维", license:"Apache-2.0",
      repo:"Qwen/Qwen3-VL-Embedding-2B",
      use:"把实拍图和商品文案放进同一检索库，按照片找库存款式，按文字找拍摄素材。",
      test:"每款留一张未入库的角度图，统计前 5 名中同款的命中率，单列同色不同款。",
      limit:"相似度只能给候选。条码、型号和库存量仍需和商品系统核对。"
    },
    {
      id:"vrank", group:1, tier:8, title:"Qwen3-VL-Reranker 2B", task:"给图文候选重排", spec:"2B · 多模态相关性评分", license:"Apache-2.0",
      repo:"Qwen/Qwen3-VL-Reranker-2B",
      use:"按参考图、材质和描述给检索结果重新排序，给采购员看前 3 个候选。",
      test:"加入外观相似但按钮位置不同的商品，检查排序和图片分辨率对延迟的影响。",
      limit:"按候选逐对打分。控制候选数，避免把整库图片一次送入重排。"
    },
    {
      id:"asr", group:2, tier:8, title:"Qwen3-ASR 0.6B", task:"把客户录音转为逐字稿", spec:"30 种语言 + 22 种中文方言", license:"Apache-2.0",
      repo:"Qwen/Qwen3-ASR-0.6B",
      use:"将授权录音转成可搜索的文字，再提取交期、价格、修改次数和待确认项。",
      test:"抽一段含品牌、同音人名和金额的录音，对照人工稿。金额和期限单独计错。",
      limit:"识别语言不等于区分说话人。多人同时说话的片段要回听。"
    },
    {
      id:"align", group:2, tier:8, title:"Qwen3 ForcedAligner", task:"给已校对文稿打时间戳", spec:"0.6B · 11 种语言", license:"Apache-2.0",
      repo:"Qwen/Qwen3-ForcedAligner-0.6B",
      use:"将录音和校对过的逐字稿对齐，再按停顿分段生成 SRT 字幕。",
      test:"取开头、中间和结尾各 3 句，量字幕与人声起点差多少毫秒。",
      limit:"单段最长约 5 分钟，长录音需切分并加回时间偏移。文稿要与录音一致。"
    },
    {
      id:"translate", group:2, tier:0, title:"腾讯 Hy-MT3 1.8B", task:"小语种商品页与客服翻译", spec:"1.8B GGUF · 102 种语言", license:"Apache-2.0",
      repo:"tencent/Hy-MT3-1.8B-GGUF",
      use:"在本机按术语表处理标题、规格和字幕，生成原文与译文对照稿。",
      test:"固定品牌词和机型，逐段检查占位符、计量单位和小数点。请目标语言读者审校。",
      limit:"使用支持该模型的 GGUF 引擎。语言覆盖范围不能替代对目标语言的质量验证。"
    },
    {
      id:"mask", group:3, tier:8, title:"BiRefNet Lite", task:"批量抠出商品主体", spec:"轻量前景分割 · 示例 1024²", license:"MIT",
      repo:"ZhengPeng7/BiRefNet_lite",
      use:"从自有实拍生成前景蒙版，与原图合成带透明通道的 PNG。",
      test:"分别垫黑、白和高饱和背景，看提手空隙、网孔、玻璃和毛边，记录需手修的张数。",
      limit:"半透明反光区域容易丢失。蒙版只决定保留区域，接触阴影另做。"
    },
    {
      id:"depth", group:3, tier:0, title:"Depth Anything V2 Small", task:"生成前后景深度图", spec:"24.8M · 单图相对深度", license:"Apache-2.0 · Small",
      repo:"depth-anything/Depth-Anything-V2-Small-hf", evidence:"https://github.com/DepthAnything/Depth-Anything-V2", proof:"各版本说明",
      use:"从单张商品照导出相对深度图，为后期分层虚化和遮挡关系提供参考。",
      test:"检查桌面、产品与墙面的前后关系，特别看透明外壳和反光边缘。",
      limit:"相对深度没有真实尺寸，不能拿来下料。大版本许可另查。"
    },
    {
      id:"trellis", group:3, tier:24, title:"TRELLIS.2 4B", task:"单图转三维概念稿", spec:"4B · Linux + NVIDIA 24 GB 起", license:"MIT · 另核对依赖",
      repo:"microsoft/TRELLIS.2-4B", evidence:"https://github.com/microsoft/TRELLIS.2", proof:"官方环境要求",
      use:"拿自有产品照片做三维草稿，导入 Blender，按实测尺寸修比例、背面和材质。",
      test:"导出 GLB，检查六面轮廓、穿插、贴图接缝和实际文件大小，再试手机预览。",
      limit:"官方仅在 Linux 验证，要求至少 24 GB NVIDIA 显存。看不到的背面会被推测，工程图需人工重建。"
    },
    {
      id:"chronos", group:4, tier:0, title:"Amazon Chronos-3 Small", task:"给门店做周备货建议", spec:"156M · 权重约 311 MB", license:"Apache-2.0",
      repo:"amazon/chronos-3-small",
      use:"用每日 SKU 销量和已知活动安排，给出下周的销量区间和中位数。",
      test:"逐周向前回测，和上周同日的简单预测比较。分别统计缺货、异常促销和正常周。",
      limit:"官方推荐多核 CPU 或 GPU，少核可看 Tiny。成交量受库存约束，缺货日不能直接当需求低。"
    },
    {
      id:"timesfm", group:4, tier:0, title:"Google TimesFM 2.5", task:"估算客服排班量", spec:"200M · 时间序列预测", license:"Apache-2.0",
      repo:"google/timesfm-2.5-200m-pytorch",
      use:"以每小时进线数为序列，估算下一工作日的咨询量，标记高峰时段。",
      test:"留出最近几周，只用当时已知数据回测。既比较总量误差，也看漏掉几个高峰。",
      limit:"预测的是进线量。要换算排班人数，还需要平均处理时长和服务目标。"
    }
  ]
};
if (typeof module !== "undefined") module.exports = specialistCatalog;
