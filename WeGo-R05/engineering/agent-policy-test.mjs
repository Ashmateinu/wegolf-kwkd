import assert from 'node:assert/strict';
import {createLocalApi} from './local-api.mjs';
import {intentBoundary} from './intent-boundary.mjs';
import {deviceMemory} from '../dist/engineering/device-memory-r02.js';
import fs from 'node:fs';
let time=1000, checks=[],base;
const api=await createLocalApi({now:()=>time});
const pass=n=>{checks.push(n);console.log('PASS',n)};
async function call(actor,v,status=200,path='privacy'){
 const r=await fetch(base+'/demo/'+path,{method:'POST',headers:{'Content-Type':'application/json','x-demo-actor':actor},body:JSON.stringify(v)});
 assert.equal(r.status,status,JSON.stringify(v));return (await r.json()).result;
}
const set=(a,p,e,rev=0,status=200)=>call(a,{action:'set',purpose:p,enabled:e,expectedRevision:rev},status);
try{
 await new Promise(r=>api.server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+api.server.address().port;
 const fresh=await call('u1',{action:'settings'});assert(Object.values(fresh).every(x=>!x.enabled&&x.revision===0));await call('u1',{action:'delegate'},400);pass('授权默认关闭，不阻碍本地需求整理，仅阻止对外匹配委托');
 await set('u1','matching',true);await set('u1','matching',true,0,400);pass('增量授权采用版本控制，拒绝旧版本重复覆盖');
 const r=await call('u1',{action:'delegate'});assert(!r.actualBooking);
 await call('u2',{action:'request_status',id:r.id},400);await call('u1',{action:'invite_preview',requestId:r.id,receiver:'u2'},400);pass('仅本人可读委托；对方未授权接收时拒绝邀请');
 await set('u2','receive_invites',true);
 const i=await call('u1',{action:'invite_preview',requestId:r.id,receiver:'u2'});assert(!i.actualNotification);
 await call('u3',{action:'view_invite',id:i.id},400);pass('邀约只生成预览，不真实联系第三方，非双方无法访问');
 let view=await call('u1',{action:'view_invite',id:i.id});assert.deepEqual(Object.keys(view).sort(),['actualNotification','common','nickname','slot']);assert.deepEqual(view.common,[]);pass('球友投影只含昵称、共同场次和获准共同点');
 await set('u1','show_common',true);assert.deepEqual((await call('u1',{action:'view_invite',id:i.id})).common,[]);await set('u2','show_common',true);assert.deepEqual((await call('u1',{action:'view_invite',id:i.id})).common,['轻松打','先问再指导']);pass('共同点必须双方同意，不使用原始答卷或私密记忆');
 await set('u2','show_common',false,1);assert.deepEqual((await call('u1',{action:'view_invite',id:i.id})).common,[]);pass('撤回展示立即生效，独立于接收邀请');
 await set('u2','receive_invites',false,1);await call('u1',{action:'view_invite',id:i.id},400);assert.equal((await call('u1',{action:'request_status',id:r.id})).status,'pending');pass('关闭接收邀请取消该邀请，不取消对方独立委托');
 const quote=await call('demo-host',{round:'r02-untouched',rev:1,lines:[{lineId:'fee-u1',payer:'u1',category:'platform_service',channel:'platform_mock',amount:1000,confirmed:true,mandatory:true}]},200,'quote');
 const before=await call('u1',{round:'r02-untouched',rev:1},200,'summary');
 await set('u1','matching',false,1);assert.equal((await call('u1',{action:'request_status',id:r.id})).status,'cancelled');const after=await call('u1',{round:'r02-untouched',rev:1},200,'summary');assert.deepEqual(after,before);pass('撤回匹配取消未完委托，不修改 R01 已存在的报价/账本');
 await set('u1','matching',true,2);const e=await call('u1',{action:'delegate'});time+=86400001;assert.equal((await call('u1',{action:'request_status',id:e.id})).status,'authorization_expired');await call('u1',{action:'delegate'},400);pass('授权过期立即禁止新委托与旧请求继续使用');
 await call('u1',{action:'feedback',helpful:true},400);
 for(const a of ['u1','u2','u3']){await set(a,'research',true);await call(a,{action:'feedback',helpful:a!=='u2'})}
 await call('u3',{action:'feedback_summary'},400);let sum=await call('demo-host',{action:'feedback_summary'});assert.deepEqual(sum,{suppressed:false,participants:3,helpful:2});await set('u2','research',false,1);assert.deepEqual(await call('demo-host',{action:'feedback_summary'}),{suppressed:true});pass('研究独立授权、仅布尔汇总、撤回后排除；小样本隐藏');
 const actual=await call('u1',{input:'周三晚上7点南山模拟器，预算200元以内，必须支持左手',once:true},200,'interpret');assert.equal(actual.mode,'rules');assert.equal(actual.reason,'model_not_connected');assert.equal(actual.proposal.patch.limit,200);pass('真实 HTTP 连接现有规则解析器；未接模型明确降级，非伪造AI调用');
 let seen=[], boundary=intentBoundary({local:async text=>({text}),model:async body=>{seen.push(body);return {suggestion:'预算改成300'}},now:()=>time});
 const locked={limit:200},raw='这周去打球';assert.equal((await boundary.interpret(raw,{locked})).mode,'rules');assert.equal(seen.length,0);let ticket=boundary.consent(raw);
 const parsed=await boundary.interpret(raw,{ticket,locked});assert.deepEqual(seen,[{input:raw}]);assert.deepEqual(parsed.locked,locked);assert(!parsed.applied&&parsed.requiresConfirmation);assert.equal((await boundary.interpret(raw,{ticket})).mode,'rules');assert.equal(seen.length,1);pass('一次性授权、模型只收当句，建议不自动改变硬预算，票据不能复用');
 ticket=boundary.consent(raw);assert.equal((await boundary.interpret('改了句子',{ticket})).reason,'expired_or_changed');ticket=boundary.consent(raw);time+=60001;assert.equal((await boundary.interpret(raw,{ticket})).reason,'expired_or_changed');pass('输入改变或票据到期不调用模型');
 for(const [name,model] of [['故障',async()=>{throw Error('provider failure')}],['非法输出',async()=>({bad:true})],['超时',async()=>new Promise(()=>{})]]){
   const b=intentBoundary({local:async x=>({x}),model,timeoutMs:12});const y=await b.interpret(raw,{ticket:b.consent(raw),locked});assert.equal(y.mode,'rules');assert.deepEqual(y.locked,locked);pass(name+'安全降级，保留已有约球硬条件');
 }
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const d1=deviceMemory(storage,'u1',()=>time),d2=deviceMemory(storage,'u2',()=>time);assert.equal(d1.get(),null);d1.save({draft:'周末深圳（模拟）',note:'仅本机',rememberPeriod:true,period:'上午'});assert.equal(deviceMemory(storage,'u1',()=>time).get().draft,'周末深圳（模拟）');assert.equal(d2.get(),null);pass('草稿和笔记按模拟账号隔离；重开可恢复，不自动提交');
 d2.save({draft:'另一账号',note:'不同'});d1.clear();assert.equal(d1.get(),null);assert.equal(d2.get().draft,'另一账号');time+=7*86400000+1;assert.equal(d2.get(),null);pass('仅清除自身记忆，过期自动清除；不影响其他账号');
 const dbRows=(await api.ledger.db.query("SELECT table_name FROM information_schema.tables WHERE table_name LIKE 'agent_%'")).rows;assert.equal(dbRows.length,5);const cols=(await api.ledger.db.query("SELECT column_name FROM information_schema.columns WHERE table_name LIKE 'agent_%'")).rows;assert(!cols.some(c=>/note|raw|draft|message|history/.test(c.column_name)));pass('SQL策略表不包含本机笔记、草稿、原始答卷或聊天历史列');
 fs.writeFileSync('../dist/engineering/agent-policy-results.js','window.WegoPrivacyChecks='+JSON.stringify(checks)+';\n');
}finally{await api.close()}
