// Snapshot of the desktop catalogue. Keep recommendations separate from observed timings.
const luGuide = (() => {
  const source = "https://github.com/PurpleDoubleD/locally-uncensored/blob/v3.1.9/";
  const bundles = source + "src/api/model-bundles.ts";
  const devices = [
    {
      label: "纯 CPU", title: "双路 E5 · 先拆一笔订单",
      plan: "先用 3B 量化模型跑短对话，再用 Hermes 3 8B 做对照。上下文从 2K 起，比较 10 单里有几单完整提取了预算、期限和交付物。",
      check: "记录每单耗时与字段全对率。128 GB 系统内存能多装权重，生成速度还要在本机测。"
    },
    {
      label: "8 GB", title: "Qwen3-VL 8B · 给实拍图做质检",
      plan: "试用 Abliterated 量化版。给一张收音机正面照，让模型数旋钮、抄面板文字、标出被挡住的部分。",
      check: "拿原图逐项核对。先载入视觉组件再看显存，遇到模糊参数应答「看不清」。"
    },
    {
      label: "12 GB", title: "Qwen-Image 2.1 · 换背景测试",
      plan: "用原版 INT8 先跑一张 768 × 768 图，再拿自有照片做编辑。只改桌面材质，核对旋钮数量、商标拼写和投影方向。",
      check: "限非商用研究与评估。生图与改图分开计时，先关闭常驻对话模型释放显存。"
    },
    {
      label: "16 GB", title: "LTX 2.5 Small · 试一个带声音的镜头",
      plan: "在 Create 里选 GGUF Q4 版，确认 ComfyUI-GGUF 节点可用。做一个收音机开机的短镜头，只要求旋钮转动、指示灯亮起。",
      check: "逐帧检查外壳是否变形、开关声是否对齐。记录可用秒数和重试次数，估算每秒可用素材的成本。"
    },
    {
      label: "24 GB", title: "LTX 2.5 INT8 · 对比精修成本",
      plan: "选同一张自有首帧，用相同提示词、分辨率和时长，分别跑 Q4 与 INT8。每版各做 3 次，比较旋钮边缘、刻度和音画同步。",
      check: "用总机时除以验收通过的秒数，两版都失败时先改分镜。模型、素材和声音的授权另查。"
    }
  ];
  const groups = [
    {
      title: "文本与看图", unit: "下载量",
      rows: [
        ["约 5 GB / 款", "Hermes 3 Llama 3.1 8B、Llama 3.1 8B Abliterated", "前者试工具参数提取，后者做短对话对照。先检查 JSON，不自动执行工具。"],
        ["约 5 / 7.4 GB", "Qwen3-VL 8B Abliterated、Gemma 4 12B Heretic", "比对商品照片与描述。8 GB 卡可试后者的 IQ4_XS，视觉组件另占显存。"],
        ["约 10 / 11 GB", "GLM 4.7 Flash Heretic、Qwen 3.8 27B Uncensored", "两者均指 IQ2_M，可在 12 GB 卡上试短上下文。后者常规包约 18 GB，单看下载量无法判断能开多长上下文。"],
        ["约 24 GB", "Qwen 3.6 35B MoE Abliterated", "可试读界面截图、生成修改清单。每次激活约 3B 参数，其他权重仍需存放。"],
        ["按量化选择", "Qwen4-35B-A3B 原版 / Uncensored", "LU 另收录 bartowski 单文件 GGUF，读图还需视觉投影文件。与 Unsloth 分包、NVFP4 加速测试分别比较。"]
      ],
      note: "Abliterated、Heretic、Uncensored 描述社区改动或命名。把原版与社区版放在同一批订单上比正确率。",
      links: [[source + "src/api/qwen4-catalog.ts#L1-L23", "Qwen4 文件来源"], ["local-model-plan.html#qwen4-ud", "按内存选 Qwen4"]]
    },
    {
      title: "生图与改图", unit: "显存",
      rows: [
        ["6–8 GB", "Juggernaut XL V9、DreamShaper XL Turbo V2", "用同一构图分别出写实商品场景和风格化封面，先选画风。"],
        ["8–10 GB", "FLUX.1 schnell / dev、FLUX.2 Klein Base 4B", "用 schnell 试排版。此档跑 FLUX.1 FP8 需卸载，dev 许可另查。LU 的 Klein 包使用 Base 权重。"],
        ["10–16 GB", "Z-Image Turbo", "试海报构图。作者在 3060 12 GB 上测到冷加载 65–76 秒，另一次长达 19 分钟，均未计采样。"],
        ["12 GB 有记录", "Qwen-Image 2.1、No Filter、Noct Q", "需 ComfyUI ≥ 0.37.0。原版可生图和改图。No Filter 只换文字编码器，Noct Q 改了图像模型权重。下方实测仅对应原版 INT8。"],
        ["24 GB", "ERNIE-Image Turbo", "用 8 步生成海报草图，逐字检查价格、型号和单位。"]
      ],
      note: "Qwen-Image 2.1 系列按研究许可处理。未另获商用授权时，三种版本都只用于非商用研究与评估。",
      links: [[bundles + "#L437-L537", "三版差异"], ["https://huggingface.co/Qwen/Qwen-Image-2.1/blob/main/LICENSE", "原版许可"], ["https://huggingface.co/Noctaluna/Noct-Q-Uncensored-Qwen-Image-2.1/blob/main/NOTICE", "Noct Q 声明"]]
    },
    {
      title: "文生视频与图生视频", unit: "显存",
      rows: [
        ["6–8 GB", "AnimateDiff Lightning、FramePack F1", "前者搭配 SD 1.5 底模做 4 步动画，后者把静物照做成短镜头。"],
        ["8–10 GB", "Wan 2.1 1.3B", "用文字测试单一运镜，先看方向和节奏。"],
        ["12 GB 起", "Wan 2.2 TI2V 5B", "同一模型试文生和图生，检查首帧商品能否保持到末帧。"],
        ["12 GB 起", "Wan 2.1 14B FP8、HunyuanVideo 1.5 FP8", "对照文生视频的连续性。低端档可能要卸载到内存，先测首段等待时间。"],
        ["16 GB 起", "LTX Video 2.3 22B FP8、LTX 2.5 Small Q4", "用 2.3 对照画面，此档需卸载。2.5 可带声音，需 ComfyUI ≥ 0.32.0，Q4 另需 ComfyUI-GGUF。2.5 INT8 建议 24 GB 起。"]
      ],
      note: "固定时长、帧率和分辨率再比。总耗时要计入失败重跑，只有通过验收的片段计入可用秒数。",
      links: [[bundles + "#L1317-L1548", "视频配置与依赖"]]
    },
    {
      title: "配乐与口播", unit: "显存",
      rows: [
        ["6–8 GB", "ACE Step 1.5 Turbo", "试做一段原创片头配乐，检查结尾能否自然收住。商用前核对所用权重和素材许可。"],
        ["10–12 GB", "Wan 2.2 S2V Q4", "此档需卸载。输入已授权肖像和录音生成对口型视频，人声需提前准备。"],
        ["16 GB 建议", "Wan 2.2 S2V FP8", "用同一段录音对照 Q4 的唇形和边缘。低于 16 GB 可能因卸载而变慢。"]
      ],
      note: "用自己录的一句含数字和停顿的口播，检查嘴型、静音处和首尾音画偏差。",
      links: [[bundles + "#L1856-L1984", "音频与口播配置"]]
    }
  ];
  const result = "RTX 3060 12 GB · Qwen-Image 2.1 原版 INT8 · ComfyUI 0.38.0。768 × 768 生图 25 步共 74 秒，含冷加载 46 秒。另一次热启动 1024 × 1024 用了 85 秒。峰值约 11.5 GB，编码器与主模型分时加载。";
  const links = [[bundles + "#L437-L456", "作者实测记录"], [source + "README.md#models-that-run-well", "项目推荐表"], [source + "src/lib/vram-fit.ts#L1-L35", "显存估算方法"], ["local-model-plan.html?compare=reason#community-matrix", "原版与社区版对照"]];
  const notice = "文本标下载量，图像、视频和音频标项目建议显存。低显存时，部分权重要转到系统内存，速度可能明显下降。";
  const order = {
    prompt: "只提取客户原话里的信息，返回单个 JSON 对象，不调用工具。预算用数字 budget_cny，期限用原话 deadline，交付物用 item，数量用数字 count，待确认问题用数组 questions。未知字段用 null，不推算具体日期。客户原话「399 元，周五前交 3 张收音机主图」。",
    expected: { budget_cny: 399, deadline: "周五前", item: "收音机主图", count: 3, questions: ["图片尺寸？", "素材有商用授权吗？", "具体是哪天几点截止？"] },
    review: "验收示例，问题的措辞可以不同。预算、数量、期限和交付物要全部正确。缺少尺寸、授权或确切截止时间时转人工追问，先不对外报价。",
    api: "可选接法，本站未连接你的设备。在 LU 设置里开启 Local API，只监听本机。同机原生 n8n 用 HTTP Request 节点，凭据选 Bearer Auth，填入 LU 令牌。默认地址为 http://127.0.0.1:8129/v1，以设置页为准。先 GET /models 取已加载的模型 ID，替换下方 model，再 POST /chat/completions，正文选 JSON。解析 choices[0].message.content 并按上面的规则验收。容器里的 127.0.0.1 指向容器自身。",
    links: [[source + "src/lib/local-api.ts#L58-L82", "LU 本机接口"], ["https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/", "n8n 节点文档"], ["studio-lab.html", "商品上新实战"]]
  };
  order.body = { model: "替换为已加载的模型 ID", stream: false, messages: [{ role: "user", content: order.prompt }] };
  return { devices, groups, result, links, notice, order };
})();
if (typeof module !== "undefined") module.exports = luGuide;
else globalThis.luGuide = luGuide;
