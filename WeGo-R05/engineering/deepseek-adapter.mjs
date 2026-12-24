// Optional, explicitly enabled server-side adapter. A finite in-process trial cap is not a production budget ledger.
const endpoint='https://api.deepseek.com/chat/completions';
const system='你是 WeGo 约球意图整理器。只依据用户本句，提取已经明确的时间、区域、人数、预算、场地和球风；未知不要猜。不要下单、付款、邀请、承诺供应。以 JSON 输出 {"suggestion":"供本人确认的简短条件或追问"}，不得输出其他字段。';
export const deepseekModel='deepseek-flash'; // V4.1-Flash-1214 as verified 2026-12-23.
export function deepseekAdapter({enabled=false,apiKey='',maxCalls=0,guard,fetcher=fetch}={}){
 if(!enabled)return undefined;
 if(typeof guard!=='function')throw Error('local PII guard required for any external request');
 if(typeof apiKey!=='string'||!apiKey.trim()||!(Number.isInteger(maxCalls)&&maxCalls>0&&maxCalls<=20))throw Error('explicit DeepSeek trial credential and 1-20 call cap required');
 let used=0;
 return async ({input},signal)=>{
  if(typeof input!=='string'||!input.trim()||input.length>600)throw Error('invalid current input');
  if(!await guard(input))throw Error('PII guard blocked or unavailable');
  if(used>=maxCalls)throw Error('trial call cap reached');used++; // reserve even on timeout; never auto-retry
  const r=await fetcher(endpoint,{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify({model:deepseekModel,messages:[{role:'system',content:system},{role:'user',content:input}],thinking:{type:'disabled'},response_format:{type:'json_object'},max_tokens:256,stream:false}),signal,redirect:'error'});
  if(!r.ok)throw Error('provider unavailable');
  const data=await r.json(),choice=data?.choices?.[0];if(choice?.finish_reason!=='stop'||typeof choice?.message?.content!=='string')throw Error('incomplete provider response');
  let v;try{v=JSON.parse(choice.message.content)}catch{throw Error('invalid provider JSON')}
  if(!v||Object.keys(v).length!==1||typeof v.suggestion!=='string'||!v.suggestion.trim()||v.suggestion.length>600)throw Error('invalid model suggestion');
  return {suggestion:v.suggestion};
 };
}
