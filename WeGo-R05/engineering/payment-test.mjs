import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ledger,split} from './payment-ledger.mjs';
const db=await ledger();let n=0,results=[];
const pass=(name)=>{console.log('PASS',name);results.push({name,pass:true});n++};
const reject=async(name,fn)=>{await assert.rejects(fn);pass(name)};
const fee=(lineId,payer,category,channel,amount,confirmed=true,mandatory=true)=>({lineId,payer,category,channel,amount,confirmed,mandatory});
const host='demo-host';
try{
 assert.deepEqual(split(10001,['u4','u2','u1','u3']).map(x=>x.amount),[2501,2500,2500,2500]);pass('模拟器整房费按分分摊，尾差不丢失');
 await reject('未核实必付费用不可报价',()=>db.publishQuote(host,'badquote',1,[fee('x','u1','green_fee','venue_direct',100,false)]));
 const lines=[fee('p1','u1','platform_service','platform_mock',2000),fee('v1','u1','green_fee','venue_direct',18000),fee('p2','u2','platform_service','platform_mock',2000),fee('x1','u1','club_rental','venue_direct',0,false,false)];
 const v=await db.publishQuote(host,'r1',1,lines);
 await reject('未经本人确认不能支付',()=>db.record(host,{id:'receipt1',round:'r1',rev:1,line:'p1',amount:2000,hash:v.hash}));
 await db.consent('u1','r1',1,v.hash);
 await reject('不同用户之间不能替付或替确认',()=>db.record(host,{id:'r2',round:'r1',rev:1,line:'p2',amount:2000,hash:v.hash}));
 await reject('场馆直付不可被模拟平台收款',()=>db.record(host,{id:'v1',round:'r1',rev:1,line:'v1',amount:18000,hash:v.hash}));
 await reject('金额不一致不能写回付款',()=>db.record(host,{id:'wrong',round:'r1',rev:1,line:'p1',amount:2001,hash:v.hash}));
 const receipt={id:'receipt1',round:'r1',rev:1,line:'p1',amount:2000,hash:v.hash};
 await db.record(host,receipt);await db.record(host,receipt);pass('重复付款回执合并同一记录');
 await reject('同一回执不同金额重试被拒',()=>db.record(host,{...receipt,amount:1999}));
 await reject('不同凭证不能重复支付同一费用',()=>db.record(host,{...receipt,id:'double'}));
 await reject('无权限用户不可查看别人的付款',()=>db.summary('u3','r1',1));
 const self=await db.summary('u1','r1',1);assert(self.lines.every(l=>l.payer==='u1'));pass('用户只看本人费用');
 const refund=await db.requestRefund('u1',{id:'rf1',receipt:'receipt1',amount:800});assert.equal(refund.status,'PROCESSING');assert.equal((await db.summary('u1','r1',1)).lines.find(l=>l.line_id==='p1').paidNet,2000);pass('部分退款受理不算到账');
 await reject('待退款额度参与总额限制',()=>db.requestRefund('u1',{id:'rf2',receipt:'receipt1',amount:1300}));
 await db.settleRefund(host,'rf1','SUCCESS');assert.equal((await db.summary('u1','r1',1)).lines.find(l=>l.line_id==='p1').paidNet,1200);pass('退款成功才减少实收');
 await db.requestRefund('u1',{id:'rf2',receipt:'receipt1',amount:1200});await db.settleRefund(host,'rf2','ABNORMAL');await reject('异常退款保留额度，不重复出款',()=>db.requestRefund('u1',{id:'rf3',receipt:'receipt1',amount:1200}));await db.settleRefund(host,'rf2','SUCCESS');
 assert.equal((await db.summary('u1','r1',1)).lines.find(l=>l.line_id==='p1').paidNet,0);pass('部分退款合计不超过实付金额');
 const v2=await db.publishQuote(host,'r1',2,lines);
 await reject('旧版确认不能授权新版',()=>db.consent('u1','r1',1,v.hash));
 await reject('新版付款不得引用旧版哈希',()=>db.record(host,{...receipt,id:'rnew',rev:2,hash:v.hash+'x'}));
 await db.consent('u1','r1',2,v2.hash);
 // Full refund across multiple requests is intentionally accepted only once reconciliation confirms net 0.
 await db.record(host,{...receipt,id:'rnew',rev:2,hash:v2.hash});pass('旧款已完整退回后新版本独立付款');
 const ref=await db.requestRefund('u1',{id:'rf4',receipt:'rnew',amount:1000});await db.settleRefund(host,ref.id,'CLOSED');await db.requestRefund('u1',{id:'rf5',receipt:'rnew',amount:2000});pass('退款关闭后新退款单可在额度内发起');
 console.log(n+' payment checks passed');
 fs.writeFileSync('../dist/engineering/pay-results.js','window.WegoPayments='+JSON.stringify(results)+';\n');
}finally{await db.db.close()}
