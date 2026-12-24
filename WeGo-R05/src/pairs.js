// 同场记录逐人核实。正在留意的球友、待核实的球友和上次搭档可以是三个人。
const pairIds=()=>[...new Set(roster())].filter(id=>Number.isInteger(id)&&id!==0);
const pairKnown=id=>pairIds().includes(id)&&!!s.pairs?.[id]?.together;
const pairEligible=()=>!!s.parent&&pairKnown(s.partner)&&S.sessions.some(x=>
 x.id===s.parent&&x.arrived&&x.pairs?.[s.partner]?.together&&x.pairs[s.partner].again==='opened');
const pairChild=id=>S.sessions.find(x=>x.parent===s.id&&x.partner===id);
function companion(){
 if(s.pairPick!=null&&pairKnown(s.pairPick))return displayName(s.pairPick);
 if(s.parent&&pairIds().includes(s.partner))return displayName(s.partner);
 return '同组球友'
}
const pairLink=()=>pairEligible()?line(s.memorial?'已记录「又见面了」':s.memoPending?'查看留念进度':'留下「又见面了」？','memory','与'+esc(displayName(s.partner))+'的共同经历 · 单独同意'):'';
const pairLive=['private','mutual','scheduled','found'];
const pairStages=['arrival','played','finished',...pairLive];
function pairTick(x,now=Date.now()){
 if(!x||!pairLive.includes(x.step)||!x.pairUntil||now<x.pairUntil)return false;
 const rec=x.pairs?.[x.pairPick];
 x.step='finished';x.answer='';x.last='';x.pairUntil=null;
 x.endNote='这次再约已到期，不再继续寻找。';
 if(rec){rec.again='expired';rec.note=x.endNote}
 return true
}
function pairSheet(key,notice=''){
 if(page!=='chat'||!s?.arrived||s.f||!pairStages.includes(s.step))return;
 if(key==='memory'){
  if(!pairEligible())return;
  const who=esc(displayName(s.partner));
  if(s.memorial)return sheet('已记录「又见面了」','<p>你和'+who+'都同意留念。护照只记录共同经历，不展示姓名。</p>'+actions(btn('知道了','close'))+link('撤回留念','pair:memoRemove'),'memoSaved');
  if(s.memoPending)return sheet('已记下你的留念意愿','<p>只有你和'+who+'都同意，护照才会新增「又见面了」。不会展示单方选择。</p>'+actions(main('先返回本局','close'),btn('模拟双方同意','pair:save'),btn('模拟未达成','pair:unsaved'))+link('撤回留念意愿','pair:memoCancel'),'memoPending');
  return sheet('要留下「又见面了」吗？','<p>你和'+who+'再次同场。双方都同意才写进护照，不展示姓名，也不替你们发起再约。</p>'+actions(main('同意留念','remember'),btn('先不记录','close')),'memoAsk')
 }
 if(key!=='together')return;
 const live=pairLive.includes(s.step),extras=live?pairLink()+(s.stamp?'':link('盖一枚活动章','stamp')):'';
 if(s.pairPending!=null&&pairIds().includes(s.pairPending)){
  return sheet('已记下你的确认','<p>你确认和'+esc(displayName(s.pairPending))+'一起打过。双方都确认后才记录同场。</p>'+actions(main('先返回本局','close'),btn('模拟双方确认','played'),btn('模拟未核实','pair:unverified'))+link('撤回这次确认','pair:undo')+extras,'pairPending')
 }
 const rows=pairIds().map(id=>{
  const p=s.pairs?.[id],active=live&&id===s.pairPick;
  const label=!p?.together?'确认一起打过':active?'正在再约 · 返回进度':p.again?'已核实同场 · 本次再约已结束':live?'已核实同场':'已核实同场 · 查看再约';
  return btn('<span class="pRow">'+avatar4(id,38)+'<span><b>'+esc(displayName(id))+'</b><small>'+label+'</small></span></span>'+ic('ChevronRight',16),'pair:with:'+id,'lineBtn')
 }).join('');
 const intro=live?'可以继续确认同场。这次再约结束后，再选其他球友。':'点一位球友，确认你们实际一起打过。可以逐位确认，不会自动发出邀请。';
 return sheet('今天和谁一起打过？','<p>'+(notice||intro)+'</p>'+rows+extras+actions(btn(s.played?'返回本局':'只见面，没一起打',s.played?'close':'met')),'pairPick')
}
function pairAction(a){
 if(page!=='chat'||!s?.arrived||s.f||!pairStages.includes(s.step))return;
 if(pairTick(s))return render();
 const f=s.step,chosen=s.pairPick,who=companion(),record=s.pairs?.[chosen];
 const move=(next, words='')=>{remember(words);s.draft='';return stage(next)};
 if(a.startsWith('pair:with:')){
  const id=Number(a.slice('pair:with:'.length));
  if(modal!=='pairPick'||!pairIds().includes(id))return;
  if(pairKnown(id)){
   if(id===chosen)return closeSheet(true);
   if(pairLive.includes(f))return sheet('已核实同场','<p>你和'+esc(displayName(id))+'都确认一起打过。和'+esc(who)+'的再约仍在进行。</p>'+actions(btn('返回同场记录','together')));
   s.pairPick=id;s.endNote=s.pairs[id].note||'';
   return move(s.pairs[id].again?'finished':'played')
  }
  s.pairPending=id;save();return pairSheet('together')
 }
 if(a==='played'||a==='pair:unverified'||a==='pair:undo'){
  const id=s.pairPending;
  if(modal!=='pairPending'||!pairIds().includes(id)||pairKnown(id))return;
  delete s.pairPending;
  if(a!=='played'){
   save();return pairSheet('together',a==='pair:undo'?'已撤回本次确认。你可以重新选择球友。':'这次未能核实，没有新增同场记录。你可以选择其他球友，或先关闭。')
  }
  s.pairs??={};s.pairs[id]={together:true};s.played=true;s.passportTogetherVerified=true;
  if(pairLive.includes(f)){
   save();return pairSheet('together','已核实与'+esc(displayName(id))+'的同场记录。和'+esc(who)+'的再约不变。')
  }
  s.pairPick=id;s.endNote='';
  return move('played','我和'+displayName(id)+'一起打过')
 }
 if(a==='met'&&f==='arrival'&&!s.played&&modal==='pairPick')return move('ended','只见面，没一起打');
 if(a==='pair:memoRemove'&&s.memorial&&pairEligible()&&modal==='memoSaved'){
  return sheet('撤回这次留念？','<p>护照不再显示「又见面了」。同场记录、活动章和再约进度都会保留。</p>'+actions(main('确认撤回','pair:memoConfirm'),btn('保留留念','close')),'memoRemove')
 }
 if(a==='pair:memoConfirm'&&s.memorial&&pairEligible()&&modal==='memoRemove'){
  s.memorial=false;s.memoPending=false;render();return toast('已撤回这次留念')
 }
 if(a==='remember'||['pair:save','pair:unsaved','pair:memoCancel'].includes(a)){
  if(!pairEligible()||s.memorial)return;
  if(a==='remember'){
   if(modal!=='memoAsk'||s.memoPending)return;
   s.memoPending=true;save();return pairSheet('memory')
  }
  if(!s.memoPending||modal!=='memoPending')return;
  s.memoPending=false;s.memorial=a==='pair:save';render();
  return toast(s.memorial?'共同经历已收入护照':a==='pair:memoCancel'?'已撤回留念意愿':'本次未记录共同经历')
 }
 // 同场和留念弹层打开时，不接受背景中的再约操作。
 if(!record||!pairKnown(chosen)||(modal&&!(a==='withdraw'&&layer.querySelector('[data-a="withdraw"]'))))return;
 if(a==='private'&&f==='played'&&!record.again){
  record.again='mine';s.pairUntil=Date.now()+14*86400000;return move('private','愿意和'+who+'再约')
 }
 if(a==='mutual'&&f==='private'&&record.again==='mine'){
  record.again='both';return move('mutual')
 }
 if(a==='scheduled'&&f==='mutual'&&record.again==='both'){
  record.again='allowed';return move('scheduled',s.p.kind==='range'?'帮我留意一次双人练习':'我愿意认识新球友，帮我留意一次')
 }
 if(a==='found'&&f==='scheduled'&&record.again==='allowed'){
  record.again='found';return move('found')
 }
 if(a==='nextRound'&&f==='found'&&record.again==='found'){
  const child=pairChild(chosen);
  record.again='opened';s.pairUntil=null;s.step='finished';
  s.endNote=record.note='新一局已另存。';s.answer='';s.last='';
  return child?openSession(child.id):startAgain(chosen)
 }
 if((a==='finished'&&['played','found'].includes(f))||(['expired','withdraw'].includes(a)&&pairLive.includes(f))){
  record.again=a==='finished'?'skipped':a;s.pairUntil=null;
  s.endNote=record.note=a==='expired'?'这次再约已到期。':a==='withdraw'?'已撤回，不再继续寻找。':'这次先到这里。';
  return move('finished',a==='expired'?'':a==='withdraw'?'撤回再约意向':'这次跳过')
 }
}
function afterPlay(){
 const name=esc(companion()),p=s.p,f=s.step,duo=p.kind==='range';
 const partner=pairKnown(s.pairPick);
 const others=pairIds().length>1?link(s.pairPending!=null?'继续确认同场':'确认其他球友的同场记录','together'):'';
 const records=link(s.pairPending!=null?'继续确认同场':s.memoPending?'同场与留念进度':'同场记录','together');
 if(!partner)return headline('暂时无法核实这位球友。','只保留你的到场记录。')+actions(btn('查看我的球局','games'));
 if(f==='played')return headline('下次，还想和'+name+'打吗？','已双方确认同场；再约也要双方愿意，才互相知道。')+stampBlock()+pairLink()+
  actions(main('愿意再约','private'),btn('这次跳过','finished'))+wrap(others,link('再约说明','privacy'));
 if(f==='private')return headline('这次选择只有你知道。','等对方也选「愿意」。两周内未互选就结束，不公开单方选择。')+
  actions(main('返回我的球局','games'),btn('模拟双方都愿意','mutual'))+wrap(link('撤回意向','withdraw'),link('模拟到期','expired'),records);
 if(f==='mutual')return '<div class="duo">'+face(0,56)+avatar4(s.pairPick,56)+'</div>'+headline('你和'+name+'都想再打一场。',duo?'要我帮你们留意一次双人练习吗？':'下次一起，再认识两位球友？')+
  panel('这次允许我做什么',row('时间','接下来两个'+p.day+' · '+p.time)+row('区域与预算',p.area+' · '+cost())+row('同组安排',duo?'你们两人':'再找两位球友')+'<small>双方同意后只提醒一次，不代报名或付款。</small>')+
  actions(main('帮我留意一次','scheduled'),btn('暂时不约','withdraw'))+records;
 if(f==='scheduled')return headline('已记下你的选择。',duo?'等'+name+'也同意后再找双人场次。双方都可以撤回。':'等'+name+'也同意认识新人再找。双方都可以撤回。')+
  actions(main('返回我的球局','games'),btn('模拟双方同意，找到下一局','found'))+wrap(link('停止寻找','withdraw'),link('模拟到期','expired'),records);
 if(f==='found')return headline('下'+p.day+'有一局，'+name+'也有空。','双方都同意留意一次。费用待核实，你们仍需各自确认报名和付款。')+
  panel(locationName(),row('集合时间','下'+p.day+' '+p.time)+row('玩法',duo?'双人练习':agenda())+row('预算',cost()))+
  actions(main('看看新一局','nextRound'),btn('这周不约','finished'))+wrap(link('撤回意向','withdraw'),records);
 const child=pairChild(s.pairPick);
 return headline(s.endNote||'这场球，圆满收杆。','与'+name+'的同场记录已保留。')+stampBlock()+pairLink()+
  (child?line('查看下一局','open:'+child.id,esc(scene(child.p))+' · '+esc(stateName(child))):'')+
  actions(main('查看高尔夫护照','passport'),btn('回到首页','home'))+others
}

// Magic18 offline sample. It records interest separately from consent to a booking.
const magicMine03=['fri','sat','sun'];
const magicOther03={match:['sat','sun'],busy:['wed']};
const magicSlots03={
 fri:{day:'周五',time:'19:30',period:'晚上',area:'南山'},
 sat:{day:'周六',time:'15:00',period:'下午',area:'南山'},
 sun:{day:'周日',time:'19:30',period:'晚上',area:'福田'},
 wed:{day:'周三',time:'19:30',period:'晚上',area:'南山'}
};
function magicShared03(m){
 return magicMine03.filter(k=>(magicOther03[m?.reply]||[]).includes(k));
}
function magicSlotFor03(p){
 return Object.keys(magicSlots03).find(k=>{
  const sample=magicSlots03[k];return p.day===sample.day&&p.time===sample.time&&p.area===sample.area;
 });
}
function magicGate03(p){
 if(!s?.magicMeet03)return null;
 const pick=magicSlotFor03(p);
 if(!magicShared03({reply:s.magicMeet03.reply}).includes(pick)||p.kind!=='sim'||p.people!==2||p.duration!==2||p.budget!=='常规'||p.again){
  return ['这项还不是双方都方便的安排。','示例双方同意模拟器两小时、常规预算和两人同行。修改不替对方确认；可撤销，或另开普通约球。']
 }
 return null
}
let magicOrigin03=null;
function magicDialog03(){
 const m=S.magic18Meet03,child=m?.child&&S.sessions.find(x=>x.id===m.child&&x.magicMeet03);
 const choice=(t,a)=>btn(t,a,'quickReply');
 const quick=(...items)=>'<div class="quickReplies" aria-label="接下来怎么做">'+items.join('')+'</div>';
 const demo='<details class="proofInline13"><summary>试试另一种结果</summary>'+quick(choice('模拟对方也想约','magic03:agree'),choice('模拟双方时间没对上','magic03:busy'))+'</details>';
 let v='';
 let me=m?.phase==='mine'||m?.phase==='both'?'想和这位球友打一场。':'';
 if(child)v=headline('还差两位球友。','双方愿意同组，场地还没确认。')+actions(main('查看这场球','magic03:resume'));
 else if(m?.phase==='mine')v=headline('先替你记下。','只有你们都想打，才会互相知道。')+quick(choice('先回去','magic03:back'),choice('撤回意愿','magic03:undo'))+demo;
 else if(m?.phase==='both'){
  const slots=magicShared03(m);
  v=slots.length?headline('你们都想打，有两个时间对得上。','先看一组候选，不占位。')+
   slots.map(k=>{const p=magicSlots03[k];return line(p.day+' · '+p.time,'magic03:slot:'+k,p.area+' · 模拟器两小时 · 常规预算')}).join('')+
   link('撤回意愿','magic03:undo'):
   headline('你们都想打，只是这周时间没对上。','先记着，不报名，也不改你们的条件。')+quick(choice('先回去','magic03:back'),choice('撤回意愿','magic03:undo'));
 }else v=headline('这位球友说，','')+
  '<div class="secret"><small>神奇 18 题 · 球友 02 的演示回答</small><strong>“我想慢慢打完，不赶下一站。失手了也能一起笑。”</strong></div>'+
  quick(choice('想和这位球友打','magic03:want'),choice('先看看别的球局','magic03:back'));
 return '<div class="chatHead"><div>'+ib('ChevronLeft','magic03:back','返回上一页')+
  '<div class="chatTitle">约球助理<em>演示</em></div><div class="right"></div></div></div>'+
  '<article class="conversation">'+(me?'<div class="transcript">'+past(['me',me])+'</div>':'')+
  '<div id="now">'+badge()+'<div class="reply" aria-live="polite">'+v+'</div></div></article>'
}
function magicAction03(a,k){
 if(a===undefined){
  if(modal||!(page==='home'||(page==='chat'&&s?.magicGuide03&&s.step==='ask'&&!s.thread.length)))return;
  magicOrigin03=page==='chat'?s.id:null;
  if(page==='chat')s.draft=textbuf;
  S.magic18Meet03??={phase:'question'};page='magic03';render();
  $('.chatHead [data-a="magic03:back"]')?.focus({preventScroll:true});return
 }
 if(page!=='magic03'||modal)return;
 const m=S.magic18Meet03;
 if(a==='back')return magicOrigin03?openSession(magicOrigin03):home();
 else if(a==='want'&&m?.phase==='question')m.phase='mine';
 else if(['agree','busy'].includes(a)&&m?.phase==='mine'){m.phase='both';m.reply=a==='agree'?'match':'busy'}
 else if(a==='undo'&&m&&!m.child)S.magic18Meet03={phase:'question'};
 else if(a==='resume'&&m?.child&&S.sessions.some(x=>x.id===m.child&&x.magicMeet03))return openSession(m.child);
 else if(a==='slot'&&m?.phase==='both'&&!m.child&&magicShared03(m).includes(k)){
  const p=magicSlots03[k];fresh({...p,kind:'sim',duration:2,budget:'常规',people:2},'ask');
  s.magicMeet03={reply:m.reply,partner:2};s.manualVenue=true;m.child=s.id;
  remember('神奇 18 题 · 和球友 02 一起看看'+p.day+' '+p.time);
  return route('两位都愿意同组。还差两位，场地也没有确认。')
 }
 else return;
 return render();
}
