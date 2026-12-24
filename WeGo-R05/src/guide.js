const prompts=[
 ['周三晚，试试南山的四人盲盒','Sparkles','想试试周三南山的模拟器盲盒，晚上七点半，常规预算，轻松打。'],
 ['明晚下班后，南山打两小时模拟器','Moon','明晚下班后在南山打两小时模拟器。我刚学，左手打，自己带杆。'],
 ['周六想下场，找一组不催人的球友','Flag','周六上午八点在龙岗打 18 洞，想找一组不催人的球友。'],
 ['我和朋友想一起练，打位要挨着','Users','周日下午三点去福田练习场，我和朋友一起练一小时，打位要挨着。']
];
let autoTick=0;
let spinIdea=0;
function ideaHTML(){
 const [t,i]=prompts[spinIdea];
 const title=S.district&&spinIdea?t.replace(/南山|龙岗|福田/,S.district):t;
 return btn(ic(i,18)+'<span>'+esc(title)+'</span>'+ic('ArrowUpRight',16),spinIdea?'seed:'+spinIdea:'weekly','ideaTitle')
  +ib('RefreshCw','cycleIdea','换一句约球灵感','nextIdea',16)
}
function nextIdea(dir=1){
 if(page!=='home'||modal)return;
 const node=$('.ideaLine'),keep=document.activeElement===$('.nextIdea');
 if(!node||textbuf.trim()){if(node)toast('已保留你的草稿');return}
 spinIdea=(spinIdea+dir+prompts.length)%prompts.length;
 node.innerHTML=ideaHTML();brandDigits(node);if(keep)$('.nextIdea')?.focus({preventScroll:true});GolfMotion.pulse();
}
function previewDraft(){
 const box=$('.liveLine');if(!box)return;
 const idea=$('.ideaLine'),has=!!textbuf.trim();
 if(!has){box.replaceChildren();box.hidden=true;idea.hidden=false;return}
 const draftIntent=parseGolf(textbuf),p=draftIntent.patch;
 const bits=[p.day,p.time||p.period,p.area,kinds[p.kind],p.duration?p.duration+' 小时':'',p.holes?p.holes+' 洞':'',p.people&&p.people+' 人',p.left?'左手':''].filter(Boolean).slice(0,5);
 const entries=bits.length?bits:['边说边改，确认后再帮你找'];
 const old=[...box.children];box.hidden=false;idea.hidden=true;
 if(old.map(e=>e.textContent).join('|')===entries.join('|'))return;
 const copy=document.createDocumentFragment();
 entries.forEach(label=>{
  const kept=old.find(e=>e.textContent===label);
  const item=kept||document.createElement('span');
  if(!kept){item.textContent=label;brandDigits(item)}
  copy.append(item)
 });
 box.replaceChildren(copy)
}
function landing(){
 const active=ranked6().find(active6);
 const resume=active?btn(ic('History',15)+esc(stateName(active))+ic('ChevronRight',14),'open:'+active.id,'backTo'):'';
 return header()+'<div class="start live6"><section class="salutation">'+
 '<div class="opening6"><p>'+greeting6()+'，'+esc(selfName6())+'</p><h1>这次，想怎么打？</h1></div>'+
 '<div class="sky6"><canvas class="silk6" aria-hidden="true"></canvas>'+ball(150)+'</div>'+
 '<div class="orbHint">'+ic('AudioLines',16)+'<span role="status" aria-atomic="true" data-voice-status>轻点开球 · 按住说话 · 轻拨换灵感</span></div></section>'+
 '<div class="ideaZone"><div class="ideaLine" aria-live="polite">'+ideaHTML()+'</div><div class="liveLine" hidden aria-label="待确认的草稿" aria-live="polite"></div></div>'+
 '<div class="typeZone">'+composer(true)+'<div class="utilities">'+btn(ic('MessagesSquare',16)+'你来问我','guide','lead')+resume+
 btn('神奇 18 题 · 盲盒'+ic('ChevronRight',13),'magic03','footnote')+'</div></div></div>'
}
function composer(start){
 const ph=start?(Object.keys(pref).length?describe(pref):'说说你想约的球局…'):hintText();
 return '<div class="composer speak '+(start?'big':'mini')+'">'+(start?ib('Mic','mic','语音输入','mic',21):ib('Plus','extras','对话工具','plus',19))+'<textarea rows="1" id="say" aria-label="对 AI 说出约球需求" maxlength="240" placeholder="'+esc(ph)+'">'+esc(textbuf)+'</textarea>'+
 (start?'':ib('Mic','mic','语音输入','mic',19))+btn(ic('ArrowUp',21),'send','send','aria-label="发送" title="发送"')+'</div>'
}
// A sampled field under the orb. Its motion shares the orb's phase, without a second animation loop.
function silkLayer(b){
 const paper=b.parentElement.querySelector('.silk6');if(!paper)return ()=>{};
 const pen=paper.getContext('2d');if(!pen)return ()=>{};
 let W=0,H=0,prev=-1e5,ratio=1;
 const phi=.61803398875;
 const dust=Array.from({length:94},(_,i)=>[(i*phi)%1,(Math.sin(i*412.4)+1)/2,(Math.sin(i*12.391+4)+1)/2]);
 return function(time,flow,breath,open,light,force){
  if(!force&&time-prev<49)return;
  prev=time;
  const width=paper.clientWidth,height=paper.clientHeight;if(!height||!width)return;
  if(W!==width||H!==height){
   W=width;H=height;ratio=Math.max(1.5,Math.min(2,devicePixelRatio||1));
   paper.width=Math.round(W*ratio);paper.height=Math.round(H*ratio);
   pen.setTransform(ratio,0,0,ratio,0,0);
  }
  pen.clearRect(0,0,W,H);
  const center=H*.50,amp=Math.min(H*.34,116),rise=flow*.38;
  const g=pen.createRadialGradient(W*.5,center,0,W*.5,center,Math.min(W*.50,H*.98));
  g.addColorStop(0,'#ff56152d');g.addColorStop(.48,'#f8531012');g.addColorStop(1,'#ff540000');
  pen.globalAlpha=(.67+.15*breath+.22*open)*light;pen.fillStyle=g;pen.fillRect(0,0,W,H);
  pen.globalCompositeOperation='lighter';
  const wide=W>700, step=wide?4:3,lightScale=(.95+.072*breath+.23*open)*light;
  // Low density at the centre leaves a quiet halo between the ball and the field.
  const N=25,S=Math.ceil(W/step);
  const tones=['#fea560','#fe732b','#fb571d','#ff8f42'];
  for(let line=0;line<N;line++){
   const q=line/(N-1),shift=.35*Math.sin(rise*1.08+2*q);
   const drift=(2*flow+line*.254)%step;
   pen.fillStyle=tones[line%4];const width=line%7===0?1.08:.74;
   for(let j=0;j<=S;j++){
    const x=j*step+drift,u=x/W*2-1,m=Math.abs(u);
    const s=2.6*u+.64*q+.35*Math.sin(rise+1.6*q);
    const curl=.42*Math.cos(s*1.78+1.27*q+rise*.48)+.34*Math.sin(u*3.8-3.5*q+rise*.8);
    const f=amp*(.16+.44*q+.55*curl+shift*.31-.24*Math.sin(4.7*u+rise))*(.37+.64*m);
    const y=center+amp*(.3+.51*Math.cos(u*2.85)+.098*breath)+f;
    const lum=Math.min(1,m*3.4)*(.55+.45*Math.cos(q*6.5+u*4.3+rise))*(.5+.45*Math.sin(3.6*u+q+rise));
    const edge=wide?Math.min(1,Math.max(0,(1-m)*4)):1;
    pen.globalAlpha=Math.min(1,edge*lightScale*(.044+.27*lum)*(width+.35)*(.34+.66*Math.min(1,m*4)));
    pen.fillRect(x,y,width,width)
   }
  }
  pen.fillStyle='#ffad69';
  for(const [a,q,d] of dust){
   const u=a*2-1,m=Math.abs(u);
   const y=center+amp*(.38+.4*Math.cos(u*2.85)+.76*(q-.5)+.17*Math.sin(d*8+flow*.5));
   const size=.55+1.03*d;
   pen.globalAlpha=Math.min(.74,(.12+.36*d)*Math.min(1,m*3)*lightScale*(.59+.41*Math.sin(4*q+flow*.7+u*5))*(wide?Math.min(1,(1-m)*4):1));
   pen.fillRect(a*W+5*Math.sin(flow*.5+d*13),y,size,size)
  }
  pen.globalCompositeOperation='source-over';pen.globalAlpha=1;
 }
}

const badge=()=>'<div class="assistant">'+ball(48)+'<span>WeGo</span></div>';
function past(x){return x[0]==='me'?'<div class="selfTurn"><div class="mine bubble">'+esc(x[1])+'</div></div>':'<div class="prior">'+esc(x[1])+'</div>'}
function greeting6(){const h=new Date().getHours();return h<5||h>=18?'晚上好':h<11?'早上好':h<13?'中午好':'下午好'}
function dialog(){
 const c=editable(),title=s.f||s.step==='fill'?'真草补位':s.blind?'每周一组':s.p.kind?kinds[s.p.kind]:'约球助理';
 let thread=s.thread||[],txt=thread.map(past).join('');
 const live=answerCurrent();
 return '<div class="chatHead"><div>'+ib('ChevronLeft','back6',origin6==='passport'?'返回高尔夫护照':origin6==='games'?'返回我的球局':'返回首页')+'<div class="chatTitle">'+title+'<em>演示</em></div><div class="right">'+(c||s.paid&&!s.f?ib('SlidersHorizontal',c?'edit':'conditionsRead','查看约球条件'):'')+ib('Ellipsis','more','更多操作')+'</div></div></div>'+
 '<article class="conversation">'+(txt?'<div class="transcript">'+txt+'</div>':'')+'<div id="now">'+badge()+'<div class="reply" aria-live="polite">'+live+'</div></div></article><div class="dock">'+composer(false)+'</div>'
}
function remember(user){
 if(!s)return;const turns=s.thread||(s.thread=[]);
 if(s.last&&(!turns.length||turns[turns.length-1][1]!==s.last))turns.push(['ai',s.last]);
 if(user)turns.push(['me',user]);s.last='';s.note='';s.answer='';s.change='';
}
function adjustInput(){
 let e=$('#say');if(!e)return;
 if(page==='home')previewDraft();
 e.style.height='auto';e.style.height=Math.min(e.scrollHeight,126)+'px';
 const d=$('.dock');if(d)document.documentElement.style.setProperty('--padBottom',d.offsetHeight+12+'px')
}
function arrive(){
 clearTimeout(autoTick);lightBall();adjustInput();
 if(page!=='chat')return window.scrollTo(0,0);
 const current=$('#now'),dock=$('.dock');
 let target=current.getBoundingClientRect().top+window.scrollY-(window.innerHeight<=750?62:86);
 const exit=s?.step==='ready'&&s.freePassed?current.querySelector('[data-a="cancel"]'):null;
 if(exit&&dock)target=Math.max(target,exit.getBoundingClientRect().bottom+window.scrollY-window.innerHeight+dock.offsetHeight+12);
 const top=Math.max(0,Math.min(document.documentElement.scrollHeight-window.innerHeight,target));
 window.scrollTo(0,top);
}
function answerCurrent(){
 let v;
 if(s.answer)v='<p class="spoken">'+esc(s.answer)+'</p>'+returnToStep();
 else if(s.step==='fill'||s.f)v=fillRender();
 else if(s.step==='ask')v=question();
 else if(s.step==='review')v=review4();
 else if(s.step==='search')v='<p class="thinking">正在核对'+esc(s.p.area)+'的时段和设备<span>•••</span></p><small>只找场次，不报名。</small>';
 else if(s.step==='empty')v=noResult();
 else v=flow();
 const tmp=document.createElement('div');tmp.innerHTML=v;
 let last=s.answer||(s.step==='search'?'':Array.from(tmp.querySelectorAll('h2,.leadIn,.spoken,.sayText,h3')).slice(0,3).map(t=>t.textContent).join(' '));
 if(s.step==='search'&&!s.answer){s.last='';return v}
 if(s.step==='rec'&&!s.answer)last=locationName()+'，'+(s.p.again?'下':'')+s.p.day+' '+s.p.time+' 集合。'+agenda()+'，'+cost()+'。';
 if(s.step==='ready'&&!s.answer)last='第 '+s.rev+' 版安排，后续如有变动，以最新状态为准。';
 s.last=last||stateName(s);
 return v
}
function say(x){s.answer=x;s.note='';actLog('WeGo',x);render()}
function returnToStep(){
 if(s.step==='ask'&&!s.offer&&!nextNeed(s.p))return actions(main('按这些条件找一组','find'));
 if(s.step==='played')return actions(main('回到同场记录','resumeStep'));
 if(s.step==='ask')return '<p class="askBack">'+esc(qText(s.p)[1])+'</p>'+renderQuickReplies();
 if(s.step==='rec')return actions(main('查看费用与报名','order'),link('回到推荐','rec'));
 if(s.step==='search')return actions(btn('继续核对','resumeStep'));
 return actions(btn('回到本局','resumeStep'))
}
function hintText(){
 if(s.step==='review')return '说「确认」，或直接告诉我哪里要改…';
 if(s.step==='ask')return qText(s.p)[2];
 if(s.step==='rec')return '问我原因，或说说想改哪里…';
 if(s.step==='empty')return '告诉我想怎么调整…';
 if(s.step==='played')return '想再约，也可以先跳过…';
 if(s.step==='change')return '继续找人、改期，或退出…';
 return '问问进度、费用或下一步…'
}
function nextNeed(p){
 if(s.conflict)return 'conflict';
 if(s.easePending)return 'ease';
 if(!p.area)return 'area';
 if(!p.day||p.day==='周末')return 'day';
 if(!p.kind)return 'kind';
 if(!p.time)return 'time';
 if(!p.budget||p.budget==='自定')return 'budget';
 if(!s.skipAdvice&&!p.vibe&&(p.beginner||s.askAdvice||s.quiz))return 'vibe';
 return ''
}
// Suggestions are editable draft words; they never commit a booking condition.
const quickReplyTerms6={
 day:['周一','周二','周三','周四','周五','周六','周日','周末'],
 area:['南山','福田','宝安','龙岗','罗湖','龙华','盐田','光明','坪山','大鹏'],
 kind:['室内模拟器','模拟器','球场下场','真草球场','下场','练习场'],
 time:['上午八点','上午九点','下午三点','晚上七点','晚上七点半'],
 budget:['省一点','常规','常规档','改成常规档','不限预算'],
 vibe:['先别教我','指点前先问我']
};
const quickReplySignals6={
 day:/周[一二三四五六日天末1-7]|星期|礼拜|今[天晚早夜]|明[天晚早夜儿]|后天/,
 area:/南山|福田|宝安|龙岗|罗湖|龙华|盐田|光明|坪山|大鹏/,
 kind:/模拟|室内|真草|下场|球场|球会|练习场|打位|[\d一二三四五六七八九十]+\s*洞/,
 time:/上午|下午|晚上|早上|早晨|傍晚|下班后|夜里|[\d零一二两三四五六七八九十]+\s*[点时]|\d{1,2}:\d{2}/,
 budget:/预算|省|常规|便宜|价格|上限|元|块|￥|¥/,
 vibe:/教|指点|指导|纠正|先问|自己试/
};
function quickReplySpec6(){
 if(page!=='chat'||!s||s.step!=='ask'||s.f||s.offer||s.conflict)return null;
 const stage=nextNeed(s.p),choices=[],add=(field,text,label=text)=>choices.push({field,text,label});
 if(stage==='area'){
  for(const t of ['南山','福田','龙岗'])add('area',t);
 }else if(stage==='day')for(const t of ['周六','周日'])add('day',t);
 else if(stage==='kind')for(const t of ['室内模拟器','球场下场','练习场'])add('kind',t);
 else if(stage==='time')for(const t of s.p.kind==='course'?['上午八点','上午九点']:s.p.period==='晚上'?['晚上七点','晚上七点半']:['下午三点','晚上七点半'])add('time',t);
 else if(stage==='budget'){
  if(s.p.budget==='自定')add('budget','改成常规档','改为常规档演示');
  else for(const t of ['省一点','常规档'])add('budget',t);
 }else if(stage==='vibe')for(const t of ['先别教我','指点前先问我'])add('vibe',t);
 return choices.length?{token:s.id+'.'+s.rev+'.'+stage,choices}:null;
}
function quickReplyScan6(value,field){
 const terms=quickReplyTerms6[field],signal=quickReplySignals6[field];
 if(!terms||!signal)return {blocked:true};
 const spans=[];
 for(const m of value.matchAll(/[^，,。；;\n]+/g)){
  const text=m[0].trim();
  if(terms.includes(text)){
   const start=m.index+m[0].indexOf(text);spans.push({start,end:start+text.length,text});
  }
 }
 if(spans.length>1)return {blocked:true};
 const span=spans[0],rest=span?value.slice(0,span.start)+value.slice(span.end):value;
 if(span&&/(?:^|[，,。；;\n])\s*(?:我)?(?:不要|不去|不是|不选|不在|不用|别去|排除|避开)\s*[，,。；;\n]\s*$/.test(value.slice(0,span.start)))return {blocked:true};
 if(span&&/^\s*[，,。；;\n]\s*(?:我)?(?:不去|不行|没空|不方便|不能去|不选|不要|不可以|没时间)\s*(?:$|[，,。；;\n])/.test(value.slice(span.end)))return {blocked:true};
 // Natural language such as “不是周六” remains untouched, including negation.
 if(signal.test(rest))return {blocked:true};
 return {span,value:span?parseGolf(span.text).patch[field]:undefined};
}
function renderQuickReplies(){
 if(page==='chat'&&s?.step==='ask'&&nextNeed(s.p)==='ease')return '<div class="quickReplies" aria-label="选择更在意的安排">'+btn('离得近','ease:near','quickReply')+btn('安排简单','ease:simple','quickReply')+'</div>';
 const spec=quickReplySpec6();if(!spec)return '';
 return '<div class="quickReplies" aria-label="可填写的回答"><small class="quickReplyHint">点选即发送；保留已输入的草稿</small>'+spec.choices.map((item,i)=>{
  const current=quickReplyScan6(textbuf,item.field),pressed=!current.blocked&&current.value===parseGolf(item.text).patch[item.field];
  return btn(esc(item.label),'quickReply:'+spec.token+':'+item.field+':'+i,'quickReply','aria-pressed="'+pressed+'"');
 }).join('')+'</div>';
}
function syncQuickReplies6(){
 const spec=quickReplySpec6();if(!spec)return;
 document.querySelectorAll('.quickReply').forEach(b=>{
  const parts=b.dataset.a.split(':'),item=spec.choices[+parts[3]];
  if(parts[1]!==spec.token||!item||parts[2]!==item.field)return;
  const current=quickReplyScan6(textbuf,item.field);
  b.setAttribute('aria-pressed',String(!current.blocked&&current.value===parseGolf(item.text).patch[item.field]));
 });
}
function qText(p){
 const k=nextNeed(p),at=describe(p,['day','area','kind']),hour=p.period||'';
 let q,lead='',hint;
 if(s.offer)return ['本周有一场四人盲盒，球友自愿留了一个小故事，到场才揭晓。','周三 19:30，南山模拟器，常规预算。想先看看这组吗？','说「看看」，也可以改时间或地点'];
 if(k==='conflict')return ['',s.conflict[0],s.conflict[1]];
 if(k==='ease')return ['你说的“少折腾”，我记住了。','“不太折腾”对你来说，是离得近，还是安排简单、少等人？','可以点选，也可以直接说'];
 if(k==='area'){
  lead=s.easeFocus?'':p.style==='轻松打'?'我会留意节奏轻松、不催人的组。':p.kind?'好，先看'+kinds[p.kind]+'。':'';
  q=s.easeFocus==='near'?'深圳哪个区对你顺路？':s.easeFocus==='simple'&&!p.day?'你哪天方便？':'深圳哪个区对你最方便？';
  hint=s.easeFocus==='near'?'比如，南山':s.easeFocus==='simple'&&!p.day?'比如，周六':p.day&&p.day!=='周末'?'比如，南山科技园附近':'比如，周六下午，南山';
 }else if(k==='day'){
  lead='那就先看'+p.area+'。';q=p.day==='周末'?'周六还是周日方便？':'哪天方便？';hint='比如，周六下午三点';
 }else if(k==='kind'){
  lead=p.day+p.area+'，记下了。';q='想去球场下场、打模拟器，还是找个练习场？';hint='比如，室内模拟器';
 }else if(k==='time'){
  lead=(p.left&&p.kind==='sim'?'我会核对设备能不能左手打。':p.kind==='range'?(p.adjacent?'我会留意相邻打位。':'我会查看打位供应。'):p.kind==='course'?'我会把报到时间也算进去。':'');
  q='最早几点能到'+p.area+'？';
  hint=hour==='晚上'?'比如，七点半，常规就行':p.kind==='course'?'比如，早上八点，常规':'比如，下午三点，常规';
 }else if(k==='budget'){
  if(p.budget==='自定')return ['演示没有真实报价，不能保证符合你给的上限。','先停在这里，还是改用预算档位继续演示？','比如，改成常规档'];
  lead=p.time+' 到'+p.area+'，我会预留'+(p.kind==='course'?'半小时报到。':'一刻钟准备。');
  q='算上组局费，每人想省一点，还是按常规找？';hint='比如，按常规就好';
 }else if(k==='vibe'){
  lead=s.quiz?'之前的答题只用来帮我提问。':p.beginner?'刚开始打，按自己的节奏来就好。':'';
  q='想自己试、不用别人指点，还是对方先问你也可以？';hint='比如，先别教我。也可以跳过';
 }else return ['','你可以直接说想改哪里。','比如，换到福田'];
 return [lead,q,hint]
}
function question(){
 let [l,q]=qText(s.p);const lead=s.note||s.change||l;
 return (lead?'<p class="leadIn">'+esc(lead)+'</p>':'')+'<h2 class="askPrompt">'+esc(q)+'</h2>'+renderQuickReplies()+
  (s.magicGuide03&&!s.thread.length?'<div class="quickReplies" aria-label="还有一种约法">'+btn('想约盲盒球友','magic03','quickReply')+'</div>':'')+preview13()
}
function noResult(){
 const [t,why]=problem()||['暂时没找到','暂时没有符合要求的局。'];
 return (s.change?'<p class="leadIn">'+esc(s.change)+'</p>':'')+'<h2>'+esc(t)+'</h2><p class="sayText">'+esc(why)+'</p>'+(s.blocked.length===2?link('恢复已排除的两组','recover'):'')
}
function story(){
 const stories=[['有位球友，包里有颗从来不打的球。','那颗球上，女儿给我画了个笑脸。我带它下过很多次场，一次都没舍得打。'],['有人每次下场，都多带一支旧球杆。','我爸教我握杆，用的就是这支。他现在走不了全场，我就带它一起走。'],['有人把第一次打出的记分卡装裱了。','我那天有好几洞都没打完。但妈妈在记分卡背面，画了我们俩。']];
 return stories[s.parent?2:s.group]
}
function blindClue(){return s.blind?'<div class="weeklyNote"><b>每周一组 · 到场揭晓</b><p>有位球友自愿留下了一个故事。</p></div>':''}
function reveal(){
 if(!s.blind||!s.arrived)return '';
 return '<div class="secret"><small>同组球友自愿分享 · 仅本局可见</small><strong>“'+story()[1]+'”</strong><small>想聊就聊，也可以直接开打。</small></div>'
}
