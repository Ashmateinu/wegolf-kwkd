JSON.stringify([JSON.parse((function(){
  // 在单独加载的测试页执行，逐项重置测试会话；不直接改写订单或推进 UI 阶段。
  const result={width:innerWidth,cases:0,checks:0,failed:[]};
  const base='周三晚上七点半，南山模拟器，常规预算';
  const range='周三晚上七点半，龙岗练习场，我和朋友一起去，预算常规';
  const J=JSON.stringify;
  function check(ok,note){result.checks++;if(!ok)throw Error(note)}
  function run(name,body){
    result.cases++;
    try{command('doReset');body()}
    catch(e){result.failed.push([name,String(e.message||e),s?.step,s?.f?.stage||'',s?.p||{}])}
  }
  function find(k){return document.querySelector('[data-a="'+k+'"]')}
  function go(...keys){for(const k of keys){const b=find(k);if(!b||b.disabled)throw Error('无法点击 '+k);b.click()}}
  function review(text=base){startPrompt(text);check(s.step==='review','未先复述，实际 '+s.step)}
  function verify(expect='search'){command('verify');check(s.step===expect,'确认后应为 '+expect+'，实际 '+s.step)}
  function fill(){command('example:3');check(s.step==='fill','未进入补位');go('f-terms')}
  function confirmFill(round){
    const f=s.f,code='f-agree:'+round+':',submit='f-submit:'+round,receipt='f-roster:'+round;
    check(f.stage==='approval'&&!f.submitted&&!f.approvals.length,'未经原球友确认就提交');
    unchanged('f-roster');unchanged(receipt);unchanged(submit);unchanged(code+'1');unchanged('f-arrived');
    go(code+'0');check(!find(submit)&&!find(receipt)&&f.approvals.length===1,'一人表态提前放行');
    unchanged(code+'0');unchanged(submit);unchanged(receipt);
    go(code+'1');check(!!find(submit)&&!find(receipt)&&!f.submitted,'四人同意后未等订场人提交');
    unchanged(receipt);go(submit);check(f.submitted===round&&f.stage==='change'&&!f.paid,'提交未绑定人选或提前收款');
    unchanged('f-arrived');unchanged('f-pay');unchanged(submit);
  }
  function slot(){fill();go('f-offer','f-change');confirmFill(1);go('f-roster:1')}
  function arrived(){slot();go('f-arrived');check(!s.f.paid&&s.f.dueAt>s.f.arrivedAt,'实到后应有待付期限')}
  function unchanged(cmd){const old=J(s.f);command(cmd);check(J(s.f)===old,'越权或重复操作改变订单 '+cmd)}
  run('13 无关地点不覆盖已确认区',()=>{
    review();verify();const n=s.history.length;
    for(const t of ['朋友刚从上海回来','我们社区','科技园区','小区','我在香港出差回来']){
      startPrompt(t);check(s.p.area==='南山'&&s.history.length===n,'更改原条件 '+t);
    }
  });
  for(const [t,key,prev] of [['改到上海','area','南山'],['改到福田或宝安','area','南山'],['改周四或周五','day','周三'],['改到晚上八点或九点','time','19:30']]){
    run('13 未确认变更 '+t,()=>{
      review();verify();startPrompt(t);
      check(s.p[key]===prev,'未澄清就更改了值');
      startPrompt('撤销');check(s.p[key]===prev&&!s.conflict,'撤销后没有恢复原条件');
    })
  }
  run('13 先澄清再明确修改和撤销',()=>{
    review();verify();startPrompt('改到上海');startPrompt('改到福田');
    check(s.p.area==='福田'&&!s.conflict,'确认后地点未生效');
    startPrompt('撤销');check(s.p.area==='南山','地点未恢复')
  });
  run('14 询问退出不应发起退出',()=>{
    review();verify();const original=J(s.p);
    for(const t of ['如果有人退出怎么办','取消后怎么退款？','万一同伴来不了怎么办？']){
      startPrompt(t);
      check(!modal&&!find('stop')&&!find('lateExit'),'弹出取消确认 '+t);
      check(J(s.p)===original&&s.step!=='closed'&&s.step!=='refund'&&!s.paid,'提问改变委托 '+t);
      check(!!s.answer,'没有回答 '+t)
    }
  });
  run('14 真正要求退出只弹确认',()=>{
    review();startPrompt('取消这次找局');
    check(!!modal&&!!find('stop')&&s.step!=='closed','未要求本人确认或已擅自退出')
  });
  run('15 未说相邻可找龙岗',()=>{
    review(range);check(!s.p.adjacent,'默认要求相邻');verify()
  });
  run('15 明确相邻时拒绝分开打位',()=>{
    review(range+'，打位必须相邻');check(s.p.adjacent===true,'未解析相邻');verify('empty');
    check(/打位|相邻/.test(document.body.innerText),'没有说明打位冲突')
  });
  run('15 可以分开 + 撤销恢复相邻',()=>{
    review(range+'，打位要挨着');verify('empty');startPrompt('分开也行');
    check(s.p.adjacent===false&&s.step==='review','没有复述放宽后的要求');verify();
    startPrompt('撤销');check(s.p.adjacent===true,'没有恢复相邻限制')
  });
  run('16 重复修改与无效消息不进入历史',()=>{
    review();verify();const n=s.history.length;
    startPrompt('改到福田');check(s.p.area==='福田'&&s.history.length===n+1,'真实修改未入栈');
    startPrompt('改到福田');startPrompt('上次不错');
    check(s.history.length===n+1,'无变化仍然入栈');
    startPrompt('撤销');check(s.p.area==='南山'&&s.history.length===n,'一次撤销没有恢复')
  });
  run('3 授权范围与联系次数',()=>{
    fill();check(/最多[两2]位/.test(document.body.innerText)&&/每人问一次/.test(document.body.innerText)&&fillPool.every(name=>document.body.innerText.includes(name)),'条款未说明对象和上限');
    check(!s.f.contacts.length,'授权前已经联系');unchanged('f-another');go('f-offer');
    check(s.f.contacts.length===1&&s.f.authorizedAt!=null,'未按授权仅问一人');unchanged('f-offer');
    go('f-another');check(new Set(s.f.contacts).size===2&&s.f.contacts.length===2,'第二次重复联系');
    check(!find('f-another'),'仍可问第三人');unchanged('f-another')
  });
  run('3 两人先后退出后停止',()=>{
    fill();go('f-offer','f-change','f-retry');check(s.f.contacts.length===1,'候补退出后自动联系别人');
    go('f-another','f-change','f-retry');
    check(s.f.contacts.length===2&&s.f.stage==='stopped'&&!s.f.paid&&!s.f.dueAt,'授权耗尽未停止或产生费用');
    unchanged('f-another')
  });
  run('3 换人截止前后边界',()=>{
    fill();go('f-offer','f-change');const d=s.f.closeAt;
    check(Number.isFinite(d)&&!fillTick(s,d-1),'过早截止');check(fillTick(s,d)&&s.f.stage==='late','超时手动变更仍开放');
    unchanged('f-roster');unchanged('f-roster:1');unchanged('f-submit:1');unchanged('f-agree:1:0');unchanged('f-pay')
  });
  run('17 三缺一任一原球友拒绝就停',()=>{
    fill();go('f-offer','f-change','f-agree:1:0','f-decline:1');
    check(s.f.stage==='stopped'&&s.f.declined&&!s.f.submitted&&!s.f.dueAt&&s.f.contacts.length===1,'拒绝后仍继续');
    unchanged('f-agree:1:1');unchanged('f-submit:1');unchanged('f-roster:1');unchanged('f-another');unchanged('f-pay')
  });
  run('17 三缺一一人未回复至截止',()=>{
    fill();go('f-offer','f-change','f-agree:1:0');
    const f=s.f;check(fillTick(s,f.closeAt)&&f.stage==='late'&&!f.submitted&&!f.paid,'截止时少一人仍放行');
    unchanged('f-agree:1:1');unchanged('f-submit:1');unchanged('f-roster:1');unchanged('f-arrived')
  });
  run('17 三缺一等待球会超时',()=>{
    fill();go('f-offer','f-change');confirmFill(1);
    check(fillTick(s,s.f.closeAt)&&s.f.stage==='late'&&!s.f.dueAt,'未收到回执就继续');unchanged('f-roster:1');unchanged('f-pay')
  });
  run('17 三缺一补位撤回后第二人必须重认',()=>{
    fill();go('f-offer','f-change');confirmFill(1);go('f-retry');
    check(s.f.withdrawn&&!s.f.submitted&&s.f.contacts.length===1,'未撤回或擅自再找');
    go('f-another','f-change');unchanged('f-agree:1:0');unchanged('f-submit:1');unchanged('f-roster:1');
    confirmFill(2);unchanged('f-roster:1');go('f-roster:2');
    check(s.f.stage==='roster'&&s.f.contacts.length===2&&!s.f.dueAt,'换人回执与实到或邀请混淆')
  });
  run('11 名单确认不等于实到',()=>{
    slot();check(!s.f.dueAt&&!s.f.paid,'名单确认后提前开始计费');unchanged('f-pay');
    go('f-missed');check(s.f.stage==='missed'&&!s.f.dueAt&&!s.f.paid,'缺席仍计费');unchanged('f-pay')
  });
  run('11 超时标记与防重收',()=>{
    arrived();const d=s.f.dueAt;
    check(!fillTick(s,d-1)&&!s.f.overdue,'提前逾期');check(fillTick(s,d)&&s.f.overdue&&!s.f.paid,'到期未标记或自动扣款');
    check(!fillTick(s,d+1),'重复触发到期');go('f-pay');check(s.f.paid&&s.f.stage==='paid','补付失败');unchanged('f-pay');
    go('f-filed','f-receive');check(s.f.stage==='complete','付款后场费退款未独立完成');unchanged('f-pay')
  });
  run('11 先退场费离开后仍可补付',()=>{
    arrived();const id=s.id;go('f-filed','f-receive','f-pause','games','open:'+id);
    check(s.f.stage==='refundonly'&&!s.f.paid,'退场费冲掉了待付组局费');go('f-overdue');
    check(s.f.overdue&&!s.f.paid&&/逾期/.test(document.body.innerText),'未看到逾期状态');go('f-pay');
    check(s.f.paid&&s.f.stage==='complete'&&!!s.f.paidAt,'补付没有完成');unchanged('f-pay')
  });
  command('doReset');
  return J(result)
})()
),JSON.parse((function(){
const out={width:innerWidth,cases:0,checks:0,failed:[]};
function check(ok,n){out.checks++;if(!ok)throw Error(n)}
function run(n,f){out.cases++;try{command('doReset');f()}catch(e){out.failed.push([n,e.message,s?.step,modal,String(s?.slots?.map(r=>r.id))])}}
function find(k){const nodes=[...document.querySelectorAll('[data-a="'+k+'"]')].filter(b=>!b.disabled&&b.getBoundingClientRect().width);return nodes.at(-1)}
function go(...ks){for (const k of ks){const b=find(k);if(!b)throw Error('未找到按钮 '+k);b.click()}}
const step=t=>check(s.step===t,'未进入 '+t);
const ids=t=>check(roster().join(',')===t,'名单错误，期望'+t)
function guard(){
 step('approval');check(!canGo(s)&&s.requestRev==null&&s.departure==null&&s.venue==null,'新回执/出发过早');check(!find('submit4'),'提前显示提交按钮');
 command('submit4');command('arrival');command('receipt4');check(!canGo(s)&&s.step==='approval'&&s.requestRev==null,'提前提交或通过');
}
function changed(){command('jump:change');step('change');ids('1,2');check(!canGo(s)&&s.invalidated===s.rev-1&&s.departure==null&&s.venue==null,'通知未作废')}
function accept(){const rev=s.rev;go('replace');step('replace');go('acceptChange');step('approval');check(s.rev===rev,'提案版本意外变化');check(s.slots.filter(a=>a.agreed===s.rev).map(a=>a.id).join(',')==='0','代他人同意');check(s.slots.filter(a=>a.paid).length===3,'原款遗失或替补自动付款');guard()}
function approve(){
 const rest=s.slots.slice(1),sub=rest.at(-1);for(const r of rest){check(r.agreed!==s.rev,'先前已同意');go('agree4:'+r.id+':ok');check(r.agreed===s.rev,'未同意');guard()}
 check(!sub.paid&&rest.slice(0,-1).every(r=>r.paid),'新旧付款混淆');go('agree4:'+sub.id+':pay');check(okSeats(s)&&!!find('submit4')&&!canGo(s)&&s.requestRev==null,'未等提交');go('submit4');step('waiting');check(s.requestRev===s.rev&&s.departure==null&&!canGo(s),'等回执时可出发');command('arrival');step('waiting');go('receipt4');step('ready');check(canGo(s)&&s.departure===s.rev,'未收到有效通知')
}
run('退出后3个独立入口+同意流程',()=>{go('showcase','jump:change');step('change');check(find('replace').innerText.includes('继续找人')&&find('reschedule').innerText.includes('改期')&&find('cancel').innerText.includes('退出并退款'),'缺项');accept();ids('1,2,4');approve();ids('1,2,4')});
run('退出退款',()=>{changed();go('cancel');step('change');go('stop');step('refund');check(!s.refunded&&!canGo(s),'假到账');go('refunded');check(s.refunded,'未到账')});
run('改期新版本',()=>{changed();const id=s.id;go('reschedule','move:周三','acceptChange');guard();check(s.p.again&&s.id===id&&s.slots.filter(r=>r.paid).length===3,'改期丢单');approve();ids('1,2,4')});
run('剩余人拒绝',()=>{changed();accept();go('agree4:1:ok','peerNo');step('refund');check(!canGo(s)&&!s.requestRev&&!s.refunded,'拒绝后继续')});
run('剩余人超时',()=>{changed();accept();go('agree4:1:ok','cutoff4');step('refund');check(!canGo(s)&&!s.requestRev,'超时放行')});
run('替补未付款',()=>{changed();accept();go('agree4:1:ok','agree4:2:ok','agree4:4:ok');guard();go('cutoff4');step('refund');check(!canGo(s)&&!s.requestRev,'未付放行')});
run('第二组连续补位',()=>{command('jump:rec');go('switch');s.nextAt=Date.now();tickAll4();step('rec');ids('9,10,11');go('order','pay','paid','complete4','receipt4');step('ready');go('drop','out:10');step('change');ids('9,11');accept();ids('9,11,4');approve();go('drop','out:11');step('change');ids('9,4');accept();ids('9,4,12');approve();check(s.exits.join(',')==='10,11'&&s.rev===3,'退出或版本错误')});
run('未获同意时反复提交',()=>{changed();accept();command('agree4:4:pay');command('acceptChange');guard();check(!seatById(4).paid&&s.slots.length===4,'越权提交');approve()});
run('对话询问撤销',()=>{changed();startPrompt('如果有人退出怎么办？');check(!modal&&!canGo(s),'误退出');step('change')});
run('说改期',()=>{changed();startPrompt('我想改期');check(find('move:周三'),'没有弹日期')});
run('说退出并退款',()=>{changed();startPrompt('退出并退款');check(find('stop'),'未弹退出确认');step('change');go('stop');step('refund')});
run('说继续找人',()=>{changed();startPrompt('继续找人');step('replace')});
run('超期与申诉',()=>{command('jump:expiredFree');go('cancel','lateExit','retract4');step('ready');go('cancel','lateExit','deny4','appeal4');step('late');check(!find('retract4'),'无效撤回');go('failed');step('refund')});
run('练习场朋友本人确认和支付',()=>{startPrompt('周三晚上七点半，南山练习场，我和朋友一起去，预算常规');step('review');go('verify');s.nextAt=Date.now();tickAll4();step('rec');ids('13');go('order','pay','paid');step('peer');check(!canGo(s),'朋友未同意');go('peer4:13:ok','peer4:13:pay');step('waiting');go('receipt4');step('ready');ids('13')});
run('双向同意后重新约第二位',()=>{command('jump:arrival');go('together','pair:with:2');check(!/对方已确认/.test(layer.innerText),'泄密');go('played','private','mutual','scheduled','found','nextRound');check(s.partner===2&&s.parent,'第二位丢失');go('switch');s.nextAt=Date.now();tickAll4();check(roster().includes(2),'换组丢人');go('order','pay','paid','peer4:2:ok','peer4:2:pay','complete4','receipt4');step('ready');const id=roster().at(-1);go('drop','out:'+id,'replace','acceptChange');check(s.partner===2&&s.parent&&roster().includes(2),'丢搭档');approve();go('arrival','together','pair:with:2','played','memory');check(!/对方已同意/.test(layer.innerText),'泄密');go('remember','pair:save');check(s.memorial,'未记录')});
run('故事保密',()=>{command('weekly');go('verify');s.nextAt=Date.now();tickAll4();step('rec');check(!el.innerText.includes(story()[1].slice(0,6)),'泄密');go('order','pay','paid','complete4','receipt4','arrival');step('arrival');check(s.arrived&&!!reveal(),'未揭晓')});
command('doReset');

run('底栏、标志',()=>{for(let a of ['home','games','passport']){go(a);const n=document.querySelector('nav').getBoundingClientRect(),l=document.querySelector('header .logo').getBoundingClientRect(),b=document.querySelectorAll('nav [aria-current=page]');check(Math.abs(n.bottom-innerHeight)<1&&b.length===1&&b[0].dataset.a===a,'底栏'+n.bottom+'-'+innerHeight+'选中'+b[0]?.dataset.a);check(Math.abs(l.width-(innerWidth>980?64:innerWidth<359?50:54))<1.1,'标志宽度'+l.width);check(document.documentElement.scrollWidth<=innerWidth+1,'横向滚动')}})
run('场景轮播',()=>{go('showcase','motion');for(let i=0;i<ballScenes.length;i++){go('tone:'+i);check(layer.querySelector('.ball').dataset.scene===ballScenes[i][0],'状态'+i);check(layer.querySelector('.sheet').scrollWidth<=layer.querySelector('.sheet').clientWidth+1,'滚动'+i)};go('playTones');check(demoTimer5!==0,'播放');go('playTones','runScene');step('ready');check(document.querySelector('.assistant .ball').dataset.scene==='joy'&&!demoTimer5,'确认完成反馈')});
run('同行者验证跳转',()=>{go('showcase','jump:peer');step('peer');go('peer4:13:ok','peer4:13:pay');step('short')})
run('缺回执验证跳转',()=>{go('showcase','jump:waiting');step('waiting');check(!s.nextAt&&okSeats(s)&&!canGo(s),'无回执');command('arrival');step('waiting');go('cutoff4');step('refund')})
run('重新确认验证跳转',()=>{go('showcase','jump:approval');guard();go('agree4:1:ok','agree4:2:ok','agree4:4:ok','agree4:4:pay','submit4');step('waiting');check(!s.nextAt&&!canGo(s),'核实中');go('receipt4');step('ready')});
run('对话称呼',()=>{go('guide');check(document.querySelector('.assistant').innerText.includes('PULSE')&&el.innerText.includes('小脉'),'初次问候')})
command('doReset')

return JSON.stringify(out)
})()
)])
