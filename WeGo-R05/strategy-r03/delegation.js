// Local synthetic policy only; no network, identity claim, reservation, notification, payment or real supply.
(function(root){
  const json=x=>JSON.parse(JSON.stringify(x));
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const fields=['area','day','time','period','kind','budget','limit','left','duration','holes','gear','style','vibe','people','end'];
  const fixture=Object.freeze({id:'SIM-NANS-01',area:'南山',day:'周三',time:'19:00',period:'晚上',kind:'sim',duration:2,gear:'自带',style:'轻松打',vibe:'不主动指点',people:1,end:'21:00',left:true,price:120,source:'synthetic',status:'unverified'});
  function snapshot(p){return Object.fromEntries(fields.filter(k=>p[k]!==undefined&&p[k]!==null&&p[k]!=='').map(k=>[k,p[k]]))}
  function valid(p){return ['area','day','time','kind'].every(k=>typeof p[k]==='string'&&p[k])&&p.budget==='自定'&&typeof p.limit==='number'&&Number.isFinite(p.limit)&&p.limit>0}
  function create(source,p,now,id){
    const criteria=snapshot(p); if(!valid(criteria))throw Error('需先明确区域、日期、时间、场型和具体预算上限');
    if(!source||!Number.isInteger(source.id)||!Number.isInteger(source.rev)||!Number.isFinite(now)||typeof id!=='string'||!id)throw Error('无有效会话版本');
    return {id,source:json(source),criteria,createdAt:now,expiresAt:now+24*3600e3,scope:'LOCAL_SYNTHETIC_CHECK',state:'waiting',events:[{id:id+'-grant',type:'explicit_local_grant',at:now}],candidate:null,actualBooking:false,actualNotification:false};
  }
  function status(t,current,now){
    if(!t)return 'none'; if(['cancelled','expired','stale'].includes(t.state))return t.state;
    if(now>=t.expiresAt)return 'expired';
    if(!current||t.source.id!==current.id||t.source.rev!==current.rev||!same(t.criteria,snapshot(current.p||{})))return 'stale';
    return t.state;
  }
  function check(t,current,now){
    const state=status(t,current,now);if(!t)throw Error('无委托');
    if(!['waiting','no_match','candidate'].includes(state))return t.state===state?t:{...t,state,candidate:null};
    if(t.scope!=='LOCAL_SYNTHETIC_CHECK')throw Error('无本地检查授权');
    if(t.events.some(x=>x.id===t.id+'-fixture-v1'))return t; // same fixture event must not duplicate
    const c=t.criteria;
    const allowed=Object.entries(c).every(([k,v])=>k==='budget'?v==='自定':k==='limit'?fixture.price<=v:k==='left'?v===false||fixture.left===true:k==='end'?fixture.end<=v:fixture[k]===v);
    return {...t,state:allowed?'candidate':'no_match',candidate:allowed?json(fixture):null,events:[...t.events,{id:t.id+'-fixture-v1',at:now,type:allowed?'synthetic_candidate':'synthetic_no_match'}]};
  }
  function cancel(t,now){if(!t)return null;if(t.state==='cancelled')return t;return {...t,state:'cancelled',candidate:null,events:[...t.events,{id:t.id+'-cancel',type:'local_revoke',at:now}]}}
  function knowledge(q){return /^(?:(?:请问|想问一下|我想知道)[，,：:]?)?(?:一个人|独自|单人)(?:打高尔夫|打球|去打球)?(?:，|,)?(?:怎么|如何|怎样)(?:找|认识)(?:高尔夫)?(?:球友|球搭子|搭子)[？?。!！]*$/.test(q.trim().replace(/\s+/g,''))}
  const api={snapshot,valid,create,status,check,cancel,knowledge};root.WeGoStrategyR03=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
