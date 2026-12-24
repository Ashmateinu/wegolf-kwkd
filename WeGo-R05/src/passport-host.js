function passportEvidence6(x){
 // 旧演示场景预置的到场/同场布尔值不是用户操作。仅恢复旧版已写入的明确动作。
 const legacy=!x.validationScenario, hasPhase=phase=>legacy&&x.log?.some(event=>event[0]==='进度'&&event[1]===phase);
 // 旧场景最多预置一位球友；第二位相互确认只能由用户主动触发。
 const additionalPeer=legacy&&Object.values(x.pairs||{}).filter(pair=>pair?.together===true).length>1;
 const played=x.arrived===true&&x.played===true&&(x.passportTogetherVerified===true||hasPhase('已同场')||additionalPeer);
 const stamp=x.arrived===true&&x.stamp===true;
 const arrived=x.arrived===true&&(x.passportArrivalVerified===true||hasPhase('已到场')||stamp||played);
 const preset=!!x.validationScenario;
 return {arrived,stamp,played,show:!preset||arrived};
}
function passportSnapshot6(){
 const sessions=S.sessions.flatMap(x=>{
  const {show,arrived,stamp,played}=passportEvidence6(x);
  return show?[{id:x.id,p:copy(x.p),step:x.step,label:scene(x.p),stateLabel:stateName(x),arrived,stamp,played,memorial:!!x.memorial,parent:x.parent||null,refunded:!!x.refunded}]:[];
 });
 return {profile:{name:'Jamie',bio:'wegolf创始人',days:'weekend',holes:'9',city:'',score:'',level:'',hand:'',demo:true,...(S.passportProfile||{})},sessions,
  points:{available:!!S.point,redeemed:!!S.redeemed},practice:S.passportPractice||'',view:S.passportView||null};
}
window.addEventListener('message',event=>{
 const frame=document.getElementById('passportFrame'),message=event.data;
 if(!frame||event.source!==frame.contentWindow||!message||message.channel!=='wegolf-passport')return;
 if(location.protocol==='file:'?event.origin!=='null':event.origin!==location.origin)return;
 if(message.type==='ready')return frame.contentWindow.postMessage({channel:'wegolf-passport',type:'init',data:passportSnapshot6()},location.protocol==='file:'?'*':location.origin);
 if(message.type==='view'){
  const v=message.view;if(!v||typeof v.open!=='boolean'||!Number.isInteger(v.page)||v.page<0||v.page>4)return;
  S.passportView={open:v.open,page:v.page};save();return;
 }
 if(message.type==='profile'){
  const p=message.profile;if(!p||typeof p!=='object'||Array.isArray(p))return;
  const allowed=['name','city','score','days','holes','time','handicap','course','golfYears','pace','level','purpose','company','handicapType','hand','age','years','bio'];
  S.passportProfile??={};for(const k of allowed)if(typeof p[k]==='string'&&p[k].length<=240)S.passportProfile[k]=p[k];
  save();return;
 }
 if(message.type==='practice'){
  if(typeof message.note!=='string'||message.note.length>300)return;
  S.passportPractice=message.note.trim();save();return;
 }
 if(message.type!=='action')return;
 if(message.action==='open'){
  const id=Number(message.id);if(!Number.isInteger(id)||!S.sessions.some(x=>x.id===id))return;
  return openSession(id);
 }
 if(['home','games','points'].includes(message.action))return command(message.action);
});
