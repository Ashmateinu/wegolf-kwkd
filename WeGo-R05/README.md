# WeGo R05.1｜完整研发交接包
2026-12-24 23:18（北京时间）｜以本页与 [最新状态](strategy-r05/PROJECT_STATE_R05_1.md) 为准；其余状态文档为历史研究基线。

## 先看哪里
- **内部完整原型**：解压完整文件夹后打开 `dist/index.html`，护照资源必须留在相邻 `dist/passport/`。包含内部相容性研究规则与本地模拟验证，不对外部署。
- **已发布的公开体验快照**：`public-release/dist/index.html`，与 [原公开体验链接](https://wegolf-wego-r03-strategy.hi-ashmu.chatgpt.site) 对应。只展示固定合成相容性示例，不包含私有评分表；不要拿内部版覆盖公开版。
- **源代码**：`src/` 为交互源模块和护照资源；`strategy-r03/`、`strategy-r04/`、`strategy-r05/` 为逐版增量。最新可独立重建入口 `python3 strategy-r05/build.py`，不调用历史 R03 的外部基线路径。
- **工程**：`engineering/` 含数据库 SQL、OpenAPI、后端接口、算法、状态机、支付/退款模拟、授权与 MCP 合同、测试脚本及锁文件。先看 [工程说明](engineering/README.md) 和 [研发接续](engineering/BUILD_HANDOFF.md)，后看 [R05 算法对照](strategy-r05/团队-v02-独立验收及算法对照.md)。
- **测试**：原回归运行记录和新交接复验日志均位于 `strategy-r05/`。安装依赖后运行 `node regression.cjs`、`node booking-regression.cjs`、`node strategy-r05/compatibility-test.cjs`；更深的工程验收按工程 README 执行。仅使用本地合成数据；依赖未随包分发，按锁文件安装。
- **最新护照**：恢复原比例、原文字布局、原翻页；仅 Club 去掉“我的球局”和“我的足迹”入口。底层记录、主导航我的球局、Tour 到场记录不删。
- **保密**：包内有企业内部算法设计和合成评分系数。仅供授权研发/复审，不要公开、不要发送实际用户资料、不要提交任何凭据。公开快照是单独目录。

历史版本文档保留，结论以最新状态为准。
