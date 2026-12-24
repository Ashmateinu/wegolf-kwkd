// R05 research adapter: score only explicitly confirmed synthetic fixture data.
// No raw question parsing, no actual ranking, no user identifiers, no network or LLM.
(function(root){
 function create(D){
  const by=new Map(D.coefficients.map(([id,a,b,k])=>[JSON.stringify([id,a,b]),k]));
  const valid=D.items.length===22 && D.coefficients.length===488 && by.size===488 && D.items.reduce((x,i)=>x+i.w,0)===100 && D.coefficients.every(r=>Number.isFinite(r[3])&&r[3]>=0&&r[3]<=1);
  if(!valid)throw Error('invalid frozen scoring model');
  const clone=x=>JSON.parse(JSON.stringify(x));
  const get=(id,a,b)=>typeof a==='string'&&typeof b==='string'?by.get(JSON.stringify([id,a,b])):undefined;
  const allGates=()=>Object.fromEntries(D.gates.map(k=>[k,'通过']));
  const blocked=(status,reason)=>({status,reason,score:null,coverage:null,rankable:false,simulation:true,actualBooking:false});
  const pscore=(p)=>{
   // Do not read the submitted profile until authorization and hard constraints are checked.
   if(!p||p.simulation!==true)return blocked('disabled','仅允许内部合成样本');
   if(!p.authorization||p.authorization.a!==true||p.authorization.b!==true||p.gates?.consent!=='通过')return blocked('unauthorized','双方均须授权相容性研究；不读取画像');
   if(!Number.isInteger(p.revision)||p.revision!==p.currentRevision)return blocked('stale','确认版本已失效');
   if(D.gates.some(k=>p.gates?.[k]==='冲突'))return blocked('conflict','硬条件或明确底线冲突，不参与排序');
   if(D.gates.some(k=>p.gates?.[k]!=='通过'))return blocked('pending','场地或其他硬条件未核实，等待确认');
   if(!p.a||!p.b||p.a.source!=='synthetic_confirmed'||p.b.source!=='synthetic_confirmed')return blocked('disabled','未经确认或实际个人答案不进入研究模块');
   let effective=0,sum=0,ab=0,ba=0;const items=[],missing=[];
   for(const item of D.items){
    const [ao,an]=Array.isArray(p.a.fields?.[item.id])?p.a.fields[item.id]:[];
    const [bo,bn]=Array.isArray(p.b.fields?.[item.id])?p.b.fields[item.id]:[];
    let x,y;
    if(['style','slot'].includes(item.kind)){
     if(item.own.includes(ao)&&item.own.includes(bo)){x=get(item.id,ao,bo);y=get(item.id,bo,ao)}
    }else if(item.kind==='relation'){
     const rel=p.relation;
     if(item.own.includes(rel)&&item.need.includes(an)&&item.need.includes(bn)){x=get(item.id,an,rel);y=get(item.id,bn,rel)}
    }else if(item.kind==='level'){
     if(item.own.includes(ao)&&item.own.includes(bo)&&item.need.includes(an)&&item.need.includes(bn)){x=get(item.id,an==='同档优先'?ao:an,bo);y=get(item.id,bn==='同档优先'?bo:bn,ao)}
    }else if(item.kind==='cross'){
     if(item.own.includes(ao)&&item.own.includes(bo)&&item.need.includes(an)&&item.need.includes(bn)){x=get(item.id,an,bo);y=get(item.id,bn,ao)}
    }
    if(!Number.isFinite(x)||!Number.isFinite(y)){missing.push(item.id);continue}
    const contribution=item.w*Math.sqrt(x*y);effective+=item.w;sum+=contribution;ab+=item.w*x;ba+=item.w*y;
    items.push({id:item.id,name:item.name,weight:item.w,contribution,forward:x,reverse:y});
   }
   const coverage=effective/D.grossWeight;
   if(coverage<D.cover||!effective||D.anchors.some(x=>missing.includes(x)))return {...blocked('insufficient','资料不足；不将未知当零分'),coverage,missing,items};
   const wish=(p.sharedWish?.a===true&&p.sharedWish?.b===true&&p.sharedWish?.concrete===true&&p.sharedWish?.feasible===true&&p.sharedWish?.canShare===true);
   return {status:'comparable',score:Math.round(1000*sum/effective)/10,coverage,forward:100*ab/effective,reverse:100*ba/effective,missing,items,priority:wish,rankable:true,simulation:true,actualBooking:false,modelVersion:D.version};
  };
  function groupScore(g){
   if(g?.simulation!==true||g.supplyVerified!==true||g.supplySource!=='synthetic_verified_fixture')return blocked('pending','场地、时间、费用、容量须先核查');
   if(!g.members||g.members.length!==4||new Set(g.members).size!==4||g.pairs?.length!==6)return blocked('pending','四人局必须覆盖全部六对');
   const expected=new Set();for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)expected.add([g.members[i],g.members[j]].sort().join('|'));
   for(const pair of g.pairs){
    const key=pair?.members?.slice().sort().join('|');
    if(!expected.delete(key))return blocked('pending','重复或错误配对');
   }
   if(expected.size)return blocked('pending','缺少配对');
   // Check eligibility of every pair before any compatibility details are returned.
   // Gate every relationship before scoring; no profiles inspected for an ineligible group.
   if(g.pairs.some(p=>D.gates.some(k=>p.input?.gates?.[k]==='冲突')))return {...blocked('conflict','六对中至少一对硬冲突，整组排除'),pairsChecked:6};
   if(g.pairs.some(p=>p.input?.simulation!==true||p.input?.authorization?.a!==true||p.input?.authorization?.b!==true||p.input?.gates?.consent!=='通过'||p.input?.revision!==p.input?.currentRevision||D.gates.some(k=>p.input?.gates?.[k]!=='通过')))return {...blocked('pending','六对中有未授权、过期或待核条件，整组暂不排序'),pairsChecked:6};
   const result=g.pairs.map(p=>pscore(p.input));
   const conflict=result.find(x=>x.status==='conflict');
   if(conflict)return {...blocked('conflict','六对中至少一对硬冲突，整组排除'),pairsChecked:6,conflicts:result.filter(x=>x.status==='conflict').length};
   if(result.some(x=>!x.rankable))return {...blocked('pending','六对中有未授权、过期或缺资料，整组暂不排序'),pairsChecked:6};
   const scores=result.map(x=>x.score),minimum=Math.min(...scores),mean=scores.reduce((a,b)=>a+b,0)/6;
   return {status:'comparable',minimum,mean:Math.round(mean*10)/10,minimumCoverage:Math.min(...result.map(x=>x.coverage)),scores,pairsChecked:6,priorityPairs:result.filter(x=>x.priority).length,rankable:true,simulation:true,actualBooking:false,rule:'research: min pair then mean; not approved business ranking'};
  }
  const fixture=()=>{
   const a={source:'synthetic_confirmed',fields:clone(D.samples.a)},b={source:'synthetic_confirmed',fields:clone(D.samples.b)};
   return {simulation:true,authorization:{a:true,b:true},revision:1,currentRevision:1,gates:allGates(),relation:'首次同组',a,b};
  };
  const scenario=name=>{
   const p=fixture();
   if(name==='baseline')return pscore(p);
   if(name==='aligned'){p.b.fields.E1[0]='留点空间';return pscore(p)}
   if(name==='denied'){p.authorization.b=false;return pscore(p)}
   if(name==='conflict'){p.gates.limits='冲突';return pscore(p)}
   if(name==='missing'){p.b.fields.H2=[null,null];return pscore(p)}
   if(name==='pending'){p.gates.venue='待确认';return pscore(p)}
   if(name==='priority'){p.sharedWish={a:true,b:true,concrete:true,feasible:true,canShare:true};return pscore(p)}
   if(['group','group-conflict','group-pending'].includes(name)){
    const members=['A','B','C','D'],pairs=[];
    // Consistent member profiles across all six pairings (not six unrelated two-person examples).
    const profiles={A:fixture().a,B:fixture().b,C:fixture().a,D:fixture().b};
    profiles.C.fields.E1[0]='聊两句';profiles.D.fields.E1[0]='留点空间';

    for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
     const q=fixture();q.a=clone(profiles[members[i]]);q.b=clone(profiles[members[j]]);if(name==='group-conflict'&&i===2&&j===3)q.gates.limits='冲突';
     if(name==='group-pending'&&i===0&&j===2)q.authorization.b=false;
     pairs.push({members:[members[i],members[j]],input:q});
    }
    return groupScore({simulation:true,supplyVerified:true,supplySource:'synthetic_verified_fixture',members,pairs});
   }
   throw Error('unknown synthetic scenario');
  };
  return {pscore,groupScore,scenario,fixture,version:D.version,items:D.items};
 }
 root.WeGoCompatFactoryR05=create;
 if(typeof module!=='undefined'&&module.exports)module.exports=create;
})(globalThis);
