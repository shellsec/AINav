# 模拟售后知识库检索验收

松石 T1、T2 各 15 条候选。首条命中 17/20，前三条命中 20/20。首条未命中题号为 1、9、10。

queries.csv 仅含编号、已知型号和问题。检索输入为以下指令和问题正文。

    Instruct: Given a customer support question, retrieve the relevant manual passage that answers it.
    Query: <验收题>

candidates.csv 中每条用常见问题、换行和条款原文生成向量。取最后一个词元的隐藏状态并做 L2 归一化，按指定型号内的余弦相似度降序排列。相似度不能当作答对概率。

results.csv 保留前三条原文、出处、相似度和正确条款排名。与验收参考原文、手册、版次和页码全部匹配才计命中，1 表示命中，0 表示未命中。请优先复核错例，确认引用和适用型号后再答复客户。

仅测试 20 道已有依据的模拟题。其余 10 道边界题不计分，未测试拒答、自动识别型号、真实客户满意度或回答生成。

[模型来源](https://huggingface.co/onnx-community/Qwen3-Embedding-0.6B-ONNX)
