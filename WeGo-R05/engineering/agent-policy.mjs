import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
const users=new Set(['u1','u2','u3','u4']), purposes=['matching','receive_invites','show_common','research'];
const need=(ok,msg)=>{if(!ok)throw Error(msg)};
const validActor=a=>need(users.has(a),'synthetic actor required');
const ttl=24*60*60*1000;
const fixed={
 u1:{nickname:'演示球友 A',slot:'周三晚场（模拟）',pace:'轻松打',etiquette:'先问再指导'},
 u2:{nickname:'演示球友 B',slot:'周三晚场（模拟）',pace:'轻松打',etiquette:'先问再指导'},
 u3:{nickname:'演示球友 C',slot:'周六上午（模拟）',pace:'安静练习',etiquette:'不主动指点'},
 u4:{nickname:'演示球友 D',slot:'周六上午（模拟）',pace:'安静练习',etiquette:'不主动指点'}
};
export async function agentPolicy(db,now=()=>Date.now()){
 await db.exec(fs.readFileSync(new URL('./agent-policy.sql',import.meta.url),'utf8'));
 let queue=Promise.resolve();
 const run=f=>{const n=queue.then(()=>db.transaction(f));queue=n.catch(()=>{});return n};
 const rows=async(tx,q,p=[]) => (await tx.query(q,p)).rows;
 const one=async(...a)=>(await rows(...a))[0];
 const grant=(t,a,p)=>one(t,'SELECT * FROM agent_scope WHERE actor=$1 AND purpose=$2',[a,p]);
 const enabled=(g,t)=>Boolean(g?.enabled&&Number(g.expires_at)>t);
 const writeEvent=(t,a,action,p,rev,ts)=>t.query('INSERT INTO agent_policy_event(actor,action,purpose,revision,at_ms) VALUES($1,$2,$3,$4,$5)',[a,action,p,rev,ts]);
 const request=(t,id)=>one(t,'SELECT * FROM agent_request WHERE id=$1',[id]);
 async function activeRequest(t,id,ts){
  const r=await request(t,id),g=r&&await grant(t,r.actor,'matching');
  return r?.status==='pending'&&enabled(g,ts)&&g.revision===r.grant_revision?r:null;
 }
 async function settings(t,a,ts){let s={};for(const p of purposes){let g=await grant(t,a,p);s[p]={enabled:enabled(g,ts),revision:g?.revision||0,expiresAt:g?.enabled?Number(g.expires_at):null}}return s}
 return {
  call(a,v){return run(async t=>{
   const ts=now(),p=v.purpose;
   const allow={settings:[],set:['purpose','enabled','expectedRevision'],delegate:[],request_status:['id'],cancel:['id'],invite_preview:['requestId','receiver'],view_invite:['id'],feedback:['helpful'],feedback_summary:[]};
   need(Object.hasOwn(allow,v.action)&&Object.keys(v).every(k=>k==='action'||allow[v.action].includes(k)),'unexpected fields or action');
   if(v.action==='feedback_summary')need(a==='demo-host','research summary requires synthetic coordinator');else validActor(a);
   switch(v.action){
    case 'settings':return settings(t,a,ts);
    case 'set':{
     need(purposes.includes(p)&&typeof v.enabled==='boolean'&&Number.isSafeInteger(v.expectedRevision)&&v.expectedRevision>=0,'invalid scope change');
     const old=await grant(t,a,p);need((old?.revision||0)===v.expectedRevision,'stale scope revision');
     const rev=v.expectedRevision+1;
     await t.query('INSERT INTO agent_scope VALUES($1,$2,$3,$4,$5) ON CONFLICT(actor,purpose) DO UPDATE SET enabled=excluded.enabled, revision=excluded.revision, expires_at=excluded.expires_at',[a,p,v.enabled,rev,v.enabled?ts+ttl:ts]);
     // Any new matching revision invalidates old pending requests; never mutates confirmed ledger/attendance/payment.
     if(p==='matching'){
      await t.query("UPDATE agent_invite SET status='cancelled' WHERE request_id IN (SELECT id FROM agent_request WHERE actor=$1 AND status='pending') AND status='pending'",[a]);
      await t.query("UPDATE agent_request SET status='cancelled' WHERE actor=$1 AND status='pending'",[a]);
     }
     if(p==='receive_invites')await t.query("UPDATE agent_invite SET status='cancelled' WHERE receiver=$1 AND status='pending'",[a]);
     if(p==='research')await t.query('DELETE FROM agent_feedback WHERE actor=$1',[a]);
     await writeEvent(t,a,v.enabled?'grant':'revoke',p,rev,ts);return settings(t,a,ts);
    }
    case 'delegate':{
     const g=await grant(t,a,'matching');need(enabled(g,ts),'matching authorization missing or expired');
     const id=randomUUID();await t.query("INSERT INTO agent_request VALUES($1,$2,$3,'pending',$4)",[id,a,g.revision,ts]);await writeEvent(t,a,'delegate','matching',g.revision,ts);
     return {id,status:'pending',actualBooking:false};
    }
    case 'request_status':{
     const r=await request(t,v.id);need(r?.actor===a,'not authorized');
     return {id:r.id,status:r.status==='pending'&&!await activeRequest(t,r.id,ts)?'authorization_expired':r.status,actualBooking:false};
    }
    case 'cancel':{
     const r=await request(t,v.id);need(r?.actor===a&&r.status==='pending','not an open own request');
     await t.query("UPDATE agent_request SET status='cancelled' WHERE id=$1",[r.id]);await t.query("UPDATE agent_invite SET status='cancelled' WHERE request_id=$1",[r.id]);return {status:'cancelled',actualBooking:false};
    }
    case 'invite_preview':{
     const r=await activeRequest(t,v.requestId,ts);need(r?.actor===a,'matching authorization invalid');validActor(v.receiver);need(v.receiver!==a,'self invite');
     const g=await grant(t,v.receiver,'receive_invites');need(enabled(g,ts),'receiver not accepting invitations');
     const id=randomUUID();await t.query("INSERT INTO agent_invite VALUES($1,$2,$3,$4,$5,'pending')",[id,r.id,a,v.receiver,g.revision]);return {id,status:'preview_only',actualNotification:false};
    }
    case 'view_invite':{
     const i=await one(t,'SELECT * FROM agent_invite WHERE id=$1',[v.id]);need(i&&(i.sender===a||i.receiver===a),'not authorized');
     const r=await activeRequest(t,i.request_id,ts),g=await grant(t,i.receiver,'receive_invites');
     need(i.status==='pending'&&r&&enabled(g,ts)&&g.revision===i.receiver_revision,'invite no longer valid');
     const other=i.sender===a?i.receiver:i.sender;
     const left=await grant(t,a,'show_common'),right=await grant(t,other,'show_common');
     const common=enabled(left,ts)&&enabled(right,ts)?['pace','etiquette'].filter(k=>fixed[a][k]===fixed[other][k]).map(k=>fixed[other][k]):[];
     return {nickname:fixed[other].nickname,slot:fixed[a].slot===fixed[other].slot?fixed[other].slot:null,common,actualNotification:false};
    }
    case 'feedback':{
     need(typeof v.helpful==='boolean','boolean feedback only');let g=await grant(t,a,'research');need(enabled(g,ts),'research authorization missing');
     await t.query('INSERT INTO agent_feedback VALUES($1,$2,$3) ON CONFLICT(actor) DO UPDATE SET grant_revision=excluded.grant_revision,helpful=excluded.helpful',[a,g.revision,v.helpful]);return {saved:true};
    }
    case 'feedback_summary':{
     // Synthetic minimum cohort: 3 for demonstration only, production threshold independently assessed.
     const q=await one(t,'SELECT count(*)::int AS n, count(*) FILTER (WHERE f.helpful)::int AS helpful FROM agent_feedback f JOIN agent_scope g ON g.actor=f.actor AND g.purpose=\'research\' AND g.enabled AND g.revision=f.grant_revision AND g.expires_at>$1',[ts]);
     return q.n<3?{suppressed:true}:{suppressed:false,participants:q.n,helpful:q.helpful};
    }
    default:throw Error('unknown privacy action');
   }
  })}
 }
}
