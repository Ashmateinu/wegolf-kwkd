/* 真草补位示例。一次委托只有一个空位，组局费和原渠道的场费退款分开记录。 */
const fillPool=['阿森','小孟'];
const fillOpen=['terms','offer','approval','change','withdraw','retry'];
const fillPeers=['原球友甲','原球友乙'];
// 订场人接受人选、候补本人答复后，余下两人仍须对本次人选逐一表态。
const fillPending=f=>fillPeers.findIndex((_,i)=>f.approvals?.[i]!==f.round);
const fillAgreed=f=>f.round>0&&f.contacts?.length===f.round&&fillPending(f)===-1;
const fillUnsettled=['arrived','filed','refundonly'];
const fillExits=['late','missed','blocked','complete','stopped'];
// 已保存的委托也要能证明本轮授权、名单和到场记录。缺一项就暂停，不能按默认值继续。
function fillValid(f){
  if(!f)return true;
  const {stage,contacts,round,approvals,authorizedAt,submitted,closeAt,arrivedAt,dueAt,paid,paidAt}=f;
  if(!['check',...fillOpen,'roster',...fillUnsettled,'paid',...fillExits].includes(stage))return false;
  if(!Array.isArray(contacts)||contacts.some((name,i)=>name!==fillPool[i])||contacts.length>fillPool.length)return false;
  if(contacts.length&&(round!==contacts.length||!Number.isFinite(authorizedAt)||!(authorizedAt<closeAt)))return false;
  if(['terms','check','blocked'].includes(stage)&&contacts.length)return false;
  if(fillOpen.includes(stage)&&!Number.isFinite(closeAt))return false;
  const settled=fillUnsettled.includes(stage)||stage==='paid'||stage==='complete';
  const submittedStage=['change','withdraw','roster','missed'].includes(stage)||settled;
  if((submittedStage||['offer','approval','retry'].includes(stage))&&!contacts.length)return false;
  if(stage==='approval'&&(!Array.isArray(approvals)||approvals.length>fillPeers.length||approvals.some(r=>r!==round)))return false;
  if(submittedStage&&(!Array.isArray(approvals)||approvals.length!==fillPeers.length||!fillAgreed(f)||submitted!==round))return false;
  if(!submittedStage&&submitted!=null&&stage!=='late')return false;
  if(stage==='withdraw'&&f.withdrawRequested!==round)return false;
  if(!settled)return !paid&&paidAt==null&&arrivedAt==null&&dueAt==null;
  if(!paid&&paidAt!=null)return false;
  if(!Number.isFinite(arrivedAt)||!Number.isFinite(dueAt)||dueAt<arrivedAt)return false;
  if(paid&&(!Number.isFinite(paidAt)||paidAt<arrivedAt))return false;
  return stage==='filed'||!!paid===(stage==='paid'||stage==='complete')
}
const fillClock=ms=>new Date(ms).toTimeString().slice(0,8);
function fillTick(x,now=Date.now()){
  const f=x?.f;
  if(!f||x.step!=='fill'||!fillValid(f))return false;
  if(fillOpen.includes(f.stage)&&now>=f.closeAt){
    f.stage='late';x.answer='';return true
  }
  if(fillUnsettled.includes(f.stage)&&!f.paid&&!f.overdue&&now>=f.dueAt){
    f.overdue=true;x.answer='';return true
  }
  return false
}
function fillLabel(x=s) {
  const f=x.f||{};
  if(!fillValid(x.f))return '委托待复核';
  if(f.overdue&&!f.paid)return (f.stage==='filed'?'场费退款中':f.stage==='refundonly'?'场费已退':'补位成功')+' · 组局费逾期';
  return ({
    check:'待核实换人资格',blocked:'仅可问询',terms:'待确认委托',
    offer:'候补已回应',retry:'候补已退出',approval:fillAgreed(f)?'待提交换人名单':'待原球友确认',change:'待球会确认',withdraw:'撤回申请待回执',
    roster:'换人已生效',late:'换人超时',missed:'替补未到场',
    arrived:'补位成功 · 待付款',paid:'组局费已付',filed:'场费退款受理中'+(f.paid?'':' · 待付组局费'),
    refundonly:'场费已退 · 待付组局费',complete:'两笔款项已核实',stopped:'委托已结束'
  })[f.stage]||'待核实换人资格';
}
// 对话只解释进度，不代替任何一方确认、邀请、退费或付款。
function fillReply(t){
  const f=s.f||{},stage=f.stage||'check',intro='目前是「'+fillLabel()+'」。';
  if(!fillValid(s.f))return intro+'记录不完整，请先核对原单。没有发出邀请或付款请求。';
  const arrived=Number.isFinite(f.arrivedAt);
  if(/组局费|费用|付款|扣款|多少钱|收费|退费|退款|场费|到账|支付|退钱|怎么退/.test(t)){
    const fee=f.paid?'组局费已模拟支付，不重复收取。':arrived?'补位已完成，组局费由你单独支付，不自动扣款。':fillExits.includes(stage)?'本次免收组局费。':'替补实到后才由你付组局费，超时或缺席免收。';
    const refund=['complete','refundonly'].includes(stage)?'退出球友的场费已到账。':stage==='filed'?'球会已受理场费退款，尚未到账，请勿重复申请。':arrived?'退出球友的场费待你向球会申请退回。':'场费退改请向原订场渠道核实。';
    return intro+fee+refund+'费用金额待核实，演示无实价。'
  }
  if(/取消|退出|撤回|不找|停下|结束|别问|不要联系/.test(t)){
    if(stage==='change')return intro+'请回到本局申请撤回名单。收到球会回执前，不能确认已撤回。';
    if(stage==='withdraw')return intro+'已申请撤回，请等待球会回执，不再联系候补。';
    if(fillOpen.includes(stage)||stage==='check')return intro+'请回到本局选择「结束委托」。只停止补位，不会取消原预订。';
    return intro+'原预订退改请联系球会。本次对话没有更改名单或费用。'
  }
  if(/问谁|联系|再问|再找|隐私|电话|微信/.test(t)){
    const names=f.contacts?.join('、');
    return intro+(names?'已模拟询问'+names+'，每人一次。':'尚未联系候补。')+'不会自动再问或分享联系方式。'
  }
  if(stage==='roster')return intro+'球会已确认新名单，周六 08:00 在东场前台集合。组局费等替补实到后再付。';
  return intro+(arrived?'替补已到场，组局费和场费退款分别核对。':fillExits.includes(stage)?'本次补位已结束，原预订请向球会核实。':'球会确认新名单前先别出发。')+'回到本局查看详情。'
}
function fillRender() {
  if(!fillValid(s.f))return panel('委托待复核','<p>记录不完整，已暂停联系和付款。请核对原渠道的名单、收款和退款回执。</p>'+actions(main('回到首页','f-home'),btn('另开演示委托','f-reset')));
  const f=s.f||{},stage=f.stage||'check',contacts=f.contacts||[],used=contacts.length;
  const who=contacts[used-1],left=fillPool.length-used;
  const active=fillOpen.includes(stage),owing=fillUnsettled.includes(stage)&&!f.paid;
  const head='<small>模拟订单 · 深圳真草场 · 周六 08:30</small>';
  const scope=active?row('已联系候补',used?contacts.join('、')+' · 各一次':'尚未联系')+
    (stage==='withdraw'?row('后续联系','已暂停'):row('候补名额剩余',left+' 人'))+row('换人截止 · 演示','本机 '+fillClock(f.closeAt))+
    '<small>离开页面也计时。</small>':'';
  const charge=owing?(f.overdue?'组局费逾期 · 仍可补付':'补位成功后 1 分钟内支付 · 演示'):'';
  const due=owing?'<p class="fine">金额待核实，以下仅模拟支付状态。<br>'+charge+'<br>本机 '+fillClock(f.dueAt)+' 到期，不自动扣款。</p>':'';
  const card=(title,copy,details,primary,secondary,other)=>head+
    panel(title,'<p>'+copy+'</p>'+details+scope+due+'<div class="actions">'+
      [primary,secondary,other].map((item,i)=>item?btn(item[0],'f-'+item[1],['main','soft','link'][i]):'').join('')+'</div>')+
    (stage==='approval'&&fillPending(f)>=0?link('结束委托','f-stopped'):stage==='change'?link('申请撤回名单','f-withdraw'):'')+
    (owing&&!f.overdue?link('模拟到期仍未付款','f-overdue'):'');
  const done=['回到首页','home'],again=['另开演示委托','reset'],stop=['结束委托','stopped'];
  const pay=[f.overdue?'模拟补付组局费':'模拟支付组局费','pay'];
  const receipt=row('组局费',f.paid?(f.overdue?'逾期后已补付':'你已支付 · 模拟'):f.overdue?'已逾期 · 待补付':'待你支付')+
    row('场费退款',stage==='complete'||stage==='refundonly'?'退出球友已收到':stage==='filed'?'已受理 · 未到账':'待你申请');
  switch(stage){
    case 'check':return card('三缺一，先查能否换人','你订了四席，有一位来不了。我先核对换人条件，暂不联系候补。',
      row('深圳 · 云岭球会','东场 18 洞')+row('原预订','缺一位'),
      ['查看球会回复','terms'],['模拟不允许换人','blocked'],stop);
    case 'blocked':return card('这笔预订不能自行换人','原渠道要求由球会安排候补。请向球会查询候补进度和退费条件。',row('平台','未招募 · 不收费'),done,again);
    case 'terms':return card('球会同意你自行补位','只为这一席联系最多两位符合资格的候补，每人问一次。先问一位，只有你点「再问一位」才问第二位。',
      row('候补顺序',fillPool.join('、'))+row('换人条件','四人逐一同意，再由球会确认')+row('组局费','金额待核实 · 替补实到后付')+row('超时或替补未到','免收组局费')+
      '<p class="fine">演示无实价，不共享联系方式。核实到场后 1 分钟内模拟付款。退出者场费由你向球会申请退回，不另收退款服务费。</p>',
      ['同意条款，先问一位','offer'],stop);
    case 'offer':return card(who+'愿意来，接受吗？','候补已确认时间和玩法。费用金额待核实，以下仅演示流程。'+(left?'再问一位会放弃当前人选。':'本次候补名额已用完。'),
      '<p class="fine">接受后，主理人会在截止前就这份名单各问原球友甲、乙一次。你只确认自己。</p>',
      ['接受并询问原球友','change'],left?['再问一位','another']:stop,left?stop:null);
    case 'approval':{
      const i=fillPending(f);
      const details=row('人选',who+'和你已确认')+fillPeers.map((p,j)=>row(p,f.approvals?.[j]===f.round?'已确认':'未回复')).join('')+row('球会名单','尚未提交');
      if(i<0)return card('四人已确认，等你提交','你是订场人。请先向原渠道核实换人资格、替补场费和退出球友的退款安排。',details,
        ['核实资格并提交名单','submit:'+f.round],['候补临时退出','retry'],stop);
      return card('等原球友逐一确认','还不能出发。两位都同意后，你才能向球会提交新名单。未回复按未确认处理。',details,
        ['模拟'+fillPeers[i]+'同意','agree:'+f.round+':'+i],['模拟有人拒绝','decline:'+f.round],['候补临时退出','retry']);
    }
    case 'change':return card('还差球会确认','已通过原订场渠道提交新名单。球会出具回执前，先别通知大家出发。',
      row('接替人选',who),['模拟换人获批','roster:'+f.round],['模拟超时未获批','late'],['模拟候补临时退出','retry']);
    case 'withdraw':return card('撤回申请已提交',(f.withdrawReason==='candidate'?'候补已退出，名单撤回仍待球会确认。':'撤回结果待核实。')+'等球会回执，先别出发，也不会再联系其他人。撤回换人不取消原预订。',
      row('接替人选',who)+(f.approvedWhileWithdrawing?row('球会回执','换人曾获批 · 候补已退出，撤销待核实'):''),['模拟球会确认撤回','withdrawn:'+f.round],f.withdrawReason==='candidate'?['模拟球会仍按旧名单获批','approvalLate:'+f.round]:['模拟撤回失败，换人已获批','roster:'+f.round],['模拟到期未获回执','late']);
    case 'retry':return card('还有时间，再问一位吗？',(f.withdrawn?'球会已确认撤回上次申请。':'尚未向球会提交名单。')+'沿用这笔委托。换人后须重新征求同意。','',
      ['再问一位','another'],stop);
    case 'roster':return card('名单已更新，等现场核实','球会已在截止前确认换人。主理人已核对四人答复、付款安排和有效预订。还要看'+who+'有没有来。',
      row('周六 08:00 集合','东场前台')+row('组局费','待核实到场 · 未收'),
      ['模拟核实到场','arrived'],['模拟确认缺席','missed'],['模拟球会已撤销换人','revoked:'+f.round]);
    case 'late':case 'missed':case 'stopped':return card(fillLabel(),stage==='late'?(f.withdrawRequested?'撤回结果未明，不能视为已经撤回。':f.submitted?'截止时仍没有换人回执。':'截止前未完成确认和提交。')+'请向球会核对原名单及能否三人开打，先别出发。':stage==='missed'?'主理人已核实替补未到场。请由球会重新核定剩余三人的开球安排。':f.revoked?'球会已确认撤销换人。请核对原预订，先别出发。':f.declined?'有球友未接受这份名单。未向球会提交，本次补位已停止，先别出发。':f.exhausted?'第二位候补已退出。'+(f.withdrawn?'球会已确认撤回申请。':'')+'本次授权已用完，不再联系其他人。':'仅停止补位，不再联系球友。原预订未取消，请向球会核实。',
      row('已联系',contacts.join('、')||'未联系')+row('组局费','免收')+row('场费退改','请联系原订场渠道'),done,again);
    case 'arrived':return card(who+'到了，补位完成','主理人已在前台核实替补到场。组局费由你支付。退出球友的场费另由球会处理。',
      row('球会换人确认','已收到回执')+row('主理人核实到场','周六 07:55'),
      pay,['先申请场费退款','filed'],['稍后再办','pause']);
    case 'paid':return card('组局费已付','这家模拟球会要求替补到场后，由订场人向原渠道申请退回退出球友的场费。',receipt,
      ['模拟向球会申请','filed'],['稍后处理','pause']);
    case 'filed':return card('申请已受理，等到账','财务会核对原渠道的退款回执。实际到账时间以原支付渠道为准。',receipt,
      ['模拟核实到账','receive'],f.paid?['稍后查看','pause']:pay,f.paid?null:['稍后查看','pause']);
    case 'refundonly':return card('退出球友已收到退款','球会的退款已核实。你委托的补位服务已完成，组局费仍待你支付。',receipt,pay,['稍后再付','pause']);
    case 'complete':return card('两笔款项都已核实','财务已核对退出球友的到账记录。整组是否实际开打另行记录。',receipt,done,again);
    default:return card('需要重新核对委托','旧进度已失效，本次不会联系候补或收款。','',again);
  }
}
function fillAction(a) {
  if(!s||page!=='chat'||!(s.step==='fill'||s.step==='closed'&&s.f))return;
  const now=Date.now();
  if(fillTick(s,now))return render();
  const f=s.f||{stage:'check',contacts:[]},stage=f.stage||'check',next=a.slice(2);
  const exited=fillExits.includes(stage)||!fillValid(f);
  if(next==='home'&&exited){s.step='closed';return home()}
  if(next==='reset'&&exited){
    s.step='closed';
    fresh({kind:'course',area:'龙岗',day:'周六',time:'08:30'},'fill','');
    return render()
  }
  if(exited||s.step!=='fill')return;
  const i=fillPending(f);
  const routes={check:['terms','blocked','stopped'],terms:['offer','stopped'],offer:['change','another','stopped'],
    approval:fillAgreed(f)?['submit:'+f.round,'retry','stopped']:['agree:'+f.round+':'+i,'decline:'+f.round,'retry','stopped'],
    change:['roster:'+f.round,'late','retry','withdraw'],withdraw:['withdrawn:'+f.round,...(f.withdrawReason==='candidate'?['approvalLate:'+f.round]:['roster:'+f.round]),'late'],
    retry:['another','stopped'],roster:['arrived','missed','revoked:'+f.round],arrived:['pay','filed','pause','overdue'],paid:['filed','pause'],filed:['receive','pay','pause','overdue'],refundonly:['pay','pause','overdue']};
  if(!Object.hasOwn(routes,stage)||!routes[stage].includes(next))return;
  if(!s.f)s.f=f;
  if(next==='pause')return home();
  if(next==='terms'){
    f.closeAt=now+120000;f.stage='terms';
  }else if(next==='offer'||next==='another'){
    if(!f.closeAt||!Array.isArray(f.contacts))return;
    if(next==='offer'&&f.contacts.length===0)f.authorizedAt=now;
    if(f.authorizedAt==null||f.contacts.length!==(next==='offer'?0:1))return;
    const to=fillPool.find(name=>!f.contacts.includes(name));
    if(!to)return;
    delete f.withdrawn;delete f.withdrawReason;delete f.approvedWhileWithdrawing;
    f.contacts.push(to);f.round=f.contacts.length;f.stage='offer';
  }else if(next==='change'){
    f.approvals=[];f.stage='approval';
  }else if(next.startsWith('agree:')){
    f.approvals[i]=f.round;
  }else if(next.startsWith('decline:')){
    f.declined=true;f.stage='stopped';
  }else if(next.startsWith('submit:')){
    f.submitted=f.round;f.stage='change';
  }else if(next==='withdraw'){
    f.withdrawRequested=f.round;f.withdrawReason='stop';f.stage='withdraw';
  }else if(next.startsWith('approvalLate:')){
    f.approvedWhileWithdrawing=true;
  }else if(next.startsWith('withdrawn:')||next.startsWith('revoked:')){
    const retry=next.startsWith('withdrawn:')&&f.withdrawReason==='candidate';
    f.withdrawn=true;delete f.submitted;delete f.withdrawRequested;f.approvals=[];
    if(retry){f.exhausted=f.contacts.length>=fillPool.length;f.stage=f.exhausted?'stopped':'retry'}
    else{f.revoked=f.round;f.stage='stopped'}
  }else if(next.startsWith('roster:')){
    if(!fillAgreed(f)||f.submitted!==f.round)return;
    delete f.withdrawRequested;f.stage='roster';
  }else if(next==='retry'){
    if(stage==='change'){
      f.withdrawRequested=f.round;f.withdrawReason='candidate';f.stage='withdraw';
    }else{
      f.withdrawn=false;f.approvals=[];delete f.submitted;
      f.exhausted=f.contacts.length>=fillPool.length;f.stage=f.exhausted?'stopped':'retry';
    }
  }else if(next==='arrived'){
    f.arrivedAt=now;f.dueAt=now+60000;f.stage='arrived';
  }else if(next==='overdue'){
    if(f.paid||f.overdue)return;
    f.dueAt=now;fillTick(s,now)
  }else if(next==='pay'){
    if(f.paid||!f.dueAt||now<f.arrivedAt)return;
    f.paid=true;f.paidAt=now;
    f.stage=stage==='refundonly'?'complete':stage==='filed'?'filed':'paid';
  }else if(next==='receive')f.stage=f.paid?'complete':'refundonly';
  else f.stage=next;
  s.note='';s.answer='';render();
}
