**语言 / Language:** 中文 | [English](README.en.md)

[aiv123.com](https://aiv123.com/) · AI 工具导航、模型与硬件选型、本地部署指南

## 🚀 推荐使用 [ofox.ai](https://ofox.io/x/aiv123)

> **一句话**：一个账号直达最新 GPT / Claude / Gemini 等 **100+** 顶尖模型，首充额外赠 **$3** 额度。

文本、图像、视频、向量一站调用；支持缓存，重复请求更省更快。

[👉 注册领取](https://ofox.io/x/aiv123) · 全球专线 · 企业级 SLA · 不留存对话

| ⚡️ 极速更省 | 🧠 模型与模态 | 🛡️ 隐私安全 |
|:---:|:---:|:---:|
| 全球专线，企业级 SLA，支持缓存 | 100+ 模型 · 文本 / 图像 / 视频 / 向量 | 不留存任何对话 |

## ☕ 请我喝可乐

开源不易，欢迎赞助支持：  
👉 [爱发电](https://ifdian.net/a/shellsec)

---

本地 **AI 工具导航站**：从 `site-data.json` 生成 `index.html`、免费额度页与百科页；可用 `nav-extensions.json` 追加扩展分类（API 聚合、MCP、RAG、本地推理等）。另含编程/Agent/模型等横评页、`ai-roi/` 技能落地自查等专题。

## 环境要求

- **Node.js** 18+（`download-icons.mjs` / 死链检测需要 `fetch`；`build-html-data.js` 为 CommonJS）

## 快速开始

```bash
# 1. 生成 index.html、free-tier.html、百科页、sitemap（并同步 plan-nav）
npm run build
# 或：node build-html-data.js

# 2.（可选）下载图标到 ./icons/，再构建一次以使用本地图标
npm run icons
npm run build
```

用浏览器打开 **`index.html`** 即可。页眉/页脚可进入 **免费额度**、各横评页与百科。

## 常用命令

### 资讯、Skill 与账号指南（2026-10-21）

- 新增 `claude-account-safety.html`：Claude 账号使用边界、错误排查与申诉模板。
- `ainews/` 和 `skill/` 仅保存公开网页和白名单数据；采集程序仍在被忽略的 `AINav_art/`。
- `npm run sync:content`：匿名核验旧 GitHub 记录的公开可见性，再从本地已有数据导出快照；不会启动资讯采集、分析或推送。需要 Python 3.10+。
- `npm run build`：从已提交的公开 JSON 重建快照页面、更新专题说明并构建主站。
- `npm run test:content`：验证导出边界、排序筛选、公开页面资源与导航。
- 各页明确区分源数据日期和导出日期；历史快照不会显示为今日采集。

维护步骤见 [公开内容同步说明](docs/public-content-sync.md)。`topic-updates.json` 仅保留来源调研记录，不向页面插入巡检提示；实质内容直接维护在对应专题中。

```bash
npm run build            # 生成页面；从 nav-links.json 同步 plan-nav.js
npm run icons            # 按 avatar 下载图标
npm run check            # 链接一致性 + 优先免费额度 hints 门禁
npm run check:hints      # 仅检查 free-tier-priority.json 白名单是否已核实
npm run check:hints:all  # 全量 hints 覆盖率（缺一条也会 exit 1）
npm run check:links      # site / extensions / 百科占位 URL 静态审计
npm run check:dead       # HTTP 探测热门 + 优先白名单外链（加 --ext 含扩展分类）
```

CI（`.github/workflows/ci.yml`）在 push / PR 时会跑：`build` → `audit-links` → `check:hints` → `check:dead`（死链步骤允许失败以免偶发网络误伤）。

## 页面功能（纯前端）

### 本地 AI 部署和成品成本

- [硬件搭配](local-hardware.html) 可按视频、文案、编程、图片、看图、字幕或检索选择模型。切换平台会带入主存预设，在对比表点另一张卡可保留当前模型和内存。试跑方案可下载为 Markdown。
- [部署指南](local-ai.html) 可按任务、环境和主要安装方式筛选工具，查看版本、安装说明和数据去向。勾选进度按工具和版本保存在当前浏览器，支持导出单项或组合清单。
- [OPC 本地算力池](local-studio.html) 对比单机与多机方案。调整交付物、设备数量、已有设备、速度和人工后可下载整套预算。相同机器上的任务串行计时，独立设备按多单并行估算，最后计入人工上限。
- 三页均支持直接打开本地文件，不采集硬件参数。挂牌样本只供比价，整机新增投入、电价、功率、耗时、可用率和目标件数都能调整。社区实测仅对应所列配置。

维护工具时改 `local-ai-data.js`，收录日期与 GitHub Release 的 UTC 发布日分开填写。维护硬件、任务和权重时改 `local-hardware-data.js`。在 `local-capacity.js` 维护整机预算、测速条件和出处，在 `local-plans.js` 维护服务组合和计算公式。支持新平台时先检查运行时和精度兼容性，再核对容量。更新价格时同步样本日期和链接。

`node build-html-data.js` 会按链接合并已有条目，并重建菜单中键名以 `local-ai-` 开头的条目。新增分类或首页搜索别名时检查该脚本中的 `localSections` 和 `presets`。构建后执行以下回归测试。

```bash
node --test scripts/test-local-ai.cjs scripts/test-local-hardware.cjs scripts/test-local-cost.cjs scripts/test-local-studio.cjs
python scripts/check-internal-links.py
```

### 一人工作室接单

- [工作室投入路线图](studio-roadmap.html) 从现有双路 E5 起步，按业务量比较加卡、分机和选购大内存 Mac。按项目在本浏览器保存验收和试算，读取接单项目库最近两个 30 天的手填核销记录。只有已核销且实收为正的记录计入单量，模拟试算和未获客户确认的需求不作为回款。切换项目可用 `?project=blender&step=gpu`，阶段支持 `start`、`gpu`、`node` 和 `mac`。
- [工坊扩展示例](studio-lab.html#media-radio) 涵盖新品合作图文、品牌招商、门店换价、订单核对、售后查证、员工培训与网站验收。与原有五项共用组合报价，单独标注各自使用的脚本、人工验收和适合 AI 辅助的部分。只有原有商品上新链路接入本地 n8n。项目库可用 `studio-projects.html?panel=track#blender` 直接跟进对应订单。
- `node --test scripts/test-studio-roadmap.cjs` 核对投入估算、回款周期和七套样例。用 `node studio-examples/knowledge/verify.cjs` 复查售后题库，`python -X utf8 scripts/build-workshop-samples.py` 重新打包菜单、对账与验收。

[接单台](studio-desk.html) 提供 7 类服务的 17 个公开挂牌与雇主预算，标注币种、范围和样本类别。服务按钮上的试报价均为可改的演算输入。页面可在本地初筛需求，下载供客户确认的报价草案与内部 JSON 工单。打印版只保留交付范围、约定与价格。客户原文不会传入其他页面。

- [399 元陶杯上新实战](studio-case.html) 展示模拟客户原话、9 项派工、六张图、普通话配音、15 秒竖片和两轮计时。可下载[客户交付包](case399/morning-blue.zip)，也可按[操作说明](workflows/cup399/README.md)在独立目录复跑。图片和配乐首次在线生成，复跑使用已确认的素材。
- [工作室 60 问](studio-playbook.html) 及[离线手册](studio-examples/playbook/guide.pdf) 按 10 个环节查找问题，支持按卡点选择练习、记录结果和导出。个人记录保存在浏览器。手册用 `python -X utf8 scripts/build-studio-booklet.py` 从网页问答数据生成，需要 Node、Chrome 和 Python 的 playwright、PyMuPDF。
- [流量实战](traffic.html) 提供同一份模拟菜单的[图文素材](studio-examples/traffic/sample.zip)与[30 秒配音演示](studio-examples/traffic/demo.mp4)，为 36 个项目生成可改写的首周计划。模拟转化与手填数据分开，手填表需自行按统一观察窗口去重，关闭页面前请导出 CSV。
- [想象力实验室](imagination.html) 用[可复跑的菜单模拟实验](studio-examples/imagination/README.md)练习先预测、再核对。可从项目库带入题目，检索反例、借用跨行业做法、锁定验证门槛并记录复盘。草稿和实验只保留在当前浏览器，外部搜索由读者手动打开。
- [AI 接单项目库](studio-projects.html) 以 10 类 36 个项目串起找单、交付、整改、估算与复盘。含[图文合作样稿](studio-examples/radio-media/README.md)、[博主招商卡](studio-examples/media-kit/index.html)、[门店菜单](studio-examples/menu/index.html) 和 [CSV 对账](studio-examples/reconcile/index.html)。试算与手填记录不会发给客户。各服务独立跟进一条业务，记录保存在当前浏览器，可导出为文本。
- [实战工坊](studio-lab.html) 另含商品上新、原创微短剧、H5 游戏、自提小程序原型和 [Blender 商品建模](studio-lab.html#blender)。静态版支持试玩、组合报价与下载。新商品制作需先按[本机安装说明](workflows/product/README.md)准备模型和 n8n，执行 `python -X utf8 workflows/product/start.py --open`。工单与模型存放在项目外。
- [AI 组队选型](agent-teams.html) 可按项目和协作方式导出分工，转到工作台生成任务与验收清单。[生产与验收](studio-line.html) 支持工序核对、产能试算和本机交付包复核。
- [三维展台](blender-room.html) 可旋转查看 GLB，下载[场景与复现脚本](studio-examples/blender/README.md)。通过 HTTP 打开可使用本地打包的 Three.js。[本机双击打开场景](studio-examples/blender/open-scene.cmd) 只查找本次在 Windows 临时目录中使用过的便携 Blender 4.5.18 并核对可执行文件摘要。临时目录清理后可在自己的 Blender 中直接打开 `studio-examples/blender/scene.blend`。如需重建浏览器脚本，先执行 `npm install --prefix <临时目录> --ignore-scripts three@0.180.0 esbuild@0.25.11`，再执行 `node scripts/build-blender-webgl.cjs <临时目录>`。
- [决策模型](decision-model-plan.html#mobius) 支持浏览器规则、本机千问和[独立 MOBIUS 文本服务](workflows/product/mobius-local.md)。[多 Agent 工作台](harness-lab.html#orca-run) 提供 Orca 工作树分工演练、游戏补丁和验收记录，页面不会启动外部助手。
- [算力池](local-studio.html) 和接单台通过链接片段传递设备、数量与核算设置。切换示例会载入新的预设。接单台在基本复核上增加沟通、制作、修改及获客等开支，单独计算含人工的日交付上限。调度机只增加投入。
- 调整报价和接单规则改 `studio-orders.js`，渠道价格证据改 `studio-market.js`。用 `node --test scripts/test-studio-*.cjs scripts/test-check-delivery.cjs` 验证。系统能直接调用 FFmpeg 与 ffprobe 时会跑真实视频测试。
- [n8n 导入与本地 Ollama 接入](workflows/README.md) 说明演练与生产的区别。导入 [工作流](workflows/studio-intake.json) 可从样单跑到人审和派工，不会启动 GPU、访问客户账号或自动发货。竖屏成片可用 `node workflows/check-delivery.cjs "成片.mp4" --seconds 15` 在本地核验。

### 重置监控和页面配图

[重置监控](resets.html) 与首页读取同一份 `reset-ledger.js`。首页直接显示 Codex 最近重置、下次预告和可选个人提醒。时间按北京展示。普通用量周期与临时重置分开，个人时间按设备时区输入并保留在本机，可导出日历。

1. `node scripts/refresh-reset-scan.cjs` 直读 Codex 与 Antigravity 的 RSS 和 Claude 帮助中心，生成 `reset-scan.js` 供监控页展示检查时间、异常和候选链接。只查看结果可用 `node scripts/watch-reset-sources.cjs`。空结果不保证没有重置。
2. 可用 `node scripts/refresh-reset-scan.cjs --watch` 在维护机前台每 30 分钟检查一次免费来源，出错延至 60 分钟，Ctrl+C 停止。静态站需随站点发布新快照才能对外更新。仓库未安装常驻或定时任务。
3. 团队发帖是独立渠道。已知链接可用 `node scripts/watch-reset-sources.cjs --ledger` 或 `--verify-post 原帖URL` 调用 [X oEmbed](https://docs.x.com/x-for-websites/oembed-api) 核对帖子和作者。未知帖检索可在维护机设置环境变量 `X_BEARER_TOKEN`，再单次运行 `node scripts/watch-reset-sources.cjs --x`。使用 [X 近 7 天搜索](https://docs.x.com/x-api/posts/search-posts-recent)，含回复，最多 100 条，[按量计费](https://docs.x.com/x-api/getting-started/pricing)。不把令牌交给网页。使用 `refresh-reset-scan.cjs --x` 会把候选链接也写入本地快照。
4. 审核套餐、时区和是否要手动领券后更新 `reset-ledger.js` 的 `activity` 和核对时间 `checked`，再执行 `node build-html-data.js`。已确认的团队公告用 `reset`，用户回报用 `report`，发放未核实用 `pending`，重置卡用 `credit`。预告用 `preview` 写带偏移的起止时间，窗口结束后自动撤下预告。若提前落地或撤回，请更新原记录，避免重复。旧快照会标注存档。

- 在本地文件或回环地址打开时，可按需读取 [AI HOT 公开接口](https://aihot.news/agent?tab=api)。先查所选平台的 status，版本变化时才查 recent。页面可见且用户启用后才持续检查，最短间隔 10 分钟。公告快照最多保留 24 小时，支持条件请求、退避和撤回。仓库不打包上游数据。
- 本站含广告及推广。根据 [AI HOT 公开使用规则](https://aihot.news/terms)，公开版的外部参考区只提供 AI HOT 链接。主记录与首页不使用该站的接口、译文或实测时间。
- 更新首页改 `build-html-data.js`、`home-focus.css`，更新专题配图和范例改 `art/`、`plan-examples.js` 与 `plan-examples.css`。配图为 AI 生成示意，不作为指定模型或设备实测。
- 重置模块测试执行 `node --test scripts/test-reset-*.cjs`。

### 首页 `index.html`

- **常用收藏**：卡片右上角 ☆；正文顶部「常用收藏」+ 侧栏锚点。数据在 `localStorage`（`ainav-favorites-v1`），支持导入/导出。
- **轻量对比**：卡片「⇄」加入对比篮（最多 **4** 个，`ainav-compare-v1`）；底部托盘可打开对照表，并链到编程 / Agent / 模型横评。
- **场景筛选**：对话 / 编程 / 搜索 / 图像 / 视频 / 国内 / 国际 / Agent·RAG，可与搜索叠加。
- **免费档 / 地区角标**：若 `link` 命中 `free-tier-hints.json`，卡片显示免费档（如「部分免费」）及国内/国际标签；可跳转 `free-tier.html?q=产品名`。
- **热门时效**：`daily-tools.json` 的 `asOf` 会显示为「模型信息截至 YYYY-MM-DD」。
- **浅色 / 深色 / 跟随系统**：`ainav-theme` = `light` | `dark` | `system`。
- **中 / EN**：UI 与分类名切换；工具描述可走 `i18n-en.json`。偏好键 `ainav-lang`。
- **搜索**：`/` 或 `Ctrl+K`（Mac ⌘K）聚焦搜索框。
- **顶栏横评入口**：由 `nav-links.json` 生成（与子站顶栏同源）。
- **构建时间**：页脚展示每次 `npm run build` 的生成时间。

### 免费额度 `free-tier.html`

- 菜单树去重后的产品列表；支持搜索、免费等级 / 分类 / **已核实·推断** 筛选。
- **已核实**来自手工 `free-tier-hints.json`；其余为规则推断，页顶有可信度说明。
- 列表默认 **已核实优先**；仍以各产品官网计费为准。

### 其它页面（节选）

| 页面 | 说明 |
|------|------|
| `ai-encyclopedia-2026.html` | 百科长表（源：`Full_AI_Encyclopedia_Final_Verified_2026.md`） |
| `*-plan.html` / `token-optimization.html` | 模型、编程、Agent、媒体等横评；顶栏用 `plan-nav.js` |
| `opc.html` 等 | 一人公司专题 |
| `thinking-framework.html` / `ask`·`plan`·`debug`·`agent` | AI 第一思考框架 |
| `ai-roi/` | 技能落地自查 · ROI（独立子应用） |

## 仓库内主要文件

| 文件 | 说明 |
|------|------|
| `index.html` / `free-tier.html` / `ai-encyclopedia-2026.html` | 构建产物，可直接打开 |
| `site-data.json` | 核心：菜单树与工具数据 |
| `build-html-data.js` | 合并配置并写出上述 HTML + `sitemap.xml` |
| `nav-links.json` | **子站顶栏 / 首页横评条 / plan-nav / sitemap 唯一数据源** |
| `plan-nav.js` | 横评页顶栏脚本（构建时由 `nav-links.json` 同步 LINKS） |
| `subpage-nav-html.js` | 构建期子站导航 HTML / sitemap / 同步 plan-nav |
| `nav-extensions.json` | 扩展分类（可 merge 到已有大类） |
| `category-order.json` | 可选：一级与子分组顺序 |
| `daily-tools.json` | 可选：替换「热门工具」；可写 `asOf` |
| `append-leaf-tools.json` | 可选：向「分组/叶子」追加工具 |
| `free-tier-hints.json` | 按产品 `link` 手工填写免费档等 |
| `free-tier-priority.json` | 优先核实白名单（CI / `check:hints` 门禁） |
| `free-tier-infer.js` | 无 hints 时的推断规则 |
| `i18n-en.json` | 工具英文 title/desc |
| `download-icons.mjs` / `icons/` | 图标下载与本地目录 |
| `docs/DATA-SOURCES.md` | 双轨数据源与合并评估 |
| `docs/update-cadence.md` | 内容更新节奏建议 |
| `ai-roi/` | AI 技能落地自查 |
| `.github/workflows/ci.yml` | 构建与检查流水线 |

## 顶栏与导航（改一处即可）

跨页顶栏链接统一维护在 **`nav-links.json`**：

1. 编辑 `links`（及可选 `sitemap`）。
2. 执行 `npm run build`。
3. 构建会：写入子站顶栏、生成首页「横评/落地/方法论」条、同步 `plan-nav.js` 的 `LINKS`、更新 `sitemap.xml`。

条目字段要点：`href` / `zh` / `en` / `match`；`nav` 含 `sub` | `plan` | `home`；首页分组用 `homeGroup`（`highlight` | `compare` | `landing` | `method`）。

## 热门工具 · 日常向调整

1. 编辑 **`daily-tools.json`**（`mode: "replace-hot"` 替换名为「热门工具」的分类）。
2. 建议填写 **`asOf": "YYYY-MM-DD"`**，首页热门区会显示时效。
3. `npm run build`。恢复默认：删文件或改掉 `mode` 后再构建。

`items` 可写 `title`、`subtitle`、`link`；可选 `avatar`。

当前「热门」**不是**实时排行榜，顺序即 `items` 数组顺序。真·热门需自建统计后再手工写回。

## 免费额度维护

1. 在 **`free-tier-hints.json`** 用产品 `link`（建议与导航一致）填写 `freeLevel`、`quota`、`dailyCycle`、`firstBonus`、`note`、`updated`。
2. 把必须长期核实的产品 `link` 放进 **`free-tier-priority.json`**（通常含热门 + 旗舰）。
3. `npm run check:hints` 通过后再 `npm run build`。

未在 hints 中的条目会走推断并标「推断」；全站覆盖率可用 `npm run check:hints:all` 查看（默认门禁不要求 100%）。

## 合规页与工具详情（AdSense / SEO 向）

| 文件 | 说明 |
|------|------|
| `about.html` / `contact.html` / `disclaimer.html` | 关于、联系、免责（可收录） |
| `privacy.html` | 隐私政策（含 AdSense / Analytics 说明） |
| `ads.txt` / `robots.txt` | 广告授权与爬虫入口 |
| `tool-pages.json` | 详情页生成名单（与 `daily-tools.json` 合并） |
| `scripts/build-tool-pages.js` | 从百科表生成 `tools/*.html` |
| `tools/` | 构建产物：工具详情与目录页 |

改名单后执行 `npm run build`（或 `npm run build:tools`）。站点地图会自动并入 `tools/` 与合规页。

## 分类顺序（侧边栏）

编辑 **`category-order.json`**：

- **`topLevel`**：一级分类 `name` 或扩展 `id` 的期望顺序；未列出的排在后面。
- **`childrenOrder`**：键为一级分组名，值为子分类名数组。

改完执行 `npm run build`。

## 自定义扩展分类

编辑 **`nav-extensions.json`** 的 `categories`：

```json
{
  "id": "my-section",
  "name": "我的分类标题",
  "tools": [
    {
      "title": "产品名",
      "subtitle": "一句话说明",
      "link": "https://example.com/"
    }
  ]
}
```

- **`id`**：可选锚点（会规范化）。
- **`avatar`**：可选本地图标路径。

若扩展 `name`/`id` 与已有叶子分类相同，会 **合并** 到该类，而不是新建顶栏项。保存后 `npm run build`。

## 数据维护

- **新增工具**：在 `site-data.json` 对应 `tools` 中加 `title` + `link`（可选 `subtitle`、`avatar`），或走 `nav-extensions.json` / `append-leaf-tools.json`。
- **新增分类**：`menus` 增加 leaf/group，或用扩展 JSON。
- **改后必跑**：`npm run build`。
- 扩展与外链为人工维护，请定期 `npm run check:dead` 抽检。

更细的更新节奏见 [`docs/update-cadence.md`](./docs/update-cadence.md)；数据源双轨说明见 [`docs/DATA-SOURCES.md`](./docs/DATA-SOURCES.md)。

## 许可

[GPLv3](https://www.gnu.org/licenses/gpl-3.0) — 仅覆盖本仓库中的脚本、配置与自建数据；衍生作品须按 GPLv3 开源。所收录工具的名称、图标与链接归各自服务商所有，使用时请遵守目标网站服务条款。
