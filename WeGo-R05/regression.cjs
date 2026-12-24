const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const js=html.split('<script>').at(-1).split('</script>')[0].replace(/\ntickAll4\(\);\nif\(location\.hash==='#weekly'\)[^\n]+/,'');
const storage={};
function start(){const node={value:'',querySelectorAll:()=>[],focus(){}};const c=vm.createContext({NodeFilter:{SHOW_TEXT:4},ResizeObserver:class{observe(){} disconnect(){}},matchMedia:()=>({matches:false,addEventListener(){}}),document:{createTreeWalker:()=>({nextNode:()=>null}),querySelector:()=>node,addEventListener(){}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},location:{hash:'',protocol:'http:'},sessionStorage:{setItem(k,v){storage[k]=v},getItem(k){return storage[k]??null}},setInterval(){},clearTimeout(){},setTimeout(){},URL,console});
new vm.Script(js+'\nrender=()=>{modal="";save()};sheet=(t,body,m="sheet")=>{modal=m;window.opened={t,body}};').runInContext(c);return x=>vm.runInContext(x,c);}
let run=start();
function check(name,fn){fn();console.log('PASS '+name)}
const has=(expression,pattern)=>assert.match(run(expression),pattern);
check('expired exit: withdraw, denied, appeal, accepted, arrived refund',()=>{
run("initDemo4('expiredFree');cancel4();bookingAction('lateExit');bookingAction('retract4')");assert.equal(run('s.step'),'ready');
run("cancel4();bookingAction('lateExit');bookingAction('deny4')");has('bookingView()',/发起时间.*¥20.00.*委托编号/s);assert.equal(run('s.refundRef'),undefined);
run("bookingAction('appeal4');bookingAction('failed')");has('bookingView()',/退款已受理.*模拟受理编号/s);assert.equal(run('s.refunded'),false);
run("bookingAction('refunded')");has('bookingView()',/组局费已退回.*模拟到账时间/s);
});
check('full group without venue receipt, free exit and timeout',()=>{
run("initDemo4('waiting')");assert.equal(run('canGo(s)'),false);assert.equal(run('pastFree()'),false);
run("command('conditionsRead')");has('window.opened.body',/南山.*只读/);
run("modal='';bookingAction('cutoff4')");assert.equal(run('s.step'),'refund');assert.equal(run('s.refunded'),false);
run("initDemo4('waiting');cancel4();bookingAction('stop')");assert.equal(run('s.step'),'refund');
});
check('qualified arrival+stamp+both confirmed preserved, seeded Passport counts isolated',()=>{
run("initDemo4('waiting');bookingAction('stamp')");assert.equal(run('s.stamp'),false);
run("initDemo4('arrival');bookingAction('stamp');command('together');command('pair:with:2');command('played')");assert.equal(run('s.passportTogetherVerified'),true);
const snap=()=>run("JSON.stringify(passportSnapshot6().sessions.filter(x=>x.played||x.stamp).map(x=>[x.id,x.played,x.stamp]))");
const original=snap();assert.equal(JSON.parse(original).length,1);assert.deepEqual(JSON.parse(original)[0].slice(1),[true,true]);
run("initDemo4('mutual');initDemo4('arrival');initDemo4('ready')");assert.equal(snap(),original);run=start();assert.equal(snap(),original);
});
check('private prototype does not call AI',()=>{
run("initDemo4('rec');s.aiMode='rules';save()");const id=run('s.id');assert.equal(run('wegoAIEnabled()'),false);
run("home();initDemo4('waiting')");assert.equal(run('wegoAIEnabled()'),false);run('openSession('+id+')');assert.equal(run('wegoAIEnabled()'),false);
});
check('asset and shortcut hint',()=>{
assert.ok(fs.existsSync('dist/favicon.ico'));assert.match(html,/点选即发送/);assert.doesNotMatch(fs.readFileSync('dist/passport/index.html','utf8'),/rel="preload" as="image" href="assets\/cover-r05.jpg"/);
});
check('incomplete request asks once and exposes a clearly unbookable candidate',()=>{
 run("home();startPrompt('周六，南山模拟器，想安静练习')");
 assert.equal(run('s.step'),'ask');assert.equal(run('nextNeed(s.p)'),'time');
 assert.equal((run('question()').match(/？/g)||[]).length,1);
 has('question()',/待核实.*不是已成局/s);
 assert.doesNotMatch(run('question()'),/查看费用与报名|确认报名/);
 has('question()',/<details.*你已填写，尚未确认.*演示默认.*仍待核实/s);
});
check('quick pick sends only the clicked option without changing a hard budget',()=>{
 run("home();startPrompt('周六，南山模拟器，预算上限300元');let spec13=quickReplySpec6()");
 run("useQuickReply6(spec13.token,'time',0)");
 assert.ok(run('s.p.time'));
 assert.equal(run('s.p.limit'),300);assert.equal(run('s.p.budget'),'自定');
 has('question()',/改为常规档演示/);
 assert.equal(run('canGo(s)'),false);
});
check('soft chip reranks with readiness and confirmed data unchanged',()=>{
 run("home();startPrompt('周六下午三点，南山模拟器，常规档，想安静练习');verify4();s.nextAt=Date.now();tickAll4()");
 assert.equal(run('s.step'),'rec');
 assert.equal(run('s.group'),1);
 const confirmed=run('JSON.stringify(s.confirmed)');
 has('matchCard4()',/橙湾高尔夫.*预算 常规.*安静练习 ×/s);
 run("command('rank13')");
 assert.equal(run('s.group'),0);
 has('matchCard4()',/暮光模拟馆.*恢复安静练习/s);
 run("command('proof')");has('window.opened.body',/默认顺序.*没有使用 GBTI/);
 run("modal='';command('rank13')");
 assert.equal(run('s.group'),1);
 assert.equal(run('JSON.stringify(s.confirmed)'),confirmed);
 assert.equal(run('s.paid'),undefined); assert.equal(run('canGo(s)'),false);
});
check('hard style cannot be silently removed, missing left-hand compatibility cannot book',()=>{
 run("s.p.must=['style'];delete s.skipSortStyle13;command('rank13')");
 assert.equal(run('s.skipSortStyle13'),undefined);
 assert.doesNotMatch(run('conditionTags13()'),/rank13/);
 run("home();startPrompt('周六下午三点，罗湖模拟器，常规档，左手打');verify4()");
 assert.equal(run('s.step'),'empty');
 has('noResult()',/设备还没确认/);
});
check('R02 card after time selection is still a preview with no order action',()=>{
 run("home();startPrompt('周六，福田模拟器，想安静练习，常规档');let q02=quickReplySpec6()");
 run("useQuickReply6(q02.token,'time',0)");
 assert.equal(run('s.step'),'review');
 has('review4()',/福田.*待核实.*预算意向.*确认，帮我找.*<details/s);
 assert.doesNotMatch(run('review4()'),/data-a="order"| data-a="pay"/);
 assert.equal(run('s.confirmed'),undefined);
 run("command('order')");assert.equal(run('s.step'),'review');
});
check('R02 real candidate hierarchy separates locked constraints from preferences and disclosure',()=>{
 run("verify4();s.nextAt=Date.now();tickAll4()");
 const h=run('matchCard4()');assert.match(h,/未报名.*预算意向.*开打人数.*报名截止/s);
 assert.match(h,/不会自动放宽.*福田.*排序偏好.*<details.*你确认的条件/s);
 assert.ok(h.indexOf('查看费用与报名')<h.indexOf('查看依据'));
});
check('the blind box uses the former home verification slot; verification remains in profile',()=>{
 run("home();spinIdea=0");has('landing()',/class="footnote" data-a="magic03".*神奇 18 题 · 盲盒/);
 assert.doesNotMatch(run('landing()'),/内部验证|data-a="showcase"/);
 run("openSheet('profile')");has('window.opened.body',/data-a="showcase".*内部验证/);
 run("modal=''");
 run("GolfMotion.rememberPoint=()=>{};textbuf='';command('guide')");has('question()',/想约盲盒球友/);
 run("var guide03=s.id;command('magic03')");assert.equal(run('page'),'magic03');has('magicDialog03()',/chatHead.*conversation.*神奇 18 题/s);
 run("command('magic03:back')");assert.equal(run('s.id'),run('guide03'));assert.equal(run('page'),'chat');
});
const magicActions=(xs)=>run(xs.map(x=>"command("+JSON.stringify(x)+")").join(';'));
check('R03 single assent and mismatched availability cannot generate a booking',()=>{
 run("modal='';home();delete S.magic18Meet03;var before03=S.sessions.length");
 magicActions(['magic03','magic03:want','magic03:slot:sat']);
 has('magicDialog03()',/先替你记下/);
 assert.equal(run('S.sessions.length'),run('before03'));
 magicActions(['magic03:busy','magic03:slot:sat']);
 has('magicDialog03()',/时间没对上/);
 assert.equal(run('S.sessions.length'),run('before03'));
 assert.equal(run("magicDialog03().includes('magic03:slot:')"),false);
 magicActions(['magic03:undo']);
 assert.equal(run("S.magic18Meet03.phase"),'question');
});
check('R03 mutual allows only shared slots and creates one explicit two-person draft',()=>{
 magicActions(['magic03:want','magic03:agree','magic03:slot:fri']);
 has('magicDialog03()',/周六.*周日/s);
 assert.equal(run('S.sessions.length'),run('before03'));
 magicActions(['magic03:slot:sat']);
 assert.equal(run('S.sessions.length'),run('before03')+1); assert.equal(run('s.step'),'review');
 assert.equal(run('s.p.people'),2); assert.equal(run('s.p.area'),'南山');
 assert.equal(run('s.paid'),undefined); assert.equal(run('canGo(s)'),false);
 assert.equal(run('S.magic18Meet03.child===s.id'),true);
 has('review4()',/待核实/);
 run("var saved03=s.id;home()");magicActions(['magic03','magic03:resume']);assert.equal(run('s.id'),run('saved03'));
 assert.equal(run('S.sessions.length'),run('before03')+1);
});
check('R03 cannot widen shared choices or replace the specific companion',()=>{
 run("patch({people:1});verify4()");assert.equal(run('s.step'),'empty');
 has('noResult()',/不是双方都方便/);
 run("command('undo')");
 assert.equal(run('s.p.people'),2);
 assert.equal(run("slots4().some(r=>r.id===2&&r.role==='friend')"),true);
 assert.equal(run("JSON.stringify(slots4().map(r=>r.id))"),'[0,2,1,3]');
 assert.equal(run('displayName(2)'), '球友 02');
});
check('R03 four people without venue cannot depart, receipt and bilateral co-play gates Passport',()=>{
 run("if(s.step==='review')verify4();s.nextAt=Date.now();tickAll4()");
 const passportCount=()=>run("passportSnapshot6().sessions.filter(x=>x.played).length");
 const before=passportCount();
 magicActions(['order','pay','paid']);assert.equal(run('s.step'),'peer'); assert.equal(run('canGo(s)'),false);
 magicActions(['peer4:2:ok','peer4:2:pay','complete4']);
 assert.equal(run('s.step'),'waiting');assert.equal(run('canGo(s)'),false); assert.equal(run('s.nextAt'),undefined);
 magicActions(['arrival']);assert.equal(run('s.arrived'),undefined);
 assert.equal(passportCount(),before);
 magicActions(['receipt4','arrival','together','pair:with:2']);
 assert.equal(passportCount(),before);
 magicActions(['played']);assert.equal(passportCount(),before+1);
 run=start();
 assert.equal(passportCount(),before+1);
});
