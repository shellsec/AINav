# 雾桥，停三十秒

直接播放 drama.mp4 即可观看带对白、环境音与内嵌字幕的 30 秒短剧。另附台本、八幅分镜预览、SRT、海报、实际计时和制作代码。

## 本地重制

在解压后的目录操作，不要覆盖唯一的成片副本。重制会替换同目录的输出文件。模型和字体不随包分发。

- 实测 Windows x64、Python 3.10。需要 FFmpeg（支持 libx264 和 AAC）与 ffprobe 在 PATH 中。可用 FFMPEG 变量指定 FFmpeg 的完整路径。
- 安装 Python 依赖。建议在独立虚拟环境使用 NumPy 1.26.4、SciPy 1.15.3、Pillow 11.2.1、opencv-python-headless 4.10.0.84、onnxruntime 1.20.1、setuptools 80.9.0、jieba 0.42.1、pypinyin 0.54.0 和 ordered-set 4.1.0。另用 `python -m pip install --no-deps misaki==0.9.4 cn2an==0.5.24 proces==0.1.7` 准备中文转音素。PRODUCT_VOICE_LIB 可以指定单独安装这些依赖的目录。
- 在 [Kokoro-82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/main) 取 onnx/model_quantized.onnx、tokenizer.json、voices/zf_xiaoxiao.bin 与 voices/zf_xiaoyi.bin。四个文件平放到同一个目录，用环境变量 PRODUCT_TTS_MODELS 指向它。制作程序先校验文件摘要。
- 字体默认从 C:/Windows/Fonts 读取 NotoSerifSC-VF.ttf、msyhbd.ttc、consolab.ttf 和 simkai.ttf，可通过 FOG_FONTS 改为已许可的本地字体目录。
- 在制作脚本目录运行 `python -X utf8 soundtrack.py` 及 `python -X utf8 film.py`。两个进程通过临时目录内的 ainav-product/fog 交换对白与声效，可以设置 FOG_CACHE 改用空的独立目录。运行期间无需联网。前者把八句对白逐句标音、合成、对时，后者绘制场景、逐帧叠加雨幕、调整取景与车门位置、渲染站牌倒计时及字幕，最后编码并解码验收。仅导出海报和分镜时可给第二条命令加 --preview。
- timings.json 记录最终音频、正式成片与验收程序耗时，不含剧本创作、代码开发、调试、人审及等待。商用前请复核音色、模型和字体的许可范围。
