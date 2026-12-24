// R04: no redesign. Keep the old consumer flow; add a local/simulated evidence panel.
(function(){
 const baseOpen=openSheet,baseCommand=command,baseReturn=returnToStep;
 const r=()=>S.gapR04||(S.gapR04={actor:'u1',task:null,contribution:null,remote:false,actors:{},offline:'intro'});
 if(S.gapR04)S.gapR04.busy=false;
 const demoDate='2027-01-06',local=()=>location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
 const id=()=> 'r04-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
 const call=async(path,a,data)=>{
  if(!local())throw Error('当前是离线原型。启动本地接口后才能测试持久化与占位。');
  const resp=await fetch('/demo/r04/'+path,{method:'POST',headers:{'content-type':'application/json','x-demo-actor':a},body:JSON.stringify(data)});
  const out=await resp.json();if(!resp.ok||out.simulation!==true)throw Error(out.error||'本地服务不可用');return out.result
 };
 const states={waiting:'等待核查',candidate:'待核候选',no_match:'本批没有符合条件的候选',held:'合成占位成功（非成局）',cancelled:'已撤回',expired:'委托到期'};
 const box=(head,sub)=>'<div class="bullet"><div><b>'+esc(head)+'</b><small>'+esc(sub)+'</small></div></div>';
 function renderGap(){
  const d=r(),t=d.task,c=d.contribution;
  let h='<small>内部研发实验 · 合成球友与供给。与正式约球会话、模拟付款和真实服务相互隔离。</small>';
  h+=box('供给与任务','固定实验：'+demoDate+' 19:00−21:00，南山模拟器，独占湾位，样本 ¥120/人。');
  if(!local()){
   h+='<p>离线交互示范 · 下面的状态是前端合成演示，不是数据库回执。工程联调需启动本地服务。</p>';
   const states={intro:'还未开始',candidate:'符合样本条件，场地待核',low:'样本超预算，暂无候选',held:'演示占位，仍非成局',conflict:'第二人或湾位冲突，拒绝重复占用',released:'演示释放占位',contributed:'自愿问题类型待审核，未发布'};
   h+=box(states[d.offline||'intro'],'合成演示 · 不产生真实任务或交易');
   h+=actions(main('模拟符合预算的需求','r04Offline:candidate'),btn('模拟 ¥100 预算','r04Offline:low'));
   if(d.offline==='candidate')h+=actions(main('模拟确认占位','r04Offline:held'));
   if(d.offline==='held')h+=actions(main('模拟另一局争用湾位','r04Offline:conflict'));
   if(['held','conflict'].includes(d.offline))h+=actions(btn('模拟撤回并释放','r04Offline:released'));
   h+=actions(btn('自愿提交问题类型（模拟）','r04Offline:contributed'));
  }
  else h+=box('本地接口模式','实际连接状态：'+(d.remote?'最近请求成功':'尚未核对')+' · 演示身份 '+d.actor+'，不是真实账号');
  if(d.error)h+=box('需要处理',d.error);
  if(d.busy)h+=box('正在核查','请等本次本地请求返回。');
  if(t) {
   h+=box(states[t.state]||t.state,'任务 '+t.id+' · v'+t.revision);
   if(t.slot)h+=box('合成资源 '+t.slot.resource_id,'¥'+t.slot.price_cents/100+' / 人 · '+(t.receipt?'占位回执 '+t.receipt:'无占位回执'));
   h+='<p>即使本地占位成功，仍未核实场馆、其他三位球友、支付及正式成局条件，不能出发。</p>';
   if(t.events?.length)h+='<small>本地证据：'+esc(t.events.map(e=>e.kind).join(' → '))+'</small>';
  }
  if(local()&&!d.busy){
   h+=actions(main('确认样本委托 · ¥200 上限','r04Grant'),btn('用 ¥100 上限测试','r04Low'));
   if(t&&d.taskActor===d.actor)h+=actions(main('检查任务回执','r04Read'),btn('主动撤回','r04Cancel'))+(t.state==='candidate'?actions(main('确认本地占位（5分钟）','r04Hold')):'');
   h+=actions(btn('切换演示球友 '+(d.actor==='u1'?'u2':'u1'),'r04Actor'));
  }
  h+=box('共创实验 · 社群形态未定','先测试一个真实机制，不做聊天广场：球友可自愿提交一个经过选择的问题类型，原始聊天、个人资料和球友关系不上传。');
  if(c)h+=box({pending:'已提交，待审核',approved:'本地示例已审核',reused:'本地示例已复用',withdrawn:'已撤回'}[c.state]||c.state,'模拟贡献记录 · '+c.topic+' · 合格复用计数 '+c.credit+'（非积分权益）');
  if(local()&&!d.busy)h+=actions(main('同意提交 Q001 问题类型（合成）','r04Contribution'),btn('查看处理结果','r04ContributionRead'))+(c?actions(btn('撤回贡献','r04Withdraw')):'');
  if(local()&&!d.busy&&c&&['pending','approved'].includes(c.state))h+='<small>以下仅供研发切换到假设审核者身份，不是真实专业审核。</small>'+actions(btn(c.state==='pending'?'模拟审核者批准':'模拟审核者记录复用',c.state==='pending'?'r04Review':'r04Reuse'));

  h+='<p>真实贡献还需要去标识、专业审核、权限与发布确认；此实验不发帖、不发积分、不建群。线下活动后再约仍走原有双方确认路径。</p>';
  h+=actions(btn('查看全生态证据边界','r04Evidence'),btn('返回','close'));
  return sheet('WeGo · 研发实验 R04',h,'r04Gap')
 }
 function evidence(){const d=r();return sheet('研发证据 · R04',
  box('品牌 / Intelligent UI','沿用原样式，不加入论坛或新的五业首页。')+
  box('Knowledge Engine / GEO','Q001 独立回答 + 自愿问题类型贡献，禁止原始私人聊天入公域。审核后的正式网页与外部引用仍未验证。')+
  box('Agent Engine / 供给','本地服务任务持久化、版本/撤回、定时检查、独占湾位与用户时间区间门禁；真实队列与真实场馆未接。')+
  box('匹配 / 积分 / 关系','保留原匹配、付款和 Passport 门槛；合成占位不算成局。贡献复用计数非积分。社群形式未定。')+
  box('Commons / 五大业务','Club 纵切；Human / Agent / Knowledge / Resource 契约可复用，其他四业仍无真实供给或交付。')+
  box('Company OS','当前任务 '+(d.task?.id||'未创建')+'；模型现金费用 0（此实验不调用模型）。工程验证随源码。')+
  '<small>真实支付、身份、真实履约、生产并发、跨平台Agent及GEO引荐均不是已验证结果。</small>'+actions(btn('返回实验','r04Gap')),'r04Evidence')}
 async function perform(key){
  const d=r();if(d.busy)return; d.busy=true;d.error='';renderGap();
  try {
   if(key==='r04Grant'||key==='r04Low'){
    const sample=await call('seed','demo-host',{});delete sample.simulation; sample.maxCents=key==='r04Low'?10000:20000;
    d.task=await call('task',d.actor,{action:'grant',id:id(),revision:1,criteria:sample,confirm:true});d.taskActor=d.actor;
    await call('step','demo-host',{});d.task=await call('task',d.actor,{action:'read',id:d.task.id})
   } else if(['r04Read','r04Hold','r04Cancel'].includes(key)){
    if(!d.task||d.taskActor!==d.actor)throw Error('当前身份没有这个任务');
    const action={r04Read:'read',r04Hold:'hold',r04Cancel:'cancel'}[key];
    if(action==='read')await call('step','demo-host',{});
    d.task=await call('task',d.actor,{action,id:d.task.id,revision:d.task.revision,confirm:action==='hold'});
   } else if(key==='r04Contribution'){
    d.contribution=await call('task',d.actor,{action:'contribute',id:id(),topic:'Q001',consent:true}); d.contributionActor=d.actor;
   } else if(key==='r04Review'||key==='r04Reuse'){
    if(!d.contribution)throw Error('没有待审核贡献');
    d.contribution=await call('task','demo-host',{action:key==='r04Review'?'review':'reuse',id:d.contribution.id});
   } else {
    if(!d.contribution||d.contributionActor!==d.actor)throw Error('当前身份没有该贡献');
    d.contribution=await call('task',d.actor,{action:key==='r04Withdraw'?'withdraw':'contributionRead',id:d.contribution.id});
   }
   d.remote=true;
  } catch(e){d.error=/exclusion constraint/i.test(e.message)?'该时间已被同一球友或独占湾位占用；未生成新回执。':String(e.message).slice(0,220)}finally{d.busy=false;save();if(modal==='r04Gap')renderGap()}
 }
 openSheet=function(a){
  if(a==='r04Gap')return renderGap();if(a==='r04Evidence')return evidence();
  const out=baseOpen(a);
  if(['showcase','profile','strategy'].includes(a)&&typeof layer?.querySelector==='function'){
    const body=layer.querySelector('.sheetBody');if(body?.insertAdjacentHTML)body.insertAdjacentHTML('beforeend',line('研发实验 R04','r04Gap','供给、委托、知识共创 · 独立测试'));
  }return out;
 };
 returnToStep=function(){const html=baseReturn();return s?.r03Knowledge?html+actions(btn('自愿反馈这个问题（研发试用）','r04Gap')):html};
 command=function(a){
  if(a==='r04Gap')return renderGap();
  if(a==='r04Evidence')return evidence();
  if(modal==='r04Gap'&&a.startsWith('r04Offline:')&&!local()){
   const d=r(),next=a.split(':')[1];const legal=['candidate','low','contributed'].includes(next)||next==='held'&&d.offline==='candidate'||next==='conflict'&&d.offline==='held'||next==='released'&&['held','conflict'].includes(d.offline);
   if(legal){d.offline=next;save()}return renderGap()
  }
  if(modal==='r04Gap'&&a==='r04Actor'){const d=r();if(d.busy)return;d.actors=d.actors||{};d.actors[d.actor]={task:d.task,taskActor:d.taskActor,contribution:d.contribution,contributionActor:d.contributionActor};d.actor=d.actor==='u1'?'u2':'u1';Object.assign(d,{task:null,taskActor:null,contribution:null,contributionActor:null},d.actors[d.actor]||{});d.error='';save();return renderGap()}
  if(modal==='r04Gap'&&['r04Grant','r04Low','r04Read','r04Hold','r04Cancel','r04Contribution','r04ContributionRead','r04Withdraw','r04Review','r04Reuse'].includes(a))return perform(a);
  const out=baseCommand(a);
  if(a==='strategy'&&typeof layer?.querySelector==='function'){
    const body=layer.querySelector('.sheetBody');if(body?.insertAdjacentHTML)body.insertAdjacentHTML('beforeend',line('验证连续委托与资源占位','r04Gap','独立合成实验 · 不影响正式球局'))
  }
  return out
 };
})();
