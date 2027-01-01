# 双路 E5 复现实验

2027-01-01 在 Windows 双路 Xeon E5-2699 v3（36 核、72 线程、约 128 GiB 内存）完成单次、串行、仅 CPU 的离线测试。每个推理进程配置 8 个计算线程。未使用 GPU 或付费接口。数据均为仓库内的自制样本和虚构业务材料，不需要接入客户邮箱或系统。

## 环境与来源

预先下载对应版本的权重，按下表建立模型子目录，或把示例命令中的模型路径换成本地目录。权重不入库。完整版本和校验值见每份 `run.json`。

|目录|模型|文件|运行环境|
|---|---|---|---|
|mail|[Project Bastion 邮件分类](https://huggingface.co/Project-Bastion/phishing-email-classifier/tree/ebcdb86fe748841e7adf65e800acf36c8430ecb1)|config.json、tokenizer.json、onnx/model_quantized.onnx|A|
|pii|[OpenAI Privacy Filter](https://huggingface.co/openai/privacy-filter/tree/7ffa9a043d54d1be65afb281eddf0ffbe629385b)|config.json、tokenizer.json、onnx/model_q4.onnx 和同目录 model_q4.onnx_data|A|
|faq|[Qwen3-Embedding 0.6B ONNX](https://huggingface.co/onnx-community/Qwen3-Embedding-0.6B-ONNX/tree/c25a394dd583836952667c12f008335071b3f43d)|config.json、tokenizer.json、onnx/model_int8.onnx|A|
|asr|[中文 Paraformer](https://modelscope.cn/models/iic/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-onnx)|am.mvn、tokens.json、model_quant.onnx|B|
|demand|[Amazon Chronos-3 Tiny](https://huggingface.co/amazon/chronos-3-tiny/tree/54f1ce6f9b179e4d276c025ba91ccb17c93df235)|config.json、model.safetensors|C|

- A 使用 Python 3.10、onnxruntime 1.23.2、tokenizers 0.23.3、numpy 1.26.4。
- B 使用 Python 3.10、onnxruntime 1.20.1、numpy 1.26.4、scipy 1.15.3。
- C 使用 Python 3.13、torch 2.9.1+cpu、chronos-forecasting 3.0.0、transformers 5.7.0、pandas 2.3.3、numpy 2.3.1。

## 本机复跑

在仓库根目录使用 PowerShell，以下假定三个环境的解释器在 `.venv-a`、`.venv-b` 和 `.venv-c`。输出写到新的临时目录，避免覆盖原始测量记录。`measure.py` 针对本站这台 Windows 主机上两组指定的 Energy Meter 计数器，处理器拓扑和实例名不同的设备可直接运行子命令，只记录脚本内的耗时。

```powershell
$models = Join-Path $HOME 'models'
$dest = Join-Path $env:TEMP ("e5-" + (Get-Date -Format yyyyMMddHHmmss))
$a = '.venv-a/Scripts/python.exe'
$b = '.venv-b/Scripts/python.exe'
$c = '.venv-c/Scripts/python.exe'
python -B scripts/e5/measure.py "$dest/mail/energy.json" $a -B scripts/e5/batch.py mail --model "$models/mail" --out "$dest/mail"
python -B scripts/e5/measure.py "$dest/pii/energy.json" $a -B scripts/e5/batch.py pii --model "$models/pii" --out "$dest/pii"
python -B scripts/e5/measure.py "$dest/faq/energy.json" $a -B scripts/e5/faq.py --model "$models/faq" --out "$dest/faq"
python -B scripts/e5/measure.py "$dest/asr/energy.json" $b -B scripts/e5/captions.py --model "$models/asr" --out "$dest/asr" --threads 8
python -B scripts/e5/measure.py "$dest/demand/energy.json" $c -B scripts/e5/demand.py --model "$models/demand" --out "$dest/demand" --threads 8
```

## 如何读记录

- `energy.json` 记录从启动子进程到退出的秒数，含依赖、模型载入、样本处理、推理、导出和校验。`run.json` 的分段之和与外部计时差额计入其他开销。模型和依赖已在本机，缓存状态未控制。单次结果不能当吞吐承诺。
- 两路封装的 [Windows 能耗接口](https://learn.microsoft.com/en-us/windows-hardware/drivers/powermeter/energy-meter-interface) 原始读数各为一组皮瓦时、毫秒。前后能耗差之和除以 10⁹ 即 `packageMWh`（单位 mWh，毫瓦时）。包括同一时间的后台负载，不代表整个插座用电或单一进程净耗电。
- 盈亏模拟另用假设的整机瓦数估算电费，没有重复加 CPU 能耗。默认人工包含询单、核验、交付及修订预留，所有价格和工时都是可改的假设。没有真实订单、入账或实测利润。
- 交付样件只保留白名单文件。报告案例的 `synthetic-audit.csv` 仅含编造的演示记录，用于检查遮盖命中和误遮，不在交付包里。研究导读中的专项模型及 Agent 未参与本轮实跑。
- 邮件业务标签和规则为演示设计。检索只测给定型号、有依据的 20 题。字幕使用两段站内 Kokoro 合成配音，沿用给定时间码，参考字幕只参与评估，包中 `reference` 为原有参考文本。销量按过去数据逐周预测，促销列仅事后解释。逐例见 [样本与记录](../../studio-examples/e5/)。

在仓库根目录运行 `python -B scripts/e5/build.py` 从已提交的实测文件重建 ZIP 和页面图表数据，随后运行 `node --test scripts/test-e5.cjs`。页面默认示例和解读对应本次样本，换数据后应一并核对解读、数量和报价范围。
