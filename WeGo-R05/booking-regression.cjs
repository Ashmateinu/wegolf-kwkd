const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const js=html.split('<script>').at(-1).split('</script>')[0].replace(/\ntickAll4\(\);\nif\(location\.hash==='#weekly'\)[^\n]+/,'');
const storage={};
function start(){const node={querySelectorAll:()=>[]};const c=vm.createContext({NodeFilter:{SHOW_TEXT:4},ResizeObserver:class{observe(){} disconnect(){}},matchMedia:()=>({matches:false,addEventListener(){}}),document:{createTreeWalker:()=>({nextNode:()=>null}),querySelector:()=>node,addEventListener(){}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},location:{hash:'',protocol:'http:'},sessionStorage:{setItem(k,v){storage[k]=v},getItem(k){return storage[k]??null}},setInterval(){},clearTimeout(){},setTimeout(){},URL,console});
new vm.Script(js+'\nrender=()=>{modal="";save()};sheet=(t,body,m="sheet")=>{modal=m;window.opened={t,body}};').runInContext(c);return x=>vm.runInContext(x,c);}
let run=start();
function check(name,fn){fn();console.log('PASS '+name)}
const has=(expression,pattern)=>assert.match(run(expression),pattern);
function init(){for(const key of Object.keys(storage))delete storage[key];run=start()}
const clean=x=>x.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const content=()=>clean(run('bookingView()'));
const sheetText=()=>clean(run('window.opened.body'));
check('opening date preview leaves original notice valid until explicit pause',()=>{
 init();run("initDemo4('ready')");
 const original=run("JSON.stringify(s)"),oldKey=run('s.requestKey');
 run("command('reschedule')");assert.equal(run('modal'),'movePause4');assert.equal(run('canGo(s)'),true);
 assert.match(sheetText(),/原安排.*仍有效.*备选日期.*下周三 19:30.*下周六 19:30.*暂停原安排，申请改期.*查看原安排明细.*原集合时间 周三 19:30/s);
 assert.equal(run('JSON.stringify(s)'),original);
 run("bookingAction('move:周六')");assert.equal(run('canGo(s)'),true);assert.equal(run('s.requestKey'),oldKey);
 run("bookingAction('pauseMove4')");
 assert.equal(run('s.step'),'change');assert.equal(run('canGo(s)'),false);assert.equal(run('modal'),'reschedule');
 assert.match(sheetText(),/现在不能出发.*原出发通知已失效.*仍是这笔委托.*不会重新扣款或占新席位/s);
 run("bookingAction('move:周六')");
 assert.match(content(),/现在不能出发.*周三 19:30 → 下周六 19:30.*模拟核实改期及原款.*查看新旧安排明细.*原集合时间 周三 19:30.*新方案.*下周六 19:30.*待全员同意后核实回执.*名单不变.*原款已付.*未预扣/s);
 assert.equal(run('s.p.day'),'周三');assert.equal(run('s.venue'),null);assert.equal(run('canGo(s)'),false);
});
check('reschedule is gated after preview and does not duplicate payment or confirm venue',()=>{
 init();run("initDemo4('expiredFree')");
 const paidAt=run('s.slots[0].paidAt'),id=run('s.id');
 run("command('reschedule')");assert.match(sheetText(),/已过免费退出期/);assert.equal(run('canGo(s)'),true);
 run("bookingAction('pauseMove4');bookingAction('move:周六');bookingAction('acceptChange')");
 assert.equal(run('s.step'),'moved');assert.equal(run('s.p.day'),'周三');
 assert.match(content(),/取消或未成局的退费仍需复核/);
 run("bookingAction('feeCheck4')");assert.match(content(),/模拟核对可沿用/);
 run("bookingAction('acceptChange')");
 assert.equal(run('s.step'),'approval');assert.equal(run('s.p.day'),'周六');
 assert.equal(run('s.id'),id);assert.equal(run('s.slots[0].paidAt'),paidAt);assert.equal(run('s.venue'),null);
 assert.equal(run('canGo(s)'),false);
 run("bookingAction('submit4')");assert.equal(run('s.step'),'approval');
});
check('denied reschedule comparison continues to invalidate old notice',()=>{
 init();run("initDemo4('expiredFree');command('reschedule');bookingAction('pauseMove4');bookingAction('move:周六');bookingAction('moveDenied4')");
 assert.match(content(),/现在不能出发.*改期暂未通过.*下周六 19:30.*换个日期再看.*原安排.*新方案.*暂未通过.*下周六 19:30.*不重复扣款.*需主理人另行复核/s);
 run("bookingAction('feeCheck4');bookingAction('acceptChange')");assert.equal(run('s.step'),'moved');assert.equal(run('canGo(s)'),false);
});
check('replacement labels dropped player and candidate, but only accepts own agreement',()=>{
 init();run("initDemo4('change');bookingAction('replace')");
 const current=content(),out=run('s.out.name'),candidate=run('displayName(s.proposal.sub.id)'),paidAt=run('s.slots[0].paidAt');
 assert.ok(current.indexOf(out+'（已退出）')>=0);assert.ok(current.indexOf('→ '+candidate)>=0);
 assert.match(current,/现在不能出发.*拟补位.*我同意这份安排.*查看新旧安排明细.*原安排.*新方案.*周三 19:30（不变）.*原款已付.*未预扣.*其他球友分别确认/s);
 run("bookingAction('acceptChange')");assert.equal(run('s.step'),'approval');assert.equal(run('s.slots[0].paidAt'),paidAt);assert.equal(run('canGo(s)'),false);
});
check('fixed companion can only be re-invited through reschedule, not replaced',()=>{
 init();
 run("initDemo4('ready');s.slots[1].role='friend';s.requestKey=bookingKey4(s);bookingAction('drop');bookingAction('out:1');bookingAction('replace')");
 assert.equal(run('s.step'),'change');assert.match(sheetText(),/不会直接用陌生人替代/);
 run("bookingAction('reschedule');bookingAction('move:周六')");
 assert.equal(run('s.proposal.sub.id'),1);assert.match(content(),/重新邀请.*（原同行者）.*原名单.*已退出.*新方案.*球友分别确认/s);
});
check('fee-induced change shows original invalidated and original budget only',()=>{
 init();run("initDemo4('rise');bookingAction('replace')");
 assert.match(content(),/现在不能出发.*费用变化.*不接受加价.*模拟核实原费用.*原安排.*新方案.*名单不变.*常规档.*无真实报价/s);
 run("bookingAction('acceptChange')");assert.equal(run('s.step'),'replace');
 run("bookingAction('feeCheck4');bookingAction('acceptChange')");assert.equal(run('s.step'),'approval');
});

check('drop then browse reschedule keeps the same order and hard conditions, with no new pause or billing',()=>{
 init();run("initDemo4('ready');bookingAction('drop');bookingAction('out:3')");
 const snapshot=run('JSON.stringify(s)'),before=run('JSON.stringify([s.id,s.rev,s.p.must,s.slots[0].paidAt])');
 run("bookingAction('reschedule')");assert.equal(run('JSON.stringify(s)'),snapshot);
 assert.match(sheetText(),/现在不能出发.*仍是这笔委托/);
 run("bookingAction('pauseMove4')");assert.equal(run('JSON.stringify(s)'),snapshot);
 run("bookingAction('move:周六')");assert.equal(run('JSON.stringify([s.id,s.rev,s.p.must,s.slots[0].paidAt])'),before);
 assert.equal(run('s.p.day'),'周三');assert.equal(run('canGo(s)'),false);
 run("bookingAction('acceptChange')");assert.equal(run('s.step'),'approval');
 assert.equal(run('JSON.stringify([s.id,s.rev,s.p.must,s.slots[0].paidAt])'),before);
 assert.equal(run('canGo(s)'),false);assert.equal(run('s.venue'),null);
});
check('collapsed detail after primary CTA; top part excludes unchanged venue, roster and charges',()=>{
 init();run("initDemo4('change');bookingAction('replace')");
 const [primary,detail]=run("bookingView()").split('<details class="arrangementDetails4">');
 assert.ok(detail,'native closed details must exist');
 assert.match(primary,/data-arrangement-status="paused".*拟补位.*data-a="acceptChange"/s);
 assert.doesNotMatch(primary,/原场馆|原名单|场费|本人组局费|暮光模拟馆/);
 assert.match(detail,/<summary>查看新旧安排明细<\/summary>.*原场馆.*原名单.*本人组局费.*未预扣/s);
});
check('drop and preview re-check recorded visibility, never cached unmasked names',()=>{
 init();run("initDemo4('ready');s.slots[3].visible=false;bookingAction('drop');bookingAction('out:3');s.out.name='阿宁 cached stale'");
 assert.match(content(),/球友 03退出了/);assert.doesNotMatch(content(),/阿宁|cached stale/);
 run("bookingAction('replace');s.proposal.sub.visible=false");
 assert.match(content(),/球友 03 → 球友 04/);assert.match(content(),/球友 03（已退出）/);
 assert.doesNotMatch(content(),/阿宁|小孟|cached stale/);
 init();run("initDemo4('ready');s.slots[2].visible=true");
 const visible=run('displayName(2)');assert.equal(visible,'季川');
 run("bookingAction('drop');bookingAction('out:2');bookingAction('replace')");
 assert.match(content(),new RegExp(visible+'（已退出）'));
});
