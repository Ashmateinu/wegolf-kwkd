import assert from 'node:assert/strict';import fs from 'node:fs';import {ledger} from './payment-ledger.mjs';const l=await ledger(),results=[],ok=name=>{results.push({name,pass:true});console.log('PASS',name)};
try{
 const lines=[{lineId:'f',payer:'u1',category:'platform_service',channel:'platform_mock',amount:2000,confirmed:true,mandatory:true}];
 const a=await l.publishQuote('demo-host','r1',1,lines);await l.consent('u1','r1',1,a.hash);await l.record('demo-host',{id:'p1',round:'r1',rev:1,line:'f',amount:2000,hash:a.hash});
 const b=await l.publishQuote('demo-host','r1',2,lines);const carry={round:'r1',rev:2,line:'f',receipt:'p1',hash:b.hash};
 await assert.rejects(l.carry('demo-host',carry));ok('改期原款沿用前需要新版本人确认');
 await l.consent('u1','r1',2,b.hash);await l.carry('demo-host',carry);await l.carry('demo-host',carry);assert.equal((await l.summary('u1','r1',2)).lines[0].carried,true);ok('同价且本人确认，原款沿用无需二次扣款');
 await assert.rejects(l.record('demo-host',{id:'p2',round:'r1',rev:2,line:'f',amount:2000,hash:b.hash}));ok('已沿用款项禁止再次支付');
 const c=await l.publishQuote('demo-host','r1',3,[{...lines[0],amount:2500}]);await l.consent('u1','r1',3,c.hash);await assert.rejects(l.carry('demo-host',{...carry,rev:3,hash:c.hash}));ok('费用变化不可自动沿用或补扣');
 fs.writeFileSync('../dist/engineering/carry-results.js','window.WegoCarry='+JSON.stringify(results)+';\n');
}finally{await l.db.close()}
