// Adapter seam: no external connection in R02. Consent is bound to one exact utterance, not a standing model grant.
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
const needed=(x,m)=>{if(!x)throw Error(m)};
export function intentBoundary({local,model,timeoutMs=1000,now=()=>Date.now()}){
 const tickets=new WeakSet();
 function consent(raw){needed(typeof raw==='string'&&raw.trim()&&raw.length<=600,'invalid current utterance');const t=Object.freeze({hash:hash(raw),until:now()+60000});tickets.add(t);return t}
 async function interpret(raw,{ticket,locked={}}={}){
  needed(typeof raw==='string'&&raw.length<=600,'invalid current utterance');
  const fallback=async reason=>({mode:'rules',reason,proposal:await local(raw),locked:structuredClone(locked),applied:false});
  if(!ticket||!tickets.has(ticket))return fallback('local_default');
  tickets.delete(ticket);
  if(ticket.hash!==hash(raw)||ticket.until<=now())return fallback('expired_or_changed');
  if(!model)return fallback('model_not_connected');
  let timer;const cancel=new AbortController();
  try{
   // The only provider input is the current utterance; no notes, histories, profiles, payment, contact list or locked conditions.
   const v=await Promise.race([model({input:raw},cancel.signal),new Promise((_,reject)=>{timer=setTimeout(()=>{cancel.abort();reject(Error('timeout'))},timeoutMs)})]);
   if(typeof v?.suggestion!=='string'||!v.suggestion.trim()||v.suggestion.length>600)return fallback('invalid_model_output');
   return {mode:'model_suggestion',proposal:{text:v.suggestion},locked:structuredClone(locked),applied:false,requiresConfirmation:true};
  }catch{cancel.abort();return fallback('provider_failure')}finally{clearTimeout(timer)}
 }
 return {consent,interpret};
}
