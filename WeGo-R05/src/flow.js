const options={kind:['sim','course','range'],day:days,area:areas,budget:budgets,vibe:vibes,style:['轻松打','安静练习','比杆'],duration:[1,1.5,2,3],holes:[9,18],gear:['自带','租杆'],hand:['左手','右手'],people:[1,2,3,4]};
const labels={kind:'场地',day:'哪一天',area:'深圳片区',time:'最早到场',budget:'每人总预算',vibe:'接受指点吗',style:'希望怎么打',duration:'时长',holes:'洞数',gear:'球杆',hand:'击球手',people:'含你共几人'};
const pretty=(k,v)=>k==='kind'?kinds[v]:k==='duration'?v+' 小时':k==='holes'?v+' 洞':k==='people'?v+' 人':k==='vibe'&&v==='都可以'?'不限制':k==='hand'?v+'打':k==='budget'&&v==='自定'?'自定上限':v;
const val=(p,k)=>k==='hand'?(p.left===undefined?null:p.left?'左手':'右手'):p[k];
function choices(p,k,a='pick',vals=options[k]){return '<div class="optionGrid '+(k==='time'?'times':'')+'">'+vals.map(v=>btn(esc(pretty(k,v)),a+':'+k+':'+v,'chip '+(val(p,k)===v?'active':''),'aria-pressed="'+(val(p,k)===v)+'"')).join('')+'</div>'}
function setVal(p,k,v){if(k==='hand'){p.left=v==='左手';return}
 if(k==='kind'&&v!==p.kind){if(v!=='course')delete p.holes;else delete p.duration}
 if(k==='time')p.period=parseInt(v)>=18?'晚上':parseInt(v)>=12?'下午':'上午';
 if(k==='budget')delete p.limit;
 p[k]=['people','holes','duration'].includes(k)?Number(v):v
}
function describe(p,keys=['day','area','kind','time','duration','holes','people','hand','gear','style','budget','vibe']){
 return keys.map(k=>val(p,k)!=null?pretty(k,val(p,k)):k==='time'?p.period:'').filter(Boolean).join(' · ')
}
function describeConfirmed6(p){
 const budget=p.budget==='自定'&&Number.isFinite(p.limit)&&p.limit>0?'每人总预算不超过 ¥'+p.limit:(p.budget?pretty('budget',p.budget):'');
 return [describe(p,['day','area','kind','time']),p.end?'最晚 '+p.end+' 结束':'',describe(p,['duration','holes','people','hand','gear','style']),budget,describe(p,['vibe'])].filter(Boolean).join(' · ')
}
const compact=p=>describe(p,['day','area','kind','duration','holes','hand','gear']);
const locationName=(group=s.group)=>s.p.area+' · '+({sim:['暮光模拟馆','橙湾高尔夫'],course:['云岭高尔夫','松湾球场'],range:['海岸练习场','松林练习场']})[s.p.kind][group];
const meet=()=>({sim:'一楼前台 · 二楼 '+(s.group?'B05':'A03')+' 房',course:'会所正门 · 出发台报到',range:'一楼前台 · '+(s.group?'西区':'东区')+(splitBays()?'分开打位':'相邻打位')})[s.p.kind];
const agenda=()=>({sim:count()+' 人轮打 · '+(s.p.duration||2)+' 小时',range:count()+(splitBays()?' 人分开打位 · ':' 人相邻打位 · ')+(s.p.duration||1)+' 小时',course:'四人一组 · '+(s.p.holes||18)+' 洞'})[s.p.kind];
const feel=()=>s.p.style||['轻松打','安静练习'][s.group];
const cutoff=()=>s.p.day==='周三'&&!s.p.again?'周二 20:00':'开打前一天 20:00';
const startTime=()=>timeStr(s.p.time,s.p.kind==='course'?30:15);
function problem(){
 const p=s.p,gap=magicGate03(p);
 if(gap)return gap;
 const t=parseInt(p.time)*60+(+p.time.slice(3));
 if(s.parent&&s.reconfirm)return ['条件变了，先问问同伴。','当前演示不会替对方确认新条件。可以说「撤销」恢复上一版，或回到首页单独找局。'];
 if(s.blind&&(p.kind!=='sim'||p.day!=='周三'||p.time!=='19:30'||p.area!=='南山'||p.people>2||(p.duration&&p.duration!==2)))return ['本周盲盒暂时不合适。','目前只演示周三 19:30 南山的两小时模拟器，接受一人或两人同行。可以说「改成普通局」，保留你的条件继续找。'];
 if(p.end){const end=+p.end.slice(0,2)*60+(+p.end.slice(3));if(p.kind==='course'||t+15+(p.duration||(p.kind==='range'?1:2))*60>end)return ['这段时间还不能确认。','你要在 '+p.end+' 前结束。'+(p.kind==='course'?'真草场用时未核实，不能保证结束时间。':'室内场次还要留出 15 分钟集合准备。可改到场时间或缩短时长。')]}
 if(p.kind==='course'&&p.duration)return ['球场不能保证按小时完赛。','可以说「改成按洞数，打 9 洞」，或告诉我换什么场地。'];
 if(p.people>4||p.people<1)return ['这个人数没法安排在同一组。','当前只演示一组最多四人。我不会拆开同行的人。'];
 if(p.day==='周二'&&!p.again)return ['今天的报名已经截止。','还有其他日期可以选，原条件都为你留着。'];
 if(p.kind==='course'&&(t<360||t>(p.holes===9?840:720)))return ['这个时间没有合适的开球位。','演示球场只开放白天的场次。可以换到上午，或改成室内模拟器。'];
 if(p.kind!=='course'&&(t<390||t+15+(p.duration||(p.kind==='sim'?2:1))*60>1380))return ['这段时间不够打完。','演示门店 23:00 结束营业。你可以提前到，或者缩短时长。'];
 if(splitBays()&&p.adjacent&&required4('adjacent'))return ['这家只剩分开的打位。','你们要挨着练。我先保留这个要求，换区后再看。'];
 if(p.kind==='sim'&&p.left&&p.area==='罗湖')return ['能租左手杆，设备还没确认。','尚未收到这台设备支持左手击球的回复，先不推荐。'];
 if(s.blocked.length===2)return ['两组都已排除。','没有其他符合要求的演示球局。可以调整条件，或恢复这两组。'];
 return null
}
const headline=(title,note='')=>'<h2>'+title+'</h2>'+(note?'<p>'+note+'</p>':'');
const visual=(title,sub)=>'<div class="visual"><small>'+esc(sub)+'</small><strong>'+esc(title)+'</strong></div>';
const line=(t,a,sub='')=>btn('<div>'+t+(sub?'<small>'+sub+'</small>':'')+'</div>'+ic('ChevronRight',16),a,'lineBtn');
function flow(){
 let p=s.p,n=count(),q=problemSafe(), f=s.step;
 if(bookingStages.includes(f)&&f!=='arrival')return bookingView();
 switch(f){
 
 case 'rec':return matchCard4();
 case 'order':return headline('费用与退改')+panel(locationName(),charges()+policy()+line('同组球友能看到什么？','visibility',s.show?'显示头像和昵称':'仅本局要求，隐藏头像和昵称'))+
 (party()>1?'<small>仅邀请'+slots4().filter(r=>r.role==='friend'||r.role==='partner').map(r=>displayName(r.id)).join('、')+'，每人一次，至'+cutoff()+' 截止。对方各自确认和付费。</small>':'')+actions(main(party()>1?'报名并邀请同行':'确认报名','pay'),btn('回到推荐','rec'));
 case 'pay':return headline('报名条件已确认','组局费单独付，场费到店付；未付不留位。')+panel(locationName(),row('集合时间',(p.again?'下':'')+p.day+' '+p.time)+row('付款项目','仅组局费 · 模拟')+row('付款人',esc(selfName6())+'本人')+line('查看费用和退改','fees'))+actions(main('模拟支付组局费','paid'),btn('返回修改','order'));
 case 'arrival':return headline(esc(selfName6())+'，签到成功','已模拟核实到场，活动章仅自己可见。')+reveal()+stampBlock()+actions(main('打完了，确认同场','together'),btn('稍后再说','games'));
 case 'played':case 'private':case 'mutual':case 'scheduled':case 'found':case 'finished':return afterPlay();
 case 'closed':case 'ended':if(s.f)return fillRender();return headline(s.arrived?'保留了你的到场记录。':'这次就到这里。',s.arrived?'没有一起打球，不会发出再约邀请。':'已停止这次寻找。')+(s.arrived?stampBlock():'')+actions(main('回到首页','home'),btn('我的球局','games'));
 default:return main('返回首页','home')
 }
}
function problemSafe(){return s.step==='empty'?problem():null}

function seal(x){
 return '<div class="seal" aria-label="wegolf 活动章"><svg viewBox="0 0 144 144" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="72" cy="72" r="68"/><circle cx="72" cy="72" r="63" stroke-dasharray="1.9 2.8"/><path d="M27 82Q54 63 88 78T116 76M33 89Q69 69 107 88M75 76V38M75 40L98 48L75 55"/><circle cx="54" cy="57" r="8"/></g><text x="72" y="30">GOLF CLUB</text><text x="72" y="106">'+kinds[x.p.kind]+'</text><text class="sealPrefix" x="69" y="121">NO.</text><text class="sealSerial" x="73" y="121">'+String(x.id).padStart(3,'0')+'</text></svg></div>'
}
function stampBlock(){
 return '<div class="passportCard">'+(s.stamp?seal(s):'<div class="blankstamp">'+ic('Flag',32)+'</div>')+'<div><small>GOLF PASSPORT</small><h3>'+esc(s.p.area)+' · '+kinds[s.p.kind]+'</h3>'+(s.stamp?'<small>活动章已收藏 · 仅自己可见</small>':link('盖一枚活动章','stamp'))+'</div></div>'
}
function games(){
 return '<div class="titleline"><h1>我的球局</h1>'+btn(ic('Plus',17)+'约一局','home','tool')+'</div><p class="fine">本次演示记录 · 只保存在当前浏览器标签页</p>'+
 (S.sessions.length?S.sessions.map(x=>btn('<div class="gameNumber">'+String(x.id).padStart(2,'0')+'</div><div class="gameTxt"><small>'+esc(stateName(x))+'</small><b>'+esc(x.f||x.step==='fill'?'周六 · 深圳三缺一':scene(x.p))+'</b><small>委托 '+String(x.id).padStart(3,'0')+(x.paid?' · 组局费'+(x.refunded?'已退':x.step==='refund'?'退款中':x.step==='forfeit'?'未退':'已付'):'')+'</small></div>'+ic('ChevronRight',16),'open:'+x.id,'game')).join(''):emptyState('CalendarDays','还没有球局','从一句话开始，或者用Jamie的晚场试试。'))
}
const emptyState=(i,t,m)=>'<div class="zero">'+ic(i,38)+'<h2>'+t+'</h2><p>'+m+'</p>'+main('体验Jamie的晚场','example:0')+'</div>';
function passport(){
 let list=S.sessions.filter(x=>x.arrived), total=list.filter(x=>x.stamp).length;
 return '<div class="titleline"><h1>高尔夫护照</h1>'+ib('Info','ppinfo','关于护照')+'</div>'+
 '<div class="passportCover"><div class="passportHead"><small>GOLF PASSPORT</small><img src="'+LOGO+'" class="passportLogo" alt="wegolf club"></div><div class="pRow">'+face(0,52)+'<b>Jamie</b></div><div class="stats"><span><b class="numeral">'+list.length+'</b> 次到场</span><span><b class="numeral">'+total+'</b> 枚活动章</span>'+link('贡献积分 '+(S.point?1:0)+ic('ChevronRight',14),'points')+'</div></div>'+
 '<div class="sectionline"><h2>我的足迹</h2><small>'+ic('LockKeyhole',13)+' 仅自己可见</small></div>'+
 (list.length?list.map(x=>btn('<div class="miniSeal">'+(x.stamp?seal(x):ic('Flag',27))+'</div><div class="gameTxt"><b>'+esc(scene(x.p))+'</b><small>'+(x.stamp?'已盖章':'可盖活动章')+(x.played?(x.parent&&x.memorial?' · 又见面了':' · 已核实同场'):' · 已到场')+'</small></div>'+ic('ChevronRight',16),'open:'+x.id,'game')).join(''):emptyState('Flag','第一枚章，等你到场。','核实到场后，你可以选择留下活动章。'))
}
