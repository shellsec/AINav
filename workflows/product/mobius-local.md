# MOBIUS-1 Flash · 本地 CPU 决策服务

这个服务用于工作室的文本分单、额外需求识别和草稿核查。商品图、短片、配音由独立的制作节点处理。模型评分只作为复核信号，无法替客户确认授权、商品参数或付款。

## 399 元蜜橘工单实测

在双路 Intel Xeon E5-2699 v3 上以 24 个 CPU 线程运行，使用 PyTorch 2.13.0+cpu 和 Transformers 5.17.0。模型加载后，直接从工作室的 [decision.py](decision.py) 发起第一笔请求。

> 给蜜橘做商品上新文案、6 张方图和一条 15 秒竖屏广告，含普通话配音，预算 399 元。

| 测量项 | 首次实测 |
| --- | --- |
| 离线启动 | 文件校验 18.2765 秒，模块导入 8.0375 秒，模型加载 1.7701 秒 |
| 单次判单 | 13.7641 秒，包含本机 HTTP、推理和业务规则检查，未计入冷启动 |
| 分类 | `product`，置信度 0.997698，额外要求概率 0.149074 |
| 工作室动作 | `produce`，允许进入制作环节。未提供草稿，本次未评估文案真实性 |
| 进程工作集 | 首次判单后观测到峰值约 10.77 GiB，随文本长度、线程数和并发情况变化 |

这一次测量只覆盖分单，一条样本无法估算分类准确率或整单制作时间。要复测，在服务启动后从项目根目录使用工作室的 Python 运行下面的命令，或把上述原话粘贴至[判单测试台](http://127.0.0.1:8791/decision-model-plan.html#mobius)并选择 MOBIUS。

```powershell
python -B -X utf8 -c "import sys; sys.path.insert(0,'workflows/product'); import decision; print(decision.decide('给蜜橘做商品上新文案、6 张方图和一条 15 秒竖屏广告，含普通话配音，预算 399 元。',engine='mobius'))"
```

## 核实的版本和设备条件

- [官方 Flash 模型卡](https://huggingface.co/vllm-sr/mobius-1-flash)把它称为 9B Loop Transformer，基于 Qwen3.5。模型卡示例需要 Transformers 5.17 以上和定制 Python 模块。官方也提供[单独的 INT4 权重](https://huggingface.co/vllm-sr/mobius-1-flash-INT4)。
- [Semantic Router 的 Flash 部署说明](https://vllm-sr.ai/docs/model-runtime/supported-models/mobius/mobius-1-flash/)列出 CPU 和 GPU 两条路径，标准版本在 CPU 使用 FP32，权重约 33.6 GB。官方对照检查覆盖特定 AMD GPU，CPU 的状态为 unverified。本机能运行与通过官方 GPU 对照检查是两件事。
- 这里使用 `vllm-sr/mobius-1-flash-INT4` 的**文本核心**。4 个主分片合计 5,937,173,264 字节，连同词表、读出层、配置和代码共 5,954,453,497 字节。只下载文本决策所需文件，未下载视觉塔、PDF、视频或六套扩展。磁盘空间还需预留安装环境、下载分片和拼接临时文件，建议使用至少有 15 GB 可用空间的分区。
- 本适配器基于[官方 PyTorch 模型代码](https://huggingface.co/vllm-sr/mobius-1-flash-INT4/blob/main/modeling_mobius.py)，使用 `device_map="cpu"`、`dtype=torch.float32`、`extensions=False` 和 `local_files_only=True`。INT4 线性层在 CPU 上分块解包，乘法按 FP32 计算。下载包大小不能代表运行内存，GPU 性能数字也不能推算 CPU 耗时。
- 下载器固定 [ModelScope 的版本](https://modelscope.cn/models/vllm-sr/mobius-1-flash-INT4/tree/c60b2da35931ebe2203eff2805d997797a1f160e)和 [Hugging Face 的版本](https://huggingface.co/vllm-sr/mobius-1-flash-INT4/tree/b80dd0a0c4114d877f6028a2162efae7212431e5)。[清单](mobius-int4.json)固定 24 个文件的大小和 SHA-256，含 11 个自定义 Python 模块。已对照上游版本检查依赖、加载流程、文件访问和网络相关代码。启动时对缓存重新验哈希，只有清单中校验通过的 Python 源码才会复制到隔离的临时包中导入。无需打开自动信任远程代码。

## Windows 安装

先在项目根目录打开 PowerShell。已有同一份环境和权重时，跳过下载和安装，直接执行下一节。默认缓存位于当前用户的临时目录，系统清理后可能需要重新下载。也可事先把 MOBIUS_HOME 指向持久的本地目录。

```powershell
$env:MOBIUS_HOME = Join-Path $env:TEMP "ainav-product/mobius"
$venv = Join-Path $env:MOBIUS_HOME "venv"
py -3.10 -m venv $venv
$py = Join-Path $venv "Scripts/python.exe"
& $py -m pip install --only-binary=:all: torch==2.13.0 transformers==5.17.0 numpy==1.26.4 pillow==12.3.0
& $py -m pip check
& $py -I -B -X utf8 workflows/product/mobius-fetch.py
```

[下载脚本](mobius-fetch.py)只下载、拼装和校验模型文件。默认使用 ModelScope，传入 `--source hf` 可改用 Hugging Face。传入 `--workers 4` 可降低并发。下载中断后重跑同一条命令可复用已落盘的分片。若上游更新导致摘要不符，应保留原文件另查版本，避免混搭代码和权重。

## 离线启动和检查

```powershell
$env:MOBIUS_HOME = Join-Path $env:TEMP "ainav-product/mobius"
$py = Join-Path $env:MOBIUS_HOME "venv/Scripts/python.exe"
$env:MOBIUS_MODEL = "vllm-sr/mobius-1-flash-INT4"
$env:MOBIUS_THREADS = "24"
& $py -I -B -X utf8 workflows/product/mobius_api.py --imports
& $py -I -B -X utf8 workflows/product/mobius_api.py --check
& $py -I -B -X utf8 workflows/product/mobius_api.py
```

第一条检查模型代码和依赖，只导入模块。第二条离线核对全部 24 个文件。最后一条验证文件、加载权重，并在 `127.0.0.1:8899` 启动服务。仅限可信的单用户环境，其他本机进程也可调用此端口。在前台运行时按 Ctrl+C 结束。CPU 线程越多未必越快。

要在没有模型的机器上检查接口限制和文件校验，运行 `python -B -X utf8 workflows/product/mobius-test.py`。此测试不做推理。

另开终端，执行下面的实际请求。

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8899/health
$payload = @{
  model = "vllm-sr/mobius-1-flash-INT4"
  state = "给蜜橘做商品上新文案、6 张图和一条 15 秒竖屏广告，含普通话配音。"
  questions = @{
    team = @{
      type = "choice"
      instructions = "这笔工单适合哪一类业务？"
      criteria = @{ product = "商品上新宣传" ; game = "互动小游戏开发" }
    }
    rush = @{ type = "noul" ; instructions = "客户是否明确要求加急？" }
  }
} | ConvertTo-Json -Depth 6
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8899/v1/decisions -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($payload)) | ConvertTo-Json -Depth 7
```

[本地适配器](mobius_api.py)仅实现工作室需要的文本接口。接受一个非空文本 state 和 1 至 4 个 choice 或 noul 问题。不支持媒体路径、外部 URL 加载、资产、扩展、生成式聊天或自动下单。一次处理一笔，忙时返回 429。GET /health 提供模型名、线程、运行版本、导入与加载时间。POST /v1/decisions 的 seconds 只计算模型判断，工作室调用端另计网络和检查时间。

choice 对象的 probabilities 是各选项预测分布。confidence 对最高选项概率做了归一化，均匀分布对应 0，确定单选对应 1。noul 是肯定答案的预测概率。请使用真实业务样本校准拦截阈值，保留人工审核。

如已有完整的 [vLLM Semantic Router](https://vllm-sr.ai/docs/model-runtime/supported-models/mobius/mobius-1-flash/) CPU 环境，可按官方文档使用其引擎。这里的 Windows 适配器独立加载模型，不依赖 Docker、GPU 及完整路由器。切换权重时需同步工作室的实际模型名，当前适配器拒绝以 BF16 标识响应 INT4 权重。
