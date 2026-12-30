# 晨蓝陶杯 · 本机配音复跑

成片使用 [Kokoro-82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) 的量化权重和内置中文音色 `zf_xiaoxiao`，模型卡标注 Apache-2.0。输入直接使用脚本中这三句的普通话音标，无需联网合成。没有克隆真人音色。

## 准备

本次环境为 Python 3.10、NumPy 1.26.4、SciPy 1.15.3、ONNX Runtime 1.20.1、FFmpeg。把 FFmpeg 加到当前终端的 PATH，或设置 `FFMPEG` 环境变量为本机 ffmpeg.exe 的完整路径。

以下三个文件平放到 `%TEMP%\ainav-cup399\tts\`，也可用 `CUP399_TTS_MODELS` 指向其他目录。脚本对比每个文件的 SHA-256，再加载模型。

- [model_quantized.onnx](https://modelscope.cn/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/master/onnx/model_quantized.onnx)
- [tokenizer.json](https://modelscope.cn/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/master/tokenizer.json)
- [zf_xiaoxiao.bin](https://modelscope.cn/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/master/voices/zf_xiaoxiao.bin)

## 运行

在项目副本根目录执行以下命令，脚本会重写该副本里的 `case399/voice.wav` 和 `case399/trace/tts-neural.json`。

```powershell
python -X utf8 workflows/cup399/tts-local.py --neural
```

本机实跑使用六个 CPU 线程，先逐句合成 24 kHz 原音，再用 FFmpeg 的 `atempo=0.90` 保持音高放慢，处理留白和淡入淡出，按 0.45、5.25、10.30 秒起始位置对齐后输出 48 kHz、16 位、单声道、15 秒 WAV。

首版在 0.82 倍语速下产生多余的句首音节。复听后改为模型 0.93 倍语速，再在合成后减速。第二句首个“圆”有轻微擦音，这次针对原始片段裁掉前 0.47 秒，包含开头静音。更换台词或音色时需同步重做音标、复核裁切点并复听成品，避免截断辅音。本案例中的音标由制作方预先给定，单改 `SCRIPT` 文本无法自动改变神经模型的读音。

去掉 `--neural` 可在装有 Microsoft Huihui Desktop 的 Windows 电脑上另做 SAPI 演示版，写入 `voice-local.wav` 和 `trace/tts.json`。这一版用于流程联调，不在正式成片中使用。
