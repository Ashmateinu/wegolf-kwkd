const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const h=fs.readFileSync('dist/index.html','utf8'),js=h.split('<script>').at(-1).split('</script>')[0].replace(/\ntickAll4\(\);\nif\(location\.hash==='#weekly'\)[^\n]+/,'');
let count=0;
function runVM(online,port){
 const node={value:'',querySelectorAll:()=>[],focus(){}};
 const saved=new Map();
 const c=vm.createContext({NodeFilter:{SHOW_TEXT:4},ResizeObserver:class{observe(){} disconnect(){}},matchMedia:()=>({matches:false,addEventListener(){}}),document:{createTreeWalker:()=>({nextNode:()=>null}),querySelector:()=>node,addEventListener(){}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},location:{hash:'',protocol:online?'http:':'file:',hostname:online?'127.0.0.1':''},sessionStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},setInterval(){},clearTimeout(){},setTimeout(){},URL,console,fetch:(p,opts)=>fetch('http://127.0.0.1:'+port+p,opts),crypto:globalThis.crypto});
 new vm.Script(js+'\nrender=()=>{modal="";save()};sheet=(t,body,m="sheet")=>{modal=m;window.opened={t,body}};').runInContext(c);
 return x=>vm.runInContext(x,c);
}
const pass=s=>{count++;console.log('PASS '+s)};
(async()=>{
 const f=runVM(false);
 f("command('r04Gap')");assert.match(f('window.opened.body'),/离线交互示范/);pass('offline panel clearly labelled');
 f("command('r04Offline:held')");assert.equal(f('S.gapR04.offline'),'intro');pass('offline cannot skip candidate');
 f("command('r04Offline:candidate');command('r04Offline:held');command('r04Offline:conflict')");assert.match(f('window.opened.body'),/拒绝重复占用/);pass('offline candidate-hold-conflict flow');
 f("command('r04Offline:released')");assert.match(f('window.opened.body'),/演示释放占位/);pass('offline release');
 f("startPrompt('一个人打高尔夫怎么找球友？')");assert.equal(f('Object.keys(s.p).length'),0);assert.match(f('returnToStep()'),/自愿反馈这个问题/);pass('knowledge answer optional feedback; no matching intent created');
 const {createLocalApi}=await import('../engineering/local-api.mjs');
 const api=await createLocalApi({now:()=>Date.parse('2026-12-24T12:00:00Z')});
 try{
  await new Promise(r=>api.server.listen(0,'127.0.0.1',r));
  const p=api.server.address().port, u=runVM(true,p);
  // Actual HTTP asset matches the built user entry point.
  const res=await fetch('http://127.0.0.1:'+p+'/');
  assert.equal(await res.text(),h);pass('real HTTP serves identical R04 user HTML');
  u("command('r04Gap')");
  await u("command('r04Grant')");assert.equal(u('S.gapR04.task.state'),'candidate');pass('real UI grant through HTTP');
  await u("command('r04Hold')");assert.equal(u('S.gapR04.task.state'),'held');assert.match(u('window.opened.body'),/不能出发/);pass('real UI hold has receipt but no departure');
  const own=u('S.gapR04.task.id');
  u("command('r04Actor')");await u("command('r04Grant')");assert.equal(u('S.gapR04.task.state'),'no_match');pass('another demo actor cannot claim occupied sample');
  u("command('r04Actor')");assert.equal(u('S.gapR04.task.id'),own);await u("command('r04Cancel')");assert.equal(u('S.gapR04.task.state'),'cancelled');pass('return to own actor and revoke');
  await u("command('r04Contribution')");assert.equal(u('S.gapR04.contribution.state'),'pending');await u("command('r04Review')");assert.equal(u('S.gapR04.contribution.state'),'approved');await u("command('r04Reuse')");assert.equal(u('S.gapR04.contribution.credit'),1);await u("command('r04Withdraw')");assert.equal(u('S.gapR04.contribution.state'),'withdrawn');pass('opt-in, synthetic reviewer, reuse, withdrawal from UI through real HTTP');
 }finally{await api.close()}
 console.log('TOTAL '+count);
})().catch(e=>{console.error(e);process.exitCode=1})
