function route(message=''){return route4(message)}
function parsedRequest(t,p){
 const out=parseGolf(t),v=out.patch;
 const prev=p.period||(p.time?(parseInt(p.time)>=18?'晚上':parseInt(p.time)>=12?'下午':'上午'):'');
 const clean=t.trim().replace(/[。！!?？]+$/,'');
 if(typeof golfHypothetical6==='function'&&golfHypothetical6(t))return out;
 const topic=dialogueTopic6(t),quoteQuestion=topic==='pricingBasis'||topic==='price'&&/(?:[?？吗呢]|多少|够不够|能否|能不能|能保证|是不是|是否|包全部|全包|还是)/.test(t);
 if(quoteQuestion||['payment','refund'].includes(topic)&&!/预算|上限|最多|以内|不超过/.test(t)){delete v.budget;delete v.limit}
 if(['pricingBasis','arrivalLogistics','rangeRights'].includes(topic)){
  // These are questions about arrangements, not new duration, date or budget choices.
  for(const k of Object.keys(v))delete v[k];
  return out;
 }
 const extra=!out.unknown&&!/(?:如果|假如|假设|要是|万一|能不能|能否|会不会|怎么|如何|[?？吗呢])/.test(t);
 if(extra&&/明天晚上|明晚|夜里|晚[上间]|傍晚|下班/.test(t)&&!v.period&&!/(?:不|别)[^，,。；;]{0,8}(?:明晚|夜里|晚上|晚间|傍晚|下班)/.test(t))v.period='晚上';
 if(extra&&!out.unknown&&/仿真|室内|包房|模拟器/.test(t)&&!v.kind&&!/(不要|不想|不去|不打).{0,4}(室内|模拟器|包房)/.test(t))v.kind='sim';
 if(extra&&!out.unknown&&/下场|真草|球会/.test(t)&&!v.kind&&!/不.{0,4}(下场|真草|球会)/.test(t))v.kind='course';
 if(extra&&!v.style&&/不催|不赶|不想被催|不着急|休闲|别太快|节奏慢/.test(t))v.style='轻松打';
 if(extra&&/普通价|正常价|中等预算|一般价|标准档/.test(t)&&v.budget!=='自定'&&!/(不要|不想|不是|别).{0,4}(普通价|正常价|中等预算|一般价|标准档)/.test(t))v.budget='常规';
 if(extra&&/实惠|便宜|省点|省一[点些]|低些/.test(t)&&v.budget!=='自定'&&!/(不要|不想|不是|别).{0,4}(实惠|便宜|省点|省一[点些]|低些)/.test(t))v.budget='省一点';
 if(/不要(人|别人)?(教|指点)|别教|不接受.*指点|不用(人|别人)?(教|指点)|不需要(人|别人)?(教|指点)/.test(t))v.vibe='不主动指点';
 if(/先(征求|问过|问一下|问再|问我|问了)/.test(t)&&!/(不用|不需要)先问/.test(t))v.vibe='先问再说';
 if(/不介意指点|指点不限|可以教我/.test(t))v.vibe='都可以';
 // Missing equipment is a question to clarify, never automatic paid rental.
 if(!v.time&&!v.period&&(!out.unknown||out.unknown.includes('时间'))&&prev&&/[一二两三四五六七八九十\d]+点/.test(t)){
  const alt=parseGolf(prev+t);if(alt.patch.time&&!alt.unknown){v.time=alt.patch.time;v.period=alt.patch.period;out.unknown=''}
 }
 if(/^\d{3,4}$/.test(clean)&&!p.time&&+clean.slice(-2)<60&&+clean.slice(0,-2)<24){v.time=clean.slice(0,-2).padStart(2,'0')+':'+clean.slice(-2);v.period=+v.time.slice(0,2)>=18?'晚上':+v.time.slice(0,2)>=12?'下午':'上午'}
 const span=t.match(/(?:点(?:半)?|:\d{2})\s*(?:到|至|[~—-])\s*((?:上午|下午|晚上)?[零一二两三四五六七八九十\d]+(?:点(?:半)?|:\d{2}))/);
 if(span&&v.time){
  const end=parseGolf((/上午|下午|晚上/.test(span[1])?'':(v.period||prev))+span[1]).patch;
  if(end.time){v.end=end.time;if(out.unknown.includes('时间'))out.unknown=''}
 }else{
  const last=t.match(/(?:最晚|必须在|不晚于|打到|结束时间是?|要在|得在)\s*((?:上午|下午|晚上)?[零一二两三四五六七八九十\d]+(?:点(?:半)?|:\d{2}))/);
  if(last){
   const end=parseGolf((/上午|下午|晚上/.test(last[1])?'':(v.period||prev))+last[1]).patch;
   if(end.time){v.end=end.time;if(out.unknown.includes('时间'))out.unknown='';if(!parseGolf(t.slice(0,last.index)).patch.time){delete v.time;delete v.period}}
  }
 }
 if(/不限制结束|取消结束时间|不限结束|不赶时间|结束时间不限/.test(t)){v.end='';out.intent=''}
 if(/不(限|管)时长|时长不限|按洞数/.test(t))v.duration=undefined;
 // Explicit ceilings stay as requirements; no real quote is implied.
 // 新消息没明确改变时段时，不用「晚上」覆盖已知的 19:30。
 if(!v.time&&v.period===prev&&p.time)delete v.period;
 if(/^不(?:再)?要求相邻|^取消(?:打位)?相邻/.test(clean))out.intent='';
 markGolfRequirements(t,v);
 return out
}
function correction(before,v){
 let updated=[];
 for(const k of ['area','day','time','kind','duration','holes','people','gear','left','vibe','style','budget','end','adjacent']){
 if(before[k]==null||!Object.hasOwn(v,k)||v[k]===before[k])continue;
 updated.push(k==='adjacent'?(v[k]?'打位尽量相邻':'可以分开练'):k==='duration'&&!v[k]?'取消时长限制':k==='end'?(v[k]?'最晚 '+v[k]+' 结束':'已取消结束限制'):k==='left'?(v[k]?'换成左手打':'换成右手打'):'改成'+pretty(k,v[k]))
 }
 if(!updated.length)return '';
 const tail=s.p.end?'最晚仍需 '+s.p.end+' 结束。':s.p.day&&s.p.time?'现在是'+s.p.day+' '+s.p.time+' 在'+(s.p.area||'待定片区')+'集合。':'其他条件保留。';
 return updated.join('，')+'。'+(Object.hasOwn(v,'end')?'':tail)
}
// 模糊的改口只形成待澄清问题，不修改已有的值。明确选择后走同一套 patch / undo。
function clarifyField(q){
 if(/哪个区|深圳|通勤/.test(q))return 'area';
 if(/哪天/.test(q))return 'day';
 if(/哪里打/.test(q))return 'kind';
 if(/时间|几点/.test(q))return 'time';
 if(/左手/.test(q))return 'left';
 return ''
}
// Read-only conversational answers. An answer never confirms a booking or payment.
function dialogueTopic6(raw){
 const t=raw.normalize('NFKC').replace(/\s/g,'');
 const ask=/(?:[?？吗呢]|怎么|咋|如何|怎样|为什么|为啥|是否|能否|能不能|会不会|可不可以|多少|几时|什么时候|何时|谁|哪|解释|说说|规则|流程|区别|什么意思|能做什么)/.test(t);
 if(/(?:不要|不用|先别|先不|不想)(?:帮我|替我|自动)?(?:取消|退出|报名|付款|支付|扣款|改期)/.test(t))return 'hold';
 if(/^(?:随便|随意|都行|都可以|无所谓|没要求|你安排|你决定|看着办|差不多|还没想好|不知道|不确定|再想想|暂时没想好|算不上确定)(?:吧|了|就行|也行)?[!。?？]*$/.test(t)||/^(?:随便|随意|都行|差不多)[，,]?(?:你安排|你定|就行|都可以)(?:吧)?[!。?？]*$/.test(t))return 'unclear';
 if(/^(?:谢谢|谢了|辛苦了|多谢|好的谢谢|明白了|知道了|收到)[!。]*$/.test(t))return 'thanks';
 if(/真(?:的)?AI|人工智能|真人|机器人|大模型|什么模型|预设|规则库|什么都能聊|所有问题|什么问题都|真正的AI|模糊.*(?:懂|理解|识别)|口语.*(?:懂|理解|识别)|听不懂|理解不了|能理解|会聊天|能干什么|能做什么|你有什么用|有什么功能|需要下载|微信小程序|怎么分享|能分享/.test(t))return 'capability';
 if((ask||/还是|是不是/.test(t))&&/整房|整间|人均|包房价|分摊|均摊|轮打|轮换|每(?:个)?人.{0,8}(?:小时|分钟)|保证.{0,8}(?:洞|打完)|打完.{0,4}(?:18|十八|9|九)洞/.test(t))return 'pricingBasis';
 if(/(?:到|在)(?:楼下|门口|前台).*(?:谁|哪|找|接)|(?:哪里|哪儿|哪|在哪)(?:碰头|碰面|集合)|集合还是(?:开球|开打)|(?:集合|开球|开打)(?:时间|是几点)|(?:几点|几时)(?:集合|开球|开打)|晚(?:到|了)?[零一二两三四五六七八九十\d]+分钟|迟到.{0,8}(?:吗|能|怎么|咋)|赶不上.{0,4}(?:集合|开球|开打)|等我[零一二两三四五六七八九十\d]+分钟/.test(t))return 'arrivalLogistics';
 if(/优惠券|用券|有券|券.*(?:免费|朋友|核销|代用|能用|使用|用吗|适用)|(?:没|无).{0,3}相邻|相邻.*(?:怎么办|等多久|没有|没位)|最多等多久|要等多久|能等.{0,4}(?:分钟|我)/.test(t))return 'rangeRights';
 if(/积分|贡献分|加分|扣分|兑(?:换|饮)|核销|饮品/.test(t))return 'points';
 if(/盖章|活动章|印章|徽章|盖个章|补章/.test(t))return 'stamp';
 if(/同场|一起打过|留念|又见面|共同经历/.test(t))return 'together';
 if(/护照|passport|球友资料|资料怎么|改昵称|改名字|改头像|测评|GBTI|神奇18题|练习日志|训练记录|跨设备|同步|记录会丢/.test(t))return 'passport';
 if(/隐私|隐藏|匿名|个人信息|手机号|电话号|联系方式|谁能看到|别人能看到|会公开|公开资料|看不到.*(?:人名|姓名|头像|资料)|为什么.*(?:匿名|人名|头像)/.test(t))return 'privacy';
 if(/(?:谁|有人|主理人|球友|前台).*(?:接我|接待|等我)|接待(?:确认|进度|安排|请求)|有人带我/.test(t))return 'greet';
 if(/天气|下雨|暴雨|雷雨|台风|高温|封场|停业|临时关门/.test(t))return 'weather';
 if(/(?:剩|余|空|实时).{0,5}(?:球位|开球位|场位|打位)|球位.{0,5}(?:剩|余|空)|现在.{0,12}(?:有位|能订)/.test(t))return 'availability';
 if(/交通|停车|开车|地铁|导航|公里|车程|通勤|路程/.test(t)&&ask)return 'travel';
 if(/(?:租杆|借杆|球杆|装备|球鞋|左手|打位|设备)/.test(t)&&ask)return 'equipment';
 if(/(?:退款|退费|退钱|原路退|没到账|未到账|多久到账|多久(?:能|才)?到账|钱退|退到.*账户|能退|退多少)/.test(t))return 'refund';
 if(/(?:改期|改天|换日期|换一天|改时间|改到|延期)/.test(t)&&ask)return 'reschedule';
 if(/(?:取消|退出|临时有事|来不了|不来|爽约|放鸽子|迟到)/.test(t)&&ask)return 'cancelInfo';
 if(/(?:补位|替补|换人|三缺一|少人|缺人|有人走)/.test(t)&&ask)return 'replacement';
 if(/(?:到场|签到|报到|到店|我到了)/.test(t)&&ask)return 'arrival';
 if(/(?:再约|下次一起|再次约|还想一起)/.test(t)&&ask)return 'again';
 if(/(?:场地|场馆|球场|球位|开球位|订场|预订|回执|订位|订好|定好|订上|订到了)/.test(t)&&/(?:确认|回复|回执|订好|定好|订上|订到|订成|成功|有位|没位|等|真|[?吗呢])/.test(t))return 'venue';
 if(/(?:已(?:经)?(?:支)?付|付过|付了|付好|付钱|交钱|缴费|要支付|支付完成|付款完成|支付成功|付款成功|支付失败|付款失败|扣(?:了|过|款)|重复付|重付|代付|帮.*付|谁.*付|支付状态|付款进度|付没付|付款了没有|收到了没)/.test(t))return 'payment';
 if(/收费|费用|多少钱|多少米|什么价|什么价格|贵不贵|贵吗|免费|零元|0元|总价|合计|实价|报价|包不包|包全部|全包|包杆|包球|球童|球车|涨价|加价|变贵|饮品费|押金|订金|定金|发票|明细|预算够|预算.*保证|超预算|AA|怎么付|咋付|付给谁|组局费|场费/.test(t)&&!(/(?:预算|就按|选|改成|我要).*(?:省一点|常规|不限)/.test(t)&&!ask))return 'price';
 if(/进度|状态|怎么样了|到哪|什么情况|接下来|下一步|现在干嘛|还要做|还差谁|还有谁|谁没|谁还|谁已|几个人|几人了|人齐|满员|成局|出发|可以走|能走|能去了吗|安排好|搞定|确认了没|确认了吗|确认了还/.test(t)&&!(/含我|一共|我们|总共/.test(t)&&/人/.test(t)&&!ask))return 'status';
 if(/报名/.test(t)&&ask)return 'booking';
 return '';
}
function dialogueAnswer6(topic,raw=''){
 const p=s.p,rs=s.slots||[],n=typeof capacity4==='function'?capacity4(s):4;
 const valid=r=>r.agreed===s.rev,paidNow=r=>!!r.paid&&r.paidRev===s.rev;
 const self=rs.find(r=>r.id===0),confirmed=rs.filter(valid).length,paidCount=rs.filter(paidNow).length;
 const pending=rs.filter(r=>!valid(r)||!paidNow(r));
 const names=pending.slice(0,3).map(r=>r.id===0?'你本人':r.role==='friend'||r.role==='partner'?'同行者':r.visible&&memberNames[r.id]?memberNames[r.id]:'球友 '+String(r.id).padStart(2,'0'));
 const next=typeof nextNeed==='function'?nextNeed(p):'';
 const guide=({area:'先告诉我深圳哪个区方便；日期没定可以先保留。',day:'先选一个具体日期，例如周六或周日。',kind:'可以选球场、室内模拟器或练习场。',time:'告诉我最早几点能到，例如下午三点。',budget:'可以先选“省一点”或“常规”；“都行”不会自动变成不限预算。',vibe:'指点偏好可以先跳过，之后再补。'})[next]||'当前安排先保留；想改哪一点，可以单独告诉我。';
 switch(topic){
  case 'hold':return '好，当前条件和球局状态保持不变。这句话不会触发报名、付款、取消或改期。';
  case 'unclear':return '先不替你做决定，已有条件都保留。'+guide;
  case 'thanks':return '收到，已有安排为你保留。'+(s.step==='ask'?guide:'需要时可以问我费用、当前进度或退改规则。');
  case 'capability':return '我是 WeGo，帮你整理约球需求、查看安排与退改进度。这版支持 AI 理解模糊表达和连续追问；额度用完或连接失败时可用规则模式继续。球场、付款和报名仍是交互演示，重要操作由你明确确认。';
  case 'pricingBasis':return '先核对报价是整房还是人均，以及人数、时长和包含项；没有真实报价，不能直接把“600”算成每人 150。四人轮打一台设备两小时，是共享场次时长，不等于每人都打两小时，也不能保证打完 18 洞。';
  case 'arrivalLogistics':{
   const timeKnown=/^\d{2}:\d{2}$/.test(p.time||'')&&['sim','course','range'].includes(p.kind);
   const schedule=timeKnown?'当前演示安排为 '+p.time+' 集合、'+startTime()+' 开打':'当前集合与开打时间还未确定';
   const validVenue=typeof verified4==='function'&&verified4(s),g=s.greetRequest?.rev===s.rev?s.greetRequest:null;
   const late=/晚(?:到|了)?[零一二两三四五六七八九十\d]+分钟|迟到|赶不上|等我[零一二两三四五六七八九十\d]+分钟/.test(raw);
   if(late)return schedule+'。请先说清是晚于集合，还是会错过开打；还能否参加、球友能否等候需场馆和本人核实，不自动取消或安排补位。'+(validVenue?'实际入场仍须现场确认。':'本版尚无有效场地确认，先别出发。');
   const place=timeKnown&&p.area?'，演示碰面位置是'+meet():'';
   return schedule+place+'。实际入口需场馆核实；'+(validVenue?'当前仅完成模拟出发核对。':'本版尚无有效场地确认，先别出发。')+(g?.status==='confirmed'?'本版接待已模拟确认，现场变更仍需联系核实。':'接待尚未确认，不能承诺有人在楼下等你。');
  }
  case 'rangeRights':{
   if(/券/.test(raw))return '有券不等于全免费，适用门店、日期、人数、时长和包含项都要先核实；未包含的费用仍待报价。朋友的券不能由你直接代用或核销，需要本人授权并符合门店规则，这次咨询不会核销任何权益。';
   const adjacent=p.adjacent&&Array.isArray(p.must)&&p.must.includes('adjacent');
   return (adjacent?'“相邻打位”是你已确认的必须条件，会继续保留，不会自动改成分开打。':p.kind==='range'?'相邻打位与可用时段需要由练习场核实，不默认接受分开打。':'你指等打位、等球友，还是等场馆回执？')+'当前无法承诺实际等待时长；等待、分开打或改期，都需要你明确选择后再核实。';
  }
  case 'price':return (s.feeChange?'本局费用变化已暂停原出发安排，需核对新报价并由你另行选择，不自动接受涨价或补扣。':'')+'组局费与场费分开，大家各付自己的份额；场地、设备和租杆等包含项需逐项核实。当前没有真实报价，费用未知不是免费，也不能保证符合预算；不会因为咨询而扣款。';
  case 'payment':return (self?paidNow(self)&&!s.refundRef?'本版记录中，你的组局费已模拟支付。':self.paid?'记录有原付款，但本版款项沿用仍待核实，不会直接要求重复付款。':'本版还没有核实你的付款。':'当前还没有本局付款凭据。')+'你说“付过了”不会直接改成到账；他人需各自确认和支付，付款完成也不等于场地已订好，仍须核实当前版本的场馆回执。';
  case 'venue':return s.requestRev===s.rev&&s.requestKey===bookingKey4(s)&&s.venue===s.rev?'已收到当前版本的模拟场馆回执。实际场地、名单和总价仍须真实核实，不能凭演示页面直接出发。':s.requestRev===s.rev&&s.requestKey===bookingKey4(s)?'本版订场已提交，尚未收到有效场馆回执。先别出发；改名单或改期后还要重新核实。':'本版场地尚未确认；全员条件与各自组局费核对完，才进入场馆回执环节。推荐场地或报名成功都不等于预订成功。';
  case 'status':return rs.length?'现在是“'+stateName(s)+'”：本版已确认 '+confirmed+'/'+n+' 人，组局费已核 '+paidCount+'/'+n+' 人。'+(pending.length?'仍待'+names.join('、')+(pending.length>3?'等':'')+'完成各自确认或款项；可点“逐人查看”。':s.venue===s.rev&&s.requestRev===s.rev&&s.requestKey===bookingKey4(s)?'模拟场地回执已到，实际总价仍待报价，不能据此真实出发。':'人齐了还要等有效场馆回执，先别出发。'):'现在是“'+stateName(s)+'”，还没有形成可出发的球局。'+(s.step==='ask'?guide:s.step==='review'?'请先核对条件，再由你确认开始找局。':'下一步按页面主按钮继续；报名、付款和场地确认会分别核实。');
  case 'refund':{const reply=s.step==='refund'?(s.refunded?'本次组局费退款在演示中已确认到账；场费没有预扣。':'退款已受理，尚未确认到账；不能把受理当成钱已退回。')+(s.refunded?'':'实际到账时间需支付渠道回执，当前无法承诺具体时长。'):['late','denied','forfeit'].includes(s.step)||s.selfMoveLate?'已过原免费退出期，退费需按原条款复核，暂不能承诺全退。可查看本局退改进度，咨询不会提交退款。':'未成局或不接受新安排，可按本局规则申请退组局费；个人超期退出另需复核。是否到账以回执为准，场费另行核实，本次只是咨询。';return reply+'补位或换名成功不等于原场费退款，原渠道规则和到账仍待核实。';}
  case 'reschedule':return '改期要先暂停原出发安排，再核实新日期、全员意愿、原款沿用和场馆回执。不会默默替别人同意或自动重复扣款；本次咨询没有改动日期。';
  case 'cancelInfo':return '临时退出或有人来不了时，原出发安排先暂停，再选择补位、改期或退出。免费期内与超期退出的处理不同，超期退款须另行复核；当前只是说明规则，没有取消球局。';
  case 'replacement':return '补位需要先核实原渠道能否换人，再由候补与其他球友分别确认；人数补齐也不能跳过场地回执。补位撤回、替补到场和费用结算分开记录，咨询不会自动找人或替别人报名。';
  case 'booking':return '报名只表示本人接受本次安排，付款和场地确认是后续独立步骤。同行者也要各自确认；“帮我报名”会先进入核对，不能一句话就扣款或宣布可出发。';
  case 'arrival':return s.arrived?'本局已记录模拟到场。到场、双方同场和活动章各自独立，可按页面继续确认实际一起打过的球友。':'本局还没有核实到场。说“我到了”不会直接生成到场或同场记录，需要通过本局到场步骤核实。';
  case 'stamp':return s.stamp?'本局活动章已收进护照，不会重复盖章或加分。活动章是自己的到场留念，不代表双方同场或自动再约。':s.arrived?'本局到场已核实，可在页面选择留一枚活动章。盖章不加积分，也不会替你发起再约。':'先核实本人到场，才可以选择收藏活动章。未到场不能仅凭聊天盖章；活动章本身不加积分。';
  case 'together':return s.memorial?'本局已记录双方同意的“又见面了”留念，不展示单方意愿或姓名。留念不自动加积分，也不会替你发起下一场。':s.played?'本局已有核实同场记录；再次留念仍需双方另行同意。到场、同场、留念和再约是分开的。':'确认到场不等于和每位球友都一起打过；同场需要逐人、双方核实。单方说“打过了”不会生成双方记录。';
  case 'again':return '再约先选择已核实同场的球友，双方私下都愿意后才继续找下一局。单方意愿不公开，也不等于对方答应；想撤回时仍需通过页面确认。';
  case 'passport':return '护照里可以查看球友资料、球局记录和独立的到场留念；点封面打开，点页边或底部按钮翻页。未完成测评不会推断 GBTI；本版记录保存在当前浏览器标签页，尚未接账号或跨设备同步。';
  case 'points':return (S.redeemed?'本次独立积分演示已核销饮品。':S.point?'本次独立积分演示有 1 分，尚未核销。':'当前独立积分演示暂无可用积分。')+'活动章和打球次数不自动加分；试点设想是双方确认接待并经主理人复核后记 1 分，可换指定饮品，不影响推荐和价格。';
  case 'privacy':return '每个人独立决定是否展示资料，未授权只显示本局代号，不公开联系方式或单方再约意愿。隐藏资料不影响报名，积分和人格标签也不决定推荐或定价。';
  case 'greet':{const g=s.greetRequest?.rev===s.rev?s.greetRequest:null;return g?.status==='confirmed'?'本版接待请求已模拟确认；若安排变动还需重新核实。接待确认本身不会直接产生贡献积分。':g?.status==='pending'?'接待请求正在等对方回复，不能承诺已有人在前台等你。当前不会自动替接待人答应，也不会加积分。':g?.status==='declined'?'接待人这次暂时不方便，当前没有确认接待。可自行到前台，或在页面重新提出请求。':'目前没有已确认的接待安排。出发流程核实后，可通过页面提出接待需求，等对方明确回复。'}
  case 'weather':return '这版不能查询实时天气、封场或营业状态。遇到天气或场地变化，需先向场馆核实，再按本局退改规则处理，不能自动认定取消或全额退款。';
  case 'availability':return '这版没有接实时球位库存，不能查询现在还剩几个位置，也不能保证能订到。页面场次仅供交互演示，实际球位、价格与名单需由场馆核实。';
  case 'travel':return '这版不能核实路程、停车位、导航或实时交通。可以先记录深圳片区与最早到场时间，实际地址、停车和报到位置还需向场馆确认。';
  case 'equipment':return '球杆租借、左手球杆和设备是否支持左手击球需要分别核实；费用与包含项也待报价。没带杆不会自动替你选择付费租杆，可明确告诉我需要自带、租杆或先核实。';
 }
 return '';
}
function chooseEase6(choice,logged=false){
 if(page!=='chat'||modal||!s?.easePending||s.step!=='ask'||!['near','simple'].includes(choice))return;
 const label=choice==='near'?'离得近':'安排简单';
 s.easePending=false;s.easeFocus=choice;
 if(!logged){remember(label);actLog(selfName6(),label)}
 return route(choice==='near'?'好，先从你顺路的片区找。':'好，先从方便的时间聊起；成局仍要等人数和场地确认。')
}
function startPrompt(raw,template=false){
 if(/^(你是谁|你叫什么|介绍一下你自己|自我介绍|认识WeGo)[？?。！!]*$/i.test(raw.trim()))return openSheet('wegoIntro');
 const existing=!template&&page==='chat'&&s;
 let p=existing?s.p:template?{}:{...(S.district?{area:S.district}:{}),...pref};
 let t=raw.trim(),{patch:v,intent,unknown}=parsedRequest(t,p);
 const libraryTopic=dialogueTopic6(t);
 const explicit=t.normalize('NFKC').replace(/\s/g,'').replace(/[!。]+$/,'');
 const query=/(?:如果|假如|假设|万一|要是|怎样|如何|怎么|能不能|能否|会不会|什么|后果|[?吗呢])/.test(explicit);
 const inFill=existing&&(s.f||s.step==='fill'),changing=existing&&s.step==='change';
 if(v.budget==='自定'&&!libraryTopic)t='我有具体预算上限，先帮我核实。';
 if(intent==='fill'&&!inFill&&!changing){
   if(!template)return sheet('试一笔补位委托？','<p>你提到「'+esc(t)+'」。演示只提供深圳周六 08:30 的虚构三缺一订单。原来的约球会保留。</p>'+actions(main('另开示例订单','example:3'),btn('留在原处','close')));
   fresh({kind:'course',area:'龙岗',day:'周六',time:'08:30'},'fill','');remember(t);return render()
 }
 if(!existing){if(intent==='help')return openSheet('about');if(!template&&page==='home')S.homeDraft='';fresh(p,'ask',t);p=s.p}else textbuf='';
 s.draft='';remember(t||'按我刚才选好的条件找。');actLog(selfName6(),t);
 if(existing&&s.step==='ready'&&!query&&/^(?:我|我要|我想|想|那就|帮我|先)?(?:改期|改天|换一天|换日期)(?:吧|了)?$/.test(explicit))return command('reschedule');
 if(changing&&!query){
   if(/^(?:我|我要|我想|想|那就|帮我|先)?(?:改期|改天|换一天|换日期)(?:吧|了)?$/.test(explicit))return command('reschedule');
   if(/^(?:我|我要|我想|那就|帮我)?(?:退出(?:本局|这局)?(?:并退款|并申请退款)?|申请退款)(?:吧|了)?$/.test(explicit))return openSheet('cancel');
   if(/^(?:帮我|请|我想|那就|先)?(?:继续找(?:人|球友|替补)?|再找一位|补一个|找人|找替补|补位)(?:吧|了)?$/.test(explicit))return command('replace');
 }
 if(inFill)return say(fillReply(t));
 if(existing&&s.easePending&&!query){
  if(/离得近|离我近|就近|附近/.test(explicit)&&!/不(?:在意|想|要).*近/.test(explicit)&&!Object.keys(v).length)return chooseEase6('near',true);
  if(/安排简单|省事|省心|少等人/.test(explicit)&&!/不(?:在意|想|要).*(?:简单|省事|省心|少等)/.test(explicit)&&!Object.keys(v).length)return chooseEase6('simple',true);
  if(Object.keys(v).some(k=>k!=='style'))s.easePending=false;
 }
 if(libraryTopic){
  if(!existing&&['price','status','venue','equipment','booking'].includes(libraryTopic)&&Object.keys(v).length&&!golfHypothetical6(t)){
   if(v.budget==='自定'&&!/预算|上限|最多|以内|不超过/.test(t)){delete v.budget;delete v.limit}
   const k=clarifyField(unknown);if(k){delete v[k];if(k==='time')delete v.period;s.conflict=[unknown,'请直接告诉我你的选择',k]}
   patch(v);s.history=[];p=s.p;
  }
  return say(dialogueAnswer6(libraryTopic,t));
 }
 if(intent==='fillHelp')return say('先核实原订场渠道能否换人，再由你决定是否授权询问候补。名单转好、替补到场和组局费结算会分开记录。要体验可以说「帮我补位」。');
 if(!query&&/^(撤销|恢复上一版|回到刚才|还是原来|撤回刚才的修改|改回去|撤销修改|撤销上一步|撤销刚才的修改)$/.test(explicit)){
   if(editable()&&s.conflict){delete s.conflict;return route('待确认的修改已取消，原条件还在。')}
   if(editable()&&s.history.length)return command('undo');
   return say('目前没有可以撤销的条件修改。')
 }
 if(!query&&editable()&&/^(?:这题|这项|这个)?(?:先)?(?:跳过|不想说|不回答|不填|略过|不说)(?:了|吧)?$/.test(explicit)){
   if(nextNeed(p)==='vibe'){s.skipAdvice=true;return route('好，先不填写指点偏好。')}
   return say('时间、地点和预算需要你明确。没想好的条件可以晚点再说，先不报名。')
 }
 if(!query&&s.step==='review'){
   if(/^(确认|确认条件|都对|没错|对的?|没问题|好[的啊]?|可以|确定|同意|继续|是的?|就这样|就按这个|按这些条件找一组|按这个找|就?按这样(?:找|来)?|确认并继续|确认并寻找|确认并找一组|yes)$/i.test(explicit))return command('verify');
   if(/^(只当偏好|仅偏好|都改成偏好|作为偏好|只作偏好|改成偏好|只[算是]偏好|都[算是]偏好|都不强求|不强求|不是必须的?|都可以放宽)$/.test(explicit))return command('soften');
   if(/^(否|不对|不行|不是|不确认|先等等|先别找|no)$/i.test(explicit))return say('先不找。你可以直接说要改的条件，比如「改成周五晚上八点」。')
 }
 if(['private','mutual','scheduled','found'].includes(s.step)&&/取消再约|不想再约|不再约|撤回|先不找|不约了/.test(t)){
   if(query)return say('可以撤回本次再约意向。撤回前还会再请你确认，当前选择没有改变。');
   intent='cancel'
 }
 const leftQuestion=/左手.*(可以吗|能打吗|行吗)|支持左手吗/.test(t);
 // 首条消息可同时包含条件与提问。已有对话中的咨询不会改动订单或改写已确认条件。
 if(!existing&&Object.keys(v).length&&(['fee','refund','why','status'].includes(intent)||leftQuestion)){
   const k=clarifyField(unknown);if(k){delete v[k];if(k==='time')delete v.period;s.conflict=[unknown,'请直接告诉我你的选择',k]}
   patch(v);s.history=[];p=s.p
 }
 if(intent==='status')return say('现在是「'+stateName(s)+'」。'+(canGo(s)?'这只是演示流程确认，实际总额仍待报价，不能据此真实出发。':['short','peer','waiting','approval','change','replace','late'].includes(s.step)?'还不能出发，请以最新的名单、付款和场地确认进度为准。':s.paid?'组局费和场费分开处理，请看本局最新状态。':'尚无出发通知。'));
 if(intent==='cancel'){
   if(['private','mutual','scheduled','found'].includes(s.step))return sheet('撤回再约意向？',actions(main('确认撤回','withdraw'),btn('先保留','close')));
   if(existing&&(editable()||s.step==='pay'||paid()&&s.step!=='arrival'))return openSheet('cancel');
   return say('当前没有可以直接取消的找局任务。')
 }
 if(intent==='help')return say('可以询问安排、改条件或换一组。报名、支付和改名单都要另外确认。你可以直接说「改到福田，其他不变」。');
 if(intent==='refund')return say(refundReply4());
 if(intent==='fee')return say(feeReply4());
 if(leftQuestion&&(!p.left||!['rec','order','pay','waiting','ready','arrival'].includes(s.step)))return say('左手球杆和能否左手击球需要分开核实。可以告诉我「左手打」，让我按设备条件找。');
 if(intent==='why'||leftQuestion)return say(reason4());
 if(existing&&s.blind&&/什么故事|怎么揭晓|盲盒是什么|谁的故事/.test(t))return say(s.arrived&&reveal()?'那位球友说：“'+story()[1]+'”':'自愿分享的故事留到现场。你可以先看玩法、已同意展示的资料和退改规则。');
 if(existing&&/同组有谁|谁一起|有哪些人|球友是谁|跟谁打/.test(t)&&['rec','order','ready'].includes(s.step))return openSheet('group');
 if(existing&&/^(就这组|这组可以|我要报名|帮我报名|报名|可以|好|好的|继续)吧?$/.test(explicit)&&s.step==='rec')return command('order');
 if(existing&&intent==='wait')return command('games');
 if(existing&&intent==='exclude'&&['rec','order'].includes(s.step))return openSheet('exclude');
 if(existing&&!Object.keys(v).length&&(intent==='switch'||!query&&/换一批|下一组/.test(t))&&['rec','order'].includes(s.step))return swapGroup();
 if(s.step==='played'&&!query&&/跳过|先不约|不愿意|不想再约|不再约/.test(t))return command('finished');
 if(s.step==='played'&&(intent==='again'||/愿意再约|下次还想|想再打/.test(t)))return say('先选想再约的球友，再私下确认。双方都愿意才会知道彼此的选择。');
 if(!editable())return say(s.step==='pay'?'请核对费用后亲自确认模拟支付。':canGo(s)?'模拟场地和名单已确认，实际总额仍待报价。若行程有变，可通过本局退改入口处理。':'现在是「'+stateName(s)+'」。这一步需要本人确认，当前状态不变。');

 if(existing&&query&&Object.keys(v).length){
  return say('可以按新条件重新核对，能否成局还要等名单、费用和场地确认。当前条件保持不变。确定要改时，请直接说「改成'+describe(v)+'」。')
 }
 if(/车程|通勤|路程/.test(t)&&/分钟|公里/.test(t)){
   if(existing)return say('演示无法核实通勤时间，原来的条件没变。可以说「改到福田」指定地点。');
   unknown='我不能核实通勤时间。请告诉我一个确定能到的深圳片区。';delete v.area;delete v.duration
 }
 const problemKey=clarifyField(unknown);
 if(existing&&problemKey&&p[problemKey]!=null){
   s.conflict=[unknown+' 原条件先保留。','可以给出新选择，或说「撤销」',problemKey];
   return route()
 }
 if(problemKey){delete v[problemKey];if(problemKey==='time')delete v.period;s.conflict=[unknown,'直接说你的选择就好',problemKey]}
 if(s.conflict&&v[s.conflict[2]]!=null)delete s.conflict;
 if(!existing&&!template&&p.area&&v.area&&p.area!==v.area){
  s.conflict=['你之前选了'+p.area+'，这次说的是'+v.area+'。以哪个区为准？','直接说一个区就好','area'];delete v.area
 }
 const normal=/普通局|普通场/.test(t);
 if(normal){s.blind=false;s.offer=false}
 if(!normal&&/盲盒|每周一组/.test(t)){
   s.blind=!/不(想|要|玩|参加|用).*盲盒|取消盲盒/.test(t);
   if(s.blind&&!p.area&&!v.area&&!v.kind&&(!v.day||v.day==='周三')&&!v.time&&!v.budget&&!v.people&&!unknown){s.offer=true;s.step='ask';return render()}
 }
 if(s.offer&&/^(好的?|可以|要|想|先看|看|行|试试|就这)/.test(t)){
   Object.assign(v,{area:'南山',day:'周三',period:'晚上',time:'19:30',kind:'sim',budget:'常规',style:'轻松打',...v});s.offer=false;
 }else if(s.offer&&Object.keys(v).length)s.offer=false;
 if(/自己试|不想被教|自己慢慢|自己练/.test(t))s.askAdvice=true;
 if(nextNeed(p)==='vibe'&&/自己[试练]|别管我|不用了|不需要|别指导/.test(t)){v.vibe='不主动指点';markGolfRequirements(t,v)}
 if(!template&&s.step==='ask'&&!s.easePending&&/不(?:想|要)?太?折腾|少折腾|省心些?/.test(t)&&!p.area&&!p.day&&!p.kind&&!p.time&&!p.budget&&!['area','day','kind','time','budget'].some(k=>v[k]!=null)){
  s.easePending=true;if(/轻松/.test(t)&&!v.style)v.style='轻松打';
 }
 if(!s.easePending&&!Object.keys(v).length&&existing&&!unknown&&!normal&&!/盲盒|每周一组/.test(t)){
  if(intent==='edit')return say('直接说要改的那一点就好。比如「改到周五八点，其他不变」。');
  return say('这句我没听准，原条件还在。可以说「周五晚上八点，福田，想在室内打」。')
 }
 const before=copy(p);if(Object.keys(v).length)patch(v);
 if(!existing)s.history=[];
 s.change=correction(before,v);
 if(!existing&&!Object.keys(v).length&&!unknown&&t&&/你好|约球|想打球|在吗/.test(t))unknown='我在。先从时间和地点聊起。';
 route(s.easePending?(/轻松/.test(t)?'想轻松打一场，我先记住这个节奏。':'想打得省心些，我记住了。'):unknown|| (normal?'好，保留你的条件，改找普通局。':''))
}
function swapGroup(){
 if(!['rec','order'].includes(s.step))return;
 if(s.blocked.includes(1-s.group))return say('另一组已排除。你可以告诉我愿意调整哪个条件。');
 const kept=s.parent?companion():'';
 clearRoster();s.group=1-s.group;
 s.change=kept?(count()===2?'同伴保留，另看一处场地。':'还是和'+kept+'一起，只更换另外两位。'):(s.p.people||1)===count()?'同行者不变，另看一处场地。':'保留同行安排，另看一组。';
 return route()
}
