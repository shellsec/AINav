// Shared by the static guide (including file://) and the homepage builder. Dates are UTC.
const localCatalog = {
  "checked": "2026-12-31",
  "categories": {
    "inference": "模型推理",
    "server": "服务部署",
    "agent": "编程与助手",
    "knowledge": "知识库",
    "docs": "文档处理",
    "voice": "语音转写",
    "media": "图像与视频"
  },
  "platforms": {
    "win": "Windows",
    "mac": "macOS",
    "linux": "Linux",
    "docker": "Docker"
  },
  "stacks": [
    {
      "id": "chat",
      "name": "内网聊天",
      "ids": [
        "ollama",
        "open-webui"
      ],
      "note": "先用 Ollama 跑通本地对话，再把 Open WebUI 连到它。若界面在容器里，请填写容器可访问的服务地址。"
    },
    {
      "id": "scan",
      "name": "扫描件检索",
      "ids": [
        "mineru",
        "sag-wiki"
      ],
      "note": "用 MinerU 把扫描件导出为 Markdown，再用 SAG Wiki 索引导出目录。抽查表格中的数字能否搜到，并对照原件。"
    },
    {
      "id": "team",
      "name": "团队知识库",
      "ids": [
        "ollama",
        "weknora"
      ],
      "note": "在 Ollama 分别准备对话与嵌入模型，接入 WeKnora。让两个权限不同的测试账号提问，核对引用来源和可见范围。"
    },
    {
      "id": "code",
      "name": "本地编程",
      "ids": [
        "ollama",
        "opencode"
      ],
      "note": "先在 Ollama 确认模型支持工具调用，再让 OpenCode 使用该模型。用示例项目检查代码差异和命令审批。"
    },
    {
      "id": "parallel",
      "name": "多助手协作",
      "ids": [
        "ollama",
        "opencode",
        "orca"
      ],
      "note": "先让 OpenCode 连接 Ollama 并通过一次本地工具调用，再在 Orca 打开两个独立工作区。到「Orca 多 Agent 工作台」导出巷口果铺任务书，一路改计价，一路改界面，合并到验收分支后测试取号和核销。"
    },
    {
      "id": "routing",
      "name": "多模型分流",
      "ids": [
        "vllm",
        "semantic-router"
      ],
      "note": "先在 Linux 上用 vLLM 提供本地推理，再把本地地址加入路由。用脱敏的简单问答和复杂代码各测一次，核对实际选中的后端。只有得到授权才新增云端候选。可在「MOBIUS 本地判单」了解决策模型和路由规则的区别。"
    },
    {
      "id": "meeting",
      "name": "会议纪要",
      "ids": [
        "ollama",
        "meetily"
      ],
      "note": "让 Meetily 在本机转写，用 Ollama 生成摘要。先自录一段含人名和期限的对话，核对行动项是否准确。"
    },
    {
      "id": "paint",
      "name": "画布局部重绘",
      "ids": [
        "comfyui",
        "krita-ai-diffusion"
      ],
      "note": "按 Krita 插件的版本要求给 ComfyUI 装好所需节点和模型，再将插件连接至该实例。用小画布试一次选区重绘。"
    }
  ],
  "tools": [
    {
      "id": "strata",
      "title": "Strata",
      "category": "inference",
      "repo": "Niko1221/Strata",
      "version": "v0.2.45",
      "date": "2026-12-29",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "桌面应用",
      "subtitle": "显存放不下大模型时，让显卡和内存分担推理，也能接入编程助手",
      "en": "Run large models across VRAM and system memory and connect local coding tools.",
      "requires": "按模型核对 NVIDIA、AMD、Intel Arc 或 Apple 芯片支持。给系统和上下文留出内存，Mac 的统一内存只算一次。",
      "steps": [
        "下载对应系统的桌面安装包。偏好终端可装 CLI，运行 strata launch 打开向导。",
        "在模型列表中核对量化包大小、内存和磁盘余量，先下载一个能放下的版本。",
        "关闭联网搜索，断网试问一道算术题。接入编辑器时用 strata connect 查看本机配置。"
      ],
      "privacy": "首次下载引擎和权重需要联网。外部模型、搜索、远程图片或隧道会改变数据流向。",
      "aliases": "stratr 分层推理 MoE GGUF 混合卸载 显存不足 本地大模型",
      "guide": "https://github.com/Niko1221/Strata/blob/main/docs/lang/README.zh-CN.md",
      "privacyUrl": "https://github.com/Niko1221/Strata/blob/main/docs/SAFETY.md",
      "added": "2026-12-29"
    },
    {
      "id": "locally-uncensored",
      "title": "Locally Uncensored",
      "category": "inference",
      "repo": "PurpleDoubleD/locally-uncensored",
      "version": "v3.1.9",
      "date": "2026-12-23",
      "platforms": [
        "win",
        "linux",
        "mac"
      ],
      "method": "桌面应用",
      "subtitle": "按显存挑模型，用一个桌面应用拆订单、看图、做视频，也能连接已有的本地引擎",
      "en": "Choose models for your hardware, chat, code and create images or video from one desktop app.",
      "requires": "Windows 10/11 x64、Linux 或 Apple 芯片的 macOS 14+（测试版）。纯 CPU 可试小模型对话。下方显存建议针对 Windows / Linux 的独显工作流。",
      "steps": [
        "从版本页选对应系统的安装包。向导发现本机 Ollama 或 LM Studio 时可直接复用，也可选内置 LU Engine。",
        "先只下载一个模型。确认当前提供方为本机，关闭联网搜索和工具执行，用脱敏订单做离线测试。",
        "输入「399 元，周五前交 3 张收音机主图」，要求只返回 JSON，列出预算、期限、交付物、待确认项。看它能否追问尺寸和素材授权，不编造产品参数。",
        "换 10 条订单，记录字段全对的条数、耗时和峰值内存。有独显再到 Create 检查 ComfyUI，用同一张自有产品图试做短镜头。"
      ],
      "privacy": "下载模型需要联网。LU Labs Cloud、远程引擎和部分在线编辑功能会向外发送输入。处理客户素材前先核对实际提供方和授权。",
      "aliases": "模型管理器 LU Engine 本地工作室 GGUF ComfyUI Heretic Abliterated Uncensored Qwen4 Noct Q S2V FramePack 口播",
      "guide": "https://locallyuncensored.com/guide/first-start/",
      "privacyUrl": "https://github.com/PurpleDoubleD/locally-uncensored/blob/v3.1.9/README.md#optional-lu-labs-cloud",
      "added": "2026-12-31"
    },
    {
      "id": "llmfit",
      "title": "llmfit",
      "category": "inference",
      "repo": "AlexsJones/llmfit",
      "version": "v1.1.28",
      "date": "2026-12-27",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "命令行",
      "subtitle": "按本机内存和显存筛选模型，比较量化版本、可用上下文与预估速度",
      "en": "Match models to local RAM and VRAM, then compare quantization, context limits and estimated speed.",
      "requires": "支持常见桌面 CPU 和多显卡配置，实测生成速度还需要本地推理服务。",
      "steps": [
        "下载对应系统的可执行文件，已安装 uv 时也可以直接运行 uvx llmfit。",
        "在终端界面核对识别出的内存和显存，按用途查看模型适配评分。",
        "选一个已加载的本地模型运行 llmfit bench，对比实测速度与此前的估算值。"
      ],
      "privacy": "硬件检测可在本机完成，下载模型、查询远程服务或分享跑分时会联网。",
      "aliases": "LLM Fit 选模型 硬件检测 显存估算 跑分 RAM VRAM",
      "added": "2026-12-29"
    },
    {
      "id": "flyx",
      "title": "FLYX",
      "category": "inference",
      "repo": "enwove/flyx",
      "version": "v0.4.3",
      "date": "2026-12-28",
      "platforms": [
        "win",
        "linux",
        "docker"
      ],
      "method": "桌面应用",
      "subtitle": "在 NVIDIA 显卡上运行本地模型，实时查看显存分配与生成速度",
      "en": "Run models on NVIDIA GPUs and inspect memory use and generation speed in a desktop console.",
      "requires": "预编译版需要受支持的 NVIDIA 显卡和 580 或更高版本的驱动。",
      "steps": [
        "在 Windows 打开单文件版，或在 Linux 解压后运行 ./bin/flyx serve。",
        "在控制台的模型库中导入受支持的 GGUF 文件，按可用显存选择量化版本。",
        "在对话页让模型写一句天气播报，观察每秒生成的词元数和显存占用。"
      ],
      "privacy": "下载模型会访问模型仓库，接入外部编程助手时还需检查它的服务地址。",
      "aliases": "flyx-ui CUDA GGUF NVIDIA 自动调参 本地推理",
      "added": "2026-12-29"
    },
    {
      "id": "opencode",
      "title": "OpenCode",
      "category": "agent",
      "repo": "anomalyco/opencode",
      "version": "v2.7.0",
      "date": "2026-12-29",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "命令行",
      "subtitle": "在终端里选用本机 Ollama 模型，阅读项目代码并生成修改建议",
      "en": "Use a local Ollama model to explore a codebase and propose edits from the terminal.",
      "requires": "本地模式需先运行 Ollama，模型要能放入本机内存并支持所需工具调用。",
      "steps": [
        "安装 OpenCode 命令行版，启动本机的 Ollama 并拉取一个支持工具调用的模型。",
        "在示例项目中打开 OpenCode，用 /models 选择自动发现的本机模型。",
        "让助手解释一个示例函数并提出边界测试，核对终端记录中使用的模型。"
      ],
      "privacy": "云端模型、分享链接或联网工具可能把代码发往外部，处理私有项目时请逐项检查。",
      "aliases": "Open Code OpenCode CLI Ollama 终端编程 代码代理",
      "guide": "https://opencode.ai/docs/providers/#ollama",
      "added": "2026-12-29"
    },
    {
      "id": "orca",
      "title": "Orca",
      "category": "agent",
      "repo": "stablyai/orca",
      "link": "https://orca.dev/",
      "version": "v1.4.327",
      "date": "2026-12-29",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "桌面应用",
      "subtitle": "在独立 Git 工作区并行管理 OpenCode、Codex 等助手，检查文件差异并交接任务",
      "en": "Manage coding agents in separate Git worktrees, inspect changes and review handoffs.",
      "requires": "准备 Git 项目和至少一个命令行助手。Orca 负责管理会话，模型、订阅和本地推理服务分别配置。",
      "steps": [
        "安装对应系统的桌面版。进入 Settings → Agents → Agent permissions，选择 Manual 手动确认并检查启动参数。",
        "打开已提交的示范项目，在「Orca 多 Agent 工作台」下载任务书。给各自负责的文件单独建立工作树，分别交给助手。",
        "先审查每个工作区的修改，再合并到验收分支运行测试。Windows 和 macOS 可用 orca status --json 看状态，Linux 使用 orca-ide。"
      ],
      "privacy": "工作树只分开代码副本。助手仍可能读取进程有权访问的文件或联网。部分启动预设会跳过权限提示，私有项目先确认模型端点、授权和共享范围。",
      "aliases": "stablyai 多 Agent 管理 工作台 Harness 工作树 worktree OpenCode Codex Claude Code 并行开发",
      "guide": "https://orca.dev/docs/install",
      "privacyUrl": "https://orca.dev/docs/agents/supported",
      "added": "2026-12-30"
    },
    {
      "id": "n8n",
      "title": "n8n",
      "category": "agent",
      "repo": "n8n-io/n8n",
      "link": "https://n8n.io/",
      "version": "n8n@3.7.6",
      "date": "2026-12-24",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "把拆单、商品图、配音、视频和验收串成工作流，失败时停在对应工序",
      "en": "Chain intake, product visuals, narration, video and delivery checks in a self-hosted workflow.",
      "requires": "新部署按 3.x 官方方案准备 Docker Compose v2、至少 2 个虚拟 CPU 和 4 GB 内存，Windows 走 WSL2。本站商品样单实际使用独立的 2.50.21 实例。",
      "steps": [
        "新建独立目录，按官方 Compose 指南固定版本、设置密钥和持久化目录。先限制为本机访问。",
        "在「本地上新实战」下载工作流。若用容器，先调整各节点的回调地址，容器内的 127.0.0.1 指向容器自身。",
        "在测试环境用脱敏工单核对回调顺序和失败中断。复现本站原样单可按工坊说明直接使用 2.50.21，升级前另测兼容性。"
      ],
      "privacy": "样单只向 n8n 传工单号和临时令牌，执行数据可能暂存到清理完成。外部节点会改变数据去向，需限制访问、检查日志并设置保留期。",
      "aliases": "自动化 流程编排 Agent 工作流 Webhook 商品上新 接单 自托管 工作室",
      "guide": "https://docs.n8n.io/deploy/host-n8n/install-options/install-using-docker-compose",
      "privacyUrl": "https://docs.n8n.io/hosting/configuration/environment-variables/executions/",
      "added": "2026-12-30"
    },
    {
      "id": "sag-wiki",
      "title": "SAG Wiki",
      "category": "knowledge",
      "repo": "Zleap-AI/SAG-Wiki",
      "version": "v1.2.0",
      "date": "2026-12-27",
      "platforms": [
        "win",
        "mac"
      ],
      "method": "桌面应用",
      "subtitle": "离线搜索文件夹里的文档与笔记，无需向量模型就能定位原文",
      "en": "Search local documents and Markdown notes offline without an embedding model.",
      "requires": "Windows 或 macOS，准备一个可读取的本地文件夹。",
      "steps": [
        "安装桌面版，在文件夹管理中选中存有几篇公开资料的目录。",
        "等后台索引完成，在搜索栏选择快速搜索，无需配置大模型。",
        "输入一段只在其中一篇出现的原句，点开结果核对原文。"
      ],
      "privacy": "快速搜索在本地运行，深度问答若选用云模型会发送查询和相关片段。",
      "aliases": "SAGWiki 本地搜索 离线检索 笔记 Markdown 知识库",
      "added": "2026-12-29"
    },
    {
      "id": "yogurt",
      "title": "Yogurt",
      "category": "voice",
      "repo": "FrigadeHQ/yogurt",
      "version": "v0.3.128",
      "date": "2026-12-29",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "桌面应用",
      "subtitle": "在自己电脑上转写和总结会议，还能跨多次会议提问并追溯出处",
      "en": "Transcribe and summarize calls on your computer, then ask questions across meetings with source links.",
      "requires": "至少 8 GB 内存，Mac 需 Apple 芯片和 macOS 14.4 或更新版。录音需麦克风和系统音频权限。",
      "steps": [
        "安装桌面版并授权录音，等待转写和会议笔记模型分别下载完成。",
        "选好语言和输入设备，自录两次模拟会议，分别提及不同交付日期。",
        "跨会议提问，查看答案能否列出两个日期并跳转至对应原文。"
      ],
      "privacy": "模型就绪后可离线处理，创建分享链接或授权其他应用读取会议会扩大访问范围。",
      "aliases": "会议纪要 语音转写 会议检索 访谈 录音 Granola",
      "added": "2026-12-29"
    },
    {
      "id": "polystrata",
      "title": "PolyStrata",
      "category": "inference",
      "repo": "simplexai-labs/PolyStrata",
      "version": "v0.2.20-poly.18",
      "date": "2026-12-24",
      "platforms": [
        "win",
        "linux",
        "mac"
      ],
      "method": "命令行",
      "subtitle": "按模型切换推理引擎，给本机应用提供 OpenAI 和 Anthropic 兼容接口",
      "en": "Serve local models through multiple engines and OpenAI or Anthropic compatible APIs.",
      "requires": "按模型核对显卡、内存和平台。Mac 需 Apple 芯片、macOS 15 以上和开发者命令行工具。",
      "steps": [
        "解压官方仓库，Windows 打开 START-HERE.bat，Linux 或 Mac 运行 ./setup.sh。",
        "检查向导给出的硬件评估，选择支持当前系统的模型和量化版本，等待服务就绪。",
        "在兼容 OpenAI 的客户端填入 http://127.0.0.1:8080/v1，用本地模型回复一句话。"
      ],
      "privacy": "下载模型会访问外部仓库。保持接口仅在本机监听，并检查客户端是否配置了备用云模型。",
      "aliases": "多引擎 MoE 本地 API Strata 分层推理",
      "added": "2026-12-29"
    },
    {
      "id": "rustingstrata",
      "title": "RustingStrata",
      "category": "inference",
      "repo": "RustingStudio/RustingStrata",
      "version": "v1.9.1",
      "date": "2026-12-27",
      "platforms": [
        "win",
        "linux"
      ],
      "method": "命令行",
      "subtitle": "用 Rust 引擎跑 GGUF，显卡放不下的专家交给 CPU 并行计算",
      "en": "Run GGUF models with a Rust engine that splits MoE expert computation between CPU and GPU.",
      "requires": "Windows 或 Linux x64。先核对 CUDA、Vulkan 或 HIP 驱动要求及 GGUF 支持表。",
      "steps": [
        "从发布页选对应系统的二进制包，启动 rustingstrata，等待本地聊天页打开。",
        "选兼容的 GGUF 文件，检查启动日志中使用的计算后端和剩余内存。",
        "访问 http://127.0.0.1:8080 发起短对话，观察首字延迟及峰值内存。"
      ],
      "privacy": "聊天页可从 Hugging Face 下载权重。内网部署前先配置访问限制和日志策略。",
      "aliases": "混合推理 MoE GGUF CUDA Vulkan",
      "added": "2026-12-29"
    },
    {
      "id": "ollama",
      "title": "Ollama",
      "category": "inference",
      "repo": "ollama/ollama",
      "version": "v0.40.26",
      "date": "2026-12-24",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "命令行",
      "link": "https://ollama.com/",
      "subtitle": "下载并运行本地模型，让聊天、笔记和代码工具共用一套接口",
      "en": "Run local models and share one API across chat, notes and coding tools.",
      "requires": "支持 CPU 或兼容 GPU。模型越大、上下文越长，占用的内存通常越多。",
      "steps": [
        "安装并启动 Ollama，选择体积适合本机、提供本地权重的模型。",
        "用模型页的 ollama run 命令下载并试聊，运行 ollama list 确认本地模型名。",
        "打开 http://localhost:11434/api/tags 核对清单，断网后再用同一个模型问答。"
      ],
      "privacy": "需要限制为本机推理时，可为服务设置 OLLAMA_NO_CLOUD=1 并重启。还要检查上层应用的联网设置。",
      "aliases": "大模型 本地 API CPU 聊天",
      "privacyUrl": "https://docs.ollama.com/faq",
      "added": "2026-12-29"
    },
    {
      "id": "open-webui",
      "title": "Open WebUI",
      "category": "server",
      "repo": "open-webui/open-webui",
      "version": "v0.14.3",
      "date": "2026-12-18",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "把 Ollama 等本地模型接到浏览器，给自己或团队提供统一对话界面",
      "en": "Give your team a browser interface for Ollama or a compatible local API.",
      "requires": "准备可访问的模型服务或内置 Ollama 的镜像。桌面应用、Python 和 Docker 均有安装入口。",
      "steps": [
        "按官方说明启动应用或标准容器，挂载数据目录，先将访问端口限定为本机。",
        "创建管理员账号，把模型连接地址指向本机或可信内网中的 Ollama 服务。",
        "选择已下载的模型发送测试问题，检查推理端日志并验证不同账号的会话权限。"
      ],
      "privacy": "使用本地聊天模型后，向量化、语音、文档解析和联网搜索仍可能调用外部服务。",
      "aliases": "openwebui 聊天界面 RAG 自托管 知识库",
      "added": "2026-12-29"
    },
    {
      "id": "localdive",
      "title": "localdive",
      "category": "agent",
      "repo": "EschatiaLabs/localdive",
      "version": "v0.3.0",
      "date": "2026-12-26",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "命令行",
      "subtitle": "语音控制桌面，也能只在屏幕上圈出下一步要点的位置",
      "en": "Use local voice and vision models to point to controls or automate desktop actions.",
      "requires": "默认需 Ollama 0.12.11 或更新版。用 npm 安装需 Node 18+ 和 uv 或 pipx，Linux 建议使用 X11。",
      "steps": [
        "按系统选 Scoop、Homebrew 或 npm 安装，并确认视觉和决策模型端点在本机。",
        "只授权必要的屏幕读取权限，先在没有个人信息的窗口里使用指示模式。",
        "用 localdive point 指定一个可见按钮，确认只出现定位标记且没有执行点击。"
      ],
      "privacy": "开启语音后麦克风可能持续监听。换用远程模型会影响截图与提示词的去向，注意 MCP 权限。",
      "aliases": "语音控屏 桌面自动化 电脑操控 computer use",
      "added": "2026-12-29"
    },
    {
      "id": "mineru",
      "title": "MinerU",
      "category": "docs",
      "repo": "opendatalab/MinerU",
      "version": "mineru-4.5.6-released",
      "date": "2026-12-26",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "命令行",
      "subtitle": "识别扫描件里的表格、图注与公式，把复杂版面转成 Markdown",
      "en": "Extract tables, captions and formulas from scanned pages and export Markdown or structured data.",
      "requires": "Python 3.11 至 3.14，基础包支持 CPU 推理。",
      "steps": [
        "在独立的 Python 虚拟环境中安装 MinerU 4.x 的基础包。",
        "用 mineru-kit 的本地解析模式，首次运行时下载所需模型。",
        "将一页公开论文导出为 Markdown，检查公式和图注是否对应。"
      ],
      "privacy": "本地解析会先下载模型，网页演示和远程解析接口可能接收上传的文件。",
      "aliases": "PDF OFD OCR 公式 表格 扫描 文档解析 Markdown",
      "added": "2026-12-29"
    },
    {
      "id": "weknora",
      "title": "WeKnora",
      "category": "knowledge",
      "repo": "Tencent/WeKnora",
      "version": "v0.9.3",
      "date": "2026-12-25",
      "platforms": [
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "把团队资料整理成知识库和维基，回答问题时能回查引用段落",
      "en": "Build a team knowledge base and wiki with answers that link back to source passages.",
      "requires": "Git、Docker Compose，以及容器可访问的对话和嵌入模型。",
      "steps": [
        "克隆官方仓库，将示例环境配置复制为 .env，按说明启动核心容器。",
        "打开本机网页，在向导里分别配置本地对话模型和嵌入模型。",
        "导入两份公开手册，等解析完成后提问，逐条核对引用段落。"
      ],
      "privacy": "服务可以自托管，使用外部模型、在线文档同步或第三方工具时仍可能传出内容。",
      "aliases": "腾讯 WeKnora RAG 知识库 知识图谱 Wiki 维基 Ollama",
      "added": "2026-12-29"
    },
    {
      "id": "handy",
      "title": "Handy",
      "category": "voice",
      "repo": "cjpais/Handy",
      "version": "v0.10.3",
      "date": "2026-12-07",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "桌面应用",
      "subtitle": "按住快捷键说话，松开就把本机识别的文字填到当前输入框",
      "en": "Hold a hotkey to dictate, then release to paste an on-device transcript into the active text field.",
      "requires": "可用的麦克风和一个本地语音模型，部分系统需辅助功能权限。",
      "steps": [
        "从发布页安装对应的桌面版本，按系统提示授予录音权限。",
        "中文听写可选多语言 Whisper 模型，设置不冲突的按住说话快捷键。",
        "打开本地记事本，按住快捷键读一句话，松开后核对文字。"
      ],
      "privacy": "语音在本机转写，若启用云端润色或粘贴到在线应用，文字仍可能传出。",
      "aliases": "听写 语音输入 快捷键 语音转文字 离线 Whisper Parakeet",
      "added": "2026-12-29"
    },
    {
      "id": "omlx",
      "title": "oMLX",
      "category": "inference",
      "repo": "jundot/omlx",
      "version": "v0.8.9",
      "date": "2026-12-23",
      "platforms": [
        "mac"
      ],
      "method": "桌面应用",
      "subtitle": "在苹果芯片 Mac 上合并处理并发请求，用 SSD 缓存复用长提示词",
      "en": "Serve models on Apple Silicon with continuous batching and SSD caching for repeated prompts.",
      "requires": "需要 Apple Silicon 和 macOS 15 或更高版本，缓存会占用磁盘空间。",
      "steps": [
        "下载稳定版 DMG，将 oMLX 放入应用程序目录，打开首次启动向导。",
        "选好模型目录并启动服务，下载一个适合当前统一内存容量的 MLX 模型。",
        "在内置对话页用同一段示例文章连续提问，查看管理页的缓存使用情况。"
      ],
      "privacy": "部分提示词缓存会写入 SSD，启用多机协作时还要确认辅助设备可信。",
      "aliases": "MLX Apple Silicon M系列 Mac KV Cache SSD 缓存 批处理",
      "added": "2026-12-29"
    },
    {
      "id": "openset-llm",
      "title": "openset-llm",
      "category": "inference",
      "repo": "opensetlabs/openset-llm",
      "version": "v0.3.8",
      "date": "2026-12-09",
      "platforms": [
        "linux",
        "docker"
      ],
      "method": "命令行",
      "subtitle": "让没有独显的电脑用 CPU 跑 Bonsai 三值模型，提供本机对话接口",
      "en": "Serve ternary Bonsai models on an x86 CPU through a local chat interface and an OpenAI-compatible API.",
      "requires": "预编译版要求 x86-64 Linux 或 WSL2，glibc 2.35 及以上。默认 27B 需 8 GB 内存，Docker 仅测试过默认模型。",
      "steps": [
        "在 Linux 或 WSL2 中核对内存与磁盘空间，决定模型大小，避免默认下载大包。",
        "按官方指南安装。想用较小的 9B 模型，可在首次一键安装时指定 OPENSET_LLM_MODEL=9b。",
        "运行 openset-llm，打开 http://127.0.0.1:8080 试算 12 加 15。"
      ],
      "privacy": "首次安装会下载模型，仅供自己使用时将服务保留在本机回环地址。",
      "aliases": "OpenSet CPU 无显卡 Bonsai 三值 AVX2 WSL2",
      "guide": "https://github.com/opensetlabs/openset-llm/blob/main/docs/install.md",
      "added": "2026-12-29"
    },
    {
      "id": "llama-cpp",
      "title": "llama.cpp",
      "category": "inference",
      "repo": "ggml-org/llama.cpp",
      "version": "v1.2.0",
      "date": "2026-12-16",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "命令行",
      "subtitle": "从 CPU 到多种显卡，在本机直接运行 GGUF 或启动兼容 API 的服务",
      "en": "Run GGUF models on CPU or GPU and expose a local chat API.",
      "requires": "可用 CPU，显卡加速需匹配编译后端。先核对模型架构和量化格式。",
      "steps": [
        "选择与系统及硬件匹配的预编译包，检查附带的命令行工具与服务程序。",
        "选一份支持的轻量 GGUF 文件，按当前版本说明指定本地路径并启动对话。",
        "用相同提示词测试短、长两组输入，对照首字延迟与内存峰值，再调整上下文。"
      ],
      "privacy": "指定本地模型文件可减少下载请求。通过远程仓库名拉取权重或开放网络服务需另行评估。",
      "aliases": "llamacpp CPU GGUF 量化",
      "added": "2026-12-29"
    },
    {
      "id": "lemonade",
      "title": "Lemonade",
      "category": "inference",
      "repo": "lemonade-sdk/lemonade",
      "version": "v2026.52.0",
      "date": "2026-12-23",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "桌面应用",
      "subtitle": "集中管理聊天、语音和绘图模型，按设备选择 CPU、GPU 或 NPU",
      "en": "Manage chat, voice and image models with CPU, GPU or NPU backends tailored to your device.",
      "requires": "可用处理器取决于模型和系统，NPU 加速需核对官方硬件支持表。",
      "steps": [
        "选择对应系统的安装包，在应用中打开 Model Manager 浏览模型。",
        "挑选一个小型文本模型，并确认所选推理后端支持当前处理器。",
        "在内置对话窗口输入一段虚构的会议记录，请模型提炼两项待办。"
      ],
      "privacy": "启用 Cloud Offload 后请求可转给云端，私有部署应核对模型别名和备用服务。",
      "aliases": "Lemonade Server AMD Ryzen AI NPU ROCm Vulkan ONNX",
      "added": "2026-12-29"
    },
    {
      "id": "llama-macos",
      "title": "Llama（macOS）",
      "category": "inference",
      "repo": "ggml-org/Llama-macOS",
      "version": "0.52.0",
      "date": "2026-12-22",
      "platforms": [
        "mac"
      ],
      "method": "桌面应用",
      "subtitle": "从 Mac 菜单栏运行 GGUF 模型，按硬件推荐并在闲置时自动卸载",
      "en": "Run GGUF models from the Mac menu bar with hardware-aware recommendations and idle unloading.",
      "requires": "需要 Apple 芯片和 macOS 15 或更高版本，应用可自动安装 llama.cpp。",
      "steps": [
        "从发布页下载应用，或运行 brew install --cask llama-app。",
        "在菜单栏从推荐列表中选一个模型，也可以复用已有的 llama.cpp 模型。",
        "用内置网页生成一段短文，再访问 localhost:9931/v1/models 查看模型列表。"
      ],
      "privacy": "默认只允许本机访问，开启局域网共享后同一网络上的设备可免密码连接。",
      "aliases": "Llama for macOS llama-app Llama-macOS GGML llama.cpp Mac 菜单栏",
      "added": "2026-12-29"
    },
    {
      "id": "ktransformers",
      "title": "KTransformers",
      "category": "inference",
      "repo": "kvcache-ai/ktransformers",
      "version": "v0.7.3",
      "date": "2026-12-22",
      "platforms": [
        "linux"
      ],
      "method": "命令行",
      "subtitle": "将混合专家模型的计算分给 CPU 和 GPU，缓解单卡显存压力",
      "en": "Split mixture-of-experts inference across the CPU and GPU to reduce pressure on a single GPU.",
      "requires": "此示例需 Linux x86-64 和 CUDA 显卡。主存要同时容纳路由专家、查找表和加载缓冲区。",
      "steps": [
        "新建 Python 3.11 环境，按 Qwen4 指南安装匹配的 kt-kernel 和 sglang-kt。",
        "指定本地权重，按精度选择计算方法，将路由专家交给 CPU 并关闭前缀缓存。",
        "按指南向对话接口发送一句问候，检查响应文本和两种处理器的负载。"
      ],
      "privacy": "示例分词器需要信任模型仓库中的代码，应先审核来源并固定可信版本。",
      "aliases": "KT kt-kernel SGLang MoE 混合专家 异构推理 CPU 卸载",
      "guide": "https://github.com/kvcache-ai/ktransformers/blob/644797d75a631ef7ef84f16ccc773a5ceca94fe5/doc/en/Qwen4-35B-A3B.md",
      "added": "2026-12-29"
    },
    {
      "id": "llama-swap",
      "title": "llama-swap",
      "category": "server",
      "repo": "mostlygeek/llama-swap",
      "version": "v286",
      "date": "2026-12-23",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "命令行",
      "subtitle": "用同一接口按需切换多个模型，自动停掉闲置服务以腾出显存",
      "en": "Route requests to different model servers through one endpoint and unload idle models to free VRAM.",
      "requires": "需准备可运行的推理后端和模型文件，内存至少要能容纳当前使用的模型。",
      "steps": [
        "下载对应系统的可执行文件，先验证本机的 llama-server 能单独载入模型。",
        "在配置文件中为两个模型分别填写启动命令和空闲超时，启动代理并仅监听本机。",
        "在内置 Playground 先后选择两个模型提问，查看运行列表是否按需切换。"
      ],
      "privacy": "代理日志可能包含请求信息，对外提供服务前需检查上游地址并限制访问。",
      "aliases": "llamaswap 模型切换 模型路由 显存管理 llama-server 代理",
      "added": "2026-12-29"
    },
    {
      "id": "localai",
      "title": "LocalAI",
      "category": "server",
      "repo": "mudler/LocalAI",
      "version": "v5.3.1",
      "date": "2026-12-23",
      "platforms": [
        "linux",
        "mac",
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "把文字、图像和语音模型接入一套自托管 API，支持账号与配额管理",
      "en": "Host text, image and voice models behind one API with user roles and quotas.",
      "requires": "可用 Docker Compose 运行 CPU 版，启用显卡时需匹配驱动与容器镜像。",
      "steps": [
        "下载官方 Compose 配置，确认模型和数据目录能持久保存并检查端口映射。",
        "按设备选择 CPU 或 GPU 镜像，启动容器后在模型库中安装一个小型聊天模型。",
        "在本机 8080 端口打开管理界面，提交一条示例问题并确认回复来自所选模型。"
      ],
      "privacy": "下载模型和推理后端需要联网，团队共享前应为用户配置密钥、角色和配额。",
      "aliases": "Local AI 自托管 OpenAI 兼容 API 多模态 Docker Compose",
      "added": "2026-12-29"
    },
    {
      "id": "docker-model-runner",
      "title": "Docker Model Runner",
      "category": "server",
      "repo": "docker/model-runner",
      "version": "v1.2.10",
      "date": "2026-11-23",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "像管理镜像一样拉取和分发模型，让容器应用调用本机推理服务",
      "en": "Pull models as OCI artifacts and serve them locally to applications using Docker.",
      "requires": "需支持 Model Runner 的 Docker Desktop 或 Docker Engine，可用加速方式随平台而异。",
      "steps": [
        "在 Docker Desktop 启用模型服务，或按指南为 Engine 安装插件。",
        "运行 docker model version 核对版本，再检查本机模型列表。",
        "用 docker model run ai/smollm2 启动小模型，输入一句问候并检查回复。"
      ],
      "privacy": "拉取模型会连接镜像仓库，发布自定义模型前应检查仓库的可见范围。",
      "aliases": "DMR OCI Docker Hub 容器 模型分发 Docker Desktop",
      "guide": "https://docs.docker.com/ai/model-runner/get-started/",
      "added": "2026-12-29"
    },
    {
      "id": "gpustack",
      "title": "GPUStack",
      "category": "server",
      "repo": "gpustack/gpustack",
      "version": "v2.3.2",
      "date": "2026-12-25",
      "platforms": [
        "linux",
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "统一管理多台 GPU 服务器，分配推理任务并查看每张卡的负载",
      "en": "Manage GPU workers and model deployments with cluster-wide resource monitoring.",
      "requires": "工作节点需 Linux、匹配的驱动和容器运行环境。管理服务可与工作节点同机。",
      "steps": [
        "在可信内网按官方 Docker 指南启动管理服务，设置管理员凭据和持久化目录。",
        "从管理界面添加一台工作节点，按显卡类型配置运行时，核对可用显存。",
        "部署小模型并发送测试请求，确认节点状态、显存分配与实际使用量同步变化。"
      ],
      "privacy": "保护节点令牌和容器管理权限。模型下载来源、服务端日志和推理接口应分别限制访问。",
      "aliases": "GPU 集群 调度 监控 容器",
      "added": "2026-12-29"
    },
    {
      "id": "vllm",
      "title": "vLLM",
      "category": "server",
      "repo": "vllm-project/vllm",
      "version": "v0.36.0",
      "date": "2026-12-25",
      "platforms": [
        "linux",
        "docker"
      ],
      "method": "命令行",
      "subtitle": "把模型部署为兼容 OpenAI 的推理服务，为多用户请求做批处理",
      "en": "Batch concurrent requests and serve local models through an OpenAI-compatible endpoint.",
      "requires": "建议在 Linux 上按加速卡型号、驱动与运行时版本选择安装包或容器。",
      "steps": [
        "用独立环境安装匹配硬件的 vLLM 版本，准备支持的本地模型目录。",
        "用 vllm serve 指定模型路径，先用 --host 127.0.0.1 限定监听地址。",
        "从本机查询 /v1/models，随后逐步增加并发，记录延迟、吞吐量和显存占用。"
      ],
      "privacy": "私有服务需要访问控制。确认模型来源和请求日志的保留范围，再向其他客户端开放。",
      "aliases": "GPU 高并发 部署 推理 API 批处理",
      "guide": "https://docs.vllm.ai/en/latest/getting_started/quickstart/",
      "added": "2026-12-29"
    },
    {
      "id": "semantic-router",
      "title": "vLLM Semantic Router",
      "category": "server",
      "repo": "vllm-project/semantic-router",
      "version": "v0.5.0",
      "date": "2026-12-02",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "按任务、延迟和成本选择模型后端，给多个编程助手提供统一入口",
      "en": "Route model calls across local and approved hosted backends according to policy, latency and cost.",
      "requires": "Linux、macOS 或 Windows 的 WSL2 环境，Python 3.10 及以上和 Docker。推理后端与路由组件分别预留资源，按所选决策模型核算内存。",
      "steps": [
        "按项目 README 选择 stable 稳定通道。在线安装文档可能默认展示开发版，安装后用 vllm-sr --version 核对。",
        "先只配置已获准的本地模型地址，写明默认后端与失败处理。查看「MOBIUS 本地判单」时另核所需运行时版本和权重。",
        "用脱敏请求核对每次实际命中的模型、延迟与成本，再按官方说明将助手连接到网关。测试本地失败时有无意外转到云端。"
      ],
      "privacy": "路由器能接触请求内容。按数据等级限制候选后端、日志和缓存，禁止外发的任务应只允许本地后端。",
      "aliases": "vLLM-SR vllm-sr 语义路由 决策模型 MOBIUS 模型网关 Agent Harness 本地与云端 混合部署",
      "guide": "https://vllm-sr.ai/docs/installation/",
      "added": "2026-12-30"
    },
    {
      "id": "open-jet",
      "title": "OpenJet",
      "category": "agent",
      "repo": "L-Forster/open-jet",
      "version": "v0.5.6",
      "date": "2026-11-25",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "命令行",
      "subtitle": "按硬件配置离线编程助手，也能把本机模型接入其他编程工具",
      "en": "Set up an offline coding agent based on your hardware or serve its model to other coding tools.",
      "requires": "专用引擎面向部分配备 RTX 显卡的 Linux 设备，其他受支持设备可用 llama.cpp。",
      "steps": [
        "在独立 Python 环境中运行 pip install open-jet 安装命令行工具。",
        "运行 openjet setup 检测硬件，核对选定的本地引擎和待下载模型。",
        "在示例项目中运行 openjet，请它为求和函数生成测试并检查文件改动。"
      ],
      "privacy": "初始化会下载模型和引擎，改用远程租赁显卡时任务会离开本机。",
      "aliases": "Open Jet open-jet 本地编程 离线代码助手 llama.cpp RTX",
      "added": "2026-12-29"
    },
    {
      "id": "linger",
      "title": "Linger",
      "category": "agent",
      "repo": "simplexai-labs/linger",
      "version": "desktop-v0.2.9",
      "date": "2026-12-25",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "桌面应用",
      "subtitle": "用本地模型整理会议后续事项，交给桌面助手分步处理",
      "en": "Turn meeting notes into follow-up tasks using an on-device desktop agent.",
      "requires": "桌面测试版支持 Windows、Linux x64 和 macOS 14 以上的 Apple 芯片设备。按模型核对显卡。",
      "steps": [
        "安装对应平台的桌面测试版，在模型设置中检查硬件建议和所需空间。",
        "安装本地模型，仅提供测试目录，先不要连接邮箱或已登录的浏览器。",
        "导入一段虚构会议记录，请它列出负责人、任务与期限，逐项核对原文。"
      ],
      "privacy": "即使推理在本机，连接邮件或浏览器后仍可能访问账号和外部网站。发送前保留人工确认。",
      "aliases": "个人助理 多智能体 办公 会议 PolyStrata",
      "added": "2026-12-29"
    },
    {
      "id": "open-notebook",
      "title": "Open Notebook",
      "category": "knowledge",
      "repo": "lfnovo/open-notebook",
      "version": "v1.16.0",
      "date": "2026-11-29",
      "platforms": [
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "在研究笔记本中对照多份资料，用本地模型梳理观点和分歧",
      "en": "Compare sources, ask a local model questions and keep notes in a self-hosted research notebook.",
      "requires": "Docker Compose、本地语言模型和嵌入模型，可用 Ollama 提供。",
      "steps": [
        "下载官方 Compose 文件，设置独立加密密钥和访问密码后启动服务。",
        "打开本机 8502 端口，在模型页测试连接并指定语言与嵌入模型。",
        "新建笔记本，加入两篇公开短文，要求列出分歧并对照原文。"
      ],
      "privacy": "文字、向量、语音可分别配置，生成播客前还需核对语音服务是否在内网。",
      "aliases": "OpenNotebook NotebookLM 笔记 研究 播客 Ollama RAG",
      "added": "2026-12-29"
    },
    {
      "id": "docling",
      "title": "Docling",
      "category": "docs",
      "repo": "docling-project/docling",
      "version": "v2.159.2",
      "date": "2026-12-23",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "命令行",
      "subtitle": "按阅读顺序提取 PDF 和办公文档，保留表格结构供程序处理",
      "en": "Parse PDFs and office files into Markdown or JSON with reading order and table structure.",
      "requires": "Python 3.10 或更高版本，并预留模型缓存空间。",
      "steps": [
        "在单独的 Python 环境用 pip 安装 docling，确认命令可用。",
        "按离线指南用 docling-tools 预下载模型，并指定缓存路径。",
        "转换一篇公开的双栏论文，对照原文检查段落顺序和表头。"
      ],
      "privacy": "模型默认在首次使用时下载，输入网址或启用远程模型都会产生网络请求。",
      "aliases": "IBM PDF OCR Office 解析 双栏 版面 Markdown JSON RAG",
      "guide": "https://github.com/docling-project/docling#quickstart",
      "added": "2026-12-29"
    },
    {
      "id": "stirling-pdf",
      "title": "Stirling-PDF",
      "category": "docs",
      "repo": "Stirling-Tools/Stirling-PDF",
      "version": "v3.6.3",
      "date": "2026-12-24",
      "platforms": [
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "在自己的服务器上合并、拆分和识别扫描版 PDF，支持批量处理",
      "en": "Merge, split and OCR PDFs on your server, and build reusable processing pipelines.",
      "requires": "Docker，含 OCR 的标准镜像建议分配 4 GB 内存。",
      "steps": [
        "使用官方 Docker 标准镜像，个人使用时仅将端口映射到本机。",
        "进入本机 8080 端口完成设置，按文档语言添加对应的识别包。",
        "给一页公开扫描件做文字识别，下载后搜索原图中的短句。"
      ],
      "privacy": "浏览器会把文件发往当前实例，处理私密资料前请确认地址为自管服务器。",
      "aliases": "StirlingPDF PDF OCR 合并 拆分 扫描件 批量 文档处理",
      "guide": "https://docs.stirlingpdf.com/Server/Install/Docker",
      "added": "2026-12-29"
    },
    {
      "id": "paperless-ngx",
      "title": "Paperless-ngx",
      "category": "docs",
      "repo": "paperless-ngx/paperless-ngx",
      "version": "v3.6.3",
      "date": "2026-12-21",
      "platforms": [
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "把扫描票据自动归档，按正文、往来单位和标签找回原始文件",
      "en": "Archive scanned paperwork and retrieve it by text, correspondent or tag.",
      "requires": "Docker Compose 和持久化存储，建议单独备份档案。",
      "steps": [
        "下载官方 PostgreSQL 版 Compose 配置和配套环境文件。",
        "配置随机密钥、收件目录与识别语言后启动容器，创建管理员。",
        "把一张虚构收据的副本放入收件目录，归档后搜索商户名。"
      ],
      "privacy": "默认档案保存在服务器上，需限制磁盘访问权限，启用云端识别会传送文档。",
      "aliases": "Paperless 票据 发票 自动归档 档案管理 OCR 扫描件",
      "guide": "https://docs.paperless-ngx.com/setup/",
      "added": "2026-12-29"
    },
    {
      "id": "meetily",
      "title": "Meetily",
      "category": "voice",
      "repo": "Zackriya-Solutions/meetily",
      "version": "v0.5.1",
      "date": "2026-12-17",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "桌面应用",
      "subtitle": "同步录制麦克风和系统声音，转成逐字稿后用本地模型整理行动项",
      "en": "Capture microphone and system audio, transcribe meetings and summarize action items with a local model.",
      "requires": "Windows x64 安装版需 AVX2，Mac 需 Apple 芯片，Linux x86-64 需 glibc 2.35 及以上。摘要另需语言模型。",
      "steps": [
        "从官方发布页安装桌面版，按提示选择麦克风和系统声音。",
        "下载 Whisper 转写模型，并在摘要设置中选用本地 Ollama。",
        "模拟一次分工讨论，核对逐字稿和摘要中的人名、任务与期限。"
      ],
      "privacy": "录会前先取得同意，若选择云端摘要服务，转写文本会发往对应服务商。",
      "aliases": "本地会议 录音 转写 纪要 Whisper Ollama Parakeet",
      "added": "2026-12-29"
    },
    {
      "id": "whisper-cpp",
      "title": "whisper.cpp",
      "category": "voice",
      "repo": "ggml-org/whisper.cpp",
      "version": "v1.9.6",
      "date": "2026-11-23",
      "platforms": [
        "win",
        "mac",
        "linux",
        "docker"
      ],
      "method": "命令行",
      "subtitle": "在本地用命令行把录音转成带时间码的字幕，可集成到批处理脚本",
      "en": "Turn recordings into timestamped subtitles locally with a command-line tool that fits batch scripts.",
      "requires": "源码构建需要 CMake 和 C++ 编译器，支持纯 CPU 推理。",
      "steps": [
        "克隆仓库，用 CMake 构建 whisper-cli，再下载多语言版模型。",
        "把自录短句转成 16 kHz 单声道、16 位 PCM 编码的 WAV 文件。",
        "指定模型和录音语言，使用 -osrt 导出字幕，回放核对时间码。"
      ],
      "privacy": "下载模型后可用本地文件离线转写，另开网络服务时需限制谁可以访问。",
      "aliases": "whispercpp GGML Whisper ASR 字幕 SRT 音频转文字 CPU",
      "added": "2026-12-29"
    },
    {
      "id": "krita-ai-diffusion",
      "title": "Krita AI Diffusion",
      "category": "media",
      "repo": "Acly/krita-ai-diffusion",
      "version": "v2.1.0",
      "date": "2026-12-29",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "桌面插件",
      "subtitle": "在 Krita 画布上圈选重绘、扩图和放大，直接沿用现有图层",
      "en": "Inpaint, extend and upscale selected areas from the Krita canvas using a local ComfyUI backend.",
      "requires": "Krita 6.0.1 或更新版本，本地生成建议使用受支持的显卡。",
      "steps": [
        "下载插件压缩包，在 Krita 的工具菜单中选择从文件导入 Python 插件。",
        "重启后打开图像生成面板，安装本地服务或接入已有的 ComfyUI。",
        "在练习画布上画一只杯子，圈选杯身更换图案，检查边缘。"
      ],
      "privacy": "画布内容会交给所选后端，处理私密素材前请确认连接的是本机服务。",
      "aliases": "Krita 绘画插件 扩图 局部重绘 放大 图生图 ComfyUI",
      "added": "2026-12-29"
    },
    {
      "id": "comfyui",
      "title": "ComfyUI",
      "category": "media",
      "repo": "Comfy-Org/ComfyUI",
      "version": "v0.50.0",
      "date": "2026-12-23",
      "platforms": [
        "win",
        "mac",
        "linux"
      ],
      "method": "桌面应用",
      "subtitle": "连接节点搭建生图、修图和视频工作流，保存参数后随时复用",
      "en": "Connect nodes to build reusable image and video workflows with saved models, prompts and settings.",
      "requires": "根据模型大小预留显存和磁盘空间，Linux 可用 Python 手动安装。",
      "steps": [
        "在 Windows 或 macOS 安装桌面版，Linux 按官方指南配置 Python 环境。",
        "打开基础文生图模板，把所需模型放入对应目录并在节点里选中。",
        "用简单的风景描述生成小图，保存工作流后重新加载并检查参数。"
      ],
      "privacy": "核心可用 --offline 限制联网，自定义节点的网络行为还需单独核实。",
      "aliases": "Comfy UI 工作流 节点 生图 视频 扩散模型 Stable Diffusion",
      "added": "2026-12-29"
    },
    {
      "id": "immich",
      "title": "Immich",
      "category": "media",
      "repo": "immich-app/immich",
      "version": "v4.0.1",
      "date": "2026-12-21",
      "platforms": [
        "docker"
      ],
      "method": "容器服务",
      "subtitle": "搭建家庭相册，自动备份手机照片，按画面内容或人物快速查找",
      "en": "Back up phone photos to a self-hosted library and find them by visual content or people.",
      "requires": "Docker Compose，开启智能检索至少需 6 GB 内存，另备照片存储空间。",
      "steps": [
        "下载官方 Compose 和环境文件，把相册目录与数据库存储位置分开。",
        "设置数据库密码并启动容器，创建管理员账号，保留本地机器学习服务。",
        "上传几张公开风景照，等索引完成后按画面中的物体搜索。"
      ],
      "privacy": "远程机器学习服务会收到预览图，建议先核对推理地址并为原片另做备份。",
      "aliases": "照片 备份 以文搜图 人脸 相册 NAS CLIP 语义搜索",
      "guide": "https://docs.immich.app/install/docker-compose/",
      "added": "2026-12-29"
    }
  ]
};

if (typeof module !== "undefined") module.exports = localCatalog;
