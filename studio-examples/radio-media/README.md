# 把同一件模型做成三张桌面设计图文

这是 DUNE / 01 的内部品牌合作样稿。AI 助手参与选题、文案和脚本编写。本机 Blender 用已有的 [三维场景](../blender/scene.blend) 渲染四个视角，浏览器排成三张竖版图。过程中没有实物拍摄、实机试用、对外发布或调用付费发布接口。

[完整交付包](sample.zip) 包含 [封面](01.jpg)、[正面细节](02.jpg)、[背面](03.jpg)、[文案](copy.txt)、[授权与复盘表](review.csv) 和 [整改记录](audit.md)。表中没有虚构阅读量、成交或收入。请先核对文案与授权，再考虑用于真实合作。

## 在本站项目里重新出图

先备好 Python 3.10、Chrome 和 Playwright。本机使用 Playwright 1.53.0、Noto Sans SC、Arial、Georgia 字体，其他环境的换行可能不同。运行会覆盖本目录生成物和计时文件，请先保留需要的版本。在项目根目录执行以下命令，复用现成的四张视图。

```powershell
python -X utf8 -m pip install playwright==1.53.0
python -B -X utf8 studio-examples/radio-media/build.py
```

如需重新生成四个视角，请准备 Blender 4.5.18 LTS，将可执行文件加入 PATH 或用环境变量 BLENDER 指定路径。模型及测量数据来自相邻的 blender 目录，单独下载交付包没有这些依赖。

```powershell
python -B -X utf8 studio-examples/radio-media/build.py --render
```

[渲染脚本](render.py) 用 CPU 的 12 个线程依次渲染封面、刻度与旋钮、网罩、背面，保留场景源文件不动。[版式](layout.html) 使用 Chrome 输出 JPEG。[生成脚本](build.py) 对照模型记录复核尺寸和孔数，并验证画幅、披露文字和 ZIP 内容。更换产品时须修改镜头、型号、核对依据和文案，不能直接用收音机模板宣称新商品的参数。

[本机计时](metrics.json) 的 run 只记录本次脚本时长。renderedInThisRun 为 true 时，run 包含 Blender 启动和四张渲染，不要重复累计 plates。为 false 时，plates 保留上次渲染的分项耗时。两个模式都不计原始建模、选题、写稿、开发排版、人审和沟通。重跑后务必检查遮挡、图文是否相符以及标题是否清晰。
