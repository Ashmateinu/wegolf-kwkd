function closeSheet(focus=false){
 const custom=layer.querySelector('.ball');stopOrbDemo();
 if(window.recognizing)stopVoice6();
 layer.innerHTML='';modal='';document.body.style.overflow='';el.removeAttribute('inert');if(custom)GolfMotion.attach();else GolfMotion.resume();if(focus&&lastFocus?.isConnected)lastFocus.focus({preventScroll:true})
}
function sheet(t,h,id=t){
 const oldBall=layer.querySelector('.ball');stopOrbDemo();
 clearTimeout(window.toastT);$('#toast').className='';
 let pos=modal===id?$('.sheet')?.scrollTop:0;
 if(!modal)lastFocus=document.activeElement;
 modal=id;
 layer.innerHTML='<div class="shade"><section class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(t)+'" tabindex="-1"><div class="head"><h2>'+esc(t)+'</h2>'+ib('X','close','关闭')+'</div><div class="sheetBody">'+h+'</div></section></div>';
 document.body.style.overflow='hidden';el.setAttribute('inert','');$('.sheet').focus({preventScroll:true});$('.sheet').scrollTop=pos||0;brandShapes();if(layer.querySelector('.ball')||oldBall)GolfMotion.attach();
}
function editor(){
 const h=Object.keys(options).filter(k=>!(k==='duration'&&draft.kind==='course'&&!draft.duration||k==='holes'&&draft.kind!=='course')).map(k=>'<div class="field"><b>'+labels[k]+'</b>'+choices(draft,k,'set',k==='area'?areas.slice(0,6).concat(areas.slice(6)):options[k])+'</div>'+(k==='day'?'<label class="field time">最早到场<input aria-label="最早到场" type="time" id="time" value="'+esc(draft.time||'')+'"></label>':'')).join('');
 sheet('约球条件','<small>也可以直接在对话里说想改哪里。</small>'+h+'<div class="sticky">'+actions(main('保存条件','apply'),btn('清空','clearPrefs'))+'</div>','edit')
}
const bullet=(i,t,d)=>'<div class="bullet">'+ic(i)+'<div><b>'+t+'</b><small>'+d+'</small></div></div>';
const enabled=(a,b)=>a?ic('Check',15)+b:b;
function openSheet(a){
 const p=s?.p||{},m=page==='chat',close=main('知道了','close'),demoText='<small>时间从周二开始。球友、场地、回复和款项均为模拟，不会联系任何人。</small>';
 switch(a){
 case 'showcase':return sheet('内部验证 · 场景跳转',demoText+line('研发验证 · 开源能力','engineeringLab','匹配、状态机、接口和工程测试（模拟）')+line('场景反馈','motion','查看查找、核对与确认时的轻微反馈')+line('调光与节奏','tune','光晕、光感节奏、表面流速')+line('轻点与拖动','tryBall','轻点让光散开，再聚成高尔夫球。在首页横向轻拨换一句灵感。')+line('朋友独立确认','jump:peer','本人已付，等朋友自己同意和付款')+line('有人退出，如何继续？','jump:change','继续找人、改期或退出 · 逐人确认')+line('换人后逐位确认','jump:approval','模拟本人已同意，其他人还未答复')+line('场馆未回复','jump:waiting','全员已付，模拟收到回执或等到截止')+line('还差一人','jump:short','等最后一位报名，或到期退款')+line('过了免费退出时间','jump:expiredFree','临时退出、复核和撤回')+line('第一次赴约','example:0','从一句话开始，找一组愿意让你自己试的球友')+line('看一组推荐','jump:rec','查看依据、换组或改条件')+line('球场三缺一','example:3','先核实原渠道能否换人')+line('双方都愿意再约','jump:mutual','模拟双方已私下同意')+line('到场盖章与私下再约','jump:arrival','双方愿意后，才开始找下一局')+line('退费演示','jump:refund','先受理，回执到账后再更新'),'showcase');
 case 'profile':return sheet(selfName6(),'<div class="pRow">'+face(0,56)+'<div><b>'+(selfName6()==='Jamie'?'wegolf 创始人':'球友')+'</b><small>演示档案 · '+esc(selfFacts6())+'</small></div></div>'+line('内部验证 · 场景跳转','showcase','一键体验身份核实、换人或再约')+line('神奇 18 题','quiz',S.quiz?'已允许用于选择追问':'默认关闭 · 不参与排序')+line('高尔夫护照','passport')+line('隐私与记忆 · 研发验证','privacyLab','独立授权、仅本机草稿和规则降级')+line('认识 WeGo','wegoIntro')+line('关于本次演示','about')+line('清空本次体验记录','reset'));
 case 'quiz':return sheet('神奇 18 题','<p>只用模拟的答题线索选择下一句追问。比如想自己试，先确认能否接受指点。答案不会发给球友，也不会拿来给人排序。</p><small>授权只保留在此标签页，关闭后不再读取。</small>'+actions(main(S.quiz?'停止使用':'允许用于追问', 'toggleQuiz'),btn('保持原样','close')));
 case 'area':return sheet('想去深圳哪里打？','<p>只用来预填下一次约球，不读取手机定位。</p>'+wrap(...['',...areas].map(v=>btn(v||'深圳全市','area:'+v,'chip '+(S.district===v?'active':'')))));
 case 'reset':return sheet('清空演示记录？','<p>球局、对话、条件和活动章都会从此标签页清除。</p>'+actions(main('清空并重新体验','doReset'),btn('保留','close')),'reset');
 case 'wegoIntro':return sheet('你好，我是 WeGo','<p>你的 wegolf 约球搭子。</p><p>想打球了，就跟我说说：什么时候、去哪儿、想怎么打。我们一起把时间、预算和同组偏好理清楚，重要的决定由你拍板。</p><p>人约齐了，还要等场地和费用都确认，才能放心出发。打完之后，也可以把这场球和再次相遇的故事，留进你的高尔夫护照。</p><small>支持 AI 接话与规则模式；场馆、付款和报名仍为交互演示。AI 不会替你确认或扣款。</small>'+actions(main('这次，想怎么打？','home'),btn('回到刚才','close')),'wegoIntro');
 case 'about':return sheet('关于本次演示',demoText+'<p>支持 AI 接话与本地规则。场馆、报名和付款仍为交互演示，不产生真实预订或扣款。</p><p>使用虚构资料体验。AI 接话会发送当前对话与必要约球条件，不附带个人档案中的头像、联系方式或球友名单。体验记录保存在当前标签页，头像菜单可清除本地记录。</p>'+actions(close));
 case 'extras':return sheet('对话工具',(editable()?line('查看和修改条件','edit',describe(s.p)||'还没有确认条件'):'')+line('本次对话','history')+line('内部验证 · 场景跳转','showcase')+line('关于本次演示','about'));
 case 'history':return sheet('本次对话','<small>委托 '+String(s.id).padStart(3,'0')+' · '+stateName(s)+'</small>'+(s.thread||[]).concat(s.last?[['ai',s.last]]:[]).map(v=>'<div class="log"><small>'+(v[0]==='me'?'我':'WeGo')+'</small>'+esc(v[1])+'</div>').join('')+actions(close));
 case 'more':return sheet('这次约球',line('我的球局','games','离开后可以回来继续')+(['rec','order'].includes(s.step)?line('排除这组','exclude'):'')+line('内部验证 · 场景跳转','showcase')+line('查看对话记录','history')+(s?.paid&&!s.f?line('本局头像和昵称','visibility',s.show?'已展示，可随时隐藏':'当前隐藏'):'')+line('关于模拟数据','about')+(paid()&&s.step!=='arrival'||['ask','review','rec','order','pay','search','empty'].includes(s.step)?line(paid()?'退出与退费':'停止寻找','cancel'):''));
 case 'edit':draft=copy(page==='home'?pref:s.p);if(!draft.area&&page==='home'&&S.district)draft.area=S.district;return editor();
 case 'otherTime':return sheet('最早几点到场？','<label class="field time">到场时间<input type="time" id="quick" value="'+esc(p.time||when(p)[0])+'"></label>'+actions(main('就这个时间','useTime')));
 case 'proof':return proof4();
 case 'group':return showGroup4();
 case 'fees':return sheet('费用与退出规则',charges()+policy()+actions(close));
 case 'visibility':return sheet('同组球友看到的我','<div class="person">'+(s.show?face(0,47):ic('UserRound',34))+'<div><b>'+(s.show?esc(selfName6()):'一位球友')+'</b><small>'+feel()+' · '+(p.vibe&&p.vibe!=='都可以'?p.vibe:'指点偏好未限定')+'</small></div></div><p>报名所需资料只交给订场方。昵称和头像由本人决定是否展示，你也只能看到其他人允许展示的资料。已被保存的截图无法收回。</p>'+actions(main(s.show?'隐藏头像和昵称':'本局显示头像和昵称','display'),btn('保持现状','close')));
 case 'greet':return greetSheet4();
 case 'together':return pairSheet('together');
 case 'memory':return pairSheet('memory');
 case 'privacy':return sheet('只有双方同意才继续',bullet('LockKeyhole','先各自做选择','可以跳过或撤回。不会告诉对方谁拒绝了。')+bullet('Handshake','双方愿意再联系','仅在互相选择后提示双方。不会自动组群、订场或扣款。')+actions(close));
 case 'ppinfo':return sheet('高尔夫护照','<p>活动章记录本人核实到场。共同经历需要彼此确认，姓名展示另行同意。你可以不盖章，也能选择再约。</p>'+actions(close));
 case 'points':return sheet('贡献积分','<p>活动章不加分。试点设想中，接待新球友并由双方确认，主理人复核后才记 1 分，可换一份指定饮品。</p><small>积分不影响推荐、定价和评价。以下为独立演示，不计入本次球局。</small>'+row('我的贡献',S.redeemed?'饮品已核销':S.point?'已核实接待 · 1 分':'暂无')+actions(S.redeemed?close:S.point?main('模拟兑换一份饮品','redeem'):main('模拟完成接待与复核','earn')),'points');
 case 'cancel':return cancel4();
 case 'exclude':return sheet('不再推荐这一组？','<p>在本次委托中排除这套同组方案，其他条件保留。</p>'+actions(main('排除并继续找','excludeGo'),btn('保留','close')),'exclude');
 case 'reschedule':return openMove4();
 case 'mic':return sheet('语音输入','<div class="listen">'+wave(22)+'</div><p>试试说「明晚七点半，南山模拟器，想自己练」。转成文字后，可以先改再发。</p><small>语音识别由浏览器提供，音频可能交给其服务处理。也可以直接试用示例，不访问麦克风。</small>'+actions(main('试用语音示例','sample'),btn('允许并开始说话','startMic')));
 case 'unsupported':return sheet('试试文字输入','<p>当前环境暂时无法识别语音。没有发出任何内容。</p>'+actions(main('填入语音示例','sample'),btn('我自己输入','close')));
 }
}

