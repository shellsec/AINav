# DUNE / 01 橘白桌面收音机

客户希望看到一台适合书桌的小型收音机，保留机械调频的触感，网页可以从各个方向查看。这里用 Blender 原生几何、材质和三盏柔光灯完成外观提案。机壳、旋钮和按键可在源文件内分别选取、改色或调整。

![橘白收音机成片](hero.jpg)

## 交付和验收

| 文件 | 可核对的内容 |
| --- | --- |
| [scene.blend](scene.blend) | 可编辑的 Blender 4.5.18 LTS 场景。包含相机、灯光与地面，已重开检查，无外部贴图或字体依赖 |
| [model.glb](model.glb) | 网页用产品模型，Y 轴朝上，正面朝 +Z，单位米。含 90 个网格、11 种材质和 100,532 个三角面，未包含摄影棚 |
| [hero.jpg](hero.jpg) | 1440 × 1080 橘白配色成片，右前方视角，Cycles CPU，最高 28 采样 |
| [wire.jpg](wire.jpg) | 1280 × 960 左前方灰模图。可见圆角、凸起件与网孔，用于复核外形，文件内为实心灰模渲染 |
| [turntable.mp4](turntable.mp4) | 896 × 672，24 帧/秒，6 秒无声 H.264。相机环绕真实模型一周，144 帧单独渲染 |
| [metrics.json](metrics.json) | 两种格式的实测外廓、分步耗时、网格统计、文件尺寸和 SHA-256 |
| [build.py](build.py) | 建模、导出、渲染、检查及打包脚本。使用 Blender 内置 Python 和 bpy |

## 造型与边界

外廓宽 180 mm、深 90 mm、高 100 mm，包含脚垫和外凸的控件。前面板有 517 个带倒角的网孔和独立深色衬层，调谐旋钮有 104 道滚花，顶面有 3 个模式键及电源拨键。翻至背面可核对固定螺钉、条形开槽造型和 USB-C 接口造型。

这份模型面向电商展示和外观评审。它没有内部电路、实际音频功能、机械配合或制造公差。用于生产或 3D 打印时，仍需工程设计和可制造性检查。材料为数字外观模拟，不代表实物色样。网页环境光与 Cycles 棚灯不同，颜色和反射可能有差异。

![灰模与真实网孔](wire.jpg)

## 本机复现

在解压后的目录打开终端，使用 [Blender 官方便携版](https://download.blender.org/release/Blender4.5/) 的 blender.exe。以下示例假设已把可执行文件加入当前终端的 PATH，也可将 blender 替换为实际路径。普通建模和静帧只使用 Blender。制作视频还需 PATH 中的 FFmpeg，或将 FFMPEG 环境变量设为具有 libx264 编码器的可执行文件路径。

~~~powershell
# 只验证当前文件，重新打开场景，重新导入 GLB，读取两张图的尺寸
blender -b --factory-startup -t 32 --python-exit-code 1 -P build.py -- --verify

# 生成独立预览
blender -b --factory-startup -t 32 --python-exit-code 1 -P build.py -- --preview --out ./preview

# 重新建模、渲染两张图片、检查、打包
blender -b --factory-startup -t 32 --python-exit-code 1 -P build.py -- --out ./stills

# 另加 144 帧环绕视频
blender -b --factory-startup -t 32 --python-exit-code 1 -P build.py -- --turn --out ./delivery
~~~

使用空输出目录以保留已有交付。若未传 --out，结果将写入脚本所在目录。打开 scene.blend 后按 F12 可重复渲染主镜头。修改 build.py 中的配色、尺寸或相机参数可以批量生成变体。改变外廓规格后也要同步调整 verify 函数中的尺寸验收值。

## 计时口径

实测设备为双路 Intel Xeon E5-2699 v3，Blender 使用 32 个 CPU 线程。静帧这轮记录的脚本阶段合计 29.139 秒，包括建模、布光、源文件保存、GLB 导出、两张图渲染和复核。视频渲染在单独的 Blender 进程并行运行。metrics.json 的 totalSeconds 是各个脚本阶段的耗时之和。它不包含下载软件、编写脚本、设计取舍、人工校对或打包等待，不适合作为客户总交期。不同机器和同时运行的其他任务会影响耗时。
