# R02：先读 R02_CHANGELOG.md

本文保留 R01 基线接续，R02 新增模型与授权的可执行用例。

# WeGo 工程验证 R01｜接续说明
2026-12-23。**可执行研发纵切，非生产发布候选。** 基线为私有 Beta 1.3 R03 的已保存源代码。原版资料和公开链接未改。所有工程实验均使用合成数据。

## 快速重建（Mac/Linux）
1. Node 24、Python 3.12；解压目录，执行 `cd engineering && npm ci --ignore-scripts`（依赖锁文件保留）。
2. `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`。
3. `npm run verify`：原型 25 项 VM 回归、OpenSpec 规范、XState、OpenAPI、真实 SQL、支付/退款、真实本地 HTTP、Commons、MCP、Promptfoo、OR-Tools及纵切串联。无付费模型。Promptfoo 默认关闭遥测，使用本地规则提供者。
4. `WEGO_DEMO_ONLY=1 WEGO_PYTHON="$PWD/.venv/bin/python" node local-api.mjs --serve`，打开 http://127.0.0.1:8765/ 。头像→内部验证→研发验证→本地全链路。此入口使用模拟角色和本地数据，不得绑定公网。初始源代码无真实用户数据。
5. 单独运行 MCP：`node mcp-demo.mjs`。客户端配置 command=node、args=[绝对路径/mcp-demo.mjs]。本地 stdio，三个只读工具，老版 SDK 1.32.3；未验证 Grok Build/Codex 真实连通。使用 `node mcp-test.mjs` 实际测试握手与工具调用。远程 MCP 需独立 OAuth 授权、范围、限流、安全与撤销测试。
6. Playwright：安装 Python playwright 后按官方方法安装 Chromium，`python tests/browser_smoke.py`；当前云环境浏览器下载返回403，自动化移动端测试未通过环境设置。不可把 VM 测试当真机测试。

## 文件地图
- `../dist/index.html` 原 R03 体验（只增加内部研发入口）；`../src` 原源模块，保留原25条回归。原 R03 构建脚本引用未带入的R02同级目录；本交付新增 `rebuild-from-r03.py` 使用冻结源码快照作可重复差异构建。
- `round-machine.js` XState 工程状态机（独立测试，不替换原主链）；`solver.py` OR-Tools CP-SAT，接收合成请求及核实供给；现阶段只验证可行分组，不把最大成局数作为生产质量目标。
- `openapi.json` 实际本地 HTTP 路由的结构合同；`local-api.mjs` 真实本机接口/静态服务；`payment-ledger.mjs` PGlite SQL 模拟支付、退费、状态与记录；`commons.sql` 独立可执行 R09 数据契约。
- `mcp-demo.mjs` 本地只读 SDK；`e2e.mjs` 按完整模拟流程写回知识；`mcp-loop-test.mjs` 下一个 MCP 客户端读取已审核的合成知识。
- `openspec/specs/booking/spec.md` 真实规范；`promptfooconfig.yaml` 本地规则评测，不验证大模型。
- `dist/engineering` 私有预览真实证据（OR-Tools 为离线实跑结果，状态机可点击；本地实际 API 仅在启动本地服务时调用）。
- `PAYMENT_CASES.md` 支付情况及责任分界，`PROJECT_STATE.md` 阻塞与验收，`BUILD_HANDOFF.md` 研发接续指令。

## 前沿技术选择
当前实现：XState 5、OR-Tools 9.15、PGlite PostgreSQL WASM 0.3、OpenAPI 3.1、OpenSpec、Promptfoo、MCP SDK。引用 R&A Rule 5、微信支付 v3、场馆收费规则等只作为机制设计依据，不是正式业务费率/退款裁定。
延期：pgvector（先验证问题与知识基础，后验召回效果）；OpenTelemetry（生产部署前标记请求链、成本、失败，不能输出私人信息）；A2A（真正多人 Agent 任务有需要才接，必须等待身份授权与任务契约）；Storybook（正式组件工程阶段）；Gitleaks（正式仓库 CI）。未经项目验证不装一堆空组件。
