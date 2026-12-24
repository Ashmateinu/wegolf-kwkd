import assert from 'node:assert/strict';
import {createLocalApi} from './local-api.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
let now=Date.parse('2026-12-24T12:00:00Z'),n=0,api;
const dir=await mkdtemp(join(tmpdir(),'wego-r04-'));
const pass=(m)=>{n++;console.log('PASS '+m)};
async function boot(){api=await createLocalApi({path:join(dir,'db'),now:()=>now});await new Promise(r=>api.server.listen(0,'127.0.0.1',r))}
const call=async(path,a,v,ok=true)=>{
 const response=await fetch('http://127.0.0.1:'+api.server.address().port+'/demo/r04/'+path,{method:'POST',headers:{'content-type':'application/json','x-demo-actor':a},body:JSON.stringify(v)});
 const j=await response.json();assert.equal(response.ok,ok,JSON.stringify(j));assert.equal(j.simulation,true);return ok?j.result:j.error
};
const task=(a,id,action,extra={},ok=true)=>call('task',a,{id,action,revision:1,...extra},ok);
try{
 await boot();
 const c=await call('seed','demo-host',{});delete c.simulation;
 const grant=(a,id,other={},ok=true)=>task(a,id,'grant',{criteria:{...c,...other},confirm:true},ok);
 await task('u1','no-consent','grant',{criteria:c},false);pass('explicit grant required');
 await grant('u1','a');await grant('u2','b');await grant('u3','low',{maxCents:10000});await grant('u1','same-user');
 await grant('u2','overlap-bay',{start:'2027-01-06T12:00:00Z',end:'2027-01-06T14:00:00Z'});
 await grant('u1','overlap-user',{start:'2027-01-06T12:30:00Z',end:'2027-01-06T14:30:00Z'});
 await grant('u4','adjacent',{start:'2027-01-06T13:00:00Z',end:'2027-01-06T15:00:00Z'});
 await call('step','demo-host',{});
 assert.equal((await task('u3','low','read')).state,'no_match');pass('hard budget never relaxed');
 const candidate=await task('u1','a','read');assert.equal(candidate.state,'candidate');assert.equal(candidate.canDepart,false);pass('candidate never equals departure');
 await task('u2','a','read',{},false);pass('cross-actor read rejected');
 await task('u1','a','hold',{revision:2,confirm:true},false);pass('stale revision rejected');
 const held=await task('u1','a','hold',{confirm:true});assert.equal(held.state,'held');assert.equal(held.actualBooking,false);assert.equal(held.canDepart,false);assert(held.receipt.startsWith('SYNTHETIC-'));pass('explicit hold creates synthetic receipt not booking');
 assert.equal((await task('u1','a','hold',{confirm:true})).receipt,held.receipt);pass('duplicate hold idempotent');
 await task('u2','b','hold',{confirm:true},false);pass('exclusive bay conflict rejected by DB');
 await task('u1','same-user','hold',{confirm:true},false);pass('same user conflict rejected by DB');
 await task('u2','overlap-bay','hold',{confirm:true},false);pass('same bay different overlapping interval rejected');
 await task('u1','overlap-user','hold',{confirm:true},false);pass('same user different bay and overlapping interval rejected');
 assert.equal((await task('u4','adjacent','hold',{confirm:true})).state,'held');pass('adjacent interval accepted');
 await task('u4','adjacent','cancel');
 assert.equal((await task('u2','b','read')).receipt,null);pass('failed transaction leaves no receipt');
 await api.close();await boot();assert.equal((await task('u1','a','read')).receipt,held.receipt);pass('task and receipt survive restart');
 await task('u1','a','cancel');const b=await task('u2','b','hold',{confirm:true});assert.equal(b.state,'held');pass('revoke releases both resources');
 now+=301000;await call('step','demo-host',{});assert.notEqual((await task('u2','b','read')).state,'held');pass('worker checks expiry and releases hold');
 const count=await api.ledger.db.query("SELECT count(*)::int AS n FROM r04_holds WHERE active");assert.equal(count.rows[0].n,0);pass('no active stale holds');
 await task('u1','c','contribute',{topic:'Q001'},false);pass('contribution requires consent');
 await task('u1','c','contribute',{topic:'raw private chat',consent:true},false);pass('raw private chat rejected');
 assert.equal((await task('u1','c','contribute',{topic:'Q001',consent:true})).state,'pending');pass('curated opt-in contribution pending');
 await task('u1','c','review',{},false);pass('contributor cannot self-review');
 await task('demo-host','c','review');assert.equal((await task('demo-host','c','reuse')).credit,1);assert.equal((await task('demo-host','c','reuse')).credit,1);pass('review + recorded simulated reuse, no duplicate credit');
 // Owner-only visibility and withdrawal.
 assert.equal(await task('u2','c','contributionRead'),null);assert.equal((await task('u1','c','contributionRead')).state,'reused');pass('contribution receipt owner only');
 assert.equal((await task('u1','c','withdraw')).state,'withdrawn');assert.equal((await task('demo-host','c','reuse')).credit,0);pass('withdrawal prevents reuse and reverses demo counter');
 now+=24*3600e3;assert.equal((await task('u1','same-user','read')).state,'expired');pass('expired delegation fails closed');
 console.log('TOTAL '+n);
}finally{if(api)await api.close();await rm(dir,{recursive:true,force:true})}
