import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createLocalApi} from './local-api.mjs';
const api=await createLocalApi({now:()=>1000}),checks=[];
let base;
function add(name){checks.push({name,pass:true});console.log('PASS',name)}
async function req(path,data,actor='demo-host',status=200){let r=await fetch(base+'/demo/'+path,{method:'POST',headers:{'content-type':'application/json','x-demo-actor':actor},body:JSON.stringify(data)});assert.equal(r.status,status);return (await r.json()).result}
try{
 await new Promise((resolve,reject)=>api.server.once('error',reject).listen(0,'127.0.0.1',resolve)); base='http://127.0.0.1:'+api.server.address().port;
 const html=await fetch(base+'/engineering/live-lab.html');assert.equal(html.status,200);assert.match(await html.text(),/本地全链路/);add('真实 HTTP：本地联调页面可访问');
 const planned=await req('plan',{request:'周三晚上7点南山模拟器，预算200元以内，必须支持左手'});assert.equal(planned.status,'candidate');assert.equal(planned.groups[0].players.length,4);add('真实 HTTP：规则解析调用 OR-Tools 生成合成候选');
 const bad=await req('plan',{request:'其他尚未验证条件'});assert.equal(bad.status,'needs_confirmation');add('真实 HTTP：未知需求不生成候选');
 const people=['u1','u2','u3','u4'];
 const lines=people.map(payer=>({lineId:'fee-'+payer,payer,category:'platform_service',channel:'platform_mock',amount:2000,confirmed:true,mandatory:true}));
 const round='demo-round',rev=1;
 const quote=await req('quote',{round,rev,lines});
 await req('quote',{round:'unauthorized',rev,lines},'u1',400);add('真实 HTTP：无主理人权限不能发布报价');
 for(const p of people){await req('consent',{round,rev,hash:quote.hash},p);await req('mock-pay',{id:'pay-'+p,round,rev,line:'fee-'+p,amount:2000,hash:quote.hash})}
 assert.equal((await req('readiness',{round})).canDepart,false);add('真实 HTTP：4/4 到账，场馆未回执不可出发');
 await req('venue-receipt',{round,rev,receiptId:'venue1',expiresAt:900},'demo-host',400);add('真实 HTTP：过期回执被拒');
 await req('venue-receipt',{round,rev,receiptId:'venue1',expiresAt:5000});assert.equal((await req('readiness',{round})).canDepart,true);add('真实 HTTP：核实有效回执才可出发');
 await req('refund-request',{id:'partial1',receipt:'pay-u1',amount:1000},'u1');assert.equal((await req('readiness',{round})).canDepart,false);add('真实 HTTP：退款处理中立即禁止出发');
 await req('mock-refund-result',{id:'partial1',status:'SUCCESS'});const mine=await req('summary',{round,rev},'u1');assert.equal(mine.lines[0].paidNet,1000);add('真实 HTTP：仅本人实收和退款对账');
 const v2=await req('quote',{round,rev:2,lines});assert.equal((await req('readiness',{round})).canDepart,false);
 await req('venue-receipt',{round,rev,receiptId:'old',expiresAt:5000},'demo-host',400);add('真实 HTTP：版本变更后旧回执不得使用');
 await req('consent',{round,rev:2,hash:v2.hash},'u1');await req('mock-pay',{id:'new-u1',round,rev:2,line:'fee-u1',amount:2000,hash:v2.hash},'demo-host',400);add('真实 HTTP：原款未结清，禁止自动二次扣款');
 fs.writeFileSync('../dist/engineering/api-results.js','window.WegoApi='+JSON.stringify(checks)+';\n');
}finally{await api.close()}
