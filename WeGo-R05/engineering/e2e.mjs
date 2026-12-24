import fs from 'node:fs';import {execFileSync} from 'node:child_process';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {createLocalApi} from './local-api.mjs';import {split} from './payment-ledger.mjs';
const require=createRequire(import.meta.url),Provider=require('./intent-provider.cjs'),parse=new Provider();
const api=await createLocalApi({now:()=>1000});let base;const evidence=[];const ok=(name,detail)=>{console.log('PASS',name);evidence.push({name,detail,pass:true});};
async function post(path,data,actor='demo-host',expected=200){const r=await fetch(base+'/demo/'+path,{method:'POST',headers:{'content-type':'application/json','x-demo-actor':actor},body:JSON.stringify(data)});assert.equal(r.status,expected);return (await r.json()).result}
try{
 await new Promise((resolve,reject)=>api.server.once('error',reject).listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+api.server.address().port;
 const db=api.ledger.db;await db.exec(fs.readFileSync('commons.sql','utf8'));await db.exec("INSERT INTO actor VALUES ('u1','human'),('u2','human'),('u3','human'),('u4','human'),('demo-reviewer','reviewer'); INSERT INTO knowledge_question VALUES ('q-001','CN','booking','synthetic','如何在预算内约一场左手设备适配局？');");
 const parsed=JSON.parse((await parse.callApi('周三晚上7点南山模拟器，预算200元以内，必须支持左手')).output);assert.equal(parsed.patch.limit,200);assert(parsed.patch.left);await db.query("INSERT INTO intent VALUES ('i-001','u1',1,'synthetic',$1,$2,now())",[JSON.stringify(parsed.patch),'{}']);ok('知识问题 → 已确认结构化需求','本地规则解析器，人工确认以模拟事件表示');
 const solverInput={users:[{id:'u1',available:['B'],budget:parsed.patch.limit,left:parsed.patch.left},...['u2','u3','u4'].map(id=>({id,available:['B'],budget:200,left:false}))],slots:[{id:'B',price:101,left:true,verified:true}]};
 const solved=JSON.parse(execFileSync(process.env.WEGO_PYTHON||'python',['solver.py','--stdin-json'],{input:JSON.stringify(solverInput),encoding:'utf8'}));const group=solved[0].players;assert.equal(group.length,4);
 await db.exec("INSERT INTO resource_slot VALUES ('B','SIMULATOR-DEMO','CN',4,10100,true,'verified',now()+interval '1 hour','synthetic')");ok('OR-Tools 真实求解 → 4 位合成候选','B时段，由离线求解产生，非真实订场');
 const round='demo-round',rev=1;const shares=split(40001,group);
 const lines=group.flatMap(payer=>[{lineId:'fee-'+payer,payer,category:'platform_service',channel:'platform_mock',amount:2000,confirmed:true,mandatory:true},{lineId:'bay-'+payer,payer,category:'simulator_room',channel:'venue_direct',amount:shares.find(x=>x.payer===payer).amount,confirmed:true,mandatory:true}]);
 assert(lines.filter(x=>x.category==='simulator_room').reduce((a,x)=>a+x.amount,0)===40001);
 assert(group.every(p=>lines.filter(l=>l.payer===p).reduce((a,x)=>a+x.amount,0)<=parsed.patch.limit*100));
 const quote=await post('quote',{round,rev,lines});
 for(const p of group){await post('consent',{round,rev,hash:quote.hash},p);await post('mock-pay',{id:'receipt-'+p,round,rev,line:'fee-'+p,amount:2000,hash:quote.hash});}
 ok('报价 → 四人分别确认与模拟平台款','平台收款与场馆直付分开，分摊不丢分');
 assert.equal((await post('readiness',{round})).canDepart,false);await post('arrive',{round,payer:'u1',revision:1},'demo-host',400);
 await post('venue-receipt',{round,rev,receiptId:'venue-demo',expiresAt:5000});assert.equal((await post('readiness',{round})).canDepart,true);
 ok('4/4 待场馆 → 核实回执后才可出发','先拒绝无回执到场，再核实模拟回执');
 await post('stamp',{round},'u1',400);for(const p of group)await post('arrive',{round,payer:p,revision:rev});await post('stamp',{round},'u1');
 assert.equal((await post('mutual',{round,other:'u2'},'u1')).mutual,false);assert.equal((await post('mutual',{round,other:'u1'},'u2')).mutual,true);
 ok('真实 HTTP 模拟到场 → 盖章 → 双向同场','三事件独立，禁止单方创建双方关系');
 // Write a synthetic knowledge gap and review it; publish only approved rights.
 await db.exec("INSERT INTO grant_scope(id,actor_id,scope,expires_at) VALUES ('g-public','u1','public_contribution',now()+interval '1 day'); INSERT INTO task VALUES ('t-001','u1','demo-reviewer','i-001','accepted','g-public',0,'synthetic-review'); INSERT INTO contribution VALUES ('c-001','u1','t-001','g-public','public','accepted','demo-reviewer'); INSERT INTO knowledge_atom VALUES ('k-e2e',1,'q-001','CN','合成复核：模拟器房费分摊到分，场费到店支付与组局费分账；未核场馆不成局。','urn:wego:demo:e2e','demo-reviewer','published','public'); INSERT INTO asset_use VALUES ('use-1','k-e2e',1,'t-001','next-match-explanation');");
 const items=(await db.query("SELECT id,revision,market,claim,source_url FROM public_knowledge WHERE id='k-e2e'")).rows;assert.equal(items.length,1);
 await db.exec("INSERT INTO event_log(id,item_id,actor_id,event_type,revision,provenance) VALUES ('e-001','demo-round','u1','mock_completed',1,'synthetic')");
 fs.writeFileSync('mcp-loop-fixture.json',JSON.stringify({simulation:true,items}));
 ok('体验反馈 → 授权贡献 → 审核知识 → 下一次调用记录','同一内存数据库，合成证据，不计入经营分母');
 fs.writeFileSync('../dist/engineering/loop-results.js','window.WegoLoop='+JSON.stringify(evidence)+';\n');
}finally{await api.close()}
