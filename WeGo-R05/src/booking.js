// 演示时钟只改变这条模拟委托，不连接场馆与支付渠道。
const bookingStages=['peer','short','waiting','ready','change','replace','approval','moved','late','denied','forfeit','arrival','refund'];
const unsettled=['peer','short','waiting','change','replace','approval','moved'];
const grace=120000;
// paid 保留原交易历史。paidRev 单独标明已核到哪版，改期沿用时不再付款。
const paymentCurrent4=(x,r)=>!!r.paid&&r.paidRev===x.rev;
const okSeats=x=>x.slots?.length===capacity4(x)&&x.slots[0]?.id===0&&
 new Set(x.slots.map(a=>a.id)).size===x.slots.length&&
 x.slots.every(a=>a.agreed===x.rev&&paymentCurrent4(x,a));
const bookingKey4=x=>JSON.stringify([x.id,x.rev,x.group,!!x.blind,sig(x.p),x.slots?.map(r=>[r.id,r.role])]);
const verified4=x=>!!x.paid&&!x.refundRef&&okSeats(x)&&x.requestRev===x.rev&&
 x.requestKey===bookingKey4(x)&&x.venue===x.rev&&x.departure===x.rev;
// This is the local demonstration gate, not proof of a real quote or booking.
const canGo=x=>x.step==='ready'&&verified4(x);
const greetRequest4=()=>s?.greetRequest?.rev===s.rev&&['pending','confirmed','declined'].includes(s.greetRequest.status)?s.greetRequest:null;
function greetLabel4(){
 const r=greetRequest4();
 return r?.status==='confirmed'?[esc(r.name)+'已确认接待','到前台后按本次接待安排碰面']:r?.status==='pending'?['接待请求待回复','尚未确认有人接你']:r?.status==='declined'?['接待人暂时不方便','可自行到前台，或重新提出需求']:['需要有人接你吗？','先提出需求，等接待人确认'];
}
function greetSheet4(){
 if(!canGo(s))return toast('本版出发流程尚未确认，请先查看球局进度。');
 const r=greetRequest4(),who=esc(r?.name||greeter());
 if(r?.status==='pending')return sheet('接待请求待回复','<p>已记下你希望由'+who+'接待的需求。对方还没有确认，暂不能承诺会在前台等你。只传递到场称呼，不发联系方式。</p>'+actions(main('返回本局','close'),btn('模拟接待人同意','greetYes4'),btn('模拟接待人不方便','greetNo4'))+link('撤回接待需求，自行到前台','noGreet'),'greet4');
 if(r?.status==='confirmed')return sheet('接待已确认','<p>模拟'+who+'已同意本版接待安排，会在'+esc(s.p.time)+'到前台碰面。若接待人临时有变，需要重新联系确认，不自动承诺其他人接手。</p>'+actions(main('知道了','close'),btn('改为自行到前台','noGreet')),'greet4');
 return sheet(r?.status==='declined'?'接待人暂时不方便':'需要前台接待吗？','<p>'+(r?.status==='declined'?'这次没有安排接待。你可以自行到前台，或重新提出需求，等待新的回复。':'可以向'+who+'提出接待需求。对方确认后才会安排碰面，只传递到场称呼，不发联系方式。')+'</p>'+actions(main(r?'重新提出接待需求':'提出接待需求','yesGreet'),btn('我自行到前台','noGreet')),'greet4');
}
function verifyPayment4(x,r){
 if(r.agreed!==x.rev||paymentCurrent4(x,r))return;
 if(!r.paid){r.paidAt=Date.now();r.paid=true}
 r.paidRev=x.rev;
}
// Restore a previous demo session without turning stale, unconfirmed payments
// into current receipts. Only a completed original release can be restored.
for(const x of S.sessions){
 if(x.f||!x.paid||!x.slots||x.bookingSchema)continue;
 x.bookingSchema=1;
 for(const r of x.slots)if(r.paid&&r.agreed===x.rev&&r.paidRev==null)r.paidRev=x.rev;
 if(['ready','late'].includes(x.step)&&x.departure===x.rev&&x.venue===x.rev&&x.requestRev==null)x.requestRev=x.rev;
 if(x.requestRev===x.rev&&okSeats(x)&&!x.requestKey)x.requestKey=bookingKey4(x)
}
const pastFree=()=>!!s.freeUntil&&Date.now()>=s.freeUntil;
const haveChange=()=>['change','replace','moved','approval'].includes(s.step)||(s.revised&&s.step==='waiting');
const exitAllowed=()=>!s.selfMoveLate&&(haveChange()||s.step==='ready'&&!canGo(s)||!pastFree());
const leftSeconds=x=>Math.max(0,Math.ceil((x.dueAt-Date.now())/1000));
function clock4(){
 if(!Number.isFinite(s.dueAt))return '<small class="timer4">原局已暂停。你同意新方案后才重新等待，演示限时 '+grace/1000+' 秒。</small>';
 return '<small class="timer4">演示倒计时 <span class="brand-number" id="secs4">'+leftSeconds(s)+'</span> 秒 · '+(s.selfMoveLate?'到期未成局转退费复核':'到期未成局自动受理退款')+'</small>'
}
function setPhase(x,step){
 x.step=step;x.answer='';x.change='';x.note='';x.last='';delete x.nextAt;
 x.log.push(['进度',stateName(x)])
}
function refundInfo4(x){
 const d=x.refundRequestedAt;
 return panel('对账信息 · 演示',row('发起时间',Number.isFinite(d)?new Date(d).toLocaleString('zh-CN',{hour12:false}):'旧演示单未记录')+row('申请金额','¥20.00 · 固定演示样例，非真实费用')+row('委托编号','演示 · '+x.id)+(x.refundRef?row('模拟受理编号',x.refundRef):'')+(Number.isFinite(x.refundSettledAt)?row('模拟到账时间',new Date(x.refundSettledAt).toLocaleString('zh-CN',{hour12:false})):''));
}
function refund4(x,why){
 if(!x.paid||x.refundRef||x.refunded)return;
 x.requestRev=null;delete x.requestKey;delete x.proposal;
 x.refundRequestedAt??=Date.now();x.whyRefund=why;x.venue=null;x.departure=null;x.refunded=false;x.refundRef=x.refundRef||'R'+x.id;
 setPhase(x,'refund')
}
function failedBooking4(x,why){
 if(x.selfMoveLate){
  x.moveExitReview=true;x.moveExitReason=why;x.venue=x.departure=x.requestRev=null;delete x.requestKey;delete x.proposal;
  setPhase(x,'late');return
 }
 refund4(x,why)
}
function clockStep(x,now){
 if(x.f)return fillTick(x,now);
 if(pairTick(x,now))return true;
 if(x.step==='search'&&now>=x.nextAt){setPhase(x,'rec');return true}
 if(x.step==='waiting'&&x.paid&&!x.refundRef&&Number.isFinite(x.nextAt)&&now>=x.nextAt&&x.nextAt<x.dueAt&&okSeats(x)&&x.requestRev===x.rev&&x.requestKey===bookingKey4(x)){
  x.venue=x.rev;x.departure=x.rev;x.freePassed=now>=x.freeUntil;x.selfMoveLate=false;setPhase(x,'ready');return true
 }
 if(unsettled.includes(x.step)&&Number.isFinite(x.dueAt)&&now>=x.dueAt){
  failedBooking4(x,'截止时名单、预付款或预订未全部确认，新安排未成局。');return true
 }
 if(x.step==='ready'&&now>=x.freeUntil&&!x.freePassed){x.freePassed=true;return true}
 return false
}
function tickAll4(){
 let dirty=false,here=false;const now=Date.now();
 for(const x of S.sessions)if(clockStep(x,now)){dirty=true;if(s===x)here=true}
 const timer=$('#secs4');if(timer&&s&&Number.isFinite(s.dueAt))timer.textContent=leftSeconds(s);
 if(!dirty)return false;
 save();
 if(page==='chat'&&here){
  const inp=$('#say'),focused=document.activeElement===inp,sel=focused?[inp.selectionStart,inp.selectionEnd]:null;
  if(inp)textbuf=s.draft=inp.value;
  render();
  if(focused&&$('#say')){$('#say').focus({preventScroll:true});$('#say').setSelectionRange(...sel)}
 }else if(page!=='chat'&&!modal){if(page==='home'&&document.activeElement===$('#say'))return false;render()}
 return page==='chat'&&here
}
const approvedOthers=()=>slots4().slice(1).filter(r=>r.agreed===s.rev);
const nextPeer=()=>slots4().slice(1).find(r=>['friend','partner'].includes(r.role)&&(r.agreed!==s.rev||!paymentCurrent4(s,r)));
const roles4=r=>r.role==='partner'?'搭档 '+displayName(r.id):displayName(r.id);
function checks4(){
 const a=slots4(),n=count(),self=a.find(r=>r.id===0);
 const agreed=a.filter(r=>r.agreed===s.rev).length,paid=a.filter(r=>paymentCurrent4(s,r)).length;
 const selfAgreed=self?.agreed===s.rev, selfPaid=!!self&&!s.refundRef&&paymentCurrent4(s,self);
 const all=okSeats(s)&&!s.refundRef;
 const request=all&&s.requestRev===s.rev&&s.requestKey===bookingKey4(s);
 const venue=request&&s.venue===s.rev;
 const item=(key,title,value,state,detail='')=>'<li data-progress="'+key+'" data-status="'+state+'"><span class="progressDot4" aria-hidden="true"></span><div><span class="progressName4">'+title+'</span><strong>'+value+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</div></li>';
 return '<section class="panel bookingProgress4" aria-label="出发前核对进度" data-revision="'+s.rev+'"><ol>'+ 
  item('self','本人报名',selfAgreed?'已确认':'待确认',selfAgreed?'done':'current')+
  item('payment','本人组局费',selfPaid?'已支付':self?.paid?'原款沿用待核':'待支付',selfPaid?'done':selfAgreed?'current':'pending')+
  item('group','全组球友','确认 '+agreed+' / '+n,all?'done':selfPaid?'current':'pending','组局费 '+paid+' / '+n)+
  item('venue','场地确认',venue?'已收到回执':request?'等待回执':'待全员完成',venue?'done':request?'current':'pending')+
  '</ol>'+line('逐人查看','group','第 '+s.rev+' 版 · 场费报价待核')+'</section>'
}
function startBook4(){
 if(s.paid||s.refundRef||!['pay','short','peer'].includes(s.step))return;
 s.bookingSchema=1;s.paid=true;s.freeUntil=s.dueAt=Date.now()+grace;
 const seats=slots4();seats[0].agreed=s.rev;verifyPayment4(s,seats[0]);
 const others=seats.filter(r=>r.role==='match');
 for(const r of others.slice(0,-1)){r.agreed=s.rev;verifyPayment4(s,r)}
 return advanceBook4()
}
function advanceBook4(){
 if(nextPeer())return stage('peer');
 if(!okSeats(s))return stage('short');
 return submit4()
}
function submit4(){
 if(!['pay','short','peer','approval','waiting'].includes(s.step)||!s.paid||s.refundRef||!okSeats(s)||!Number.isFinite(s.dueAt)||s.requestRev===s.rev)return;
 if(Date.now()>=s.dueAt)return tickAll4();
 s.requestKey=bookingKey4(s);
 s.requestRev=s.rev;delete s.nextAt;if(!s.revised&&!s.manualVenue)s.nextAt=Date.now()+4000;stage('waiting')
}
function advanceToReady(){
 if(s.step!=='waiting'||!okSeats(s)||s.requestRev!==s.rev||s.requestKey!==bookingKey4(s))return;
 if(Date.now()>=s.dueAt)return tickAll4();
 s.nextAt=Date.now();tickAll4()
}
function dropPick4(){
 if(s.step!=='ready'||!canGo(s))return;
 const list=slots4().slice(1).map(r=>line(esc(displayName(r.id)),'out:'+r.id,roleLabel[r.role]+(r.role==='partner'||r.role==='friend'?' · 必须同行':' · 可尝试补位'))).join('');
 return sheet('模拟哪一位退出？','<p>选中后作废本版出发通知。其余人员和付款记录保留。</p>'+list+actions(btn('先不模拟','close')),'dropPick')
}
function dropOne4(id){
 if(s.step!=='ready'||!canGo(s)||id===0||!seatById(id))return;
 const r=seatById(id);
 const gone=displayName(id);
 s.out={...r,name:gone};s.exits=(s.exits||[]).concat(id);
 s.fixedOut=['friend','partner'].includes(r.role);s.slots=s.slots.filter(a=>a.id!==id);
 pauseBooking4(false)
}
function pauseBooking4(feeChange,selfMove=false){
 if(feeChange||selfMove){delete s.out;s.fixedOut=false}
 s.selfMove=selfMove;s.selfMoveLate=selfMove&&pastFree();delete s.moveExitReview;delete s.moveExitReason;
 s.feeChange=feeChange;
 s.invalidated=s.rev;s.rev++;s.greet=false;delete s.greetRequest;s.show=false;
 s.departure=s.venue=s.requestRev=null;delete s.requestKey;delete s.proposal;
 // Invalidate the original release now. A new wait starts only on acceptance.
 s.dueAt=null;
 s.log.push(['平台','模拟通知所有原收件人 · 第 '+s.invalidated+' 版失效']);stage('change')
}
function candidate4(){
 const used=new Set([...roster(),...(s.exits||[]),...(s.prior||[])]);
 const id=[4,12,6,7,8,11,10,9,5,3,2,1].find(i=>!used.has(i));
 return id?makeSeat(id,'sub'):null
}
function moveDates4(){
 return s.blind?[s.p.day]:[s.p.day,s.p.day==='周六'?'周日':'周六'];
}
const proposedTime4=day=>'下'+day+' '+s.p.time;
// A retired roster seat and a proposed candidate are not in slots4(). Use
// their recorded visibility, not a cached display name or the public default.
function arrangementSeatName4(seat){
 const id=seat?.id;
 if(!Number.isInteger(id)||id<1)return '一位球友';
 const hidden='球友 '+String(id).padStart(2,'0');
 return (id>=13||seat.visible===true)?memberNames[id]||hidden:hidden;
}
function arrangementStatus4(){
 return canGo(s)?'<p data-arrangement-status="current"><strong>原安排仍有效（演示）</strong> · 查看不改变安排。</p>':
  '<p class="invalid4" data-arrangement-status="paused"><strong>现在不能出发</strong> · 原出发通知已失效。</p>';
}
function arrangementDelta4(pr){
 const changes=[];
 if(!pr)changes.push(row('备选日期',esc(moveDates4().map(proposedTime4).join(' / '))));
 if(pr?.move)changes.push(row('改期',esc(labelDay()+' '+s.p.time+' → '+proposedTime4(pr.move))));
 if(pr?.sub){
  const left=arrangementSeatName4(s.out),next=arrangementSeatName4(pr.sub);
  changes.push(row(s.fixedOut?'重新邀请':'拟补位',esc(s.fixedOut?next+'（原同行者）':left+' → '+next)));
 }
 if(s.feeChange&&pr)changes.push(row('费用变化',pr.checked?'模拟核实可按原预算继续':'原报价有变 · 不接受加价'));
 return changes.length?'<div class="arrangementDelta4" aria-label="安排变化">'+changes.join('')+'</div>':'';
}
function compareArrangement4(pr){
 const current=canGo(s),oldRev=current?s.rev:s.invalidated,place=esc(locationName());
 const retained=roster().map(displayName),left=s.out?arrangementSeatName4(s.out):null,replacement=pr?.sub?arrangementSeatName4(pr.sub):null;
 const list=people=>esc(['你',...people].join('、'));
 const before=panel('原安排'+(oldRev?' · 第 '+oldRev+' 版':''),row('出发通知',current?'仍有效 · 查看不改变原局':'已失效 · 请勿按原安排出发')+
  row('原集合时间',esc(labelDay()+' '+s.p.time))+row('原场馆',place)+row('原名单',list(left?[...retained,left+'（已退出）']:retained))+
  row('原组局费','模拟已付 · 保留原款记录'));
 const after=pr?panel('新方案 · '+(pr.denied?'暂未通过':'第 '+s.rev+' 版待确认'),
  row('拟集合时间',esc(pr.move?proposedTime4(pr.move):labelDay()+' '+s.p.time+'（不变）'))+
  row('拟场馆',place+(pr.denied?' · 原渠道暂不接受':' · 待全员同意后核实回执'))+
  row('拟参与名单',list(replacement?[...retained,replacement]:retained))+
  (!replacement?row('人员变化','名单不变'):'')+
  row('本人组局费',pr.denied?'暂不能改期 · 不重复扣款':pr.checked?'模拟核对可沿用 · 不补扣':'原款已付 · 沿用待核')+
  (s.feeChange?row('预算意向',esc(cost())+' · 无真实报价'):'')+
  row('场费','未预扣 · 实际费用仍待核')+
  (pr.denied?row('退费',s.selfMoveLate?'需主理人另行复核':'可按本次免费退出安排申请'):
   '<small>你只确认自己的安排。其他球友分别确认，新场馆回执到达前不算成局。</small>')):'';
 return '<details class="arrangementDetails4"><summary>'+(pr?'查看新旧安排明细':'查看原安排明细')+'</summary>'+before+after+'</details>';
}
function openMove4(){
 if(canGo(s))return sheet('申请改期前，先确认暂停',arrangementStatus4()+arrangementDelta4(null)+
  '<p>暂停后原通知失效，备选日期尚未预留。</p>'+
  (pastFree()?'<small>已过免费退出期，退改条件待核实。</small>':'')+
  actions(main('暂停原安排，申请改期','pauseMove4'),btn('保留原安排','close'))+compareArrangement4(null),'movePause4');
 if(!['change','replace'].includes(s.step))return;
 return sheet('选择改期日期',arrangementStatus4()+'<p>仍是这笔委托。选日期不会重新扣款或占新席位。</p>'+
  moveDates4().map((day,i)=>line('下'+day+' · '+s.p.time,'move:'+day,i?'时间不变，换一个日期':'原场地、原玩法，按原费用试约')).join('')+
  actions(btn('回到选择','changeBack'))+compareArrangement4(null),'reschedule')
}
function startProposal4(move){
 if(!['change','replace'].includes(s.step))return;
 if(s.selfMove){
  if(!move)return;
  s.proposal={move,rev:s.rev,base:bookingKey4(s),selfMove:true};
  return stage('moved')
 }
 if(s.feeChange){
  s.proposal={move,rev:s.rev,base:bookingKey4(s),fee:true};
  return stage(move?'moved':'replace')
 }
 if(!s.out||s.fixedOut&&!move)return;
 const renew=!!move,sub=!renew||!s.fixedOut?candidate4():{...s.out,agreed:0};
 if(!sub){closeSheet();return say('本次没有可用候补。可以退出并申请退款。')}
 s.proposal={sub,move,rev:s.rev,base:bookingKey4(s)};stage(renew?'moved':'replace')
}
function accept4(){
 const pr=s.proposal;
 if(!['replace','moved'].includes(s.step)||!pr||pr.rev!==s.rev||pr.base&&pr.base!==bookingKey4(s))return;
 if(s.selfMove){
  if(!pr.selfMove||!pr.move||!pr.checked||pr.sub)return;
 }else if(s.feeChange){
  if(!pr.fee||!pr.checked||pr.sub)return;
 }else if(!pr.sub||seatById(pr.sub.id)||s.fixedOut&&(!pr.move||pr.sub.id!==s.out.id))return;
 if(pr.move){
  s.p.day=pr.move;s.p.again=true;s.changedDay=true;
 }
 if(pr.sub)s.slots.push(pr.sub);delete s.proposal;
 s.checked=consentKey();s.confirmed=copy(s.p);s.confirmedAt=Date.now();
 s.freeUntil=s.dueAt=s.confirmedAt+grace;s.freePassed=false;
 s.changed=true;s.slots[0].agreed=s.rev;verifyPayment4(s,s.slots[0]);s.show=false;s.revised=true;
 s.venue=null;s.requestRev=null;stage('approval')
}
function cancel4(){
 const free=exitAllowed();
 if(!paid()&&!editable()&&s.step!=='pay')return;
 if(!paid())return sheet('停止这次寻找？','<p>尚未付款。停止后结束本次委托。</p>'+actions(main('停止寻找','stop'),btn('再想想','close')),'quit4');
 if(s.step==='arrival')return;
 if(s.selfMoveLate)return sheet('退费条件还需复核','<p>你在原免费退出期后主动申请改期。原出发通知已暂停；新安排未确认前，不能承诺原款全退。提交后由主理人核实，不会自动扣款。</p>'+
  actions(main('提交退费复核','lateExit'),btn('继续处理改期','close')),'quit4');
 const moveLink=canGo(s)?line('申请改期','reschedule','先确认暂停原安排，再核实新日期、原款和名单'):'';
 const note=haveChange()||s.step==='ready'&&!canGo(s)?'本局安排发生变化，你可以拒绝新方案。':'仍在免费退出期。';
 return sheet(free?'退出并退组局费？':'已过免费退出期',free?'<p>'+note+'平台受理后会原路退款。场费到店付，尚未预扣。其他人的退改按各自订单处理。</p>'+actions(main('退出并申请退款','stop'),btn('暂不退出','close'))+moveLink+(s.step==='ready'?link('模拟免费退出期已过','pastFree'):''):'<p>需由主理人核实原局是否照常开打及已同意的规则。提交后先别出发，审核完成前可撤回。</p>'+actions(main('提交退出申请','lateExit'),btn('继续参加','close'))+moveLink,'quit4')
}
function initDemo4(k){
 if(!['order','rec','search','short','peer','waiting','approval','rise','change','expiredFree','arrival','mutual','refund','ready'].includes(k))return;
 fresh({kind:'sim',day:'周三',time:'19:30',area:'南山',vibe:'不主动指点',must:['vibe'],duration:2,budget:'常规',left:true,gear:'自带',style:'轻松打'},k);
 s.validationScenario=k;
 if(k==='peer')s.p.people=2;
 s.checked=consentKey();s.confirmed=copy(s.p);
 const rs=slots4();
 if(['order','rec'].includes(k))return render();
 if(k==='search'){s.nextAt=Date.now()+2800;return render()}
 if(k==='short'||k==='peer')return startBook4();
 s.bookingSchema=1;s.paid=true;s.dueAt=s.freeUntil=Date.now()+grace;
 for(const r of rs){r.agreed=s.rev;verifyPayment4(s,r)}
 if(k==='waiting'){s.manualVenue=true;return submit4()}
 s.requestRev=s.venue=s.departure=s.rev;s.requestKey=bookingKey4(s);s.step='ready';
 if(k==='approval'){dropOne4(rs.at(-1).id);startProposal4('');return accept4()}
 if(k==='rise')return pauseBooking4(true);
 if(k==='change')return dropOne4(rs.at(-1).id);
 if(k==='expiredFree'){s.freeUntil=Date.now()-1;s.freePassed=true;return render()}
 if(k==='arrival'){s.arrived=true;s.step='arrival'}
 if(k==='mutual'){
  s.arrived=true;s.played=true;s.step='mutual';s.pairPick=1;
  s.pairs={1:{together:true,again:'both'}};s.pairUntil=Date.now()+14*86400000
 }
 if(k==='refund')refund4(s,'本局到期未成局。');
 return render()
}
const clockLinks=()=>wrap(link('先离开','games'),link('退出本局','cancel'),link('模拟到截止','cutoff4'));
function bookingView(){
 const f=s.step,n=count();
 const goBack=()=>wrap(link('先离开','games'),link('退出并退款','cancel'));
 if(f==='peer'){
  const r=nextPeer(),who=esc(roles4(r)),ok=r.agreed===s.rev;
  return headline('等'+who+(ok?'自己付款。':'自己确认。'),'你的组局费已付。'+(ok?'对方已接受安排和费用，还没付款。':'对方需单独确认安排与本人费用。'))+
  checks4()+clock4()+actions(main('返回我的球局','games'),btn(ok?'模拟对方自行支付':'模拟对方接受安排和费用','peer4:'+r.id+':'+(ok?'pay':'ok')))+wrap(link('模拟对方不参加','peerNo'),link('退出本局','cancel'))
 }
 if(f==='short'){
  return headline('还差一位，先别出发。','到截止还没凑齐，组局费就退回。')+checks4()+clock4()+actions(main('返回我的球局','games'),btn('模拟最后一位报名并支付','complete4'))+wrap(link('退出本局','cancel'),link('模拟到截止','cutoff4'))
 }
 if(f==='waiting')return headline('人齐了，等场馆回执。','本版名单、资格和时段仍待场馆核实，先别出发。')+checks4()+clock4()+actions(main('先离开','games'),btn('模拟收到回执','receipt4'))+wrap(link('模拟到截止仍未回复','cutoff4'),link('模拟未成局','failed'),link('退出本局','cancel'));
 if(f==='change'){
  if(s.selfMove)return '<p class="invalid4">第 '+s.invalidated+' 版出发通知已失效</p>'+
   headline('原安排已暂停，选择新日期。','原名单与原款保留。'+(s.selfMoveLate?'已过原免费退出期，退改结果仍需核实。':'新安排要全员同意，再核实场馆。'))+
   '<div class="choices4">'+line('选择改期日期','reschedule','先查看方案，不会直接占新席位')+
   line(s.selfMoveLate?'申请退费复核':'退出并退款','cancel',s.selfMoveLate?'由主理人核实，不承诺退款':'退本人组局费，场费未预扣')+'</div>'+clock4()+link('查看原名单','group');
  if(s.feeChange)return '<p class="invalid4">第 '+s.invalidated+' 版出发通知已失效</p>'+
   headline('必付费用上涨，先别出发。','已模拟通知全组。原款保留，不会补扣。')+
   '<div class="choices4">'+line('按原预算继续找','replace','保留原名单，先查原条件能否沿用')+
   line('改期','reschedule','换一天再核实费用和场地')+line('拒绝并退款','cancel','退本人组局费，场费未预扣')+'</div>'+clock4()+link('查看名单','group');
  const out=s.out;
  return '<p class="invalid4">第 '+s.invalidated+' 版出发通知已失效</p>'+headline(esc(arrangementSeatName4(out))+'退出了，先别出发。','已模拟提醒原名单上的所有人。'+(s.fixedOut?'这位是你约好的同行者，不会擅自换人。':'还剩 '+(n-1)+' 位，其他人的支付记录保留。'))+
  '<div class="choices4">'+(s.fixedOut?line('查看同行退出的处理','fixedInfo','必须同行，不会用陌生人替代'):line('继续找人','replace','只补这个空位，先看新名单'))+
  line('改期','reschedule','先选新日期，再确认原款能否沿用')+line('退出并退款','cancel','拒绝新安排，退本人组局费')+'</div>'+clock4()+link('查看剩余名单','group')
 }
 if(f==='replace'||f==='moved'){
  const pr=s.proposal,status=arrangementStatus4(),delta=arrangementDelta4(pr),details=()=>compareArrangement4(pr);
  if(s.selfMove&&pr.denied)return status+headline('这次改期暂未通过。',s.selfMoveLate?'原款没有重复扣收。退费需另行复核。':'原款没有重复扣收，可申请退出退款。')+delta+
   actions(main('换个日期再看','changeBack'),btn(s.selfMoveLate?'申请退费复核':'退出并退款','cancel'))+details();
  if(s.selfMove)return status+headline(pr.checked?'确认这份改期方案？':'先核实新日期与原款。',pr.checked?'原款模拟核实可沿用。其他球友和场馆尚未确认。':(s.selfMoveLate?'已过免费退出期，退改待核实。':'不会再次扣款。'))+delta+
   actions(pr.checked?main('我同意这份改期安排','acceptChange'):main('模拟核实改期及原款','feeCheck4'),btn('重新选择日期','changeBack'))+
   details()+(pr.checked?'':link('模拟暂不能改期','moveDenied4'))+
   (s.selfMoveLate?'<small>收到新回执前，取消或未成局的退费仍需复核。</small>':'')+
   wrap(link(s.selfMoveLate?'申请退费复核':'退出并退款','cancel'),link('先离开','games'));
  if(s.feeChange)return status+headline(pr.checked?'按原条件再约吗？':'先复核费用。',pr.checked?'可以按原预算继续。其他球友和场馆尚未确认。':'只查原预算，不接受加价。')+delta+
   actions(pr.checked?main('我同意按原条件继续','acceptChange'):main('模拟核实原费用','feeCheck4'),btn('返回选择','changeBack'))+details()+clock4()+goBack();
  return status+headline(f==='moved'?'确认改期提案？':'确认补位提案？',s.fixedOut?'只再邀请原同行者，原款待核。':'只确认你自己。其他球友和场馆尚未确认。')+delta+
   actions(main('我同意这份安排','acceptChange'),btn('返回选择','changeBack'))+details()+clock4()+goBack()
 }
 if(f==='approval'){
  const pending=slots4().slice(1).filter(r=>r.agreed!==s.rev||!paymentCurrent4(s,r));
  const a=pending[0],t=a&&a.agreed===s.rev;
  return headline(pending.length?'等其余球友分别确认。':'全员已确认，核实预订前再检查。',pending.length?'你已经同意第 '+s.rev+' 版。没回复按未确认处理，订场人尚未提交名单。':'本人旧款可沿用。现在由订场人核实资格，向原渠道提交新名单。')+
  checks4()+clock4()+
  (a?actions(main('返回我的球局','games'),btn('模拟'+esc(displayName(a.id))+(t?(a.paid?'核对原款沿用':'自己付款'):a.paid?'确认新安排并核对原款':'确认新安排'),'agree4:'+a.id+':'+(t?'pay':'ok'))):
   actions(main('返回我的球局','games'),btn('模拟订场人核实并提交名单','submit4')))+wrap(a?link('模拟有人拒绝','peerNo'):'',link('模拟到截止','cutoff4'),link(s.selfMoveLate?'申请退费复核':'退出并退款','cancel'))
 }
 if(f==='ready'&&!canGo(s))return headline('出发通知已暂停。','当前名单、款项或场馆回执无法核对。先别出发，请回到本局查看进度。')+
  checks4()+actions(main('先离开','games'),btn('退出本局','cancel'));
 if(f==='ready')return '<div class="readyCheck">'+ic('Check',23)+'</div>'+headline('模拟出发核对完成','第 '+s.rev+' 版 · 已核全员同意、组局费与模拟回执。'+(s.revised?'原组局费已沿用，不重复扣款。':''))+checks4()+
 '<section class="panel heroPanel">'+visual(locationName(),labelDay()+' '+s.p.time+' 集合 · '+startTime()+' 开打')+'<div class="pad">'+row('碰面位置',meet())+row('现场联系','演示主理人 · 前台')+row('组局费','本版模拟支付状态已核')+row('实际应付总额','待逐项报价 · 未核实')+'<p class="fine">仅演示，不能作为实际出发依据。真实出发前仍需确认总价、场地和名单。</p>'+line(greetLabel4()[0],'greet',greetLabel4()[1])+'</div></section>'+
 actions(main('模拟前台核实到场','arrival'))+wrap(link('模拟有人退出','drop'),link('模拟涨价','rise4'),link('查看名单','group'),link('临时有事','cancel'))+'<small>'+(pastFree()?'已过免费退出期，临时退出需复核。':'免费退出期内 · 可模拟超时')+'</small>'
 if(f==='late'&&s.appeal)return headline('退费申请正在复核。','原出发通知已失效。复核结果会保留在这笔订单里。')+panel('两笔费用分开看',row('组局费','等待复核结果')+row('场费','尚未支付'))+actions(main('先离开','games'))+wrap(link('模拟复核通过','failed'),link('模拟维持原决定','deny4'));
 if(f==='late'&&s.moveExitReview)return headline('改期后的退费申请待复核。',(s.moveExitReason||'你已提交退费复核。')+' 原出发通知已暂停，先别出发。主理人会按原局与退改条件核实，暂不承诺退款。')+
  panel('原款处理',row('组局费','待复核 · 未重复扣款')+row('场费','尚未预扣'))+
  actions(main('先离开','games'))+wrap(link('模拟同意退费','failed'),link('模拟不符合退费条件','deny4'));
 if(f==='late')return headline('退出申请待复核。','你暂时保留席位，先别出发。审核结束前可撤回。')+panel('两笔费用分开看',row('组局费','平台复核中')+row('场费','到场付 · 尚未支付'))+actions(main('撤回退出申请','retract4'),btn('先离开','games'))+wrap(link('模拟同意退费','failed'),link('模拟不符合退费条件','deny4'));
 if(f==='denied'&&s.appeal)return headline('复核维持原决定。','本次组局费不退，场费未预扣。请确认退出，或稍后回到本局。')+refundInfo4(s)+actions(main('确认退出','forfeit4'),btn('先离开','games'));
 if(f==='denied'&&s.moveExitReview)return headline('本次退费未通过。','主理人模拟核实：本次不符合退费条件。原出发通知保持失效，可以再申请复核；本次不会自动扣款。')+refundInfo4(s)+actions(main('申请复核','appeal4'),btn('确认退出','forfeit4'))+link('先离开','games');
 if(f==='denied')return headline('本次退费未通过。','模拟情形：超过免费退出期，原局照常开打，按本人已同意的条款处理。可申请复核，本次不会自动扣款。')+refundInfo4(s)+actions(main('申请复核','appeal4'),btn('确认退出','forfeit4'))+link('先离开','games')
 if(f==='forfeit')return headline(s.appeal?'复核维持原决定，已退出。':'已退出本局。','按已确认的演示条款，本笔组局费未退。场费未预扣。')+actions(main('我的球局','games'),btn('回到首页','home'));
 if(f==='refund')return headline(s.refunded?'组局费已退回。':'退款已受理。',s.refunded?'模拟原支付渠道已确认到账。':s.whyRefund+' 平台已向原支付渠道发起，到账时间待回复。')+panel('同一笔委托 · '+s.id,row('组局费',s.refunded?'已到账':'已受理 · 尚未到账')+row('场费','约定到店付 · 尚未预扣')+'<small>主理人核对退款回执。状态不明先查原单，不重复提交。</small>')+refundInfo4(s)+(s.refunded?actions(main('回到首页','home'),btn('我的球局','games')):actions(main('返回我的球局','games'),btn('模拟到账回执','refunded')));
}
function bookingAction(a){
 const [key,val,how]=a.split(':'),id=Number(val),f=s.step;
 const go=(to,said='')=>{remember(said);s.draft='';stage(to)};
 const cancel=(why)=>{remember('');refund4(s,why);render()};
 if(key==='jump')return initDemo4(val);
 if(unsettled.includes(f)&&Number.isFinite(s.dueAt)&&Date.now()>=s.dueAt)return tickAll4();
 if(key==='order'&&['rec','pay'].includes(f)&&s.checked===consentKey()&&!problem()){delete s.paymentIntent;return go('order','查看费用与报名')}
 if(key==='rec'&&['order','rec'].includes(f))return go('rec');
 if(key==='pay'&&f==='order'&&!s.paid&&s.checked===consentKey()&&!problem()){
  slots4();s.paymentIntent=bookingKey4(s);return go('pay','我确认本人的报名条件')
 }
 if(key==='paid'&&f==='pay'&&!s.paid){
  if(s.checked!==consentKey()||s.paymentIntent!==bookingKey4(s)||problem()){
   delete s.paymentIntent;s.checked=null;clearRoster();return route4('安排有变，未付款。请重新核对条件。')
  }
  delete s.paymentIntent;remember('模拟支付本人组局费');return startBook4()
 }
 if(key==='peer4'&&f==='peer'||key==='agree4'&&f==='approval'){
  const r=key==='peer4'?nextPeer():slots4().slice(1).find(r=>r.agreed!==s.rev||!paymentCurrent4(s,r));
  if(!r||r.id!==id)return;
  if(how==='ok'&&r.agreed!==s.rev){r.agreed=s.rev;if(r.paid)verifyPayment4(s,r)}
  else if(how==='pay'&&r.agreed===s.rev&&!paymentCurrent4(s,r))verifyPayment4(s,r);
  else return;
  actLog('模拟回执',displayName(id)+(how==='ok'?'确认本版安排和本人费用':'自行支付组局费'));
  return f==='peer'?advanceBook4():render()
 }
 if(key==='complete4'&&f==='short'){
  const r=slots4().find(t=>t.role==='match'&&!paymentCurrent4(s,t));
  if(!r)return;r.agreed=s.rev;verifyPayment4(s,r);return advanceBook4()
 }
 if(key==='peerNo'&&(f==='peer'&&nextPeer()||f==='approval'&&slots4().slice(1).some(r=>r.agreed!==s.rev||!paymentCurrent4(s,r)))){remember('');failedBooking4(s,'有人未接受这次安排，全员条件没有达成。');return render()}
 if(key==='submit4'&&f==='approval')return submit4();
 if(key==='cutoff4'&&unsettled.includes(f)&&Number.isFinite(s.dueAt)){s.dueAt=Date.now();return tickAll4()}
 if(key==='receipt4'&&f==='waiting')return advanceToReady();
 if(key==='failed'&&['waiting','late'].includes(f)){if(f==='waiting'&&s.selfMoveLate){failedBooking4(s,'未取得有效的新场馆确认。');return render()}return cancel(f==='late'?'复核通过。':'未取得有效的成局确认。')}
 if(key==='rise4'&&canGo(s))return pauseBooking4(true);
 if(key==='feeCheck4'&&['replace','moved'].includes(f)&&(s.feeChange&&s.proposal?.fee||s.selfMove&&s.proposal?.selfMove)&&!s.proposal.checked&&!s.proposal.denied&&s.proposal.base===bookingKey4(s)){
  s.proposal.checked=true;return render()
 }
 if(key==='moveDenied4'&&f==='moved'&&s.selfMove&&s.proposal?.selfMove&&!s.proposal.checked&&!s.proposal.denied){s.proposal.denied=true;return render()}
 if(key==='drop')return dropPick4();
 if(key==='out'&&modal==='dropPick')return dropOne4(id);
 if(key==='fixedInfo'&&f==='change'&&s.fixedOut)return sheet('先保留同行约定','<p>同行者退出，我不会直接用陌生人替代。可以先改期再邀请本人，或退回本次组局费，单独发起新委托。</p>'+actions(main('选择改期','reschedule'),btn('退出并退款','cancel')));
 if(key==='replace'&&f==='change')return s.fixedOut?bookingAction('fixedInfo'):startProposal4('');
 if(key==='reschedule')return openMove4();
 if(key==='pauseMove4'&&modal==='movePause4'&&canGo(s)){remember('暂停原安排，申请改期');pauseBooking4(false,true);return openMove4()}
 if(key==='move'&&modal==='reschedule'&&days.includes(val)&&(val===s.p.day||!s.blind&&val===(s.p.day==='周六'?'周日':'周六')))return startProposal4(val);
 if(key==='changeBack'&&['replace','change','moved'].includes(f)){delete s.proposal;return go('change')}
 if(key==='acceptChange')return accept4();
 if(key==='pastFree'&&f==='ready'&&modal==='quit4'){s.freeUntil=Date.now()-1;s.freePassed=true;save();return cancel4()}
 if(key==='lateExit'&&modal==='quit4'){
  if(s.selfMoveLate&&['change','moved','approval','waiting'].includes(f)){
   s.refundRequestedAt??=Date.now();s.moveExitReview=true;s.moveExitReason='你已提交改期后的退费复核。';return go('late','提交退费复核')
  }
  if(canGo(s)&&pastFree()){s.refundRequestedAt=Date.now();return go('late','提交退出申请')}
 }
 if(key==='retract4'&&f==='late'&&verified4(s)&&!s.appeal){delete s.refundRequestedAt;return go('ready','撤回退出申请')}
 if(key==='deny4'&&f==='late'){s.refundRequestedAt??=Date.now();s.departure=null;return go('denied')}
 if(key==='appeal4'&&f==='denied'&&!s.appeal){s.appeal=true;return go('late','申请再次复核')}
 if(key==='forfeit4'&&f==='denied')return go('forfeit','确认退出本局');
 if(key==='stop'&&modal==='quit4'){
  if(paid()&&f!=='arrival')return exitAllowed()?cancel('已按你的选择退出本局。'):cancel4();
  if(editable()||f==='pay'){delete s.paymentIntent;return go('closed','停止寻找')}
 }
 if(key==='refunded'&&f==='refund'&&s.refundRef&&!s.refunded){s.refunded=true;s.refundSettledAt=Date.now();return render()}
 if(key==='arrival'&&f==='ready'&&canGo(s)){s.arrived=true;s.passportArrivalVerified=true;return go('arrival')}
 if(key==='stamp'&&s.arrived&&!s.stamp){s.stamp=true;render();return toast('活动章已收入你的高尔夫护照')}
 if(['yesGreet','noGreet','greetYes4','greetNo4'].includes(key)&&canGo(s)&&modal==='greet4'){
  const r=greetRequest4();
  if(key==='yesGreet'){
   if(r&&r.status!=='declined')return;
   s.greet=false;s.greetRequest={rev:s.rev,status:'pending',name:greeter()};render();return greetSheet4();
  }
  if(key==='noGreet'){s.greet=false;delete s.greetRequest;render();return toast('已按自行到前台安排。')}
  if(r?.status!=='pending')return;
  r.status=key==='greetYes4'?'confirmed':'declined';s.greet=r.status==='confirmed';render();return greetSheet4();
 }
}
const bookingKeys=new Set('pauseMove4 moveDenied4 rise4 feeCheck4 order rec pay paid peer4 agree4 complete4 peerNo submit4 cutoff4 receipt4 failed drop out fixedInfo replace reschedule move changeBack acceptChange pastFree lateExit retract4 deny4 appeal4 forfeit4 stop refunded arrival stamp yesGreet noGreet greetYes4 greetNo4'.split(' '));
