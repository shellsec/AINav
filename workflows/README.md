# 咖啡店上新 · n8n 接单与派工

[下载工作流 JSON](./studio-intake.json) · [打开工作室预算表](../local-studio.html)

把一段客户原话拆成有依赖关系的任务清单。模板只在手动执行时运行，默认使用固定示例，不需要安装模型或提供凭据。它不会调用渲染器、向客户发消息、收款或上传素材。

> 咖啡店上新陶杯 1 款，需要 6 张商品图和一条 15 秒竖屏短片，含普通话配音。预算 399 元，含 1 次修改。确认后 3 个工作日交付，提供已授权的商品实拍和音色。

399 元是示例中的客户预算。报价前仍需核算人工、返工、算力、授权和税费。

## 先演练一次

1. 在本地自托管 n8n 新建工作流，从右上角菜单选择 **Import from File**，选中 `studio-intake.json`。[n8n 导入说明](https://docs.n8n.io/workflows/export-import/)
2. 保持「订单设置」中的 `mode` 为 `demo`，点击 **Execute workflow**。示例回包会直接送往「核对原文与缺项」，跳过 HTTP 请求。
3. 打开「人工核对订单」的等待表单。如果浏览器拦截弹窗，可从正在等待的 Wait 节点提示中打开本次表单。核对原话、数量、预算、交期和授权后，明确选择「已核对原文与授权，生成清单」并提交。不要分享表单链接。
4. 回到编辑器，在「派工清单」查看 JSON。示例共 9 项，含文案、商品图、人工选图、3 个 5 秒镜头、配音、合成和交付前终审。每项的 `dependsOn` 表示先完成哪些任务。退回、超时 24 小时或未收到明确同意时，`tasks` 为空。

[Wait 表单](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.wait/)的演示配置没有身份验证，仅用于可信本机。多人使用时需在 Wait 节点启用认证、限制访问范围，并记录审核人。请使用脱敏材料，按需限制执行数据的保存和访问。

## 换成自己的需求

- 在 Ollama 主机上用 `ollama list` 查看已装模型。默认示范标签为 [gemma4:e4b](https://ollama.com/library/gemma4)，也可填写本机支持结构化输出的其他模型标签。检查模型许可与可用内存。需要强制本地推理时，为 Ollama 服务设置 `OLLAMA_NO_CLOUD=1` 并重启。[Ollama 本地模式](https://docs.ollama.com/faq)
- 打开「订单设置」的 Edit Fields 面板，将 `mode` 改为 `local`，填好 `model`，把脱敏原话粘贴到 `customerBrief`。三个字段都保持 **Fixed** 固定文本模式。原话留空会停止执行。演示模式始终使用固定原文。
- 「本机 Ollama」默认请求 `http://127.0.0.1:11434/api/chat`。若两个服务位于同一个 Docker 网络，把主机地址改成实际服务名，如 `http://ollama:11434/api/chat`。容器内的回环地址只指向该容器。请保留内网访问限制。默认请求超时 180 秒，冷启动慢时可在 HTTP Request 节点调整。
- 重新执行完整流程。[Ollama 的 JSON Schema](https://docs.ollama.com/capabilities/structured-outputs) 约束返回结构，节点要求逐字引用原文，采用 `stream: false` 和 `keep_alive: 0`。连不上模型时工作流停止，不会拿示例冒充结果。缺项或格式异常时看「退回补充」中的 `questions`，补齐客户原文后重新执行。

本例针对一款商品、一条带配音的竖片。尽量用阿拉伯数字加单位，如「6张」「15秒」「399元」「1次修改」，写清语言和交期。多款、横片、无配音或未覆盖的语种需调整规则与任务。自动校验能排除缺项、部分误读和非原文片段，语义冲突与授权真实性仍由人核实。

## 接入制作环节

当前输出止于任务清单。接入真实生产时，建议用独立业务订单号关联每次执行，按订单、版本和任务编号去重。模板的 `OPC-执行号` 仅标识本次演练。单卡先串行跑大模型，可同时在 CPU 上处理上一单。增加机器时用 [n8n 队列](https://docs.n8n.io/hosting/scaling/queue-mode/)分配执行，并单独限制每张显卡的在途任务。

[ComfyUI](https://docs.comfy.org/development/comfyui-server/comms_routes) 提交后保存 `prompt_id`，断线先查历史再决定是否重试。[FFmpeg](https://ffmpeg.org/ffmpeg.html) 合成后用 [ffprobe](https://ffmpeg.org/ffprobe.html) 核对轨道和时长。选图与终审是清单中的待办，接入生产还需真正落实两处人工确认。向客户收费开放自动化平台或提供白标托管前，请另行核对 [n8n 许可](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)。

### 检查交付前的技术规格

下载 [离线检查脚本](check-delivery.cjs)。在能运行 Node.js 18+ 和 ffprobe 的本机，进入脚本所在目录后执行以下命令。

```sh
node check-delivery.cjs "成片.mp4" --seconds 15
```

默认检查 1080 × 1920、竖屏 9∶16、H.264 视频与 AAC 音轨、时长误差不超过 0.25 秒。返回码 0 为规格通过，1 为规格不符，2 为参数或读取错误。若原单要求 12 秒，填 12，即使生成阶段用了三个 5 秒镜头。静音片或其他交付规格需调整检查项。请另做一次完整试听和逐镜头验收。

## 验证范围

在仓库根目录执行 `node --test scripts/test-studio-intake.cjs`。测试直接运行导出的 JavaScript 节点，检查连线、模拟模型响应、缺项、拒绝、超时输入和任务依赖。测试不启动 n8n 或 Ollama，不验证目标版本的编辑器导入、实际表单回调、网络可达性或模型质量。
