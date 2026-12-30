# 晨蓝陶杯 · 399 元上新样片复跑

[客户原句](brief.txt) → [报价与 9 项派工](../../case399/trace/dispatch.json) → [成片](../../case399/morning-blue.mp4) → [交付包](../../case399/morning-blue.zip)

这是模拟订单。399 元是按接单台预设核出的报价，审核通过由脚本模拟。流程只在本机生成文件，不收款、不向客户发送。正式上架前仍须对照实物核验器形和釉色，并确认图像、配乐和音色的商用范围。

## 先准备环境

保留完整仓库结构。入口 [run.py](run.py) 会读取根目录报价模块、[n8n 模板](../studio-intake.json)、[验片脚本](../check-delivery.cjs) 及 [case399](../../case399/) 的素材和记录。仅下载客户交付包无法复跑。

1. 实测环境为 Windows x64、Xeon E5-2699 v3、Node.js 24.15、Python 3.10。将 `node`、支持 C++17 和 OpenMP 的 `g++`、`ffprobe` 放入 PATH。FFmpeg 需支持 libx264、AAC、libmp3lame 和 libass 字幕滤镜，放入 PATH 或设置 `FFMPEG` 为可执行文件绝对路径。字幕使用 Noto Serif SC、Microsoft YaHei 和 Arial，缺字体时请检查替代字形和排版。
2. 按 [本地千问说明](llm.md) 准备 node-llama-cpp 3.22.5、Windows x64 预编译包和 Qwen3-0.6B Q8_0 的 `model.gguf`。按 [本地配音说明](tts.md) 下载 Kokoro-82M v1.0 量化 ONNX、分词表和 `zf_xiaoxiao` 音色文件。准备阶段需要联网或已有缓存，复跑本身不调用远程模型。两个说明中的独立执行命令可跳过。
3. 在仓库根目录打开 PowerShell。以下目录为脚本默认值，模型放在其他位置时改成对应的绝对路径。依赖装在临时虚拟环境中。

```powershell
$env:CUP_LLM_HOME = Join-Path $env:TEMP 'ainav-cup399/llm'
$env:CUP399_TTS_MODELS = Join-Path $env:TEMP 'ainav-cup399/tts'
$env:CUP_THREADS = '24'
$venv = Join-Path $env:TEMP 'ainav-cup399/venv'
python -m venv $venv
$py = Join-Path $venv 'Scripts/python.exe'
& $py -m pip install numpy==1.26.4 scipy==1.15.3 onnxruntime==1.20.1 Pillow==11.2.1
& $py -X utf8 workflows/cup399/run.py
```

`CUP_THREADS` 只控制三维渲染线程，可按机器负载调低。入口会在系统临时目录新建 `cup-order-*` 副本，自动指定 `CUP_FILM_TMP` 和 `CUP_TTS_TMP`。控制台的 `Project copy` 给出副本位置。运行成功后查看该目录的 `case399/morning-blue.zip` 与 `case399/trace/replay.json`。失败时检查终端异常和副本根目录各阶段的 `.log`。直接运行各子脚本可能覆盖仓库原始记录。

## 哪些环节会重做

- [模型](llm.mjs) 重新提取订单字段并起草文案。[核价脚本](intake.cjs) 在 Node.js 内直接执行模板代码节点，与规则结果比对后核价、派工。无需启动 n8n 或 Ollama。原句、关键字段或 399 元报价与样单不一致时停止，避免把旧素材误配给新订单。
- 复用 [ImageGen 生成的六张场景图及提示词](../../case399/trace/images.json)、[Sound 原创配乐](../../case399/trace/score.json)、[审定文案与分镜](edit.json) 和预先标注的普通话音标。脚本按[首轮清单](../../case399/trace/package.json)校验六张 JPG 的 SHA-256。模型新写的草稿留在记录里，交付沿用定稿。换商品时需重新准备画面、音标、台词、脚本和审核依据。
- [三维渲染](film.cpp) 与[配音](tts-local.py)并行执行。杯身、杯耳与液面按参考图用代码重建，CPU 渲染三个 5 秒镜头。[后期](finish.py) 重新制作字幕、混音、编码并导出预览。[质检与打包](package.py) 核对六张不同的方图、15 秒音轨、竖屏视频 360 帧、字幕、报价与任务数，全片解码后验证 ZIP 和文件摘要。技术检查通过后仍需人工看画面、听发音。

## 两次实测怎样读

| 记录 | 实际经过时间 | 计时边界 |
| --- | ---: | --- |
| [首次制作](../../case399/report.js) | 647.141 秒 | 从首次规则收单到交付包验证完成，含并行制作、调试与审核间隔。部分环境准备早于收单。 |
| [本地复跑](../../case399/trace/replay.json) | 108.4616 秒 | 已备齐模型、图片、配乐和定稿，从创建副本到质检打包结束。 |

复跑中，模型阶段 8.0657 秒，核价派工 0.1545 秒，配音 21.8779 秒与三维渲染 78.0384 秒并行，后期 17.0111 秒，质检打包 5.1226 秒。总耗时按起止时间计算，不能将并行步骤相加。首次下载与重试另见 [LLM 准备记录](../../case399/trace/llm-setup.json) 和 [TTS 准备记录](../../case399/trace/tts-setup.json)。这些时间只反映此样片在当时机器上的执行情况。
