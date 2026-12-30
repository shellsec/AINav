# 商品上新制作台 · 本机运行手册

在 [制作台](http://127.0.0.1:8791/studio-lab.html#product) 输入一句含明确品名的需求，上传一张有权使用的单品实拍。默认由本机 n8n 编排，千问拆单、写稿、核稿，报价和验收由程序执行。一台电脑即可运行，全流程一次处理一单。

**¥399 试单范围**含一份文案、六张方图、一条 15 秒竖片、普通话配音、字幕和一轮集中微调。资料与样稿确认后约定三个工作日交付。只有商品上新支持自动制作。短剧、H5 游戏、自提小程序和 [Blender 商品建模](../../studio-lab.html#blender) 提供案例和分流入口，需单独确认范围和报价。系统不会代替客户确认、收款或发布。

## 已装环境启动

在项目根目录打开 PowerShell。启动器会复用运行中的服务，首次安装 n8n 需联网。

```powershell
python -X utf8 workflows/product/start.py --open
Invoke-RestMethod -Uri 'http://127.0.0.1:8791/api/status'
node workflows/product/n8n/start.cjs status
```

返回 `app=AINav-product` 表示接单服务已响应。`n8n` 表示编排服务就绪，`hybrid` 只表示进程读到了密钥。模型权重、工作流和密钥有效性仍需分别验证。静态站可查看样片与试算，提交新单请使用上面的本机地址。若暂时不用 n8n，执行 `python -X utf8 workflows/product/start.py --direct --open`，再在页面选择「本机脚本直跑」。

已按 [MOBIUS 独立安装说明](mobius-local.md)准备好模型和 Python 环境时，使用 `python -X utf8 workflows/product/start.py --mobius --open` 可启动或复用 8899，再从页面选择决策模型。启动器不下载权重。`GET /api/engines` 检查服务和本地主要文件是否存在，不执行推理。

### 用同一份素材复现

选择「n8n 工作流」「全部留在本机」「千问 CPU + 规则」，上传[样单原图](../../case-citrus/original.jpg)，输入以下需求。

> 水果店上新一款蜜橘，请写一份清新的商品文案，做6张方形场景图和15秒竖屏短片，含普通话配音，预算399元，含1轮修改，3个工作日交付。

建议换图时使用轮廓完整、背景干净、长边至少 1200 像素的照片，并把品名、制作预算和商品零售价写清楚。文字模型看不到照片。若页面提示复核，先核对规格、授权和草稿，再调整需求重新提交。通过检查后下载 ZIP，逐张放大看商品边缘、颜色、标识，完整播放短片，复核读音、字幕、卖点和授权后再交付。

## 各节点如何协作

[接单服务](server.py) 向本机 8792 的 `/webhook/ainav-product` 提交随机工单号和本单令牌。[n8n 工作流](n8n/product.json) 按顺序回调 8791 的 `/internal/step`。服务校验工单、令牌和顺序，再调用[生产脚本](engine.py)。直接执行模式在同一服务中按相同顺序运行。

| 节点 | 真实工作 | 复查位置 |
| --- | --- | --- |
| plan | Qwen3-0.6B Q8_0 提取信息、拟稿和三句口播，规则核价，判单模型核对草稿。遇到疑问即停 | `plan.json`、`quote.txt`、`copy.txt` |
| visual | U²-NetP 抠图，Depth Anything V2 Small 推断相对深度，C++ 合成六张方图。LCM DreamShaper v7 INT8 为第五图和首镜生成背景 | `visual.json`、`photos/` |
| voice | Misaki 转音素，Kokoro-82M 合成普通话，逐句对齐三个五秒镜头 | `voice.json`、`voice.wav`、`captions.srt` |
| video | 单张照片结合深度做 2.5D 视差动画，FFmpeg 合成 1080 × 1920、24 fps 竖片。未使用视频扩散模型，无法还原背面 | `video.json`、`video.mp4` |
| pack | 检查六张 1024 × 1024 JPEG 大小与去重、音频时长、三条字幕、视频规格和全片解码。压缩后逐项回读核对 SHA-256 | `report.json`、`delivery.zip` |

ZIP 只含报价草案、文案、六张图、WAV、SRT 和 MP4，共 11 个文件。技术验收无法识别商品错配、夸大功效或版权问题。`PRODUCT_DIFFUSION` 默认 `auto`，扩散权重缺失或子进程失败时可改用程序绘制背景。设为 `1` 强制启用扩散，`0` 关闭。以 `visual.json` 的 `plate.model` 为准。

### 判单和混合模式

- [判单测试台](http://127.0.0.1:8791/decision-model-plan.html#mobius) 可以只测文字。默认千问 CPU 加显式规则，保留模型原分类和命中词，置信度留空。动作 `produce` 表示可以继续商品制作，`route` 表示转业务，`review` 表示人工核对。后两者在商品流程均停止出图。
- 可选 [MOBIUS-1 Flash](mobius-local.md) 只负责分流与核稿，写稿仍需千问。先单独部署[本机文本适配器](mobius_api.py)，检查 `http://127.0.0.1:8899/health`，再显式选择该模型。[判单代码](decision.py) 请求 `/v1/decisions`，默认模型 `vllm-sr/mobius-1-flash-INT4`。分类置信度低于 0.85、额外要求或草稿缺乏依据的概率达到 0.50，任一触发复核。阈值是试用设定，实际接单前应用已标注订单校准。服务缺失或返回异常时停止，不自动换模型。
- 本地路线将工单留在本机。可选混合模式须在启动服务前设置进程环境变量 `DEEPSEEK_API_KEY`，并逐单授权。仅本地初审通过后，向 DeepSeek 官方接口发送固定指令和提取的品名，使用 `deepseek-flash` 改写正文，再在本机复核。照片、完整需求、口播和视频不随请求发送。品名也可能含敏感信息，先脱敏。失败即停，已发出的请求可能计费。按返回 token 量估算用量，以实际账单为准。下方实测均未调用付费接口。

## 本机接口与数据保留

基址为 `http://127.0.0.1:8791`。以下 POST 均需要同源 `Origin: http://127.0.0.1:8791` 和 `X-AINav: studio`。

| 接口 | 请求与结果 |
| --- | --- |
| `GET /api/status` | 接单服务、n8n 和密钥配置状态 |
| `POST /api/decide` | JSON 含 `brief` 3–600 字，可选 `copy` 最多 600 字、`engine` 取 `qwen` 或 `mobius`。返回分类、动作、理由、置信度和耗时。MOBIUS 忙时返回 429，连接失败或服务异常返回 503，超时返回 504 |
| `POST /api/jobs` | multipart 表单含 `brief` 3–600 字、`image` 单张静态 JPG/PNG/WebP，至多 12 MiB，短边至少 180，最多 3200 万像素。`route` 选 `n8n` 或 `direct`，`mode` 选 `local` 或 `hybrid`，`decision` 选 `qwen` 或 `mobius`，均默认前者。混合模式还需 `consent=yes`。接受返回 202 和 `job`，已有任务或 n8n 未就绪返回 409 |
| `GET /api/jobs/<job>` | 读取报告。`queued`、`running` 期间可轮询。`review`、`failed`、`done` 都是终态 |
| `GET /api/jobs/<job>/delivery.zip` | 仅 `done` 可下载，校验值见 `pack.sha256` |
| `GET /api/jobs/<job>/approval` | 核验已完成工单的交付包，再读取当前版本 `revision` 和意见记录 `history` |
| `POST /api/jobs/<job>/approval` | JSON 含当前 `revision`、包的 `sha256`、`reviewer` 别名 1–40 字、`verdict` 取 `approved` 或 `changes`、`note` 意见 1–300 字。版本过时或摘要不符返回 409 |

网页提交新单时生成随机请求头 `X-Order-Key`，值为 32 位小写十六进制字符。提交后丢失响应，可在本次会话用同一键和原始参数重试，服务返回原工单号和 202。换图或修改参数后复用旧键会返回 409。明确新开一单才换键。混合模式会记录逐单授权，授权记录不能证明接口是否扣款。服务重启后仍需人工核对中断的生产任务。

### 本机复核演练

本次蜜橘测试采用千问和 n8n。主动丢弃第一次提交的响应，按原键重试并刷新页面后仍取回同一张工单，实际制作耗时 103.172 秒。与下方其他批次分开计时。进入[生产与验收](../../studio-line.html#review)登记退回意见并刷新，确认历史保留。选用另一版 ZIP 时，页面阻止了提交。意见保存在本机 `approval.json`，仅用于内部检查，客户签样和收款仍需单独办理。

在项目根目录可用[交付包校验器](../harness/verify-delivery.py)与[三维尺寸校验器](../harness/check-model.py)复查公开样例。外廓校验只覆盖展示尺寸，无法判断机械装配公差。

```powershell
python -X utf8 workflows/harness/verify-delivery.py case-citrus/mobius-actual.json case-citrus/mobius-delivery.zip --json
python -X utf8 workflows/harness/check-model.py studio-examples/blender/model.glb --size-mm 180 90 100 --tolerance-mm 1 --json
```

### 工作目录与权限

默认目录 `%TEMP%\ainav-product\jobs\<job>`。可在启动前设置 `AINAV_JOBS` 指向网站目录外的绝对路径。上传图按方向校正并重编码，长边最多 2500 像素，透明区域铺白。目录保留 `input.jpg`、客户原话、报告、分步日志、媒体与中间数据。系统清理临时文件可能导致丢失，服务也没有自动到期删除保证。请及时下载并按客户约定清理。

服务面向可信单用户，没有账户隔离。知晓工单号的本机进程可读取图片和报告。勿公开工单号、运行目录、密钥、数据库或日志，勿将 8791–8793、8899 映射到公网。n8n 不接收照片、客户原话或官方密钥，执行期间 SQLite 可能暂存标识和令牌。编辑器与公共 API 已关闭，8793 为内部任务端口。见 [n8n 安装、许可和隔离联调](n8n/README.md)。

## 手动停止与重启

先等待当前任务结束并下载产物。关闭网页不会关停后台进程。重启会丢失运行中任务的调度状态，无法自动续跑。以下命令核对启动记录、监听进程和项目路径后才停止服务，兼容 Windows 虚拟环境的子进程。

```powershell
$homeDir = Join-Path $env:TEMP 'ainav-product'
$studioPid = [int](Get-Content -Raw -LiteralPath (Join-Path $homeDir 'studio.pid'))
$scriptPath = (Resolve-Path -LiteralPath '.\workflows\product\server.py').Path
$listener = Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 8791 -ErrorAction Stop
$proc = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
if (-not $proc -or $proc.Name -ne 'python.exe' -or
    $studioPid -notin @($proc.ProcessId, $proc.ParentProcessId) -or
    -not $proc.CommandLine.Contains($scriptPath)) { throw '进程与本项目不符，未停止' }
Stop-Process -Id $proc.ProcessId -ErrorAction Stop
node workflows/product/n8n/start.cjs stop
```

调整服务代码、路径或密钥后，重新执行启动命令。仅更新 n8n 流程时可运行 `node workflows/product/n8n/start.cjs restart`。单独在前台启动的 MOBIUS 在其终端用 Ctrl+C 停止。日志见 `%TEMP%\ainav-product\studio.log` 和 `n8n\service.log`。若回调超过 90 秒未到达，先查工作流和连接。回调 409 也可能表示主动转人工，先看工单报告。流程没有自动重试。

若通过后台启动器加载了 MOBIUS，关闭页面后权重仍在内存中。需要释放这部分内存时，等判单结束后在项目根目录执行以下 PowerShell。这里仅关停本项目的 8899 服务，不影响千问与 n8n。

```powershell
$modelDir = if ($env:MOBIUS_HOME) { $env:MOBIUS_HOME } else { Join-Path $env:TEMP 'ainav-product\mobius' }
$modelPid = [int](Get-Content -Raw -LiteralPath (Join-Path $modelDir 'mobius.pid'))
$entry = (Resolve-Path -LiteralPath '.\workflows\product\mobius_api.py').Path
$socket = Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 8899 -ErrorAction Stop
$modelProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($socket.OwningProcess)"
if (-not $modelProcess -or $modelProcess.Name -ne 'python.exe' -or
    $modelPid -notin @($modelProcess.ProcessId, $modelProcess.ParentProcessId) -or
    -not $modelProcess.CommandLine.Contains($entry)) { throw '进程与本项目不符，未停止' }
Stop-Process -Id $modelProcess.ProcessId -ErrorAction Stop
```

## 在新电脑重建环境

样机为 Windows x64，双路 Xeon E5-2699 v3、128 GiB 内存，生产流程只用 CPU。已用 Python 3.10.20、Node.js 24.15.0、npm、n8n 2.50.21、支持 OpenMP 的 g++、FFmpeg 和 ffprobe。将这些命令加入 PATH，确认 FFmpeg 支持 rawvideo、libx264、libass，安装中文字体。样机使用 Noto Serif SC、微软雅黑及 Arial。首次下载依赖和权重需联网。

1. 按[千问安装说明](../cup399/llm.md)准备 `%TEMP%\ainav-cup399\llm` 的 `model.gguf` 和 node-llama-cpp 3.22.5。按 [Kokoro 文件清单](../cup399/tts.md)将三个文件放到 `%TEMP%\ainav-cup399\tts`。只需安装部分，无需执行陶杯案例脚本。自定义路径见[文字和语音说明](plan-voice.md)。
2. 在项目根目录建立独立 Python 环境。下列命令适用于全新目录，已安装的样机可跳过。

```powershell
$base = Join-Path $env:TEMP 'ainav-product'
python -m venv "$base\venv"
$py = Join-Path $base 'venv\Scripts\python.exe'
& $py -m pip install Flask requests Pillow==11.2.1 numpy==1.26.4 scipy==1.15.3 onnxruntime==1.20.1 opencv-python-headless==4.11.0.86 pypinyin==0.54.0 jieba==0.42.1 ordered-set==4.1.0 setuptools==80.9.0
& $py -m pip install --target "$base\voice" --no-deps misaki==0.9.4 cn2an==0.5.24 proces==0.1.7
& $py -m pip install --target "$base\visual\extra" --no-deps openvino==2025.3.0
& $py -X utf8 workflows/product/visual-setup.py
& $py -X utf8 workflows/product/visual-setup.py --check
& $py -B -X utf8 workflows/product/test_service.py
& $py -X utf8 workflows/product/start.py --open
```

3. 后续使用同一个虚拟环境的 `python.exe` 启动。视觉权重约 1.08 GB，可按[成像说明](visual-models.md)改目录或省略扩散。临时目录被清理后需重新准备。单元测试无法覆盖实机推理，首次安装后再用样单验证整条链路。

## 蜜橘样单实测与利润试算

2026 年 12 月 30 日，使用同一份输入走 n8n 本地路线。计时单位为秒。

| 运行 | 拆单与文案 | 方图 | 配音 | 竖片 | 验收打包 | 服务总时长 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [首次成功](../../case-citrus/report.json) | 8.610 | 32.328 | 23.609 | 30.766 | 3.297 | **99.063** |
| [增加千问判单](../../case-citrus/classified.json) | 13.297 | 29.312 | 22.687 | 30.734 | 3.344 | **99.860** |
| [MOBIUS 判单与核稿](../../case-citrus/mobius-actual.json) | 29.531 | 28.156 | 21.906 | 30.062 | 3.313 | **113.422** |

最后一次成功的判单和核稿占 20.5666 秒，使用已启动的 MOBIUS 服务。n8n 内部为 113.028 秒。对应[交付包](../../case-citrus/mobius-delivery.zip)的 11 份文件与首次成功内容相同，ZIP 的文件时间及归档摘要另计。按同样假设，成本 ¥109.9057，税前结余 ¥289.0943。此前配音后替换报告发生 Windows 文件占用错误，见[中断及修复时间线](../../case-citrus/mobius-retry.json)。

总时长从接单接口开始处理到验收打包结束，包含输入处理、模型加载和调度间隔，未计安装、浏览器操作、人工沟通、审核及修改。首轮成功的 [n8n 内部耗时](../../case-citrus/n8n-runs.json) 98.676 秒已包含在总时长内。第二次成功的千问判单用时 4.2589 秒，已包含在拆单阶段。两次负载不同，无法用总时长相减估计模型速度。之前两次执行中断，未累计在成功样单里。其中一次[故障](../../case-citrus/retry.json)由精简版 FFmpeg 不支持 rawvideo 引起，调整 PATH 顺序后重新提交。

**按 ¥399 报价，估算成本 ¥109.905，税前结余 ¥289.095。** 假设人工 35 分钟 × ¥60/小时，平台费 10% 为 ¥39.90，整机 ¥6,000 分摊 300 单为 ¥20，其他 ¥15，本地 API 费 ¥0。电费以 300 W × 99.063 秒 ÷ 3,600,000 × ¥0.60/度估算，约 ¥0.005。功耗和人工来自假设，未计失败重跑、超范围返工和税费。页面试算不修改服务报价。此为[演示交付包](../../case-citrus/delivery.zip)，没有实际成交或回款记录。
