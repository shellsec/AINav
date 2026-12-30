# 商品单的本地文字与配音

`node plan.mjs <任务目录>` 读取该目录的 request.json。输入示例如下。

```json
{"brief":"给胡桃木台灯做一组上新素材，风格安静，预算399元。"}
```

- [Qwen3-0.6B Q8_0](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF) 由 [node-llama-cpp](https://github.com/withcatai/node-llama-cpp) 用 CPU 加载。模型提取商品、风格、使用情境，再起草上新正文和口播。商品名必须能在原话中找到，程序同时识别明确的预算和规格。报价、任务范围和检查项由程序给出。语句过长时优先拆分原稿，再使用简短的通用句补位。
- 本节点按每单一款、6 张方图、1 条 15 秒竖片、普通话配音和 1 轮修改核价，套餐固定 ¥399。商品零售价与制作预算应分开表述。规格冲突保存在 warnings，草稿与实际采用的字段可以在 plan.json 中比较。模型没有读取图片，外观、卖点、数量、价格、品牌以及授权仍需审核。
- `python -X utf8 voice.py <任务目录>` 从 plan.json 的 captions 读取三句简体中文。每句至多 13 字，含标点。[Misaki](https://github.com/hexgrad/misaki) 配合 jieba、pypinyin 分词、转换拼音和音素，再由本地 [Kokoro-82M](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) 生成三段普通话。程序裁切首尾静音并以 FFmpeg 调整语速和采样率，避免超出对应的 5 秒镜头。生成 voice.wav、captions.srt 和 voice.json。英文名称、谐音和多音字需试听复核。
- 本地文字与语音脚本不请求外部接口。是否把商品名提交给官方模型另行润色，由上层调度器单独控制。节点耗时含加载和推理，tokensPerSecond 包含输入处理，外部计时还包含进程启动开销。

## 安装与测试

1. 按 [千问安装说明](../cup399/llm.md) 准备本机模型、node-llama-cpp 3.22.5 与 Windows x64 预编译包。模型与 node_modules 同放在 PRODUCT_LLM_HOME 或 CUP_LLM_HOME，默认是 `%TEMP%/ainav-cup399/llm`。
2. 按 [Kokoro 文件说明](../cup399/tts.md) 把 model_quantized.onnx、tokenizer.json、zf_xiaoxiao.bin 放在 PRODUCT_TTS_MODELS 或 CUP399_TTS_MODELS，默认是 `%TEMP%/ainav-cup399/tts`。运行时会校验三个文件的 SHA-256。把 FFmpeg 加入 PATH 或设置 FFMPEG 为程序完整路径。
3. Python 3.10 的中文前端可以隔离安装。PRODUCT_VOICE_LIB 默认使用 `%TEMP%/ainav-product/voice`。下列命令适用于新建的 Python 虚拟环境，若已有兼容依赖可复用。安装模型和软件需要网络，运行本机节点无需联网。

```powershell
python -m pip install numpy==1.26.4 scipy==1.15.3 onnxruntime==1.20.1 setuptools==80.9.0 jieba==0.42.1 pypinyin==0.54.0 ordered-set==4.1.0
$env:PRODUCT_VOICE_LIB = Join-Path $env:TEMP 'ainav-product/voice'
python -m pip install --target $env:PRODUCT_VOICE_LIB --no-deps misaki==0.9.4 cn2an==0.5.24 proces==0.1.7
```

一次任务使用一个独立目录。多次执行本节点会更新同名输出，正式接单前请按需保留历史版本。
