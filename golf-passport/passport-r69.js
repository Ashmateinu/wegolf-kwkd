'use strict';
const $=s=>document.querySelector(s), app=$('#app'), dlg=$('#dialog'), dc=$('#dialog-content');
const T=(zh,en)=>state.lang==='en'?en:zh, today='2026.12.10';
const fromMagic=new URLSearchParams(location.search).get('from')==='magic18';
const returnTarget=fromMagic?'../'+(new URLSearchParams(location.search).get('review')==='1'?'?review=1':new URLSearchParams(location.search).get('entry')==='public'?'?entry=public':''):'https://wegolf-magic18-prototype.hi-ashmu.chatgpt.site';
const defaults={name:'Jamie',days:'weekend',holes:'9',handicap:'',course:'',issued:fromMagic,stamped:false,connected:false,lang:'zh',sound:false,page:0,stage:fromMagic?'intro':'start',demo:true,practiceNote:''};
const profileKey='wegolf-m18-v119-20261208-'+(new URLSearchParams(location.search).get('review')==='1'?'review':'local')+(new URLSearchParams(location.search).get('entry')==='public'?'-public':'');
let localData={};try{localData=JSON.parse(localStorage.getItem(profileKey)||'{}')}catch{}
const localProfile=localData.passport||{},hasProfile=fromMagic&&!!String(localProfile.nickname||'').trim()&&!localProfile.skipped;
function profileDefaults(){return hasProfile?{...defaults,name:localProfile.nickname,days:({'周末':'weekend','平日':'weekday','都可以':'both'})[localProfile.days]||'',holes:({'9洞':'9','18洞':'18','都可以':'both'})[localProfile.holes]||'',handicap:localProfile.handicap||'',course:localProfile.course||'',city:localProfile.city||'',pace:localProfile.pace||'',time:localProfile.time||'',score:localProfile.score||'',level:localProfile.level||'',purpose:localProfile.purpose||'',company:localProfile.company||'',golfYears:localProfile.golfYears||'',avatarData:localProfile.avatarData||'',handicapType:localProfile.handicapType||'',personal:true}:defaults}
let state={...profileDefaults()};let swipeStart, lastFocus, introTimer;
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const icons=['me','book','review','group','add-friend','check-circle','history','chat','location','calendar','course','flag','club-iron','scorecard','promote','trophy','medal','chevron','more','sound-on','sound-off','back','swap','language'];
const icon=(n,extra='')=>`<img class="icon ${extra}" src="assets/icons/wg-${n}.svg" alt="">`;
const btn=(label,action,cls='primary')=>`<button class="${cls}" data-action="${action}">${esc(label)}</button>`;
const chapters=()=>[T('球场上的我','Me on the course'),T('高尔夫DNA','Golf DNA'),'wegolf Club','wegolf Academy','wegolf Tour'];
const chapterNotes=()=>[
 T('每位球手，都有自己的故事。','Every golfer has a story.'),
 T('读懂球场上的自己，也遇见同频球友。','Discover your golfing self, and meet like-minded golfers.'),
 T('有些朋友，是从一场球开始的。','Some friendships begin with a round.'),
 T('每一次尝试，都是你离自己更近的一步。','Every attempt brings you closer to your own game.'),
 T('把想去的地方，慢慢变成去过的地方。','Turn places you dream of into places you have been.')
];
const lang=()=>T('EN','中文');
function header(){return `<header class="header"><img class="logo" src="assets/wegolf-dark.png?v=2" alt="wegolf"><span class="kicker">GOLF PASSPORT</span><div class="tools"><button class="iconbutton" data-action="return-home" aria-label="${T('返回神奇18题','Back to Magic 18')}">${icon('back')}</button><button class="iconbutton" data-action="menu" aria-label="${T('更多','More')}">${icon('more')}</button></div></header>`}
function play(){}
function show(stage){clearTimeout(introTimer);state.stage=stage;render();window.scrollTo(0,0)}
let turning=false;
function setPage(i){const n=Math.max(0,Math.min(4,i));if(turning||(n===state.page&&state.stage==='book'))return;const prior=app.querySelector('#leaf')?.cloneNode(true),direction=n>=state.page?1:-1;state.page=n;state.stage='book';play('page');render(false);if(prior)flipLeaf(prior,direction);window.scrollTo(0,0)}
function flipLeaf(prior,direction){
 const shell=app.querySelector('.book-shell');if(!shell||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 turning=true;const leaf=document.createElement('div');leaf.className='physical-leaf '+(direction<0?'backward':'forward');leaf.setAttribute('aria-hidden','true');leaf.inert=true;
 prior.removeAttribute('id');prior.removeAttribute('role');prior.classList.remove('turn');prior.classList.add('leaf-front');
 const back=document.createElement('div');back.className='leaf-back';leaf.append(prior,back);shell.append(leaf);
 const finish=()=>{leaf.remove();turning=false};leaf.addEventListener('animationend',e=>{if(e.target===leaf)finish()});setTimeout(finish,1600);
}
// One shared physical book, first opening and later opening use identical geometry.
function coverMark(){return '<span class="cover-logo-cleanback" aria-hidden="true"></span><span class="cover-brand-foil" aria-hidden="true"></span><span class="cover-brand-slogan"><b>LINK TRUE GOLFERS</b><span>'+T('人生太短，只和对的人打球。','Life is too short to play with the wrong people.')+'</span></span>';}
function coverTurn(closing, automatic=false){
 if(turning)return;
 if(!closing&&state.stage!=='book'){show('book')}
 const shell=app.querySelector('.book-shell');if(!shell)return;
 turning=true;const turn=document.createElement('div');turn.className='book-turn-driver';turn.setAttribute('aria-hidden','true');
 turn.innerHTML='<div class="turn-front"><img src="assets/cover-fitted.jpg" alt="">'+coverMark()+'<div class="turn-glint"></div></div><div class="turn-back"></div>';
 shell.classList.add('driver-active');shell.append(turn);
 const front=turn.querySelector('.turn-front'),back=turn.querySelector('.turn-back'),img=front.querySelector('img'),glint=turn.querySelector('.turn-glint');
 const hold=automatic?900:0,duration=closing?1000:1550;let elapsed=0,last=null,started=false,finished=false,frame=0;
 const finish=()=>{if(finished)return;finished=true;cancelAnimationFrame(frame);turn.remove();shell.classList.remove('driver-active');shell.style.transform='';turning=false;if(closing&&state.stage==='book')show('closed-book')};
 function draw(value){
   const t=Math.max(0,Math.min(1,value)),e=t*t*(3-2*t),angle=Math.PI*e,c=Math.cos(angle),spread=Math.sin(Math.PI*Math.min(1,t/.88))*.46;
   // Project both sides onto the phone screen; never rely on CSS 3D or backface visibility.
   shell.style.transform='none';
   front.style.visibility=c>=0?'visible':'hidden';back.style.visibility=c<0?'visible':'hidden';
   front.style.transform='matrix('+Math.max(.006,c)+','+(-.11*Math.sin(angle))+',0,1,0,0)';
   back.style.transform='matrix('+Math.min(-.006,c)+','+(-.11*Math.sin(angle))+',0,1,0,0)';
 }
 function tick(now){
   if(!turn.isConnected){finish();return}
   if(last!==null&&!document.hidden)elapsed+=Math.min(42,now-last);last=now;
   const progress=Math.max(0,Math.min(1,(elapsed-hold)/duration));
   draw(closing?1-progress:progress);glint.style.opacity=automatic&&elapsed<hold?'1':'0';glint.style.transform='translateX('+(-115+230*Math.min(1,elapsed/Math.max(hold,1)))+'%)';
   if(progress>=1){finish();return}frame=requestAnimationFrame(tick)
 }
 function begin(){if(started)return;started=true;draw(closing?1:0);frame=requestAnimationFrame(tick)}
 img.addEventListener('load',begin,{once:true});img.addEventListener('error',begin,{once:true});if(img.complete)begin();
 // Image failure should never trap someone on the cover.
 setTimeout(begin,900);
}
function start(){return `<section class="start"><div class="opening-profile"><img class="portrait" src="assets/jamie.jpg" alt="Jamie"><div><strong>Jamie</strong><div class="facts">wegolf ${T('创始人','founder')} · ${T('周末','Weekend')} · <span class="num">9</span> ${T('洞','holes')}</div></div></div><div class="bubble">${T('你好！我是wegolf创始人Jamie。人生太短，只和对的人打球。','Hello! I’m Jamie, founder of wegolf. Life is too short to play with the wrong golfers.')}</div><div class="bubble">${T('每位球手，都有自己的故事。我们来制作一份属于你的高尔夫护照。','Every golfer has a story. Let’s create your own golf passport.')}</div><div class="actions">${btn(T('我的Passport','My Passport'),'create')}<a class="secondary" style="text-align:center;text-decoration:none" href="${returnTarget}">${T('体验神奇18题','Experience Magic 18')}</a></div><p class="demo-label">${T('独立交互演示 · 未连接业务数据','Independent demo · No live business data')}</p></section>`}
function form(){return `<section class="flow"><span class="step"><span class="num">01</span> / ${T('制作护照','CREATE PASSPORT')}</span><h1>${T('你的高尔夫身份','Your golf identity')}</h1><p class="muted">${T('从基本资料开始。演示预填Jamie，其他资料可自行填写。','Start with your profile. Jamie is prefilled for this demo; edit the details as you like.')}</p><form id="profileForm" class="formgrid"><div class="full"><label for="name">${T('昵称','Name')}</label><input id="name" name="name" maxlength="30" value="${esc(state.name)}" required></div><div><label for="days">${T('常打时间','Preferred days')}</label><select id="days" name="days"><option value="weekend" ${state.days==='weekend'?'selected':''}>${T('周末','Weekend')}</option><option value="weekday" ${state.days==='weekday'?'selected':''}>${T('工作日','Weekday')}</option><option value="any" ${state.days==='any'?'selected':''}>${T('都可以','Flexible')}</option></select></div><div><label for="holes">${T('常打洞数','Usual holes')}</label><select id="holes" name="holes"><option value="9" ${state.holes==='9'?'selected':''}>9 ${T('洞','holes')}</option><option value="18" ${state.holes==='18'?'selected':''}>18 ${T('洞','holes')}</option><option value="both" ${state.holes==='both'?'selected':''}>${T('都可以','Both')}</option></select></div><div><label for="handicap">${T('差点（选填）','Handicap (optional)')}</label><input id="handicap" name="handicap" maxlength="12" value="${esc(state.handicap)}" placeholder="—"></div><div><label for="course">${T('常打球场（选填）','Home course (optional)')}</label><input id="course" name="course" maxlength="40" value="${esc(state.course)}" placeholder="—"></div><div class="full"><button class="primary" type="submit" style="width:100%">${state.issued?T('保存资料','Save profile'):T('确认并签发','Confirm & issue')}</button></div></form>${btn(T('返回','Back'),'back','secondary')}</section>`}
function fullCover(){const done=state.issued;return `<section class="cinema" id="cinema" aria-label="${T('护照封面自动打开','Passport cover automatically opens')}"><div class="cinema-book"><img src="assets/cover-gold.jpg" fetchpriority="high" decoding="sync" alt="${T('黑色小牛皮与香槟金箔护照封面','Black calfskin passport with champagne gold foil')}"><div class="light-sweep" aria-hidden="true"></div><div class="cover-reverse" aria-hidden="true"><span>GOLF PASSPORT</span></div></div><div class="cinema-caption"><span class="step">GOLF PASSPORT</span><p>${done?T('你的故事，从这一页开始。','Your story begins here.'):T('每位球手，都有自己的故事。','Every golfer has a story.')}</p><button class="text-button" data-action="skip-cinema">${T('跳过','Skip')}</button></div></section>`;}
function cover(){return `<section class="cover-stage"><span class="step">${state.issued?T('02 / 首次打开','02 / FIRST OPENING'):T('01 / 签发','01 / ISSUANCE')}</span><h1>${state.issued?T('你的Golf Passport','Your Golf Passport'):T('签发准备就绪','Ready to issue')}</h1><p class="sub">${T('每位球手，都有自己的故事。','Every golfer has a story.')}</p><div class="cover-art ${state.issued?'press':''}" id="paperCover"><img src="assets/cover-concept.png" alt="${T('黑色细纹皮革护照封面，橙色封边','Black leather passport cover with orange edging')}"></div><div class="headsmall">${T('演示编号','Demo ID')} · <span class="num">GP-00018</span> · <span class="num">${today}</span></div>${btn(T('打开护照','Open passport'),'open')}<p class="demo-label">${T('演示签发，不是官方身份或差点认证','Demo issuance, not official identity or handicap verification')}</p></section>`}
const row=(ic,title,sub,act)=>`<button class="row" data-action="${act}">${icon(ic)}<span class="text"><strong>${esc(title)}</strong>${sub?`<small>${esc(sub)}</small>`:''}</span>${icon('chevron','chev')}</button>`;
const expandRow=(ic,title,sub,content)=>`<details class="passport-detail"><summary class="row">${icon(ic)}<span class="text"><strong>${esc(title)}</strong>${sub?`<small>${esc(sub)}</small>`:''}</span>${icon('chevron','chev')}</summary><div class="detail-content">${content}</div></details>`;
const mini=(title,note,action)=>`<div class="detail-line"><span>${esc(title)}</span><small>${esc(note)}</small>${action?btn(T('查看','View'),action,'detail-action'):''}</div>`;
const goMain=section=>returnTarget+(returnTarget.includes('?')?'&':'?')+'passportEntry='+section;
const actionLink=(title,section)=>`<a class="detail-link" href="${goMain(section)}">${esc(title)}</a>`;
const field=(k,v)=>`<div class="data-row"><dt>${esc(k)}</dt><dd>${esc(v||'—')}</dd></div>`;
const day=()=>!state.days?'':state.days==='weekend'?T('周末','Weekend'):state.days==='weekday'?T('工作日','Weekday'):T('都可以','Flexible');
const holes=()=>!state.holes?'':state.holes==='both'?T('都可以','Both'):`${state.holes} ${T('洞','holes')}`;
function identity(){return `<div class="profile-top"><div>${!state.personal&&state.name==='Jamie'?'<img class="portrait-paper" src="assets/jamie.jpg" alt="Jamie">':state.avatarData&&/^data:image\/(png|jpeg|webp|gif);base64,/.test(state.avatarData)?'<img class="portrait-paper" src="'+esc(state.avatarData)+'" alt="">':'<div class="avatar-placeholder">'+icon('me')+'</div>'}<div class="signature">${!state.personal&&state.name==='Jamie'?'<img class="signature-art" src="assets/jamie-signature.svg" alt="Jamie">':esc(state.name)}</div></div><div><h2>${esc(state.name)}</h2><p style="font-size:13px;margin:0;color:#625549">${!state.personal&&state.name==='Jamie'?T('wegolf创始人','Founder of wegolf'):T('球手','Golfer')}</p><div class="paper-note" style="margin-top:18px">${T('演示编号','Demo ID')}<br><span class="num" style="font-size:19px;color:#040000">GP-00018</span></div></div></div><dl class="data-list">${field(T('常打时间','Preferred time'),[day(),state.time].filter(Boolean).join(' · '))}${field(T('常打洞数','Usual holes'),holes())}${field(T('打球水平','Playing level'),state.score)}${field(T('差点（未核验）','Handicap (unverified)'),state.handicap)}${field(T('常打城市','City'),state.city)}${field(T('常打球场','Home course'),state.course)}</dl>${expandRow('me',T('补充球友资料','More about me'),'',`<dl class="data-list">${field(T('球龄','Years playing'),state.golfYears)}${field(T('差点来源','Handicap source'),state.handicapType)}${field(T('打球节奏','Playing pace'),state.pace)}${field(T('同组水平偏好','Group skill level'),state.level)}${field(T('球局目的','Round purpose'),state.purpose)}${field(T('同组方式','Group type'),state.company)}</dl>${actionLink(T('编辑资料与分享范围','Edit profile & sharing'),'settings')}`)}<div class="page-bottom">${btn(T('完善我的资料','Complete my profile'),'conversation-settings')}</div>`}
function dna(){return `${row('review',T('神奇18题','Magic 18'),T('认识自己，也认识球友','Know yourself and your golf friends'),'magic-test')}${row('book','GBTI',T('高尔夫行为类型测试','Golfer Behavior Type Indicator'),'gbti-test')}`;}
function connections(){return `${expandRow('calendar',T('我的球局','My rounds'),T('下一场球，从这里相约','Your next round starts here'),mini(T('待确认','Awaiting confirmation'),T('暂无真实场次','No confirmed events'))+mini(T('已约球','Upcoming rounds'),T('暂无已约球局','No booked rounds'))+mini(T('历史球局','Past rounds'),T('暂无真实记录','No verified records'))+actionLink(T('找合适的球局','Find a suitable round'),'rounds'))}${expandRow('scorecard',T('同组记录','Shared rounds'),T('真实同组后生成','After a real round'),mini(T('共同球局','Rounds together'),T('暂无真实记录','No verified records'),'shared'))}${expandRow('chat',T('球友点评','Feedback'),T('记录球场上的相处体验','Reflect on your round'),mini(T('收到与发出的点评','Feedback received and given'),T('暂无真实点评','No genuine feedback'),'feedback'))}${expandRow('group',T('我的社群','My community'),T('社群兴趣 · 社群活动 · 社群积分','Interests · events · points'),mini(T('我的球友','My golfers'),T('暂无已确认球友','No confirmed golfers'),'my-friends')+mini(T('我的社群兴趣','Community interests'),Array.isArray(localData.community)&&localData.community.length?localData.community.join(' · '):T('尚未选择','Not selected'),'community-interest')+mini(T('社群活动与成员','Community events and members'),T('暂无已确认场次','No confirmed events'),'community-events')+mini(T('社群积分与贡献','Community points and contributions'),T('暂无真实积分记录','No verified points'),'community-points')+actionLink(T('发现感兴趣的球友社群','Discover your community'),'community'))}<div class="page-bottom">${btn(T('找合适的球局','Find a suitable round'),'rounds-entry')}</div>`;}
function stampedSeal(extra=''){return `<div class="stamp seal ${extra}" role="img" aria-label="${T('示例球场纪念章','Demo course commemorative seal')}"><img src="assets/course-seal.svg" alt=""><span class="seal-date">${today}</span></div>`;}
const courseStamps=[
 {id:'pine',name:'Pine Valley',zh:'松树谷',place:'New Jersey · USA',rank:1,date:'2024.03.15',holes:'18'},
 {id:'andrews',name:'St Andrews · Old Course',zh:'圣安德鲁斯老球场',place:'Scotland · UK',rank:3,date:'2024.06.15',holes:'18'},
 {id:'melbourne',name:'Royal Melbourne · West',zh:'皇家墨尔本西场',place:'Black Rock · Australia',rank:7,date:'2024.10.08',holes:'18'},
 {id:'tara',name:'Tara Iti',zh:'塔拉伊蒂',place:'Te Arai · New Zealand',rank:19,date:'2025.01.12',holes:'18'},
 {id:'hirono',name:'Hirono',zh:'广野球场',place:'Miki · Japan',rank:28,date:'2025.11.08',holes:'18'},
 {id:'ballybunion',name:'Ballybunion · Old',zh:'巴利巴宁老球场',place:'Kerry · Ireland',rank:29,date:today,holes:'18'},
 {id:'morfontaine',name:'Morfontaine',zh:'莫尔方丹',place:'Mortefontaine · France',rank:38,date:'',holes:'18'},
 {id:'shanqin',name:'Shanqin Bay',zh:'山钦湾',place:'Hainan · China',rank:64,date:'2026.04.10',holes:'18'},
 {id:'lofoten',name:'Lofoten Links',zh:'罗弗敦林克斯',place:'Gimsøysand · Norway',rank:66,date:'',holes:'18'},
 {id:'cabot',name:'Cabot St Lucia',zh:'卡博特圣卢西亚',place:'Cap Estate · St Lucia',rank:69,date:'',holes:'18'}
];
const collectedStamps=()=>state.personal?(state.stamped?[courseStamps[5]]:[]):[0,1,3,4,7,...(state.stamped?[5]:[])].map(i=>courseStamps[i]);
function collectionArt(c){return `<img class="collection-art" src="assets/stamps/${c.id}.png" alt="${esc(c.name)}" loading="eager">`;}
function journey(){const visited=collectedStamps();return `<div class="collection-heading"><div><span class="paper-note">${T('点亮你的梦想球场','Light up your dream courses')}</span><p class="collection-count"><span class="num">${visited.length.toString().padStart(2,'0')}</span><span>/ 10 ${T('座球场','courses')}</span></p></div><span class="collection-hint">${T('实印 · 模拟到访','Solid · demo visit')}<br>${T('虚印 · 尚未到访','Faint · not visited')}</span></div><div class="stamp-album world-album" aria-label="${T('全球球场印章收藏','World course stamp collection')}">${courseStamps.map((c,i)=>{const done=visited.includes(c);return `<button class="album-stamp stamp-${i+1} ${done?'visited':'unvisited'}" data-action="stamp-detail-${c.id}" aria-label="${esc(T(c.zh,c.name))} ${T(done?'模拟已去过':'尚未到访',done?'Demo visit':'Not visited')}">${collectionArt(c)}<span class="stamp-date">${done?c.date:T('未到访','NOT VISITED')}</span></button>`}).join('')}</div><p class="collection-footnote">${T('GOLF世界百佳2025–26 · 每国取最高排名 · 原创示意','GOLF World Top 100 2025–26 · one per country · original concepts')}</p><div class="page-bottom journey-actions">${btn(state.stamped?T('回看最新印章','Revisit latest stamp'):T('体验球场盖章','Try course stamp'),'stamp')}<button class="tour-link" data-action="tour">${icon('flag')}<span>Tour</span></button></div>`;}
function growth(){return `${expandRow('book',T('我的课程','My lessons'),T('找到适合自己的学习方式','Find your next lesson'),mini(T('下次课程','Next lesson'),T('暂无已确认课程','No confirmed lessons'),'lesson')+mini(T('课程进度与教练反馈','Progress and coach feedback'),T('完成实际课程后记录','Recorded after completed lessons')))}${row('promote',T('破百之路','Breaking 100'),T('挑战你的下一阶段','Challenge your next milestone'),'breaking-test')}${row('trophy',T('快问快答','Golf Quiz'),T('在趣味挑战中积累高尔夫知识','Build golf knowledge through challenges'),'quiz-test')}${expandRow('review',T('练习日志','Practice log'),T('记录练习与感受','Record progress'),mini(T('我的练习','My practice'),state.practiceNote||T('尚未记录','No notes'),'practice'))}<div class="page-bottom">${btn(T('进入学院','Explore the Academy'),'academy')}</div>`;}
function dragControl(closed=false){return `<button class="passport-grip" data-action="${closed?'reopen-book':'close-book'}" aria-label="${closed?T('打开护照','Open passport'):T('合上护照','Close passport')}"><span class="grip-bar" aria-hidden="true"></span></button>`;}
function closedBook(){return `<section class="book-shell closed-shell"><button class="closed-cover" data-action="reopen-book" aria-label="${T('打开护照','Open passport')}"><img src="assets/cover-fitted.jpg" alt="${T('wegolf黑橙护照','wegolf black and orange passport')}">${coverMark()}</button></section><footer class="foot">${dragControl(true)}</footer>`;}
function book(turn){const ch=chapters(), index=state.page, sections=[identity,dna,connections,growth,journey];return `<nav class="tabs" role="tablist" aria-label="${T('护照章节','Passport chapters')}">${ch.map((x,i)=>`<button role="tab" aria-selected="${i===index}" data-page="${i}">${x}</button>`).join('')}</nav><div class="book-shell"><article class="page ${index===4?'journey-page':index===0?'identity-page':''} ${turn?'turn':''}" id="leaf" role="tabpanel"><div class="page-head"><h1>${ch[index]}</h1><span class="num page-no">${String(index+1).padStart(2,'0')} / 05</span></div><p class="chapter-note">${chapterNotes()[index]}</p>${sections[index]()}</article></div><footer class="foot">${dragControl()}<div class="nav-icons"><button data-action="prev" aria-label="${T('上一页','Previous page')}" ${index===0?'disabled':''}>${icon('back')}</button><button data-action="next" aria-label="${T('下一页','Next page')}" ${index===4?'disabled':''}>${icon('chevron')}</button></div></footer>`}
const flagObserver=new ResizeObserver(es=>{for(const {target} of es){const w=target.offsetWidth,h=target.offsetHeight;if(w&&h&&typeof flagOutline==='function')target.style.setProperty('--flag-shape','path("'+flagOutline(w,h)+'")')}});
function applyFlags(){document.querySelectorAll('.primary').forEach(el=>flagObserver.observe(el))}
function render(turn=false){clearTimeout(introTimer);if((state.stage==='intro'||state.stage==='issuance')&&state.issued){state.stage='book';state.page=0;render(false);coverTurn(false,true);return}flagObserver.disconnect();document.documentElement.lang=state.lang==='en'?'en':'zh-CN';app.innerHTML=(state.stage==='intro'||state.stage==='issuance')?fullCover():header()+(state.stage==='start'?start():state.stage==='form'?form():state.stage==='cover'?cover():state.stage==='closed-book'?closedBook():book(turn));applyFlags();app.classList.toggle('has-book',state.stage==='book'||state.stage==='closed-book');if(state.stage==='intro'||state.stage==='issuance'){
 app.classList.add('is-cinema');if(state.issued){app.insertAdjacentHTML('afterbegin','<div class="intro-inner" inert>'+header()+book(false)+'</div>');applyFlags()}const cinema=$('#cinema'),img=cinema.querySelector('img');
 let started=false;const finish=()=>{if(!cinema.isConnected)return;state.page=0;show(state.issued?'book':'form')};
 const startAnimation=()=>{if(started||!cinema.isConnected)return;started=true;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!cinema.isConnected)return;cinema.classList.add('loaded');if(matchMedia('(prefers-reduced-motion: reduce)').matches){introTimer=setTimeout(finish,1200);return}introTimer=setTimeout(()=>{if(!cinema.isConnected)return;cinema.classList.add('ready');cinema.addEventListener('animationend',e=>{if(e.target===cinema&&e.animationName==='book-camera')finish()});introTimer=setTimeout(finish,1700)},1200)}))};
 const fail=()=>{if(cinema.isConnected){cinema.classList.add('loaded');introTimer=setTimeout(finish,1200)}};
 if(img.decode)img.decode().then(startAnimation).catch(()=>{if(img.complete&&img.naturalWidth)startAnimation();else if(img.complete)fail();else{img.addEventListener('load',startAnimation,{once:true});img.addEventListener('error',fail,{once:true})}});else if(img.complete){img.naturalWidth?startAnimation():fail()}else{img.addEventListener('load',startAnimation,{once:true});img.addEventListener('error',fail,{once:true})}return}app.classList.remove('is-cinema');bindBookDrag();if(state.stage==='book'){let active=app.querySelector('[aria-selected=true]');active?.scrollIntoView({block:'nearest',inline:'center'});let leaf=$('#leaf');leaf.addEventListener('touchstart',e=>{swipeStart=[e.touches[0].clientX,e.touches[0].clientY]}, {passive:true});leaf.addEventListener('touchend',e=>{if(!swipeStart)return;let x=e.changedTouches[0].clientX-swipeStart[0],y=e.changedTouches[0].clientY-swipeStart[1];swipeStart=null;if(Math.abs(x)>65&&Math.abs(x)>1.6*Math.abs(y))setPage(state.page+(x<0?1:-1))},{passive:true})}}
function bindBookDrag(){
 const closed=state.stage==='closed-book',shell=app.querySelector('.book-shell');
 if(!shell||(!closed&&state.stage!=='book'))return;
 for(const handle of app.querySelectorAll('.passport-grip,.closed-cover')){
  let start=null,moved=false;
  handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;start=e.clientY;moved=false;shell.classList.add('dragging')});
  handle.addEventListener('pointermove',e=>{if(start===null)return;const delta=e.clientY-start,amount=Math.max(0,Math.min(1,(closed?-delta:delta)/120));if(Math.abs(delta)>8){moved=true;if(!handle.hasPointerCapture(e.pointerId))handle.setPointerCapture(e.pointerId)};shell.style.setProperty('--drag-progress',amount)});
  const finish=e=>{if(start===null)return;const delta=e.clientY-start,commit=(closed?-delta:delta)>55;start=null;shell.classList.remove('dragging');shell.style.removeProperty('--drag-progress');if(commit){e.preventDefault();action(closed?'reopen-book':'close-book')}};
  handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',()=>{start=null;shell.classList.remove('dragging');shell.style.removeProperty('--drag-progress')});
  handle.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
 }
}
function modal(title,body){lastFocus=document.activeElement;dc.innerHTML=`<h2>${esc(title)}</h2>${body}`;$('#dialog-close').textContent=T('关闭','Close');dlg.showModal();applyFlags()}
function close(){if(dlg.open)dlg.close();}
dlg.addEventListener('close',()=>lastFocus?.focus?.());
$('#dialog-close').addEventListener('click',close);
const notice=(title,txt)=>modal(title,`<p>${esc(txt)}</p>`);
function toast(text){let d=document.createElement('div');d.className='toast';d.role='status';d.textContent=text;document.body.append(d);setTimeout(()=>d.remove(),2200)}
function action(a){
 if(a.startsWith('stamp-detail-')){const c=courseStamps.find(x=>x.id===a.slice(13));if(!c)return;const done=collectedStamps().includes(c);modal(T(c.zh,c.name),`<div class="stamp-detail-art ${done?'':'unvisited'}">${collectionArt(c)}</div><p class="stamp-detail-name">${esc(c.name)}<br><small>${esc(c.place)}</small></p><dl class="data-list">${field(T('世界排名（GOLF 2025–26）','World rank (GOLF 2025–26)'),'#'+c.rank)}${field(T('球局日期','Round date'),done?c.date:'—')}${field(T('记录类型','Record type'),done?T('模拟经历 · 未核验','Sample round · unverified'):T('尚未到访','Not visited'))}</dl><p class="paper-note">${T('原创概念图案，非官方印章。模拟记录不代表实际到访。','Original concept, not an official stamp. Demo records do not represent actual visits.')}</p>`);return}

 switch(a){
  case 'create':show('intro');break;
  case 'close-book':if(state.stage==='book')coverTurn(true);break;
  case 'reopen-book':if(state.stage==='closed-book')coverTurn(false);break;
  case 'skip-cinema':show(state.issued?'book':'form');break;
  case 'return-home':location.href=returnTarget;break;
  case 'conversation-settings':location.href=returnTarget+(returnTarget.includes('?')?'&':'?')+'settings=1';break;
  case 'back':if(!state.issued&&fromMagic){location.href=returnTarget;break}show(state.issued?'book':'start');break;
  case 'edit':close();show('form');break;
  case 'open':{let c=$('#paperCover');c.classList.add('opening');play('page');setTimeout(()=>{state.page=0;show('book')},matchMedia('(prefers-reduced-motion: reduce)').matches?0:430);break}
  
  case 'menu':modal(T('护照目录','Passport contents'),`${chapters().map((x,i)=>row(['me','review','group','promote','flag'][i],x,'','jump-'+i)).join('')}${btn(lang(),'language','secondary')}${btn(T('返回封面','Return to cover'),'cover','secondary')}${btn(T('重新体验','Replay demo'),'restart','secondary')}${fromMagic?btn(T('对话设置','Conversation settings'),'conversation-settings','secondary'):''}`);break;
  case 'language':close();state.lang=state.lang==='zh'?'en':'zh';render();break;
  case 'cover':close();show(state.issued?'issuance':'intro');break;
  case 'restart':close();state={...profileDefaults(),lang:state.lang};show('intro');break;
  case 'prev':setPage(state.page-1);break;case 'next':setPage(state.page+1);break;
  case 'magic-test':location.href=returnTarget;break;
  case 'gbti-test':location.href='https://wegolf-gbti-preview.hi-ashmu.chatgpt.site/prototype/#home';break;
  case 'quiz-test':location.href='https://wegolf-calm-v5-light.hi-ashmu.chatgpt.site';break;
  case 'breaking-test':toast(T('破百之路测试入口待接入','Breaking 100 test link not connected yet'));break;
  case 'magic':case 'answers':modal(T('神奇18题','Magic 18'),`<p>${T('本机已记录 '+Object.values(localData.answers||{}).filter(a=>!a.skipped).length+' 道回答。返回对话可回看本轮。','Saved answers on this device: '+Object.values(localData.answers||{}).filter(a=>!a.skipped).length)}</p><a class="primary" style="display:block;text-decoration:none" href="${returnTarget}">${T('打开神奇18题','Open Magic 18')}</a>`);break;
  case 'gbti':notice('GBTI',T('高尔夫行为类型测试。当前暂未完成测评，正式结果待接入。','Golfer Behavior Type Indicator. No assessment results are connected yet.'));break;
  case 'partner':notice(T('理想球友','Ideal playing partner'),T('完成神奇18题后，此处可以显示用户自愿保存的回答。当前没有导入数据。','After Magic 18, answers selected by the golfer can appear here. No data imported.'));break;
  case 'rhythm':notice(T('打球节奏','Round rhythm'),state.personal&&state.pace?state.pace:T('尚未确认实际打球节奏，可在对话设置中补充。','Confirm actual playing pace in conversation settings.'));break;
  case 'invite':notice(T('球友邀请','Golf invitation'),T('正式版本可由神奇18题制作邀请并分享。本演示不发送外部消息。','The live experience can make and share invitations through Magic 18. Nothing is sent in this demo.'));break;
  case 'exchange':modal(T('一起交换护照','Exchange passports'),`<div class="mini-card"><img src="assets/jamie.jpg" alt="Jamie"><div><strong>${esc(state.name)}</strong><span>${T('我的演示护照','My demo passport')}</span></div></div><div class="mini-card">${icon('me')}<div><strong>${T('示例球友','Demo golfer')}</strong><span>${T('仅演示双方确认','Simulated mutual consent')}</span></div></div><p>${T('仅模拟交换昵称与打球偏好，真实关系仍须双方确认。','Simulates sharing nickname and playing preferences. Real connections require both parties’ consent.')}</p>${btn(T('模拟双方同意','Simulate mutual consent'),'confirm-exchange')}`);break;
  case 'confirm-exchange':state.connected=true;close();play('exchange');state.page=2;render();toast(T('演示交换已完成','Demo exchange complete'));break;
  case 'shared':notice(T('同组记录','Shared rounds'),T('待真实到场与确认后生成球局关联。','Records appear after real attendance and confirmation.'));break;
  case 'rounds-entry':location.href=goMain('rounds');break;
  case 'my-friends':notice(T('我的球友','My golfers'),T('真实同组与双方确认的球友会在这里沉淀。暂无已确认球友。','Confirmed golfing friends will appear here. No confirmed friends yet.'));break;
  case 'community':modal(T('我的社群','My community'),`<p>${T('在一场球里认识，在一场场真实的相遇中成为朋友。','Meet through a round, become friends through real shared experiences.')}</p>${row('group',T('我的球友','My golfers'),T('暂无已确认球友','No confirmed golfers'),'my-friends')}${row('group',T('我的社群兴趣','Community interests'),Array.isArray(localData.community)&&localData.community.length?localData.community.join(' · '):T('尚未选择','Not selected'),'community-interest')}${row('calendar',T('社群活动','Community events'),T('暂无已确认场次','No confirmed events'),'community-events')}${row('medal',T('社群积分','Community points'),T('暂无真实积分记录','No verified points yet'),'community-points')}`);break;
  case 'community-interest':notice(T('我的社群兴趣','Community interests'),Array.isArray(localData.community)&&localData.community.length?localData.community.join(' · '):T('可在神奇18题的社群环节选择感兴趣的主题球局。','Choose the round themes you like in Magic 18.'));break;
  case 'community-events':notice(T('社群活动','Community events'),T('尚无已确认的真实活动场次。','No confirmed community events yet.'));break;
  case 'community-points':notice(T('社群积分','Community points'),T('这里记录经确认的社群参与与贡献。当前原型没有接入积分系统，也不产生积分。','Confirmed community participation and contributions belong here. This prototype does not connect to or award points.'));break;
  case 'feedback':notice(T('球友点评','Feedback'),T('球局结束后，可填写双方点评。当前暂无真实记录。','After a round, golfers can leave feedback. No live records yet.'));break;
  case 'stamp':modal(T('球场纪念章','Course stamp'),`<p>${T('体验一次模拟盖章。真实版本须有经确认的球局记录。','Try a simulated stamp. Real stamps require a confirmed round.')}</p>${`<div class="stamp-detail-art">${collectionArt(courseStamps[5])}</div><p class="stamp-detail-name">Ballybunion · Ireland</p>`}${btn(T('盖演示章','Stamp demo round'),'confirm-stamp')}`);break;
  case 'confirm-stamp':state.stamped=true;close();play('stamp');state.page=4;render();toast(T('演示纪念章已加入','Demo stamp added'));break;
  case 'academy':modal(T('wegolf高尔夫学院','wegolf Academy'),`<p>${T('每一次练习，都让你更了解自己的高尔夫。','Every practice helps you know your game.')}</p>${row('calendar',T('课程与教练','Lessons & coaches'),T('暂无已安排课程','No confirmed lessons'),'lesson')}${row('promote',T('破百之路','Breaking 100'),'','breaking-test')}${row('trophy',T('快问快答','Golf Quiz'),'','quiz-test')}${row('review',T('练习日志','Practice log'),'','practice')}`);break;
  case 'breaking':notice(T('破百之路','Breaking 100'),T('正式产品可衔接阶段目标与练习计划。','The live product can connect milestones and practice plans.'));break;
  case 'practice':modal(T('练习日志','Practice log'),`<p>${T('演示一次本地记录。','Try a local practice note.')}</p><label for="practice-note">${T('今天练了什么？','What did you practice?')}</label><textarea id="practice-note" maxlength="300" rows="4">${esc(state.practiceNote)}</textarea>${btn(T('保存演示记录','Save demo note'),'save-practice')}`);break;
  case 'save-practice':state.practiceNote=$('#practice-note').value.trim();close();toast(T('演示练习记录已保存（仅本次体验）','Demo note saved for this session'));break;
  case 'lesson':notice(T('下次课程','Next lesson'),T('尚未安排课程。','No lesson scheduled.'));break;
  case 'quiz':notice(T('快问快答','Golf Quiz'),T('未来接入答题、等级与真实成绩。','Future connection to quizzes, levels and actual scores.'));break;
  case 'tour':modal('wegolf Tour',`<p>${T('去不同的球场，认识不一样的球友。一场场真实的Tour，将成为你的高球旅程。','Discover new courses and golfers. Each actual Tour becomes part of your journey.')}</p>${expandRow('flag',T('梦想球场','Dream courses'),T('收藏想去与去过的球场','Wishlist and visited courses'),mini(T('已点亮','Lit up'),String(collectedStamps().length)+T('枚模拟印章',' demo stamps'))+mini(T('尚未到访','Not visited'),String(10-collectedStamps().length)+T('座球场',' courses')))}${expandRow('calendar',T('未来Tour','Upcoming tours'),T('暂无已确认场次','No confirmed events'),mini(T('主题巡回球局','Themed tours'),T('尚未发布真实场次','No real events published'),'tour-upcoming'))}${expandRow('history',T('我的Tour历程','My tour history'),T('暂无真实参与记录','No verified participation'),mini(T('真实球局记录','Verified round records'),T('待确认真实到场','Awaiting actual attendance'),'tour-history')+mini(T('历史球局补录','Add past rounds'),T('正式版本凭证核验后点亮','Future: verify proof before lighting up')))}`);break;
  case 'tour-upcoming':notice('Tour',T('尚无已确认场次，敬请期待。','No confirmed tour events yet.'));break;
  case 'tour-history':notice(T('我的Tour历程','My tour history'),T('真实参与后将在此记录，并点亮对应球场。','Completed confirmed tours will appear here and light up their courses.'));break;
  case 'badges':notice(T('荣誉徽章','Badges'),T('只有实际完成的挑战才会获得徽章。','Badges are earned only after completing real challenges.'));break;
  default:if(a.startsWith('jump-')){close();if(!state.issued){show('form');return}setPage(Number(a.slice(5)))}
 }
}
document.addEventListener('click',e=>{let p=e.target.closest('[data-page]');if(p){setPage(Number(p.dataset.page));return}let b=e.target.closest('[data-action]');if(b&&!b.disabled)action(b.dataset.action)});
document.addEventListener('submit',e=>{if(e.target.id==='profileForm'){e.preventDefault();const fd=new FormData(e.target);const n=(fd.get('name')||'').trim();if(!n){$('#name').focus();return}for(const k of ['name','days','holes','handicap','course'])state[k]=String(fd.get(k)||'').trim();if(state.issued){show('book');toast(T('资料已更新','Profile updated'))}else{state.issued=true;show('issuance')}}});
document.addEventListener('keydown',e=>{if(state.stage==='book'&&!dlg.open&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){if(e.key==='ArrowRight'){e.preventDefault();setPage(state.page+1)}else if(e.key==='ArrowLeft'){e.preventDefault();setPage(state.page-1)}}});
render();
