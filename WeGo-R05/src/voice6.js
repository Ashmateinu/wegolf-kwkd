// The gesture owner calls begin after a stationary hold, end on release or exit.
// Consent lasts only in this document. Confirming it never opens the microphone.
window.wireVoiceOrb=(()=>{
 let enabled=false;
 return function wireVoiceOrb(b,cb){
  const input=document.getElementById('say'),hint=document.querySelector('.orbHint [data-voice-status]');
  const idle=hint?.textContent||'', Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  let active=null,live=true,notice;
  const home=()=>live&&b.isConnected&&input?.isConnected&&!document.hidden&&page==='home'&&!modal;
  function status(message=idle,temporary=false){
   clearTimeout(notice);
   if(hint)hint.textContent=message;
   if(temporary)notice=setTimeout(()=>status(),3200)
  }
  function dialog(reason){
   if(!home())return;
   const setup=!reason;
   const explanation=setup?'启用后，再次按住球说话，球内松手停止，球外松手取消。':reason;
   const privacy=setup?'浏览器会调用麦克风，音频可能交由其语音服务处理。识别文字只追加到草稿，由你确认发送。':'原有草稿已保留。可以直接打字，也可以试用示例。';
   sheet(setup?'按住球说话':'这次没能转成文字',
    '<p>'+explanation+'</p><small>'+privacy+'</small>'+
    actions(setup?main('启用按住说话','orbEnable'):main('直接打字','orbType'),
            setup?btn('直接打字','orbType'):btn('填入示例','orbSample')),'orbVoice');
   const body=layer.querySelector('.sheetBody');
   body.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.a;
    if(!body.isConnected||!['orbEnable','orbType','orbSample'].includes(action))return;
    e.stopPropagation();closeSheet();
    if(!home())return;
    if(action==='orbEnable'){
     enabled=true;b.focus({preventScroll:true});status('再按住球，就可以说话了',true);return
    }
    if(action==='orbSample')append('明晚七点半，南山模拟器，想自己练。',true);
    input.focus()
   })
  }
  function append(words,sample=false){
   const draft=input.value,join=draft&&!/[\s，。！？、,.!?]$/.test(draft)?'，':'';
   const next=draft+join+words;
   if(input.maxLength>0&&next.length>input.maxLength){
    toast('输入框剩余字数不足，已保留原草稿');return
   }
   input.value=next;
   input.dispatchEvent(new Event('input',{bubbles:true}));
   status(sample?'已填入示例，可编辑':'已追加到草稿，可编辑',true);
   cb?.()
  }
  function reset(abort=false){
   const run=active;active=null;
   clearTimeout(run?.timer);delete b.dataset.speaking;status();
   if(abort&&run?.rec)try{run.rec.abort()}catch{}
  }
  function finish(run,reason){
   if(active!==run)return;
   run.done=true;run.reason=reason;
   delete b.dataset.speaking;
   if(!run.released){status('松手结束 · 移出取消');return}
   reset();
   if(!home())return;
   if(reason)return dialog(reason);
   if(!run.words)return dialog('没有听清，可以再试一次。');
   append(run.words)
  }
  function begin(){
   if(!home())return;
   reset(true);
   const run=active={words:'',released:false,done:false};
   if(!Recognition||!enabled){status(Recognition?'松手查看语音设置':'松手查看输入方式');return}
   const current=()=>active===run&&!run.done&&home();
   try{
    const rec=run.rec=new Recognition();
    rec.lang='zh-CN';rec.continuous=true;rec.interimResults=false;
    status('正在打开麦克风…');
    rec.onstart=()=>{
     if(!current()||run.released){try{rec.abort()}catch{}return}
     b.dataset.speaking='1';status(run.away?'仍在听 · 松手取消':'正在听 · 松手停止 · 滑出取消');GolfMotion.listen()
    };
    rec.onresult=e=>{
     if(!current())return;
     run.words=Array.from(e.results).filter(r=>r.isFinal!==false).map(r=>r[0].transcript).join('').trim()
    };
    rec.onerror=e=>{
     if(!current())return;
     const denied=['not-allowed','service-not-allowed'].includes(e.error);
     if(denied)enabled=false;
     finish(run,denied?'浏览器未允许语音输入。':e.error==='no-speech'?'没有听清，可以再试一次。':'语音服务暂时不可用。')
    };
    rec.onend=()=>{if(current())finish(run)};
    rec.start()
   }catch{finish(run,'当前浏览器无法启动语音识别。')}
  }
  function end(cancel=false){
   const run=active;
   if(!run)return;
   if(cancel||!home()){reset(true);if(home())status('已取消，草稿未变',true);return}
   if(run.released)return;
   run.released=true;
   if(run.done)return finish(run,run.reason);
   if(!run.rec){reset();return dialog(Recognition?'':'当前浏览器不支持语音识别。')}
   delete b.dataset.speaking;status('正在转成文字…');
   run.timer=setTimeout(()=>{
    if(active!==run)return;
    reset(true);
    if(home())dialog('语音识别超时，请再试一次。')
   },6000);
   try{run.rec.stop()}catch{reset(true);dialog('语音服务暂时不可用。')}
  }
  const interrupt=()=>{if(active)reset(true)};
  const hidden=()=>{if(document.hidden)interrupt()};
  const overlay=new MutationObserver(()=>{if(modal)interrupt()});
  overlay.observe(layer,{childList:true});
  document.addEventListener('visibilitychange',hidden);
  window.addEventListener('pagehide',interrupt);
  input?.addEventListener('input',interrupt);
  function aim(away){
   if(!active||active.released)return;
   active.away=away;
   status(away?(b.dataset.speaking?'仍在听 · 松手取消':'松手取消'):(b.dataset.speaking?'正在听 · 松手停止':'松手结束'))
  }
  return {begin,end,aim,cleanup(){
   live=false;reset(true);overlay.disconnect();
   document.removeEventListener('visibilitychange',hidden);
   window.removeEventListener('pagehide',interrupt);
   input?.removeEventListener('input',interrupt)
  }}
 }
})();
