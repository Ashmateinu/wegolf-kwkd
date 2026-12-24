# 神奇18题护照整块移植

来源：已核实的 `reference-passport/index.html`，加载 `passport-r69.js`、`passport-journey-r66.css`、`num.css`、`grid-b.css` 与原资产。原封面、纸页、书册比例、五章导航、翻页和滑动保留；passport-motion.js 覆盖开合，补位置衔接、阴影、末段渐隐和减少动态支持；passport-type.css 调整内页排版。未使用前版横向身份卡或自造章节折叠主布局。

主页面使用 `passport/index.html?embedded=1` iframe，ID `passportFrame`。父级保留原底栏，子页显示参考页自己的 Logo、页眉、书册与页脚。

## 消息契约

所有消息 `channel: 'wegolf-passport'`；检查对方为实际 parent / iframe.contentWindow 且同源。file:// 来源为 null，仅向实际父窗口发送。

- 子→父：`{type:'ready'}`。
- 父→子：`{type:'init',data:{profile,sessions,points,view}}`。
- `profile` 使用父级本轮演示资料，默认 Jamie 参考头像/签名/创始人身份、周末/9洞；未知字段空白。
- `sessions` 每项包含 `id,label,p,step,stateLabel,arrived,stamp,played,memorial,parent,refunded`。
- `points` 为 `{available:Boolean,redeemed:Boolean}`，属于原约球独立积分演示。
- `view` 为 `{open:Boolean,page:0..4}`。
- 子→父动作：`{type:'action',action:'home'|'games'|'points'|'open',id?}`。
- 子→父位置：`{type:'view',view}`。
- 子→父练习日志：`{type:'practice',note}`，300 字以内，仅本标签页保存，空值表示清空。父→子的 init 含 `practice`。
- 子→父资料：`{type:'profile',profile}`，仅本标签页保存；不使用或改写原18题localStorage。

## 必要适配

- 使用原 Jamie 肖像与手写签名；原演示编号仍明确标为演示，不称正式身份。
- Club 接入本轮已确认状态，待确认、可出发、历史及退改分开。到场章、同场及再次留念分别显示。
- Tour 保留原十球场概念印章图集与详情，但全部未到访；不自动点亮默认五球场、不一键制造本人到访、不展示未复核排名。
- DNA/学院未有的结果保持空；导航不会把父页面替换成参考站。可用功能仍通过原样书册内页与弹层展开。
- 原资料表单补空选项，避免空资料保存后静默变成周末/9洞。保存只回写当前演示标签页。
- `.primary` 白字橙钮与主App协调，原旗形保持。

## 验证

Node 语法检查通过。浏览器动态交互、窄屏、iframe 与父页返回由主代理统一实测，尚不据此宣称通过。
