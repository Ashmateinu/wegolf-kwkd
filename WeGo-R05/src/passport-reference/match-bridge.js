'use strict';
// The source book's chapters and assets are retained. This bridge adapts the
// page information and connects its actions to this matching session.
const matchChannel='wegolf-passport';
const matchTarget=location.protocol==='file:'?'*':location.origin;
const matchFields=['name','bio','city','score','days','holes','time','handicap','course','golfYears','pace','level','purpose','company','handicapType','hand'];
let matchData={sessions:[],points:{available:false,redeemed:false}},matchInitialized=false;
function matchSend(type,extra={}){if(window.parent!==window)window.parent.postMessage({channel:matchChannel,type,...extra},matchTarget)}
function matchAction(action,id){matchSend('action',{action,...(id==null?{}:{id})})}
function matchView(){return {open:state.stage!=='closed-book',page:Number.isInteger(state.page)?state.page:0}}
function matchProfile(){return Object.fromEntries(matchFields.map(k=>[k,String(state[k]||'')]))}
function matchField(k,v){return field(k,v).replace('class="data-row"','class="data-row'+(v==null||String(v).trim()===''?' is-unfilled':'')+'"')}
const matchOriginalRender=render;
render=function(turn=false){matchOriginalRender(turn);if(matchInitialized)matchSend('view',{view:matchView()})};
function matchPoints(){return matchData.points.redeemed?T('饮品已核销 · 演示','Drink redeemed · demo'):matchData.points.available?T('1 分可用 · 演示','1 point available · demo'):T('暂无贡献积分','No contribution points')}
function matchRows(records,mode='state'){
 if(!records.length)return `<p class="match-record-note">${T('这里还没有本轮记录。','No records in this session yet.')}</p>`;
 return `<div class="match-rounds">${records.map(x=>row(mode==='stamp'?'flag':'scorecard',x.label||T('本次球局','Golf round'),mode==='stamp'?[x.stamp?T('活动章已收藏','Activity stamp saved'):T('本人已到场 · 可留章','Attended · stamp available'),x.played?T('已核实同场','Shared round confirmed'):'',x.memorial&&x.parent?T('又见面了','Met again'):''].filter(Boolean).join(' · '):x.stateLabel||T('待核对','To be checked'),'match-open-'+x.id)).join('')}</div>`
}
function matchAttendance(){return matchData.sessions.filter(x=>x.arrived)}
function matchShared(){return matchAttendance().filter(x=>x.played)}
function matchShowAttendance(){modal(T('我的足迹','My golf footprints'),matchRows(matchAttendance(),'stamp')+`<p class="match-record-note">${T('只记录本轮演示中核实的本人到场。活动章由你选择保存，不自动增加贡献积分。','Only confirmed attendance in this demo session appears here. Saving a stamp does not award points.')}</p>`)}
header=function(){return `<header class="header"><img class="logo" src="assets/wegolf-dark.png?v=2" alt="wegolf"><span class="kicker">GOLF PASSPORT</span><div class="tools"><button class="iconbutton" data-action="return-home" aria-label="${T('返回AI约球','Back to AI matching')}">${icon('back')}</button><button class="iconbutton" data-action="menu" aria-label="${T('更多','More')}">${icon('more')}</button></div></header>`};
identity=function(){return `<div class="profile-top"><div>${state.name==='Jamie'?'<img class="portrait-paper" src="assets/jamie.jpg" alt="Jamie">':state.avatarData&&/^data:image\/(png|jpeg|webp|gif);base64,/.test(state.avatarData)?'<img class="portrait-paper" src="'+esc(state.avatarData)+'" alt="">':'<div class="avatar-placeholder">'+icon('me')+'</div>'}<div class="signature">${state.name==='Jamie'?'<img class="signature-art" src="assets/jamie-signature.svg" alt="Jamie">':esc(state.name)}</div></div><div><h2>${esc(state.name)}</h2><p style="font-size:13px;margin:0;color:#625549">${state.name==='Jamie'?T('wegolf创始人','Founder of wegolf'):T('球手','Golfer')}</p><div class="paper-note" style="margin-top:18px">${T('演示编号','Demo ID')}<br><span class="num" style="font-size:19px;color:#040000">GP-00018</span></div></div></div><dl class="data-list">${matchField(T('常打时间','Preferred time'),[day(),state.time].filter(Boolean).join(' · '))}${matchField(T('常打洞数','Usual holes'),holes())}${matchField(T('打球水平','Playing level'),state.score)}${matchField(T('差点（未核验）','Handicap (unverified)'),state.handicap)}${matchField(T('常打城市','City'),state.city)}${matchField(T('常打球场','Home course'),state.course)}</dl>${expandRow('me',T('补充球友资料','More about me'),'',`<dl class="data-list">${matchField(T('球龄','Years playing'),state.golfYears)}${matchField(T('差点来源','Handicap source'),state.handicapType)}${matchField(T('打球节奏','Playing pace'),state.pace)}${matchField(T('同组水平偏好','Group skill level'),state.level)}${matchField(T('球局目的','Round purpose'),state.purpose)}${matchField(T('同组方式','Group type'),state.company)}</dl>${btn(T('编辑球友资料','Edit golfer profile'),'edit','detail-action')}`)}<div class="page-bottom">${btn(T('完善我的资料','Complete my profile'),'conversation-settings')}</div>`};
form=function(){
 const entry=(key,label)=>`<div><label for="${key}">${label}</label><input id="${key}" name="${key}" maxlength="40" value="${esc(state[key]||'')}" placeholder="${T('待填写','Not filled')}"></div>`;
 const select=(key,label,values)=>`<div><label for="${key}">${label}</label><select id="${key}" name="${key}"><option value="">${T('暂不填写','Leave blank')}</option>${values.map(([v,l])=>`<option value="${v}" ${state[key]===v?'selected':''}>${l}</option>`).join('')}</select></div>`;
 return `<section class="flow"><span class="step">GOLF PASSPORT</span><h1>${T('你的高尔夫身份','Your golf identity')}</h1><p class="muted">${T('只保存在本次演示标签页，不会改动神奇18题账号资料。','Saved only in this demo tab. Your Magic 18 account is unchanged.')}</p><form id="profileForm" class="formgrid"><div class="full"><label for="name">${T('昵称','Name')}</label><input id="name" name="name" maxlength="30" value="${esc(state.name)}" required></div>${select('days',T('常打日期','Preferred days'),[['weekend',T('周末','Weekend')],['weekday',T('工作日','Weekday')],['any',T('都可以','Flexible')]])}${select('holes',T('常打洞数','Usual holes'),[['9',T('9 洞','9 holes')],['18',T('18 洞','18 holes')],['both',T('都可以','Both')]])}${entry('city',T('常打城市','City'))}${entry('score',T('打球水平','Playing level'))}${entry('time',T('常打时段','Preferred time'))}${entry('hand',T('击球手','Playing hand'))}${entry('handicap',T('差点（未核验）','Handicap (unverified)'))}${entry('course',T('常打球场','Home course'))}${entry('golfYears',T('球龄','Years playing'))}${entry('handicapType',T('差点来源','Handicap source'))}${entry('pace',T('打球节奏','Playing pace'))}${entry('level',T('同组水平偏好','Group skill preference'))}${entry('purpose',T('球局目的','Round purpose'))}${entry('company',T('同组方式','Group type'))}<div class="full"><button class="primary" type="submit" style="width:100%">${T('保存本次资料','Save for this session')}</button></div></form>${btn(T('返回','Back'),'back','secondary')}</section>`
};
dna=function(){return `${row('review',T('神奇18题','Magic 18'),T('尚未记录答题结果','No answers recorded here'),'magic-test')}${row('book','GBTI',T('尚未记录测评结果','No assessment results recorded here'),'gbti-test')}`};
connections=function(){
 const records=matchData.sessions,upcoming=records.filter(x=>x.step==='ready'&&String(x.stateLabel).includes('可出发'));
 const pending=records.filter(x=>!x.arrived&&!['closed','ended','finished','forfeit','refund'].includes(x.step)&&!upcoming.includes(x));
 const historical=records.filter(x=>x.arrived||['closed','ended','finished','forfeit','refund'].includes(x.step));
 return `${expandRow('scorecard',T('同组记录','Shared rounds'),T('双方确认后记录','After mutual confirmation'),mini(T('共同球局','Shared rounds'),String(matchShared().length)+T(' 场已核实同场',' confirmed shared rounds'),'shared'))}${expandRow('chat',T('球友点评','Feedback'),T('记录球场上的相处体验','Reflect on your round'),mini(T('收到与发出的点评','Feedback received and given'),T('尚未记录点评','No feedback recorded'),'feedback'))}${expandRow('group',T('我的社群','My community'),T('同场记录 · 社群兴趣 · 贡献积分','Shared rounds · interests · contribution'),mini(T('我的球友','My golfers'),T('从已确认的同场记录查看','View confirmed shared rounds'),'my-friends')+mini(T('我的社群兴趣','Community interests'),T('尚未选择','Not selected'),'community-interest')+mini(T('社群活动与成员','Community events and members'),T('尚未记录活动','No events recorded'),'community-events')+mini(T('贡献积分','Contribution points'),matchPoints(),'community-points'))}<div class="page-bottom">${btn(T('找合适的球局','Find a suitable round'),'rounds-entry')}</div>`
};
journey=function(){return `<div class="collection-heading"><div><span class="paper-note">${T('收藏你的梦想球场','Discover your dream courses')}</span><p class="collection-count"><span class="num">00</span><span>/ 10 ${T('座球场 · 尚未到访','courses · not visited')}</span></p></div><span class="collection-hint">${T('球场灵感','Course inspiration')}<br>${T('不代表实际到访','Not an attendance record')}</span></div><div class="stamp-album world-album" aria-label="${T('梦想球场印章图集','Dream course stamp collection')}">${courseStamps.map((c,i)=>`<button class="album-stamp stamp-${i+1} unvisited" data-action="stamp-detail-${c.id}" aria-label="${esc(T(c.zh,c.name))} ${T('尚未到访','Not visited')}">${collectionArt(c)}<span class="stamp-date">${T('未到访','NOT VISITED')}</span></button>`).join('')}</div><p class="collection-footnote">${T('原创概念图案 · 未替你点亮任何球场','Original concept artwork · no courses marked visited')}</p><div class="page-bottom journey-actions">${btn(T('查看我的到场记录','My attendance records'),'match-attendance')}<button class="tour-link" data-action="tour">${icon('flag')}<span>Tour</span></button></div>`};
const matchOriginalAction=action;
action=function(a){
 if(a.startsWith('match-open-')){const id=Number(a.slice(11));if(matchData.sessions.some(x=>x.id===id))matchAction('open',id);return}
 if(a.startsWith('stamp-detail-')){const c=courseStamps.find(x=>x.id===a.slice(13));if(c)modal(T(c.zh,c.name),`<div class="stamp-detail-art unvisited">${collectionArt(c)}</div><p class="stamp-detail-name">${esc(c.name)}<br><small>${esc(c.place)}</small></p><p>${T('尚未到访。这是球场灵感与概念图案，没有写入你的到场记录。','Not visited. This is a concept illustration, not an attendance record.')}</p>`);return}
 switch(a){
  case 'return-home':return matchAction('home');
  case 'rounds-entry':return matchAction('games');
  case 'community-points':return matchAction('points');
  case 'save-practice':{
   const input=$('#practice-note');if(!input)return;
   state.practiceNote=input.value.trim().slice(0,300);matchSend('practice',{note:state.practiceNote});close();render(false);
   const detail=[...app.querySelectorAll('details')].find(x=>x.querySelector('[data-action="practice"]'));if(detail)detail.open=true;
   return toast(state.practiceNote?T('练习日志已保存，仅在当前标签页保留','Practice note saved in this tab'):T('练习日志已清空','Practice note cleared'));
  }
  case 'conversation-settings':case 'edit':close();return show('form');
  case 'back':return show('book');
  case 'cover':case 'restart':close();return show('closed-book');
  case 'menu':return modal(T('护照目录','Passport contents'),`${chapters().map((x,i)=>row(['me','review','group','promote','flag'][i],x,'','jump-'+i)).join('')}${btn(lang(),'language','secondary')}${btn(T('合上护照','Close passport'),'match-close','secondary')}${btn(T('返回AI约球','Back to AI matching'),'return-home','secondary')}`);
  case 'match-close':close();return state.stage==='book'?coverTurn(true):show('closed-book');
  case 'magic-test':case 'magic':case 'answers':return notice(T('神奇18题','Magic 18'),T('这本护照尚未记录神奇18题答案。可以先保留空白；不会自动填写球风或完成状态。','This passport has no Magic 18 answers. No profile or completion status is inferred.'));
  case 'gbti-test':case 'gbti':return notice('GBTI',T('这本护照尚未记录GBTI测评结果，不推断你的类型。','No GBTI assessment is recorded here. No type is inferred.'));
  case 'quiz-test':return notice(T('快问快答','Golf Quiz'),T('当前没有答题成绩记录。','No quiz results are recorded here.'));
  case 'shared':case 'my-friends':return modal(T('同组记录','Shared rounds'),matchRows(matchShared(),'stamp')+`<p class="match-record-note">${T('只展示本轮双方确认的同场经历，不展示单方再约选择或未授权姓名。','Only mutually confirmed rounds are shown. Private re-match choices and unapproved names remain hidden.')}</p>`);
  case 'match-attendance':case 'stamp':return matchShowAttendance();
  case 'confirm-stamp':return; // Stamps can only be saved through the matching flow's attendance gate.
  case 'exchange':case 'confirm-exchange':return notice(T('同组记录','Shared rounds'),T('球友关系来自实际同场与双方确认，不通过演示交换直接建立。','Relationships need shared attendance and mutual consent.'));
  case 'community':return modal(T('我的社群','My community'),row('group',T('同组记录','Shared rounds'),T('双方确认后记录','After mutual confirmation'),'shared')+row('medal',T('贡献积分','Contribution points'),matchPoints(),'community-points'));
  case 'tour':return modal('wegolf Tour',expandRow('flag',T('梦想球场','Dream courses'),T('尚未点亮球场','No visited courses'),mini(T('球场灵感','Course inspiration'),T('10 枚概念图案 · 全部未到访','10 concepts · all unvisited')))+expandRow('calendar',T('未来Tour','Upcoming tours'),T('暂无已确认场次','No confirmed events'),mini(T('主题巡回球局','Themed tours'),T('尚未记录场次','No events recorded'),'tour-upcoming'))+expandRow('history',T('我的Tour历程','My tour history'),T('尚未记录Tour经历','No tour history'),mini(T('本轮到场记录','Attendance this session'),String(matchAttendance().length)+T(' 次',' visits'),'match-attendance')));
 }
 return matchOriginalAction(a)
};
document.addEventListener('submit',e=>{
 if(e.target.id!=='profileForm')return;e.preventDefault();const data=new FormData(e.target),name=String(data.get('name')||'').trim();if(!name){$('#name').focus();return}
 for(const key of matchFields)if(data.has(key))state[key]=String(data.get(key)||'').trim().slice(0,key==='name'?30:40);
 state.personal=true;state.issued=true;matchSend('profile',{profile:matchProfile()});show('book');toast(T('已保存在本次演示标签页','Saved in this demo tab'))
});
window.addEventListener('message',e=>{
 if(e.source!==window.parent||e.origin!==location.origin||!e.data||e.data.channel!==matchChannel||e.data.type!=='init')return;
 const d=e.data.data;if(!d||typeof d!=='object')return;
 matchData={sessions:Array.isArray(d.sessions)?d.sessions.filter(x=>Number.isInteger(x.id)):[],points:{available:!!d.points?.available,redeemed:!!d.points?.redeemed}};
 state.practiceNote=typeof d.practice==='string'?d.practice.slice(0,300):'';
 const p=d.profile||{};for(const k of matchFields)if(typeof p[k]==='string')state[k]=p[k].slice(0,240);
 // The host's initial level is the beginner label; the reference's `level` means
 // preferred skill of companions. Do not silently turn one into the other.
 if(typeof p.score!=='string'){state.score=typeof p.level==='string'?p.level:'';state.level=''}
 state.days=({'周末':'weekend','平日':'weekday','工作日':'weekday','都可以':'any'})[state.days]||state.days;
 state.holes=({'9 洞':'9','9洞':'9','18 洞':'18','18洞':'18','都可以':'both'})[state.holes]||state.holes;
 state.personal=state.name!=='Jamie';state.issued=true;state.stamped=false;state.connected=false;
 const v=d.view;if(v&&typeof v.open==='boolean'&&Number.isInteger(v.page)&&v.page>=0&&v.page<=4){state.page=v.page;state.stage=v.open?'book':'closed-book'}
 matchInitialized=true;render(false)
});
render(false);matchSend('ready');
