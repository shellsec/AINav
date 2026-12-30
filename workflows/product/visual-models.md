# 本地商品成像与视频

只需单件商品实拍。建议长边至少 1200 像素，轮廓完整、背景整洁、光照均匀。单张照片无法提供背面信息。透明瓶、反光金属、镂空、毛发、强投影、多件叠放及被裁切的商品尤其需要终审。

## 实际执行的模型与工作

| 阶段 | 本机组件 | 作用 |
| --- | --- | --- |
| 分离商品 | [U²-NetP](https://github.com/xuebinqin/U-2-Net) 的 [rembg ONNX 权重](https://github.com/danielgatis/rembg/blob/main/rembg/sessions/u2netp.py) | 320 × 320 预测轮廓。对白底商品再检查中性背景和边缘。 |
| 相对深度 | [Depth Anything V2 Small](https://github.com/DepthAnything/Depth-Anything-V2) 的 [ONNX 量化权重](https://huggingface.co/onnx-community/depth-anything-v2-small) | 输出相对深度图供短基线视差与明暗处理使用。不能反推出实际尺寸。 |
| 场景底图 | [LCM DreamShaper v7 INT8](https://huggingface.co/OpenVINO/LCM_Dreamshaper_v7-int8-ov)，基于 [原始模型](https://huggingface.co/SimianLuo/LCM_Dreamshaper_v7) | OpenVINO Runtime 在本机 CPU 运行四步扩散，按商品类别选用绿植或室内场景。只为第 5 张图和第一段镜头生成背景，实物主体沿用用户照片。 |
| 商品合成 | [visual-scene.cpp](visual-scene.cpp) 和 OpenMP | 以六种构图输出高清方图。展台、球体、投影、渐变、局部光照等元素由本机代码绘制。 |
| 短片 | [visual.py](visual.py)、C++ 渲染器、[FFmpeg](https://ffmpeg.org/) | 复用实拍轮廓和深度。三个五秒镜头，各 120 帧，24 fps，1080 × 1920。程序渲染单视角的 2.5D 动画，配上标题、字幕及普通话音轨。未运行文生视频或图生视频扩散模型。 |

## 准备环境

实测 Windows x64、Python 3.10、支持 OpenMP 的 g++、带 libass 和 libx264 的 FFmpeg。把两个命令加入 PATH，或用 FFMPEG 指定 ffmpeg.exe 的完整路径。标题和字幕使用 Noto Serif SC、Microsoft YaHei、Arial，换环境需要复查中文字体。

建议使用与其他生产节点相同的独立 Python 环境。在仓库根目录执行如下命令。首次下载约 1.08 GB 权重，下载脚本校验 SHA-256。若只需程序化背景，可在最后两条命令后都加上 --basic，并省略 OpenVINO 安装。

```powershell
python -m pip install numpy==1.26.4 opencv-python-headless==4.11.0.86 onnxruntime==1.20.1 requests
$env:PRODUCT_VISUAL_HOME = Join-Path $env:TEMP "ainav-product/visual"
python -m pip install --target "$env:PRODUCT_VISUAL_HOME/extra" --no-deps openvino==2025.3.0
python -X utf8 workflows/product/visual-setup.py
python -X utf8 workflows/product/visual-setup.py --check
```

默认从 GitHub、Hugging Face、ModelScope 下载。LCM 可用 --hf 切到 Hugging Face。--check 只检查本地已有文件。使用自定义 PRODUCT_VISUAL_HOME 时，请让服务进程继承同一个值。默认缓存放在系统临时目录，清理系统临时文件后需要重新安装。

- PRODUCT_DIFFUSION=1 要求启用本地扩散。设为 0 时显式使用程序化背景。默认 auto 在未下载扩散模型或其进程返回非零状态时，保留分割和深度，切换成程序化背景。实际启用情况见 visual.json 的 plate.model。
- PRODUCT_THREADS 控制本机 C++ 渲染器的线程数，默认 22，按逻辑处理器个数限幅。视觉工作流无需 CUDA 和外部 API 密钥。
- OpenVINO GenAI 管线在测试机加载时异常，正式实现直接使用 OpenVINO Runtime 及 [visual-plate.py](visual-plate.py) 中的 LCM 调度。仅处理内置英文场景提示词。正式运行时不联网下载模型、不发送商品图片和订单，OpenVINO 遥测模块已在子进程中禁用。

## 复现或排错

页面启动的每个任务有自己的工作目录。先由计划节点写出 plan.json 和 input.jpg，再运行 visual；配音节点完成 voice.wav 与 captions.srt 后运行 video。两步都会重写该任务目录中的对应产物，请用副本测试。

```powershell
python -X utf8 workflows/product/visual.py visual "<任务目录>"
python -X utf8 workflows/product/visual.py video "<任务目录>"
```

visual.json 包含本机模型、底图提示词、构图清单和各步计时。video.json 记录每镜的渲染与编码耗时，编码器与渲染器通过管道同时工作。工作目录的 .stage 包含本机编译的渲染器和图像中间数据，不供外发。仅在自己用服务创建、且内容可信的任务目录内复跑，不运行客户提交的程序。

正式商业使用前，请核对照片、生成素材、底座模型和字体的使用范围，逐张查看商品形态、颜色、文字和轮廓，并完整试听短片。
