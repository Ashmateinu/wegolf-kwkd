# WeGo R02｜Agent 隐私、授权、记忆及 DeepSeek
日期：2026-12-23。R01 私有研发基线继续保留，公开 R01 链接与 GitHub main 不修改。
状态：**IMPLEMENTED / VERIFIED（本地合成与模拟供应商）；正式产品 NOT ACCEPTED / NOT RELEASED。**

## 实际改动
- 原 WeGo 对话保留品牌、图标、核心约球流程。AI 默认本地规则；进入对话后选择 DeepSeek V4.1 Flash。对话只出现本次允许/直接用规则两个动作，不强制用户完成神奇18题、GBTI、Passport；输入变更时原批准失效。静态私有预览不上网调用模型。
- 旧浏览器向模型传递最后24轮历史与业务状态的路径移除；新路径仅当前输入一次、本机研发 API，实际供应商仅固定系统指令＋当前输入。保留既有硬条件、人员、报价、状态与履约事实，助手仅整理待确认建议。
- 运行真实 local-api / PGlite SQL 的独立匹配、收邀请、共同点、研究权限；每项默认关闭、版本绑定与24小时演示有效期、独立撤回；撤回未完委托不动原费用账本。邀请仅预览不联系第三方。匹配授权不是付款授权。
- 本机草稿和笔记按合成账号隔离、主动保存、恢复、7天到期、清除；不自动把记忆或笔记发给模型。生产必须替换真实身份与设备安全存储，本机浏览器 demo 不代表加密。
- OpenFGA v0.8.0 CLI 真正离线执行6组/26条检查，含 Passport 原始答案私有、双方邀请和共同点的独立授权、时间失效、研究审核和本人同意。FGA 目前为候选授权契约与独立审计，不是第二套线上权限真相；生产迁移须验证 SQL 授权、FGA 元组更新、撤回一致性。
- Presidio Analyzer / Anonymizer 2.2.366，8个合成中文用例实际通过。中文手机号、全角数字、分隔号码、身份证格式、邮箱、长号码保守拦截；对真实姓名、地址、复杂混淆尚未评测，不宣称完全匿名化。检测器故障时，不发外部；正常数字如200元、18洞不误拦这两条测试。
- DeepSeek 可选 adapter：官方 deepseek-flash（2026-12-23 服务为 V4.1-Flash-1214），关闭推理、JSON 输出、256输出token、无工具与自动重试、有限合成试点调用量。默认不连接，测试全部使用 mock fetch，非真实API调用；不能储存或打印密钥。

## 怎么体验
在主画面头像菜单：隐私与记忆 · 研发验证。运行本地服务后该页面接到真实合成策略 API。线上静态私有版本只体验对话选项、本机草稿，不展示虚构服务端授权。
`cd engineering && npm ci --ignore-scripts`；Python3.12 venv 安装 `requirements.txt`。
`npm run verify` 重建核心回归（无外发）。
另创建独立 privacy venv 安装 `requirements-privacy.lock.txt`；`<privacy-python> privacy_guard.py --self-test`；
`WEGO_PRIVACY_PYTHON=<privacy-python> node privacy-provider-e2e.mjs`；
从官方 OpenFGA CLI 安装 v0.8.0 后 `fga model test --tests authorization/wego.fga.yaml`。
`WEGO_DEMO_ONLY=1 WEGO_PYTHON="$PWD/.venv/bin/python" node local-api.mjs --serve`。
真实测试另需用户批准密钥与费用，默认不启用。仅本机合成小额联调须显式配置 WEGO_ENABLE_PAID_DEEPSEEK=1、DEEPSEEK_API_KEY（保密服务端环境变量，不写仓库）、WEGO_DEEPSEEK_CALL_CAP=1–20、WEGO_PRIVACY_PYTHON 指向隐私专用 Python；守门模块缺失/失败安全降级。该进程调用上限不是正式全局预算系统，生产需要持久预算、审计、限流和访问权限。

## 约球研究的接续
GEO问题库真实样本→意图理解测试；神奇18题/GBTI授权偏好→独立评估；盲盒/Passport→真实同场和贡献事件；商业研究→优先验证真实供给与复约。R02不把未经核实的样本当真实用户或估值证据。
下一步候选：Mem0 已授权记忆、LangGraph checkpoint、LiteLLM 模型网关、Google A2UI 动态卡片；目前没有安装它们。现有 XState/Postgres 已满足最小必要机制，避免重复建设。

## 官方资料
- DeepSeek 模型与价格：https://api-docs.deepseek.com/quick_start/pricing/
- Chat Completions：https://api-docs.deepseek.com/api/create-chat-completion/
- JSON Output：https://api-docs.deepseek.com/guides/json_mode/
- OpenFGA CLI 与测试：https://github.com/openfga/cli；https://github.com/openfga/cli/blob/main/docs/STORE_FILE.md
- Presidio：https://github.com/data-privacy-stack/presidio；https://pypi.org/project/presidio-analyzer/2.2.366/；https://pypi.org/project/presidio-anonymizer/2.2.366/
- 未来候选：https://github.com/mem0ai/mem0；https://docs.langchain.com/oss/python/langgraph/persistence；https://docs.litellm.ai/docs/routing

## 未完成 / 上线验收
真实登录/RLS、平台数据合规、设备加密、正式授权凭证与可撤回跨系统权限、真实供给和支付退款、DeepSeek 真实调用准确率/延迟/金额、完整移动端浏览器验收及独立审查均未验证。不允许生产部署或使用真实球友资料。R01 成局门槛、退款及Passport验证不改。

全量 R01+R02 合成回归（r02-verify.log）退出0；新增 OpenFGA 26、Presidio 8、HTTP/PII端到端2、额外适配器阻断1均另行通过，证据在 authorization/。不将重叠检查视为独立用户验证。

## 浏览器复测
独立静态预览真实 DOM 走查：头像→隐私与记忆；合成草稿保存/清除；约球对话保留南山、预算200元；选择 DeepSeek→模糊问题→单次授权卡→拒绝外发→规则回复且保留原有条件。修复旧版冻结页面关闭模型选择的标志；重跑原型、约球及主 UI 隐私回归全部通过。未调用实际模型。
