// 约球条件是草稿。只有本人确认过的这一版才可筛选、推荐。
const normalized=p=>Object.keys(p).sort().filter(k=>p[k]!=null&&p[k]!=='').map(k=>[k,p[k]]);
const sig=p=>JSON.stringify(normalized(p));
const consentKey=()=>sig(s.p)+String(!!s.blind);
const required4=k=>(s.p.must||[]).includes(k);
const splitBays=()=>s.p.kind==='range'&&s.p.area==='龙岗';
const capacity4=x=>x.p.kind==='range'?Math.max(2,x.p.people||1):4;
const count=()=>capacity4(s);
const party=()=>s.p.people||1;
const labelDay=(p=s.p)=>(p.again?'下':'')+p.day;
function clearRoster(){delete s.slots;delete s.nextAt;delete s.proposal;delete s.departure;s.show=false}
function patch(v,replace=false){
 const before=copy(s.p), after=replace?{}:copy(before);
 if(v.kind&&v.kind!==before.kind){delete after.holes;delete after.duration;delete after.adjacent}
 if(v.period&&!v.time)delete after.time;
 if(v.budget)delete after.limit;
 Object.assign(after,v);
 if(after.kind&&after.kind!=='range')delete after.adjacent;
 let rules=new Set([...(replace?[]:(before.must||[])),...(v.must||[])]);
 for(const k of v.soft||[])rules.delete(k);
 for(const k of rules)if(after[k]==null||after[k]===false||after[k]==='都可以')rules.delete(k);
 delete after.soft;delete after.must;
 if(rules.size)after.must=[...rules].sort();
 if(sig(before)===sig(after))return false;
 if(before.style!==after.style)delete s.skipSortStyle13;
 s.history.push(before);s.p=copy(after);s.rev++;clearRoster();
 if(s.parent)s.reconfirm=sig(s.p)!==s.initial;
 return true
}
function route4(message=''){
 const next=nextNeed(s.p);s.answer='';s.note=message;delete s.nextAt;
 if(next||s.offer)s.step='ask';
 else if(s.checked!==consentKey())s.step='review';
 else if(problem())s.step='empty';
 else {if(softRank13())s.group=pickGroup13();s.step='search';s.nextAt=Date.now()+950}
 actLog('WeGo',message||stateName(s));return render()
}
function review4(){
 const p=s.p;
 if(!s.blind&&!s.parent&&!problem())return preview13(true);
 let fixed=[labelDay()+' '+p.time+' 到'+p.area,kinds[p.kind],party()===1?'一个人来':'含你共 '+party()+' 人同行'];
 if(p.duration)fixed.push(p.duration+' 小时');
 if(p.holes)fixed.push(p.holes+' 洞');
 if(p.gear)fixed.push(p.gear+'杆');
 if(p.left!=null)fixed.push(p.left?'左手击球':'右手击球');
 if(p.end)fixed.push(p.end+' 前结束');
 let hard=[],soft=[];
 for(const k of ['vibe','style','adjacent'])if(p[k]&&p[k]!=='都可以')(required4(k)?hard:soft).push(k==='adjacent'?'打位相邻':p[k]);
 const cb=hard.some((t)=>t!=='打位相邻');
 return headline('这次这样打？',s.note||'确认后只找场次，不代报名。')+
 panel('',row('本次安排',esc(fixed.join(' · ')))+row('每人预算',cost()+' · 含组局费')+
 (hard.length?row('必须满足',esc(hard.join('、'))):'')+(soft.length?row('尽量满足',esc(soft.join('、'))):'')+
 (s.easeFocus==='simple'?row('你希望','安排简单、少等人 · 等候时间待核'):'')+
 (p.adjacent===false?row('打位','可以分开'):'')+
 (party()>1?'<small>同行是你的意向。朋友需要各自接受安排和费用，单独付款。</small>':''))+
 preview13()+actions(main('确认，帮我找','verify'),btn('修改条件','edit'))+
 (cb?link('球风只作偏好','soften'):'')
}
function verify4(){
 if(s.step!=='review'||nextNeed(s.p)||s.offer)return;
 s.checked=consentKey();s.confirmed=copy(s.p);s.confirmedAt=Date.now();return route4()
}
const cost=()=>s.p.budget==='不限'?'不限':s.p.budget==='自定'?'待核实':s.p.budget?s.p.budget+'档':'待确认';
const policy=()=>'<p class="fine">满 '+count()+' 人开打。'+cutoff()+' 前可退出并退组局费。到时未成局、名单或费用改变且你不接受，也原路退。超时个人退出要复核，原局照常开打才按已同意的条款处理。场费由原订场渠道核实。</p>';
function charges(){
 const p=s.p;
 return row('本人应付',p.kind==='sim'?'包房费 ÷ 4 ＋ 本人组局费'+(p.gear==='租杆'?' ＋ 租杆':''):'单人场费 ＋ 本人组局费'+(p.gear==='租杆'?' ＋ 租杆':''))+
 row('场费包含项',p.kind==='sim'?'包房与设备 · 待报价核实':p.kind==='range'?'打位与练习球 · 待报价核实':'果岭、球车、球童 · 待报价核实')+
 row('另付且必需',p.gear==='租杆'?'租杆 · 到店付':'自带杆无租金，其余待核')+row('可选','饮品')+
 row('分别支付','组局费预付平台，场费到店付')+
 '<p class="fine">预算意向为「'+cost()+'」。暂无实价，合计待核。只模拟付款，正式交易须逐项核实总价。'+(party()>1?'每人只付自己的份额，同行者另行确认。':'')+(p.kind==='sim'?'轮换和准备占用设备时间，不保证洞数。':'')+'</p>'
}
function feeReply4(){return '组局费预付平台，场费到场付。'+(s.p.kind==='sim'?'四人局每人分摊四分之一包房费。':'')+'大家各自付费。演示没有实价，暂时不能核实总额或承诺符合预算。'}
function refundReply4(){
 if(s.selfMoveLate&&!['refund','late','denied','forfeit'].includes(s.step))return '你在原免费退出期后主动改期。原出发通知已暂停；新场馆确认前，取消或未成局的退费仍需主理人核实，不会自动扣款。这次咨询不改变订单。';
 if(s.step==='refund')return s.refunded?'组局费已确认到账。场费没有预扣。':'平台已受理，组局费还没到账。';
 if(['late','denied','forfeit'].includes(s.step))return '免费退出时间已过，个人退改按已同意的条款单独核实。请看本局处理进度。';
 return '有人退出或费用变化，先暂停出发。你可以继续找人、改期或退出。未成局或你不接受新名单，组局费原路退。个人逾期退出须复核，场费另由订场人核实。此次咨询不会更改订单。'
}
const memberNames=['Jamie','阿晴','季川','阿宁','小孟','小禾','阿齐','阿苏','小言','可可','阿乔','小北','小顾','同行者 1','同行者 2','同行者 3'];
const makeSeat=(id,role)=>({id,role,visible:![2,5,8,10,12].includes(id)&&id<13,agreed:0,paid:false});
function slots4(){
 if(!s.slots){
  let seats=[makeSeat(0,'self')];
  if(s.parent)seats.push(makeSeat(s.partner,'partner'));
  else if(s.magicMeet03)seats.push(makeSeat(s.magicMeet03.partner,'friend'));
  else for(let i=1;i<party();i++)seats.push(makeSeat(12+i,'friend'));
  let pool=s.parent?(s.group?[7,8,9,10,11,12,3,1,2,5,6]:[5,6,1,2,3,4,7,8,9,10,11,12]):s.group?[9,10,11]:[1,2,3];
  for(let id of pool)if(seats.length<count()&&!seats.some(r=>r.id===id)&&!(s.prior||[]).includes(id))seats.push(makeSeat(id,'match'));
  s.slots=seats;
 }
 return s.slots
}
const roster=()=>slots4().slice(1).map(r=>r.id);
const seatById=id=>slots4().find(r=>r.id===id);
const showId4=id=>id===0?s.show:seatById(id)?.visible??(id<13&&![2,5,8,10,12].includes(id));
const displayName=id=>id===0?selfName6():id>=13?memberNames[id]:showId4(id)?memberNames[id]:'球友 '+String(id).padStart(2,'0');
const avatar4=(id,size)=>showId4(id)?face(id,size,memberNames[id]):face(-1,size);
const roleLabel={self:'本人',friend:'同行者',partner:'再约搭档',match:'匹配球友',sub:'替补'};
const greeter=()=>s.slots?.find(r=>r.role==='match'&&r.visible)?displayName(s.slots.find(r=>r.role==='match'&&r.visible).id):'主理人';
function seatList4(items=slots4(),details=false){
 return items.map(r=>{
  let t=roleLabel[r.role]+(r.id&&!r.visible?' · 隐藏资料':'');
  if(details)t+=' · '+(r.agreed===s.rev?'已确认':'待确认')+' · '+(paymentCurrent4(s,r)?'本版款项已核':r.paid?'原款已付 · 沿用待核':'未付');
  return '<div class="person">'+(r.id===0?face(0,39):avatar4(r.id,39))+'<div><b>'+esc(r.id?displayName(r.id):selfName6()+'（我）')+'</b><small>'+t+'</small></div></div>'
 }).join('')
}
const privacyNote='<p>每个人独立选择是否展示。未授权只显示本局代号。隐藏自己不影响报名，也不能查看别人隐藏的资料。</p>';
function showGroup4(){
 return sheet(s.paid?'本局名单':'候选名单',seatList4(slots4(),!!s.paid)+privacyNote+actions(btn('知道了','close')))
}
const safety=()=>s.p.kind==='sim'?(s.p.left?'这台模拟设备支持左手击球':'这间房允许四人轮打'):s.p.kind==='range'?(splitBays()?'这处只剩分开的打位':'可安排相邻打位'):'本场接受访客';
const together=()=>[s.p.vibe&&s.p.vibe!=='都可以'?s.p.vibe:'',feel()].filter(Boolean).join(' · ');
function reason4(){
 if(!s.p.kind||!s.p.time||s.checked!==consentKey()||problem())return '我会先请你确认时间、地点和必要条件，再查模拟场次。预算只记录意向。';
 return '模拟场次按你确认的时段和片区找；实际报价、球友意愿和场馆回执还没核实。'+(softRank13()&&!s.skipSortStyle13?'排序也参考了你选的球风。':'')
}
// Rankings use two labeled sample groups, never personality or inferred history.
const samples13=['轻松打','安静练习'];
const softRank13=()=>!s.blind&&!s.parent&&!s.paid&&!required4('style')&&samples13.includes(s.p.style);
function pickGroup13(){
 const ranks=softRank13()&&!s.skipSortStyle13?[samples13.indexOf(s.p.style),1-samples13.indexOf(s.p.style)]:[0,1];
 return ranks.find(g=>!s.blocked.includes(g))??s.group;
}
function conditionTags13(){
 const p=s.p, lock=ic('LockKeyhole',13);
 const limits=[p.area,p.budget==='自定'&&p.limit?'预算 ≤ ¥'+p.limit:p.budget?'预算 '+p.budget:'',p.left?'左手设备必需':'',p.end?p.end+' 前结束':'',required4('style')?p.style:''].filter(Boolean);
 const style=softRank13()?btn(esc(s.skipSortStyle13?'＋ 恢复'+p.style:p.style+' ×'),'rank13','whyToggle13','aria-pressed="'+!s.skipSortStyle13+'" aria-label="'+(s.skipSortStyle13?'恢复按':'不按')+esc(p.style)+'排序"'):p.style&&!required4('style')?'<span>'+esc(p.style)+'</span>':'';
 return '<div class="conditions13">'+(limits.length?'<div class="whyTags13 hard13" aria-label="用户条件，不自动放宽"><small>不会自动放宽</small>'+limits.map(t=>'<span>'+lock+esc(t)+'</span>').join('')+link('修改条件','edit')+'</div>':'')+
 (style?'<div class="whyTags13 soft13" aria-label="球风偏好"><small>排序偏好</small>'+style+'</div>':'')+'</div>';
}
function conditionsStrip13(p,countLabel,cutoffLabel){
 const budget=p.budget==='自定'&&p.limit?'≤ ¥'+p.limit:p.budget?cost():'待定';
 return '<dl class="matchMeta13"><div><dt>预算意向</dt><dd>'+esc(budget)+'</dd></div><div><dt>开打人数</dt><dd>'+esc(countLabel)+'</dd></div><div><dt>报名截止</dt><dd>'+esc(cutoffLabel)+'</dd></div></dl>';
}
function preview13(ready=false){
 const p=s.p;
 if(s.offer||s.blind||s.parent||s.conflict||s.f||(!p.area&&!p.kind&&!p.day&&!p.time&&!p.period)||s.step==='review'&&problem())return '';
 const known=describe(p,ready?['day','area','kind']:['day','area','kind','time']);
 const group=softRank13()?pickGroup13():s.group;
 const unresolvedLeft=p.left&&p.kind==='sim'&&p.area==='罗湖';
 const place=p.area&&p.kind&&!unresolvedLeft?locationName(group):'先看约球方向';
 const pending=[!p.area?'片区':null,!p.kind?'场地类型':null,!p.day||p.day==='周末'?'日期':null,!p.time?'集合时间':null,unresolvedLeft?'左手设备':null,'实价','场馆回执'].filter(Boolean).join('、');
 return '<section class="proposal peek13 readyPeek13"><div class="when"><span>'+esc(known||'候选方向')+'</span><small>演示 · 待核实</small></div><h3>'+esc(place)+'</h3>'+
 (ready?'<div class="meet"><b class="timeNum">'+esc(p.time)+'</b> 拟集合</div>':'')+
 '<p>待核：'+esc(pending)+'。这不是已成局。</p>'+
 (ready?conditionsStrip13(p,'满 '+count()+' 人',cutoff())+'<small class="preNote13">上面只是候选。确认条件后继续查看，不会报名。</small>'+actions(main('确认，帮我找','verify'),btn('修改条件','edit')):'')+
 '<details class="proofInline13"><summary>这组怎么来的</summary>'+basis13(true)+'</details>'+
 (!ready?link('编辑条件','edit'):'')+'</section>';
}
function basis13(preview=false){
 const p=preview?s.p:s.confirmed||s.p, raw=describeConfirmed6(p);
 return bullet('MessageCircle',preview?'你已填写，尚未确认':'你确认的条件',esc(raw||'还没填写具体条件'))+
 bullet('Users','WeGo 演示默认',preview?'演示库提供候选方向，没有使用 GBTI、积分或个人历史。缺的条件不会替你确认。':esc('候选示例球风为「'+samples13[s.group]+'」。'+(softRank13()?(s.skipSortStyle13?'已改用演示默认顺序。':'优先按你选择的球风排序。'):'当前没有使用球风排序。')+'没有使用 GBTI、积分或个人历史。'))+
 bullet('SlidersHorizontal','仍待核实',preview?'没有预订或锁位；实际可用性、报价和场馆需要核实。':'实际报价、球友同意与场馆回执。预算上限未放宽，模拟结果不代表可订。');
}
function proof13(preview=false){return sheet('为什么是这组？',basis13(preview)+actions(preview?'':btn('看同组球友','group'),btn('关闭','close')))}
function proof4(){return s.blind||s.parent?sheet('为什么是这组？',bullet('MessageCircle','你确认的条件',esc(describe(s.confirmed||s.p)))+bullet('BadgeCheck','模拟场地信息',safety()+'。报名后还要核实预订。')+bullet('Users','拟定玩法',together()+'。不披露谁提出的，逐人确认后才生效。')+bullet('SlidersHorizontal','待核实','报价与总额待核，预算只记意向。未以积分或人格标签筛人。')+actions(btn('看同组球友','group'),btn('关闭','close'))):proof13()}
function startAgain(partnerId){
 const from=s,previous=roster();
 if(!previous.includes(partnerId))return;
 fresh({...from.p,again:true,people:2},'rec');
 s.parent=from.id;s.partner=partnerId;s.prior=previous;s.blind=from.blind;s.group=from.group;s.initial=sig(s.p);s.checked=consentKey();s.confirmed=copy(s.p);slots4();render()
}
function matchCard4(){
 const p=s.p;slots4();
 let why=safety()+'。'+(party()>1?'含你共 '+party()+' 人同行，尚未占位。':'')+(s.p.adjacent&&splitBays()?'相邻偏好未满足。':'');
 const focus=s.change||s.note||(s.parent?(count()===2?'和'+companion()+'再练一次。':'和'+companion()+'一起，再认识两位新球友。'):s.blind?'这周有一组，留了个故事给你。':'有一组可以看看。');
 if(!s.blind&&!s.parent){
  return '<section class="proposal matchCardR02"><div class="when"><span>'+esc(labelDay())+' · '+esc(kinds[p.kind])+'</span><small>演示 · 未报名</small></div>'+
   '<div class="meet"><b class="timeNum">'+esc(p.time)+'</b> 集合 <span></span> '+esc(startTime())+' 开打</div><h2>'+esc(locationName())+'</h2>'+
   '<p>'+esc(agenda())+'。报价与场馆回执待核。</p>'+
   conditionsStrip13(p,'满 '+count()+' 人',cutoff())+
   actions(main('查看费用与报名','order'),link(party()===count()?'换个场地':'换一组','switch'))+
   conditionTags13()+
   '<details class="proofInline13"><summary>查看依据</summary>'+basis13()+'</details>'+
   '<div class="eLinks">'+link('同组球友','group')+'</div></section>'
 }
 return '<p class="leadIn">'+esc(focus)+'</p><section class="proposal"><div class="when"><span>'+esc(labelDay())+' · '+esc(kinds[p.kind])+'</span><small>模拟场次</small></div><h2>'+esc(locationName())+'</h2><div class="meet"><b class="timeNum">'+p.time+'</b> 集合 <span></span> '+startTime()+' 开打</div><p>'+esc(agenda())+'</p>'+conditionTags13()+'<p class="evidence">'+esc(why)+'</p><p>玩法：'+esc(softRank13()?samples13[s.group]:together())+'，待各自确认。</p><div class="eLinks">'+link('查看依据','proof')+link('同组球友','group')+'</div><div class="sourceSmall">预算 · '+cost()+'，总额待核<br>满 '+count()+' 人开打，'+cutoff()+' 截止'+(s.easeFocus==='simple'?'<br>少等待偏好 · 实际等候时间待核':'')+'</div>'+blindClue()+'</section>'+actions(main('查看费用与报名','order'),link(party()===count()?'换个场地':'换一组','switch'))
}
