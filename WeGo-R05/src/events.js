const actLog=(who,t)=>{if(s)s.log.push([who,t])};

const editable=()=>s&&['ask','review','empty','rec','search','order'].includes(s.step);
function addWords6(t,options={}){
 const e=$('#say');if(!e)return;
 const range=options.range;
 const next=range?e.value.slice(0,range.start)+t+e.value.slice(range.end):e.value+(e.value?'，':'')+t;
 if(next.length>e.maxLength)return toast('已保留草稿，剩余字数不足。');
 if(next!==e.value){e.value=next;e.dispatchEvent(new Event('input',{bubbles:true}))}
 if(options.focus!==false)e.focus();
}
function useQuickReply6(token,field,index){
 if(modal||page!=='chat'||!s||s.step!=='ask')return;
 const spec=quickReplySpec6(),item=spec?.choices[+index],e=$('#say');
 if(!e||!spec||token!==spec.token||!item||item.field!==field)return;
 const current=quickReplyScan6(e.value,field);
 if(e.value.trim()){
  if(current.blocked)return toast('草稿里已有相关描述，可直接修改。');
  if(current.value!==parseGolf(item.text).patch[field])addWords6(item.text,{range:current.span,focus:false});
  return toast('已保留草稿，点发送后继续。');
 }
 return startPrompt(item.text);
}
function stopVoice6(){
 const r=window.recognizing;window.recognizing=null;
 if(!r)return;
 try{r.abort()}catch{}
}
function suspend6(){
 if(window.recognizing){stopVoice6();closeSheet()}
 persistInput6()
}
window.addEventListener('pagehide',suspend6);
function transcribe(){
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!R)return openSheet('unsupported');
 sheet('在听，请说…','<div class="listen">'+ball(68)+'</div>'+actions(btn('停止并返回','close')));
 try{let r=new R();window.recognizing=r;r.lang='zh-CN';r.onresult=e=>{if(window.recognizing!==r)return;window.recognizing=null;closeSheet();addWords6(e.results[0][0].transcript)};r.onerror=r.onend=()=>{if(window.recognizing!==r)return;window.recognizing=null;openSheet('unsupported')};r.start()}catch(e){window.recognizing=null;openSheet('unsupported')}
}
function command(a){
 if(tickAll4()&&!['send','home','games','close'].includes(a))return;
 if(page==='home'&&['send','weekly','guide'].includes(a))GolfMotion.rememberPoint();
 const [key,k,...args]=a.split(':');const v=args.join(':');
 if(a.startsWith('f-'))return page==='chat'&&s&&(s.f||s.step==='fill')?fillAction(a):undefined;
 if(['edit','set','apply','clearPrefs','pick','useTime','otherTime','excludeGo','recover','find'].includes(key)&&page!=='home'&&!(page==='chat'&&editable()))return;
 if(['apply','clearPrefs','set'].includes(key)&&modal!=='edit')return;
 if(key==='excludeGo'&&(modal!=='exclude'||!['rec','order'].includes(s?.step)))return;
 if(key==='send'&&(!$('#say')||modal))return;
 
 if(page==='chat'&&s){
  if(key==='pair'||['played','private','mutual','scheduled','found','finished','withdraw','expired','remember','met','nextRound'].includes(a))return pairAction(a);
  if(bookingKeys.has(key))return bookingAction(a);
 }
 switch(key){
 case 'close':return closeSheet(true);
 case 'home':return home();
 case 'engineeringLab':location.href='engineering/index.html';return;
 case 'privacyLab':location.href='engineering/privacy-lab.html';return;
 case 'back6':return back6();
 case 'magic03':return magicAction03(k,v);
 case 'weekly':if(textbuf.trim())return command('seed:0');return startPrompt(prompts[0][2],true);
 case 'guide':if(textbuf.trim())return startPrompt(textbuf);fresh({...S.district?{area:S.district}:{},...pref});s.magicGuide03=true;return route('我是 WeGo，你的 wegolf 约球搭子。我们一起把这场球安排好。没想好的可以先跳过。');
 case 'seed':if(textbuf.trim()){return sheet('保留正在写的内容？','<p>可以继续写，也可以把示例放进输入框再修改。</p>'+actions(main('换成示例','useSeed:'+k),btn('继续写','close')))}return command('useSeed:'+k);
 case 'useSeed':closeSheet();textbuf=prompts[+k][2];if(S.district)textbuf=textbuf.replace(/南山|龙岗|福田/,S.district);$('#say').value=S.homeDraft=textbuf;adjustInput();save();$('#say').focus();return;
 case 'resumeStep':s.answer='';return render();
 case 'passport':if(page==='passport')return;if(page==='chat')s.draft=textbuf;S.passportView={open:false,page:S.passportView?.page||0};page='passport';textbuf='';return render();
 case 'games':if(page==='chat')s.draft=textbuf;page=a;textbuf='';return render();
 case 'open':return openSession(k);
 case 'area':if(k===undefined)return openSheet(a);S.district=k;delete pref.area;return render();
 case 'swap':deck=1-deck;return render();
 case 'example':return startPrompt(demo[+k][3],true);
 case 'cycleIdea':return nextIdea();
 case 'tune':return showTuning();
 case 'motion':return showOrbDemo();
 case 'tone':if(modal==='motion'&&ballScenes[k]){stopOrbDemo();$('[data-a="playTones"]').textContent='连续播放';scene5(+k)}return;
 case 'runScene':if(modal!=='motion')return;{const intent=ballScenes[slide5][3];closeSheet();return command(intent)}
 case 'playTones':if(modal==='motion')animateList5();return;
 case 'tryBall':home();GolfMotion.tap();return;
 case 'jump':return initDemo4(k);
 case 'send':{let t=$('#say')?.value.trim();if(!t&&!Object.keys(pref).length){if(page==='home')return command('guide');$('#say').focus();return toast(hintText())}return startPrompt(t||'')}
 case 'ease':return chooseEase6(k);
 case 'quickReply':return useQuickReply6(k,args[0],args[1]);
 case 'previewProof13':if(page==='chat'&&['ask','review'].includes(s?.step))return proof13(true);return;
 case 'rank13':if(page==='chat'&&s?.step==='rec'&&!s.paid&&softRank13()){
  const open=document.querySelector('.matchCardR02 .proofInline13')?.open;
  s.skipSortStyle13=!s.skipSortStyle13;
  const group=pickGroup13();
  if(group!==s.group){clearRoster();s.group=group}
  render();if(open){const details=document.querySelector('.matchCardR02 .proofInline13');if(details)details.open=true}
  document.querySelector('[data-a=rank13]')?.focus({preventScroll:true});return
 }return;
 case 'conditionsRead':if(page==='chat'&&s?.paid&&!s.f){const p=s.confirmed;return sheet('查看约球条件','<p>'+esc(p?describeConfirmed6(p)||'没有已确认条件':'没有保存已确认条件')+'</p><small>只读 · 不修改本局或费用</small>'+actions(btn('返回本局','close')),'conditionsRead')}return;
 case 'sample':closeSheet();return addWords6('明晚七点半，南山模拟器，打两小时，我想自己练。');
 case 'startMic':return transcribe();
 case 'set':if(String(val(draft,k))===v){delete draft[k==='hand'?'left':k];if(k==='kind'){delete draft.holes;delete draft.duration}}else setVal(draft,k,v);return editor();
 case 'clearPrefs':draft={};return editor();
 case 'apply':if(page==='home'){pref=copy(draft);render();if(!textbuf&&Object.keys(pref).length)$('#say').placeholder=describe(pref);return toast('已更新，点发送开始找局')}
 remember('更新约球条件');
 if(s.conflict&&draft[s.conflict[2]]!=null)delete s.conflict;
 patch(draft,true);s.msg='按修改后的条件继续。';actLog('条件',describe(s.p));return route();
 case 'pick':{let p=copy(s.p);setVal(p,k,v);patch(p,true);return route()}
 case 'useTime':if(!$('#quick').value)return toast('请选择时间');return command('pick:time:'+$('#quick').value);
 case 'undo':if(editable()&&s.history.length){s.p=s.history.pop();delete s.conflict;s.rev++;s.reconfirm=!!s.parent&&sig(s.p)!==s.initial;clearRoster();s.change='已恢复上一版条件。';return route()}return;
 case 'toggleQuiz':S.quiz=!S.quiz;if(!S.quiz)S.sessions.forEach(x=>x.quiz=false);render();return toast(S.quiz?'下次约球可用于追问':'已停用');
 case 'doReset':origin6='home';originY6=0;spinIdea=0;textbuf='';S={sessions:[],n:0,idx:null,district:'',quiz:false};s=null;deck=0;pref={};return home();
 case 'find':return route();
 case 'switch':return swapGroup();
 case 'excludeGo':clearRoster();if(!s.blocked.includes(s.group))s.blocked.push(s.group);s.group=1-s.group;return route();
 case 'recover':s.blocked=[];return command('find');
 case 'display':s.show=!s.show;save();render();return toast(s.show?'本局显示头像和昵称':'已隐藏头像和昵称');
 case 'verify':if(s.step==='review'){if(s.last)remember('确认本次约球条件');return verify4()}return;
 case 'soften':if(s.step==='review'){remember('球风只当偏好');patch({soft:['vibe','style']});return route('已改成偏好。其他要求不变。')}return;
 case 'earn':if(modal==='points'&&!S.redeemed&&!S.point){S.point=true;render();return openSheet('points')}return;
 case 'redeem':if(modal==='points'&&S.point&&!S.redeemed){S.point=false;S.redeemed=true;render();return openSheet('points')}return;
 default:return openSheet(a)
 }
}
document.addEventListener('click',e=>{if(e.target.classList.contains('shade'))return closeSheet(true);const b=e.target.closest('button[data-a]');if(b&&b.isConnected&&!b.disabled&&(!modal||layer.contains(b)))command(b.dataset.a)});
document.addEventListener('input',e=>{if(e.target.id==='say'){textbuf=e.target.value;persistInput6();adjustInput();syncQuickReplies6();}if(e.target.id==='time'){delete draft.period;if(e.target.value)setVal(draft,'time',e.target.value);else delete draft.time}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&modal)closeSheet(true);
 if(e.key==='Enter'&&e.target.id==='say'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();command('send')}
 if(e.key==='Tab'&&modal){const all=[...layer.querySelectorAll('button,input,a[href]')];if(e.shiftKey&&document.activeElement===all[0]){e.preventDefault();all[all.length-1].focus()}else if(!e.shiftKey&&document.activeElement===all[all.length-1]){e.preventDefault();all[0].focus()}}
});
setInterval(tickAll4,500);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend6();else tickAll4()});
window.addEventListener('pageshow',tickAll4);
tickAll4();
if(location.hash==='#weekly')command('weekly');else{render();if(location.hash==='#tune')showTuning();else if(location.hash==='#inspiration')openSheet('showcase');else if(location.hash==='#check')openSheet('showcase');else if(location.hash==='#motion')showOrbDemo()}
window.addEventListener('hashchange',()=>{if(location.hash==='#tune')showTuning();else if(location.hash==='#inspiration')openSheet('showcase');else if(location.hash==='#check')openSheet('showcase');else if(location.hash==='#motion')showOrbDemo()});

