// Conversational AI is read-only. A reviewed condition draft re-enters the existing flow.
const wegoRulesPrompt=startPrompt,wegoAnswerCurrent=answerCurrent,wegoCommand=command;
let wegoAIJob=null,wegoAISequence=0,wegoAIConsent=null;
const wegoAIAvailable=()=>window.WEGO_AI_ENABLED!==false;
const wegoAIEnabled=()=>wegoAIAvailable()&&page==='chat'&&s?.aiMode==='ai';
function wegoAIStamp(session){
 return JSON.stringify([session.id,session.rev,session.step,session.p,session.easePending,session.easeFocus,session.slots,session.venue,session.requestKey,session.paid,session.refunded,session.arrived,session.stamp,session.played,S.point,S.redeemed]);
}
function wegoAIPureConditions(t){
 if(!t||t.length>800||/(?:前一个|后一个|前者|后者|刚才|之前|那边|那里|那个|这个|这样|今天|今晚|今早|明天|明晚|明早|后天|下周|下星期|下个月|\d+月\d+|取消|退款|退费|退出|付款|支付|扣款|报名|签到|到场|盖章|积分|核销|同意|确认|补位|盲盒|每周一组|撤回|撤销|如果|假如|假设|要是|万一|[?？吗呢])/.test(t))return false;
 const parsed=parsedRequest(t,s?.p||{});
 return !parsed.intent&&!parsed.unknown&&!dialogueTopic6(t)&&Object.keys(parsed.patch).length>0;
}
function wegoEaseRules6(raw){
 const t=String(raw||'').normalize('NFKC').replace(/\s/g,'');
 const p=page==='chat'&&s?s.p:{...(S.district?{area:S.district}:{}),...pref};
 const v=parsedRequest(raw,p).patch;
 if(page==='chat'&&s?.easePending){
  if(!Object.keys(v).length&&(/离得近|离我近|就近|附近|安排简单|省事|省心|少等人/.test(t))&&
    !/不(?:在意|想|要).*(?:近|简单|省事|省心|少等)/.test(t))return true;
 }
 return (page==='home'||page==='chat'&&s?.step==='ask')&&
  /不(?:想|要)?太?折腾|少折腾|省心些?/.test(t)&&
  !['area','day','kind','time','budget'].some(k=>p[k]!=null||v[k]!=null);
}
function wegoAIApplyDraft(text){
 if(!s||page!=='chat'||modal||!editable())return;
 const input=$('#say');if(!input)return;
 if(textbuf.trim()&&textbuf.trim()!==text)return toast('先保留你正在写的内容，可发送后再填入条件。');
 textbuf=s.draft=text;input.value=text;s.aiConditionDraft=text;persistInput6();adjustInput();syncQuickReplies6();
 toast('已填入草稿。核对后点发送，才会应用条件。');
}
function wegoAIAbort(){
 if(!wegoAIJob)return;
 const job=wegoAIJob;wegoAIJob=null;wegoAISequence++;job.controller.abort();
 job.session.aiError='paused';job.session.aiSuggestion=null;
 job.session.answer='这次回答已暂停，已有条件保持不变。可以继续问我。';
}
answerCurrent=function(){
 if(wegoAIConsent?.session===s&&page==='chat')return '<p class="spoken">这句话要交给 DeepSeek V4.1 Flash 整理吗？</p><small>仅本次输入；不会发送历史、私人笔记、档案或付款信息。模型未配置就用规则，不会自动邀请或支付。</small><div class="actions"><button class="soft" data-wego-ai="allowOnce">本次允许</button><button class="lineBtn" data-wego-ai="denyOnce">直接用规则</button></div>';
 if(wegoAIEnabled()&&wegoAIJob?.session===s)return '<p class="spoken" role="status">正在理解你的意思…</p><small>已有条件先保留。</small>';
 let html=wegoAnswerCurrent();
 if(!wegoAIAvailable()||!s)return html;
 if(s.answer&&s.aiSuggestion&&editable())html+='<div class="actions"><button type="button" class="soft" data-wego-ai="draft">填入条件草稿</button></div><small>核对草稿后发送，才会应用；不会报名或付款。</small>';
 if(s.aiError&&s.aiLastRaw)html+='<div class="actions">'+(wegoAIEnabled()?'<button type="button" class="soft" data-wego-ai="retry">再试一次</button>':'')+'<button type="button" class="lineBtn" data-wego-ai="rules">用规则版继续这句话</button></div>';
 html+='<small class="wegoMode">'+(wegoAIEnabled()?'DeepSeek V4.1 Flash · <button type="button" class="link" data-wego-ai="modeRules">改用规则模式</button>':'规则模式 · DeepSeek V4.1 Flash 可选 · <button type="button" class="link" data-wego-ai="modeAI">选择 AI 模式</button>')+'</small>';
 return html;
};
function wegoAIRules(raw){
 if(s&&page==='chat'){
  s.aiError='';s.aiSuggestion=null;s.aiConditionDraft='';
  // Reprocess the same pending message once, without duplicating its transcript turn.
  if(s.thread?.at(-1)?.[0]==='me'&&s.thread.at(-1)[1]===raw){s.thread.pop();s.last='';}
 }
 return wegoRulesPrompt(raw,false);
}
async function wegoAIRequest(raw,retry=false,approved=false){
 if(wegoAIJob)return toast('上一句还在回复，草稿会保留。');
 if(!raw.trim())return wegoRulesPrompt(raw);
 if(raw.length>600)return toast('这句话有点长，先分成两句发给我。');
 // Every external-model request needs a fresh choice. The fallback remains fully local.
 if(!approved){if(!s||page!=='chat')return wegoRulesPrompt(raw,false);wegoAIConsent={session:s,raw,retry,stamp:wegoAIStamp(s),draft:textbuf};return render();}
 if(!['127.0.0.1','localhost'].includes(window.location?.hostname)){if(s&&page==='chat')s.aiMode='rules';toast('DeepSeek V4.1 Flash 已选定，线上尚未连接；本次采用规则模式。');return retry?wegoAIRules(raw):wegoRulesPrompt(raw,false);}
 if(page!=='chat'||!s){
  const initial={...(S.district?{area:S.district}:{}),...pref};
  if(page==='home')S.homeDraft='';fresh(initial,'ask','');
 }
 const target=s;
 if(!retry){remember(raw);actLog(selfName6(),raw);textbuf='';target.draft='';}
 target.aiLastRaw=raw;target.aiSuggestion=null;target.aiError='';target.aiConditionDraft='';
 const stamp=wegoAIStamp(target),controller=new AbortController(),id=++wegoAISequence;
 wegoAIJob={id,controller,session:target};render();
 const timeout=setTimeout(()=>controller.abort(),30000);
 try{
  const response=await fetch('/demo/interpret',{method:'POST',headers:{'Content-Type':'application/json','x-demo-actor':'u1'},body:JSON.stringify({input:raw,once:true}),signal:controller.signal});
  const envelope=await response.json().catch(()=>null),result=envelope?.result;
  if(!response.ok||!result||!['rules','model_suggestion'].includes(result.mode))throw new Error('network');
  if(wegoAIJob?.id!==id||s!==target||page!=='chat'||wegoAIStamp(target)!==stamp)return;
  wegoAIJob=null;
  if(result.mode==='rules'){target.aiMode='rules';target.aiError='fallback';return say(result.reason==='model_not_connected'?'DeepSeek V4.1 Flash 已选定，尚未接通。已有条件保留，用规则版继续这句话。':'DeepSeek 暂时不可用，已切换规则模式。已有条件保留，用规则版继续这句话。');}
  const proposed=typeof result.proposal?.text==='string'?result.proposal.text.trim():'';
  target.aiSuggestion=editable()&&wegoAIPureConditions(proposed)?proposed:null;
  say(proposed?'DeepSeek 建议（待本人确认）：'+proposed.slice(0,600):'请再核对本次约球需求。');
 }catch(error){
  if(wegoAIJob?.id!==id||s!==target||page!=='chat'||wegoAIStamp(target)!==stamp)return;
  wegoAIJob=null;target.aiMode='rules';target.aiError='failed';
  if(error.message==='budget_exhausted'){target.aiMode='rules';target.aiError='budget';return say('本月 AI 额度已用完，已切换到规则模式。已有条件保留，约球主流程仍可继续；额度恢复后可手动开启 AI。');}
  if(error.message==='credit_exhausted'){target.aiMode='rules';target.aiError='credit';return say('AI API 账户暂无可用额度，已切换到规则模式。已有约球条件保留；账户额度恢复后可手动开启 AI。');}
  say(error.message==='busy'?'AI 这会儿有点忙。已有条件没有改变，稍后可以再试。':'AI 暂时没有接通，已有条件没有改变。可以重试，也可以先用规则版继续。');
 }finally{
  clearTimeout(timeout);
  if(wegoAIJob?.id===id){wegoAIJob=null;target.aiError='paused';target.answer='安排已变化，这次回答没有应用。请按当前安排继续问我。';if(s===target&&page==='chat')render();}
 }
}
startPrompt=function(raw,template=false){
 if(!wegoAIEnabled()||template)return wegoRulesPrompt(raw,template);
 if(wegoAIJob)return toast('上一句还在回复，草稿会保留。');
 if(wegoEaseRules6(raw))return wegoRulesPrompt(raw,false);
 // Explicit conditions retain the original short flow; fuzzy language goes to AI.
 if((page==='home'||!s||editable())&&wegoAIPureConditions(raw)&&((s&&raw.trim()===s.aiConditionDraft)||!/附近|吃过|吃完|饭后|午饭|便宜|折腾|最近|大概|左右|一点|差不多|别太|不太|随便/.test(raw))){
  if(s&&page==='chat'){s.aiConditionDraft='';s.aiSuggestion=null;s.aiError='';}
  return wegoRulesPrompt(raw,false);
 }
 return wegoAIRequest(raw);
};
command=function(action){
 // Any operation besides sending may change the evidence used by an in-flight reply.
 if(wegoAIEnabled()&&wegoAIJob&&action!=='send')wegoAIAbort();
 if(wegoAIConsent&&action!=='send')wegoAIConsent=null;
 return wegoCommand(action);
};
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-wego-ai]');
 if(!button||!button.isConnected||button.disabled||modal||page!=='chat'||!s)return;
 const decision=button.dataset.wegoAi;
 if(decision==='allowOnce'||decision==='denyOnce'){
  const p=wegoAIConsent;wegoAIConsent=null;
  if(!p||p.session!==s||p.stamp!==wegoAIStamp(s)||p.draft!==textbuf){render();return toast('需求已变化，请核对后重新发送。');}
  if(decision==='denyOnce'){s.aiMode='rules';return p.retry?wegoAIRules(p.raw):wegoRulesPrompt(p.raw,false);}
  return wegoAIRequest(p.raw,p.retry,true);
 }
 if(button.dataset.wegoAi==='draft'&&s.aiSuggestion)return wegoAIApplyDraft(s.aiSuggestion);
 if(button.dataset.wegoAi==='retry'&&s.aiError)return wegoAIRequest(s.aiLastRaw,true);
 if(button.dataset.wegoAi==='modeRules'){s.aiMode='rules';s.aiSuggestion=null;return render();}
 if(button.dataset.wegoAi==='modeAI'){s.aiMode='ai';s.aiError='';render();return toast('已选择 AI 模式。每次外发前仍会询问。');}
 if(button.dataset.wegoAi==='rules'&&s.aiError){s.aiMode='rules';return wegoAIRules(s.aiLastRaw);}
});
