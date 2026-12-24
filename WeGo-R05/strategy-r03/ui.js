// WeGo R03: preserve the original brand/interaction. Add one local, explicitly scoped longitudinal task and Q001.
(function(){
 const P=globalThis.WeGoStrategyR03, baseCommand=command,baseOpen=openSheet,baseStart=startPrompt,baseReturn=returnToStep;
 const title={waiting:'等待核查',no_match:'暂无符合条件的合成候选',candidate:'有一份待核实的合成候选',cancelled:'已撤回委托',stale:'原需求已变化，委托失效',expired:'授权已到期'};
 const task=()=>S.strategyDelegation||null;
 const source=t=>S.sessions.find(x=>x.id===t?.source.id);
 function renderTask(){
  const t=task(),now=Date.now(),state=P.status(t,source(t),now);
  if(!t||['cancelled','expired','stale'].includes(state)){
   const possible=page==='chat'&&s&&!s.paid&&!s.f&&['ask','review','rec','empty'].includes(s.step);
   const p=possible?P.snapshot(s.p):null;
   const intro='<p class="spoken">想打球，但暂时没有合适的同组？可以先留一份条件明确、可撤回的委托。</p><small>本版本只在本机演示检查，不会后台监听、联系球友或付款。</small>';
   if(p&&P.valid(p))return sheet('我的约球委托',intro+(t?'<p>'+esc(title[state]||'')+'</p>':'')+'<div class="bullet"><div><b>你本次确认的条件</b><small>'+esc(describeConfirmed6(p))+'</small></div></div><p>24小时内只允许手动检查一个虚构供给。你可以随时撤回。</p>'+actions(main('确认并开启本机演示','strategyGrant'),btn('先不启用','close')),'strategy');
   return sheet('我的约球委托',intro+(t?'<p>'+esc(title[state]||'')+'</p>':'')+'<p>先在对话里明确区域、日期、时间、场地类型和每人具体预算上限。</p>'+actions(main('返回约球对话','close'),btn('从首页开始','home')),'strategy');
  }
  const c=t.criteria;
  let body='<div class="bullet"><div><b>'+esc(title[state]||'待核查')+'</b><small>本机演示 · 当前会话版本 '+t.source.rev+' · 24小时内有效</small></div></div><p>'+esc(describeConfirmed6(c))+'</p><small>不自动联系、报名、确认场地、发消息或付款。原球局及账本保持不变。</small>';
  if(state==='candidate'&&t.candidate){
   body+='<div class="bullet"><div><b>南山 · 模拟器样本（虚构）</b><small>周三 19:00 · 合成报价 ¥120/人 · 场馆与球友均待核</small></div></div><p>样本条件符合你的授权，但没有真实名单与供给回执，不能成局或出发。</p>';
  }
  if(state==='no_match')body+='<p>这份固定样本不符合你的条件。我没有放宽预算、时间或其他条件。</p>';
  body+=actions(main(state==='waiting'?'检查固定合成样本':'再次查看同一回执','strategyCheck'),btn('撤回委托','strategyCancel'));
  return sheet('我的约球委托',body,'strategy');
 }
 openSheet=function(a){
  if(a==='strategy')return renderTask();
  if(a==='strategyTrace'){const t=task(),state=P.status(t,source(t),Date.now());return sheet('战略机制 · 本地证据','<small>内部研发验证，不是消费者产品入口。只展示当前独立试验的真实本机状态。</small><div class="bullet"><div><b>1 品牌 · 对的人</b><small>不放宽硬条件、不强制答题、不误称成局。</small></div></div><div class="bullet"><div><b>2 双引擎</b><small>知识：Q001本地知识问答测试；Agent：受限委托/单次合成核查。</small></div></div><div class="bullet"><div><b>3 共创 · 匹配 · 积分</b><small>当前只核约球边界；真实共创与积分本轮未实施。</small></div></div><div class="bullet"><div><b>4 Commons</b><small>Agent任务ID：'+esc(t?.id||'尚未创建')+'；当前状态：'+esc(title[state]||'无任务')+'；合成资源、非真实供给。</small></div></div><div class="bullet"><div><b>5 业务</b><small>Club本机示范；Academy/Tour/Made/Play共享契约仍待实施，未伪造交易。</small></div></div><p>真实履约、外部Agent回执和平台营销数据：未接入。</p>'+actions(btn('返回','close')),'strategyTrace')};
  const result=baseOpen(a);
  if((a==='profile'||a==='extras'||a==='showcase')&&typeof layer?.querySelector==='function'){
   const body=layer.querySelector('.sheetBody');if(body?.insertAdjacentHTML)body.insertAdjacentHTML('beforeend',a==='showcase'?line('12345战略机制 · 本地证据','strategyTrace','已实现与待验证边界'):line('我的约球委托','strategy','待核查 · 可撤回 · 仅本机演示'));
  }return result;
 };
 startPrompt=function(raw,template=false){
  if(!template&&typeof raw==='string'&&P.knowledge(raw)){
   const isNew=page!=='chat'||!s;
   if(isNew){fresh({},'ask',raw);s.r03Knowledge=true}
   remember(raw);return say('一个人也可以打球。先明确你想轻松打还是认真练，再找有明确局型、时间和费用的局，提前沟通是否愿意接受指导。第一次同组，建议先核场地与退出规则。如果你想让我帮你找一场，可以另开约球委托。');
  }
  if(s?.r03Knowledge)delete s.r03Knowledge;
  return baseStart(raw,template);
 };
 returnToStep=function(){if(s?.r03Knowledge)return actions(main('我想找一场球','strategyNew'),btn('先看看知识回答','close'));return baseReturn()};
 command=function(a){
  if(a==='strategy')return renderTask();
  if(a==='strategyTrace')return openSheet(a);
  if(a==='strategyNew'){fresh({},'ask','');return route('想什么时候、在哪里打，先告诉我你最在意的条件。')}
  if(a==='strategyGrant'){
   if(modal!=='strategy'||page!=='chat'||!s||s.paid||s.f||!['ask','review','rec','empty'].includes(s.step)||!P.valid(s.p))return renderTask();
   const old=task();if(['waiting','candidate','no_match'].includes(P.status(old,source(old),Date.now())))return renderTask();
   S.strategyDelegation=P.create({id:s.id,rev:s.rev},s.p,Date.now(),'local-'+s.id+'-'+s.rev+'-'+Date.now());save();return renderTask();
  }
  if(a==='strategyCheck'){if(modal!=='strategy'||!task())return;S.strategyDelegation=P.check(task(),source(task()),Date.now());save();return renderTask()}
  if(a==='strategyCancel'){if(modal!=='strategy'||!task())return;S.strategyDelegation=P.cancel(task(),Date.now());save();return renderTask()}
  return baseCommand(a);
 };
})();
