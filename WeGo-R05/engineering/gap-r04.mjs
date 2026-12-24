import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
const need=(b,m)=>{if(!b)throw Error(m)};
const uid=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x);
const person=a=>['u1','u2','u3','u4'].includes(a);
const topics=['Q001','Q008','Q009','venue_rules','equipment','pace','refund'];
const MAX=24*3600e3;
export async function gapR04(db,now=()=>Date.now()){
 await db.exec(fs.readFileSync(new URL('./gap-r04.sql',import.meta.url),'utf8'));
 const query=async(tx,s,p=[]) => (await tx.query(s,p)).rows,one=async(tx,s,p=[]) => (await query(tx,s,p))[0];
 // serialize this single embedded demo connection; database exclusion is a second independent guard
 let queue=Promise.resolve(); const run=f=>{const p=queue.then(()=>db.transaction(f));queue=p.catch(()=>{});return p};
 const evt=(tx,id,kind)=>tx.query('INSERT INTO r04_events VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[id+'-'+kind,id,kind,now()]);
 async function expire(tx){
  const expired=await query(tx,"UPDATE r04_tasks SET state='expired',slot_id=NULL,receipt=NULL WHERE expires<=$1 AND state IN('waiting','candidate','no_match','held') RETURNING id",[now()]);
  for(const r of expired)await evt(tx,r.id,'expired');
  const stale=await query(tx,"UPDATE r04_tasks t SET state='no_match',slot_id=NULL WHERE t.state='candidate' AND EXISTS(SELECT 1 FROM r04_slots s WHERE s.id=t.slot_id AND (s.valid_until<=$1 OR s.start_at<=to_timestamp($1::double precision/1000))) RETURNING id",[now()]);
  for(const {id} of stale)await evt(tx,id,'quote_expired');
  const timed=await query(tx,"UPDATE r04_holds SET active=false WHERE active AND expires<=$1 RETURNING task_id",[now()]);
  for(const {task_id} of timed){await tx.query("UPDATE r04_tasks SET state='waiting',slot_id=NULL,receipt=NULL WHERE id=$1 AND state='held'",[task_id]);await evt(tx,task_id,'hold_expired')}
 }
 async function owner(tx,a,id){need(person(a)&&uid(id),'invalid demo owner/task');const t=await one(tx,'SELECT * FROM r04_tasks WHERE id=$1 AND owner=$2',[id,a]);need(t,'task not found');return t}
 async function match(tx,t){
  if(t.state!=='waiting')return t;
  const c=t.criteria;
  const slot=await one(tx,`SELECT s.* FROM r04_slots s WHERE s.area=$1 AND s.kind=$2 AND s.start_at>to_timestamp($7::double precision/1000) AND s.start_at=$3::timestamptz AND s.end_at=$4::timestamptz AND s.price_cents<=$5 AND ($6=false OR s.left_supported) AND s.valid_until>$7 AND NOT EXISTS(SELECT 1 FROM r04_holds h WHERE h.active AND ((h.kind='bay' AND h.resource_id=s.resource_id) OR(h.kind='user' AND h.resource_id=$8)) AND h.period && tstzrange(s.start_at,s.end_at,'[)')) ORDER BY s.price_cents,s.id LIMIT 1`,[c.area,c.kind,c.start,c.end,c.maxCents,c.left,now(),t.owner]);
  const state=slot?'candidate':'no_match';
  await tx.query('UPDATE r04_tasks SET state=$2,slot_id=$3 WHERE id=$1',[t.id,state,slot?.id||null]);await evt(tx,t.id,state);
  return {...t,state,slot_id:slot?.id||null};
 }
 async function snapshot(tx,t){
  const slot=t.slot_id?await one(tx,'SELECT * FROM r04_slots WHERE id=$1',[t.slot_id]):null;
  const events=await query(tx,'SELECT kind,at_ms FROM r04_events WHERE task_id=$1 ORDER BY at_ms,kind',[t.id]);
  return {...t,slot,events,simulation:true,actualBooking:false,canDepart:false};
 }
 return {
  seed:()=>run(async tx=>{
   // Fixed artificial inventory, named as such. Local test time, not live availability.
   const start=new Date('2027-01-06T11:00:00Z').toISOString(),end=new Date('2027-01-06T13:00:00Z').toISOString();
   for(const [slot,bay,a,b] of [
    ['sample-A','mock-bay-A',start,end],
    ['sample-A-overlap','mock-bay-A','2027-01-06T12:00:00Z','2027-01-06T14:00:00Z'],
    ['sample-B-overlap','mock-bay-B','2027-01-06T12:30:00Z','2027-01-06T14:30:00Z'],
    ['sample-A-adjacent','mock-bay-A',end,'2027-01-06T15:00:00Z']
   ])await tx.query("INSERT INTO r04_slots VALUES($1,$2,$3,$4,'南山','sim',12000,$5,true,4) ON CONFLICT DO NOTHING",[slot,bay,a,b,now()+MAX]);
   return {start,end,area:'南山',kind:'sim',maxCents:20000,left:false,simulation:true};
  }),
  step:()=>run(async tx=>{await expire(tx);const rows=await query(tx,"SELECT * FROM r04_tasks WHERE state='waiting' AND expires>$1",[now()]);for(const t of rows)await match(tx,t);return rows.length}),
  call:(a,v)=>run(async tx=>{
   await expire(tx);
   const allowed={grant:['action','id','revision','criteria','confirm'],read:['action','id','revision','confirm'],cancel:['action','id','revision','confirm'],hold:['action','id','revision','confirm'],contribute:['action','id','topic','consent','revision'],review:['action','id','revision'],reuse:['action','id','revision'],contributionRead:['action','id','revision'],withdraw:['action','id','revision']};
   need(v&&Object.hasOwn(allowed,v.action)&&Object.keys(v).every(k=>allowed[v.action].includes(k)),'unrecognized field; private text not accepted');
   switch(v.action){
    case 'grant':{
     need(person(a)&&uid(v.id)&&Number.isSafeInteger(v.revision)&&v.revision>0&&v.confirm===true,'explicit synthetic grant required');const c=v.criteria;
     need(c&&Object.keys(c).sort().join(',')==='area,end,kind,left,maxCents,start'&&c.area==='南山'&&c.kind==='sim'&&typeof c.left==='boolean'&&Number.isSafeInteger(c.maxCents)&&c.maxCents>=0&&c.maxCents<=100000000&&typeof c.start==='string'&&typeof c.end==='string'&&Number.isFinite(Date.parse(c.start))&&Date.parse(c.end)>Date.parse(c.start)&&Date.parse(c.start)>now(),'invalid criteria');
     const prior=await one(tx,'SELECT * FROM r04_tasks WHERE id=$1',[v.id]);
     if(prior){need(prior.owner===a&&prior.revision===v.revision&&Object.keys(c).every(k=>prior.criteria[k]===c[k]),'duplicate id conflict');return snapshot(tx,prior)}
     await tx.query("INSERT INTO r04_tasks VALUES($1,$2,$3,$4,$5,'waiting',NULL,NULL)",[v.id,a,v.revision,JSON.stringify(c),now()+MAX]);await evt(tx,v.id,'grant');
     return snapshot(tx,await owner(tx,a,v.id));
    }
    case 'read':return snapshot(tx,await owner(tx,a,v.id));
    case 'cancel':{const t=await owner(tx,a,v.id);need(t.revision===v.revision,'stale revision');await tx.query("UPDATE r04_tasks SET state='cancelled',slot_id=NULL,receipt=NULL WHERE id=$1",[t.id]);await tx.query('UPDATE r04_holds SET active=false WHERE task_id=$1',[t.id]);await evt(tx,t.id,'cancel');return snapshot(tx,await owner(tx,a,v.id))}
    case 'hold':{
     const t=await owner(tx,a,v.id);need(t.revision===v.revision&&v.confirm===true,'explicit current revision required');
     if(t.state==='held')return snapshot(tx,t);
     need(t.state==='candidate','candidate required');const s=await one(tx,'SELECT * FROM r04_slots WHERE id=$1',[t.slot_id]);need(s&&Number(s.valid_until)>now(),'quote expired');
     const expires=Math.min(now()+5*60e3,Number(t.expires),Number(s.valid_until));
     // One candidate, one user and one exclusive simulator bay. Other players are not booked.
     for(const [kind,key] of [['user',a],['bay',s.resource_id]])await tx.query("INSERT INTO r04_holds VALUES($1,$2,$3,$4,tstzrange($5::timestamptz,$6::timestamptz,'[)'),$7,true)",[randomUUID(),t.id,kind,key,s.start_at,s.end_at,expires]);
     await tx.query("UPDATE r04_tasks SET state='held',receipt=$2 WHERE id=$1",[t.id,'SYNTHETIC-'+randomUUID()]);await evt(tx,t.id,'hold');return snapshot(tx,await owner(tx,a,v.id))
    }
    case 'contribute':{
     need(person(a)&&v.consent===true&&uid(v.id)&&topics.includes(v.topic),'opt-in curated topic required; do not submit raw chat');
     const old=await one(tx,'SELECT * FROM r04_contributions WHERE id=$1',[v.id]);if(old){need(old.owner===a&&old.topic===v.topic,'conflicting contribution');return old}
     await tx.query("INSERT INTO r04_contributions VALUES($1,$2,$3,true,'pending',NULL,0)",[v.id,a,v.topic]);return one(tx,'SELECT * FROM r04_contributions WHERE id=$1',[v.id]);
    }
    case 'review':{
     need(a==='demo-host'&&uid(v.id),'reviewer required');await tx.query("UPDATE r04_contributions SET state='approved',reviewer=$2 WHERE id=$1 AND state='pending'",[v.id,a]);return one(tx,'SELECT * FROM r04_contributions WHERE id=$1',[v.id]);
    }
    case 'reuse':{
     need(a==='demo-host'&&uid(v.id),'reviewer required');await tx.query("UPDATE r04_contributions SET state='reused',credit=1 WHERE id=$1 AND state='approved'",[v.id]);return one(tx,'SELECT * FROM r04_contributions WHERE id=$1',[v.id]);
    }
    case 'contributionRead':{need(person(a),'owner required');return (await one(tx,'SELECT * FROM r04_contributions WHERE id=$1 AND owner=$2',[v.id,a]))||null}
    case 'withdraw':{need(person(a),'owner required');await tx.query("UPDATE r04_contributions SET state='withdrawn',credit=0 WHERE id=$1 AND owner=$2",[v.id,a]);return (await one(tx,'SELECT * FROM r04_contributions WHERE id=$1 AND owner=$2',[v.id,a]))||null}
    default:throw Error('unknown demo action')
   }
  })
 }
}
