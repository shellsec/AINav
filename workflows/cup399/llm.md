# 复跑晨蓝陶杯的本地模型步骤

这是案例订单的 CPU 实跑脚本，包含客户原句，适用于模型草稿、需求核对与计时复现。口播与出图需要另行制作。实跑采用 Node.js 24、Windows x64、node-llama-cpp 3.22.5，模型为 [Qwen3-0.6B Q8_0](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF)。权重约 639 MB，放在工作目录外。

在仓库根目录用 PowerShell，选择独立目录安装推理环境。若已准备好同一份权重与依赖，直接执行最后一行。

```powershell
$env:CUP_LLM_HOME = Join-Path $env:TEMP 'ainav-cup399/llm'
New-Item -ItemType Directory -Force -Path $env:CUP_LLM_HOME | Out-Null
$manifest = Join-Path $env:CUP_LLM_HOME 'package.json'
if (-not (Test-Path -LiteralPath $manifest)) { '{"name":"ainav-cup399-llm","private":true}' | Set-Content -Encoding ascii -LiteralPath $manifest }
npm install --prefix "$env:CUP_LLM_HOME" --ignore-scripts --omit=optional --no-audit --no-fund node-llama-cpp@3.22.5 @node-llama-cpp/win-x64@3.22.5
$weight = Join-Path $env:CUP_LLM_HOME 'model.gguf'
curl.exe -fSL 'https://modelscope.cn/models/Qwen/Qwen3-0.6B-GGUF/resolve/master/Qwen3-0.6B-Q8_0.gguf' -o $weight
if ((Get-FileHash -LiteralPath $weight -Algorithm SHA256).Hash -ne '9465E63A22ADD5354D9BB4B99E90117043C7124007664907259BD16D043BB031') { throw '请重新核对模型版本和完整性' }
node workflows/cup399/llm.mjs "$env:CUP_LLM_HOME/rerun.json"
```

脚本把「一款」转成「1款」以兼容订单校验节点。原始输入、预处理输入、模型原始输出、字段校验和规则纠正分别记录。若模型遗漏字段，规则仅从原句找连续片段重新校验。审核状态保留为待人审。执行过程中不会把客户原话发到模型下载站。

计时以毫秒记录，包含引擎导入、初始化、加载权重、提取、核对和文案撰写。推理项的 ms 包含创建与释放上下文，generateMs 只计推理调用，tokensPerSecondIncludingPrompt 按输出 token 除以含输入处理的推理秒数。两者有包含关系，不能相加。
