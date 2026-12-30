# AINav 单机 n8n 编排

从项目根目录运行。推荐 Windows x64 和 Node.js 24，首次安装需联网。

```powershell
node workflows/product/n8n/start.cjs
node workflows/product/n8n/start.cjs status
```

启动器将 n8n 2.50.21 装在 `%TEMP%\ainav-product\n8n`，配置和 SQLite 位于该目录的 `profile`。脚本通过 [n8n CLI](https://docs.n8n.io/hosting/cli-commands/) 导入并发布 [product.json](product.json)，后台服务仅监听本机 8792 和内部任务端口 8793。用 `node workflows/product/n8n/start.cjs restart` 加载流程改动。用 `node workflows/product/n8n/start.cjs stop` 停止本实例，先确认没有正在执行的工单。首次安装如未找到 npm，请在上述独立目录中用 `npm install --prefix . --legacy-peer-deps --save-exact n8n@2.50.21` 后重试。

## 工单链路

1. 接单台本机服务向 `http://127.0.0.1:8792/webhook/ainav-product` POST 两个字段。job 是 32 位小写十六进制工单标识，token 是每单一次生成的 64 位小写十六进制随机令牌。Webhook 立即应答 202，生产状态以接单台为准。
2. 过滤器核对格式。五个 HTTP Request 节点依次向 `http://127.0.0.1:8791/internal/step` 提交 job、token、stage，执行 plan、visual、voice、video、pack。单步超时为 3600 秒。每次由接单服务检查授权和顺序，返回原 job 和 token 传给下一步。回调失败即停，无自动重试。
3. 图片、客户原文和模型密钥均留在接单服务一侧。n8n 关闭编辑界面、公共 API、诊断、社区插件和执行历史保存，仅启用所需节点及 Webhook 响应节点。执行时 SQLite 可暂存工单标识与令牌，结束后执行记录先标记删除再由 n8n 后台清理。避免共享配置、数据库或运行日志。
4. 本流程不使用 n8n 内置 Python Runner 或 MCP 节点。部分安装可能警告它们未配置，不影响本流程的 HTTP 请求。n8n 属于[可查看源码的自托管工具](https://docs.n8n.io/sustainable-use-license/)，使用时需核对其许可。

## 隔离联调

执行 `node workflows/product/n8n/smoke.cjs`，在独立临时配置中启动 8795、8796 及一个随机回环测试端口，测试格式错误不转发、及时应答、五段顺序和令牌传递。不会调用接单台、启动模型或发送素材。2026 年 12 月 30 日本机联调返回 HTTP 202，五段回调顺序正确。
