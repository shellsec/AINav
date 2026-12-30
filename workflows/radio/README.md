# DUNE / 01 收音机交付实录

[查看本次成品和账单](../../radio-run.html) · [原始计时与初始摘要](../../studio-examples/radio-run/run-original.json) · [公开版执行日志和校验值](../../studio-examples/radio-run/run.json) · [交付包](../../studio-examples/radio-run/delivery.zip)

## 本机复跑

在项目根目录执行。脚本只处理这一款外观概念模型，沿用仓库内的建模代码、三页图文模板及招商卡，不会向品牌、平台或云推理服务发送内容。开始前检查以下环境。

1. Windows、Blender 4.5.18 LTS、Chrome、Node.js 与 Python。Python 环境需要 Pillow、PyMuPDF、requests、playwright。将环境变量 `BLENDER` 指向 blender.exe，或使其在 PATH 下可用。脚本也识别本机临时目录中的固定便携版本。
2. 把 `PRODUCT_LLM_HOME` 指向已配置的千问目录。目录包含 `package.json`、已装好 CPU 运行库的 `node_modules/node-llama-cpp`（本次 3.22.5）和 Qwen3-0.6B Q8_0 的 `model.gguf`。默认目录是 `%TEMP%\ainav-cup399\llm`。脚本校验权重文件 SHA-256，值见 [produce.py](produce.py)。
3. 依照 [MOBIUS 本机配置](../product/mobius-local.md) 启动已有的 INT4 文本判断服务。本次采用 24 个 CPU 线程。先检查本机服务，再开始新的一轮。

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8899/health
$out = Join-Path $env:TEMP ("ainav-radio-" + [guid]::NewGuid().ToString("N"))
python -u -B -X utf8 workflows/radio/produce.py --out $out
Get-Content -Encoding utf8 (Join-Path $out "run.json")
```

每次使用新目录。若流程中断，已完成的步骤会留在该目录。缺少本地模型时会报错，不会切换成模拟结果。脚本使用 Python 断言做部分检查，运行时保持默认调试检查开启。计时从启动 Blender 到打包检查结束，包含各子进程启动和退出，排除最后的日志摘要和静态站点报表构建。

## 公开版与原始记录

本机目录可能保存在 Blender 的场景设置及渲染图注释中。公开副本已经移除这些路径，重新封装嵌入图片的 PDF、JSON 和交付包，并核对画面和模型尺寸。`run-original.json` 保留实跑原始摘要，`run.json` 中的文件校验值对应公开副本。复跑生成的文件仍属于本地原件，公开前请检查场景设置、图片注释及压缩包内嵌文件。

## 如何审查

- [blender_step.py](blender_step.py) 导入 [几何脚本](../../studio-examples/blender/build.py)，新建场景并导出 GLB，另一进程重新打开场景出主图和灰模，回读检查。随后 [相机脚本](../../studio-examples/radio-media/render.py) 从同一个 BLEND 渲染四张图。
- [editor.mjs](editor.mjs) 将尺寸和外观事实送入本机千问，使用候选标题与结构化输出。文字模板在 [publish_local.py](publish_local.py)，其中的后续判断只审查文字，不验证实物、授权或流量。没有任何自动发布动作。
- 三页商单 JPEG、招商卡 PDF、可导入的 JSON、CSV 和模拟邀请函都来自本轮输入。账号、统计数据与报价是虚构示例，不可作为业绩使用。提案 PDF 的两档套餐不计入本次制作费。社交审核表是等待人工填写的模板。
- `delivery.zip` 含 14 项，`run.json` 还记录中间文件的字节数和摘要。执行 `python -B -X utf8 workflows/radio/report.py studio-examples/radio-run` 可以按原始记录重新核验页面使用的文件并生成 `report.js`。该步骤不调用模型，不改变运行计时。
- 原始记录受换行格式影响，保留文件原始字节。项目级验证可执行 `node --test scripts/test-studio-radio-*.cjs`。

页面中的预估人工、渠道费、功耗和报价均可修改。单次推理速度和渲染耗时受机器负载、版本和热启动状态影响。演示没有测量用电量、签收或回款，无法从该记录推导真实利润。
