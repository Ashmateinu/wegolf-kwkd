// R05: dialogue-first compatibility research. No new homepage panel or required questionnaire.
(function(){
 const P=globalThis.WeGoCompatR05,baseStart=startPrompt,baseReturn=returnToStep,baseCommand=command,baseOpen=openSheet;
 const replies={
  baseline:'先看一对虚构球友：两人都希望休闲打球、击球时保持安静，也都同意给建议前先询问。失误后的回应方式还不完全一致，先确认是否愿意给彼此留一点空间。',
  aligned:'这对球友都愿意在对方失误时留点空间，相处预期更一致了。仍要核对真实时间、场地、费用和名单，才能进一步约球。',
  denied:'暂时不能判断合拍度。对方还没有授权这次画像研究，我不会读取或推断他的回答；可以先讨论公开的约球条件。',
  conflict:'这对球友有一条明确且无法协调的底线冲突，本次不推荐。就算其他方面很合拍，也不应该为了凑人数而放宽底线。',
  missing:'我还不清楚其中一位球友这次想轻松打、认真练，还是进行比杆。这个核心条件没确认，暂时不做排序。可以问他：这场球最重要的目的是什么？',
  pending:'目前场地还没有落实。无论两个人有多合拍，都只能继续核查条件，不能确认成局或出发。',
  priority:'双方分别确认同一个具体、可共同实现的心愿，也同意互相说明它。这个心愿可独立列为介绍理由，但不会改动相容分，更不能越过硬条件。',
  group:'四位虚构球友的六对关系都经过本次样本核对，目前没有发现硬冲突。可以作为研究候选；这不是实际场地确认、邀请或成局。',
  'group-conflict':'虽然其他五对看起来合拍，仍有一对明确底线无法协调，所以排除这整个四人组合。不能用全组平均分盖过那一对冲突。',
  'group-pending':'六对关系中有一对尚未授权，整组暂时不做相容排序。继续等待确认，而不是代替其中任何一位作答。'
 };
 const label={baseline:'双人样本',aligned:'确认共同回应偏好',denied:'未授权',conflict:'底线冲突',missing:'缺失核心条件',pending:'场地待核实',priority:'共同心愿',group:'四人样本','group-conflict':'四人中一对冲突','group-pending':'四人中一对未授权'};
 const cases={'试算双人相容性':'baseline','相容性试算':'baseline','双人相容性试算':'baseline','四人相容性试算':'group','试算四人相容性':'group','双方愿意留点空间':'aligned','如果对方没有授权':'denied','如果底线有冲突':'conflict','如果球局目的未知':'missing','如果场地没有确认':'pending','双方有共同心愿':'priority','四人局有一对冲突':'group-conflict','四人局有一对未授权':'group-pending'};
 function speak(name,raw){
  // Real user sessions are never used as source of this synthetic scoring.
  if(!s||page!=='chat'||!s.r05Compat){fresh({},'ask','');s.r05Compat={}}
  const r=P.scenario(name);
  s.r05Compat={case:name,status:r.status,simulation:true};
  remember(raw||label[name]);
  return say('（相容性研究 · 合成场景）'+replies[name])
 }
 function trace(){
  if(!s?.r05Compat?.case)return;
  const r=P.scenario(s.r05Compat.case),n=s.r05Compat.case;
  let body='<small>内部实验。22项权重与488条系数来自团队v1.0试算表。不是个人分数、实际再约概率或交易凭据。</small>';
  const row=(a,b)=>'<div class="bullet"><div><b>'+esc(a)+'</b><small>'+esc(b)+'</small></div></div>';
  body+=row('证据场景',label[n]);body+=row('状态',r.status);
  if(r.score!==null&&Number.isFinite(r.score)){body+=row('内部双人相容分',r.score.toFixed(1)+' / 100 · 资料覆盖 '+Math.round(r.coverage*100)+'%');body+=row('独立共同心愿优先',r.priority?'模拟双方已确认':'未启用')}
  if(Number.isFinite(r.mean))body+=row('六对关系研究结果','最低 '+r.minimum+' · 平均 '+r.mean+' · 六对均比较');
  if(r.pairsChecked)body+=row('需核对的关系数',String(r.pairsChecked));
  if(r.reason)body+=row('不进入排序原因',r.reason);
  return sheet('相容性研究 · 证据',body+actions(btn('返回对话','close')),'r05Evidence')
 }
 startPrompt=function(raw,template=false){
  const key=String(raw||'').trim().replace(/[？?。！!]+$/,'');
  if(!template&&key==='我和谁打球更合拍'){
   if(!s||page!=='chat'||!s.r05Compat){fresh({},'ask','');s.r05Compat={}}
   s.r05Compat={case:null,status:'not_authorized',simulation:true};remember(raw);
   return say('目前没有双方明确授权且可核实的球友画像，不能替你判断具体和谁最合拍。先告诉我这次想怎么打，或者看看一对虚构球友的相容性研究演示。');
  }
  if(!template&&Object.hasOwn(cases,key)){
   // Explicit research route only. Never overwrite a confirmed existing round.
   if(s&&page==='chat'&&['paid','ready','arrival','played','refund'].includes(s.step)&&!['相容性试算','试算双人相容性','双人相容性试算','试算四人相容性','四人相容性试算'].includes(key))return baseStart(raw,template);
   return speak(cases[key],raw)
  }
  if(s?.r05Compat&&page==='chat'&&!template){
   delete s.r05Compat;
   return baseStart(raw,template)
  }
  return baseStart(raw,template)
 };
 returnToStep=function(){
  if(page==='chat'&&s?.r05Compat){
   const n=s.r05Compat.case;
   if(!n)return actions(main('看看虚构球友试算','r05Case:baseline'),btn('回到首页','home'));
   return '<p class="askBack">想看看遇到不同情况时，我会怎么处理吗？</p>'+
      actions(btn('如果底线有冲突','r05Case:conflict'),btn('试算四人相容性','r05Case:group'))+
      actions(btn('如果对方没有授权','r05Case:denied'),btn('资料不足怎么办','r05Case:missing'))+
      (n==='group'?actions(btn('四人中一对有冲突','r05Case:group-conflict')):'')+
      link('内部研究证据','r05Evidence');
  }
  return baseReturn()
 };
 openSheet=function(name){
  if(name==='r05Evidence')return trace();
  const out=baseOpen(name);
  if(['showcase','r04Gap'].includes(name)&&typeof layer?.querySelector==='function'){
   const b=layer.querySelector('.sheetBody');if(b?.insertAdjacentHTML)b.insertAdjacentHTML('beforeend',line('双人与四人相容性研究','r05Chat','自然对话 · 合成样本 · 不启用真实排序'));
  }return out
 };
 command=function(a){
  if(a==='r05Chat'){closeSheet();fresh({},'ask','');s.r05Compat={};return speak('baseline','试算双人相容性')}
  if(a==='r05Evidence'&&s?.r05Compat)return trace();
  if(a.startsWith('r05Case:')&&s?.r05Compat&&page==='chat'){
   const name=a.split(':')[1];if(Object.hasOwn(replies,name))return speak(name,label[name])
  }
  return baseCommand(a)
 };
})();
