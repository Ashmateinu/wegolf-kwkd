// State follows concrete UI events. There is no biometric or sentiment inference.
const ballScenes=[
 ['rest','自在','光慢慢聚拢，偶尔凝成一颗高尔夫球。','tryBall'],
 ['listen','倾听','你打字时，呼吸会轻快一点。停下时，光也慢下来。','guide'],
 ['search','寻找','正在找球局，球面的光流得稍快些。','jump:search'],
 ['fit','合拍','有一组适合你，呼吸舒展开来。','jump:rec'],
 ['calm','专注','核对费用时，起伏变得很轻。','jump:order'],
 ['wait','等待','等回复时，呼吸更长、更稳。','jump:waiting'],
 ['change','稍停','球局有变，先缓一缓。','jump:change'],
 ['joy','开心','确认可以出发了，呼吸轻快，光也亮一点。','jump:ready'],
 ['pair','同频','双方都想再约，一次呼吸里多了一次轻轻的起伏。','jump:mutual']
];
function moodForStep(){
 if(page!=='chat'||!s)return 'rest';
 if(s.answer)return 'calm';
 if(s.f)return ({offer:'fit',approval:'wait',change:'wait',retry:'change',late:'change',blocked:'change',arrived:'joy',missed:'change',filed:'wait',roster:'wait'})[s.f.stage]||'calm';
 return ({ask:'rest',review:'calm',search:'search',rec:'fit',order:'calm',pay:'calm',
  change:'change',refund:'change',late:'change',forfeit:'change',denied:'change',empty:'change',
  ready:'joy',arrival:'joy',peer:'wait',short:'wait',waiting:'wait',approval:'wait',
  private:'calm',mutual:'pair',scheduled:'pair',found:'fit',played:'rest'})[s.step]||'calm'
}
let slide5=0,demoTimer5=0;
function stopOrbDemo(){clearInterval(demoTimer5);demoTimer5=0}
function scene5(i){
 slide5=i;
 const scene=ballScenes[i],holder=$('.scene5');if(!holder)return stopOrbDemo();
 holder.dataset.scene=scene[0];
 holder.querySelectorAll('[data-a^="tone:"]').forEach((t,k)=>t.setAttribute('aria-pressed',i===k?'true':'false'));
 holder.querySelector('p').textContent=scene[2];
 GolfMotion.setScene(scene[0])
}
function animateList5(){
 const toggle=$('[data-a="playTones"]');
 if(!toggle)return;
 if(demoTimer5){stopOrbDemo();toggle.textContent='连续播放';return}
 toggle.textContent='暂停播放';
 demoTimer5=setInterval(()=>{if(!document.hidden&&modal==='motion')scene5((slide5+1)%ballScenes.length)},7000)
}
function showOrbDemo(){
 stopOrbDemo();slide5=0;
 sheet('一颗球，九种呼吸','<div class="scene5" data-scene="rest"><div class="orbStage">'+ball(112)+'</div><p>'+ballScenes[0][2]+'</p><div class="states5">'+ballScenes.map(([k,t],i)=>btn(t,'tone:'+i,'tone','aria-pressed="'+(i===0)+'"')).join('')+'</div>'+actions(main('体验这个场景','runScene'),btn('连续播放','playTones'))+link('返回内部验证','showcase')+'</div>','motion')
}


// Standalone visual control. No commerce, profile, consent or conversation actions.
function ball(size){
 const small=size<=54;
 const tag=small?'span':'button';
 const attr=small?'aria-hidden="true"':'type="button" aria-label="橙色高尔夫球，轻点让粒子散开，拖动旋转" title="轻点散开 · 拖动旋转"';
 return '<'+tag+' class="ball" data-motion="idle" '+attr+' style="--ball-size:'+size+'px"><canvas aria-hidden="true"></canvas></'+tag+'>'
}
const GolfMotion=(()=>{
 const TAU=2*Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const ease=(a,b,v)=>{let x=clamp((v-a)/(b-a));return x*x*(3-2*x)};
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
 let stop=()=>{},wake=()=>{},fire=()=>{},choose=()=>{},respond=()=>{},origin=null;
 // Unit icosphere, five subdivisions per edge. Each of the 252 centres
 // owns a concave relief with a smooth rim and a radius fitted to its neighbours.
 let master;
 function topology(){
  if(master)return master;
  const g=(1+Math.sqrt(5))/2,vs=[],points=[],keys=new Set(),edges=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))<2.01;
  for(const a of [-1,1])for(const b of [-g,g])vs.push([0,a,b],[b,0,a],[a,b,0]);
  for(let i=0;i<10;i++)for(let j=i+1;j<11;j++)for(let k=j+1;k<12;k++){
   const a=vs[i],b=vs[j],c=vs[k];
   if(!edges(a,b)||!edges(b,c)||!edges(a,c))continue;
   for(let h=0;h<=5;h++)for(let l=0;l<=5-h;l++){
    let p=a.map((n,d)=>n*(5-h-l)+b[d]*h+c[d]*l);
    const len=Math.hypot(...p);p=p.map(n=>n/len);
    const key=p.map(n=>Math.round(10000*n)).join();
    if(!keys.has(key)){points.push(p);keys.add(key)}
   }
  }
  master=points.map(p=>[...p,Math.min(...points.map(q=>q===p?1:Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])))*.469]);
  return master;
 }
 function surface(){
  const dimples=topology(),N=196,R=N/2-1,off=document.createElement('canvas');
  off.width=off.height=N;
  const c=off.getContext('2d'),image=c.createImageData(N,N),pix=image.data;
  const Z=new Float32Array(N*N),axis=Float32Array.from({length:N},(_,i)=>(i+.5-N*.5)/R);
  // Warm key light, small specular highlight, grazing light on the far edge.
  function paint(i,x,y,z,ambient){
   let d=clamp(-.48*x-.69*y+.54*z,-1,1),lit=clamp((d+.25)*.8);
   const spec=Math.max(0,-.283*x-.4*y+.871*z),s2=spec*spec,s8=s2*s2*s2*s2,s32=s8*s8*s8*s8;
   const gloss=40*s8+105*s32*s32+29*Math.max(0,.67*x+.62*y-.1*z);
   const rim=1-Z[i],edge=rim*rim*rim*(82+32*x);
   i*=4;
   pix[i]=(133+149*lit+gloss+edge)*ambient;
   pix[i+1]=(32+72*lit+30*lit*lit+.90*gloss+.58*edge)*ambient;
   pix[i+2]=(5+19*lit+9*lit*lit+.80*gloss+.28*edge)*ambient;
  }
  for(let j=0;j<N;j++)for(let k=0;k<N;k++){
   const x=axis[k],y=axis[j],z2=1-x*x-y*y,i=j*N+k;
   if(z2<=0)continue;
   Z[i]=Math.sqrt(z2);pix[i*4+3]=clamp(z2*R*.75)*255;paint(i,x,y,Z[i],1)
  }
  const base=pix.slice();
  return (si,co,st,ct)=>{
   pix.set(base);
   for(const a of dimples){
    const X=co*a[0]+si*a[2],w=co*a[2]-si*a[0],Y=ct*a[1]-st*w,H=ct*w+st*a[1],r=a[3];
    if(H< -r)continue;
    const l=Math.max(0,Math.floor((X-r)*R+N/2)),b=Math.min(N,Math.ceil((X+r)*R+N/2));
    const t=Math.max(0,Math.floor((Y-r)*R+N/2)),e=Math.min(N,Math.ceil((Y+r)*R+N/2));
    for(let j=t;j<e;j++)for(let k=l;k<b;k++){
     const i=j*N+k,z=Z[i];if(!z)continue;
     const x=axis[k],y=axis[j],dot=x*X+y*Y+z*H,q=2*(1-dot)/(r*r);
     if(q>=1)continue;
     const slope=(.75+.08*q)*(1-ease(.58,1,q))/r;
     const u=x+(X-x*dot)*slope,v=y+(Y-y*dot)*slope,n=z+(H-z*dot)*slope,inv=1/Math.sqrt(u*u+v*v+n*n);
     paint(i,u*inv,v*inv,n*inv,1-.215*(1-q))
    }
   }
   c.putImageData(image,0,0);return off;
  }
 }
 // The resting ball uses the original Fibonacci point distribution.
 function cloud(n){
  let seed=862,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  return Array.from({length:n},(_,i)=>{
   const y=1-2*(i+.5)/n,p=2.39996323*i,m=Math.sqrt(1-y*y);
   return {x:m*Math.cos(p),y,z:m*Math.sin(p),a:rand()*TAU,d:rand(),g:rand(),j:rand(),key:rand()}
  })
 }
 const hero=cloud(1020),mini=cloud(456);
// One flowing sphere in every scene. Only breathing rate, volume, surface
 // velocity and the light envelope change. Keep the phase when the chat redraws.
 const rhythm={
  rest:  [5.6,.041,.12,.84,.96,.00],
  listen:[4.1,.051,.16,1.09,1.00,.06],
  search:[3.5,.047,.27,1.34,.97,.08],
  fit:   [4.5,.054,.15,1.01,1.04,.22],
  calm:  [7.1,.022,.07,.55,.88,.00],
  wait:  [6.5,.039,.10,.70,.92,.00],
  change:[7.6,.031,.06,.52,.86,.00],
  joy:   [3.2,.065,.20,1.17,1.07,.32],
  pair:  [4.8,.059,.12,.78,1.03,.48]
 };
 // Pre-computed additive light falloff. A tiny lit core and two wider lobes
 // keep the individual points readable without strokes or hard streaks.
 function haze(rgb,fine=false){
  const stamp=document.createElement('canvas'),d=64;
  stamp.width=stamp.height=d;
  const c=stamp.getContext('2d'),q=c.createRadialGradient(32,32,0,32,32,32);
  for(const [s,a] of (fine?[[0,1],[.095,.91],[.21,.52],[.41,.19],[.68,.053],[1,0]]:[[0,.92],[.24,.7],[.5,.32],[.75,.08],[1,0]]))
    q.addColorStop(s,'rgba('+rgb+','+a+')');
  c.fillStyle=q;c.fillRect(0,0,d,d);return stamp
 }
 let glow=null,carry=null;
 function attach(){
  stop();wake=fire=respond=choose=stop=()=>{};
  const b=layer.querySelector('.ball')||document.querySelector('.ball');if(!b){origin=null;return}
  const overlay=layer.contains(b),studio=!!b.closest('.scene5'),home=b.tagName==='BUTTON',heroPage=!!b.closest('.salutation'),canvas=b.querySelector('canvas'),ctx=canvas.getContext('2d');
  if(!ctx){b.classList.add('no-canvas');return}
  const points=home||overlay?hero:mini,events=[],time=()=>performance.now();
  let side,w,h,r,scale,texture,frame=0,visible=true,live=true,ro,io;
  const born=time(),prior=carry&&born-carry.when<700&&!overlay?carry:null;
  let yaw=prior?.yaw??.23,pitch=prior?.pitch??-.17,spin=0,tilt=0,hand=null,solid=0,flash=-1e5,revealUntil=-1e5,at=-1e5,
      last=born,linger=0,from=0,to=1,aimX=0,aimY=0,lookX=0,lookY=0,hitX=0,hitY=0,swipe=0,pressed=0;
  let base=studio?(b.closest('.scene5').dataset.scene||'rest'):overlay?'listen':heroPage?'rest':moodForStep();
  let shape=base,started=born,focusStroke=-1e5,phase=prior?.phase??-.63,flow=prior?.flow??1.38;
  let spontaneous=born+11000+Math.random()*3000,autoAmp=0,spread=0,peak=0;
  const tuning=(prior?.tuning||rhythm[base]).slice();
  if(!glow)glow=[haze('255,80,14'),haze('255,129,50',true),haze('255,197,130',true),haze('255,93,24',true)];
  b.dataset.scene=base;
  function morph(name,t){
    shape=name;started=t;b.dataset.scene=name;
  }
  choose=name=>{
   if(name==='transient'){focusStroke=time();morph('listen',time());return update()}
   if(!rhythm[name])return;
   base=name;focusStroke=-1e5;morph(name,time());update()
  };
  function resize(){
   side=b.offsetWidth||parseFloat(b.style.getPropertyValue('--ball-size'));r=side*.452;
   w=Math.round(Math.min(home?side*4.6:side*2.8,Math.max(90,innerWidth-16)));
   h=Math.round(side*(home?3.28:2.8));
   scale=home?Math.min(3,Math.max(devicePixelRatio||1,2)):3;
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   canvas.style.width=w+'px';canvas.style.height=h+'px';
   ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
   ctx.imageSmoothingEnabled=true;
  }
  const on=(t,k,fn,opt)=>{t.addEventListener(k,fn,opt);events.push(()=>t.removeEventListener(k,fn,opt))};
  const lights=points.map(()=>({x:0,y:0,r:0,a:0,tex:0}));
  const light=(tex,x,y,r,a)=>{
   if(a<.002||r<=0)return;
   ctx.globalAlpha=clamp(a);ctx.drawImage(glow[tex],x-r,y-r,2*r,2*r)
  };
  function draw(now){
   const quiet=reduce.matches,dt=quiet?0:clamp((now-last)*.001,0,.068);
   last=now;
   const age=now-at,keystroke=now-flash,held=hand&&now-hand.when>200,dragging=hand?.drag;
   const moving=dragging||held;
   const reactive=!studio&&!overlay&&['rest','listen','search','fit'].includes(base)&&now-focusStroke<1200&&age>1650&&!hand;
   const next=reactive?'listen':base;
   if(next!==shape)morph(next,now);
   const goal=rhythm[shape];
   const follow=1-Math.exp(-dt*2.9);
   for(let j=0;j<tuning.length;j++)tuning[j]+=(goal[j]-tuning[j])*follow;
   const [period,depth,speed,eddies,exposure,swing]=tuning;
   const impulse=quiet?0:1-ease(0,860,keystroke);
   phase+=dt*TAU/period*(1+.052*Math.sin(.49*flow)+.11*impulse);
   flow+=dt*(eddies+impulse*.20);
   // Soft asymmetry lets each exhale run a little longer. A harmonic
   // reinforces a happy response without changing the silhouette.
   const breath=quiet?0:Math.sin(phase+.13*Math.sin(phase-.75))+.07*Math.sin(phase*2+.4)
                     +swing*.5*Math.sin(2*phase-.7);
   if(moving||hand)spin=tilt=0;
   yaw+=((moving?0:speed*(1+breath*.16))+spin)*dt;pitch+=tilt*dt;
   const friction=Math.exp(-dt*3.2);
   spin*=friction;tilt*=friction;swipe*=Math.exp(-dt*3.8);
   const dragPower=quiet?0:clamp(swipe);
   lookX+=(aimX-lookX)*(1-Math.exp(-dt*5.8));lookY+=(aimY-lookY)*(1-Math.exp(-dt*5.8));
   pressed+=((hand&&!dragging?1:0)-pressed)*(1-Math.exp(-dt*12));
   const burst=!quiet&&age<1660&&!moving;
   const lift=burst?ease(0,565,age)*(1-ease(555,1520,age)):0;
   const bloom=burst?lift+(1-ease(0,545,age))*peak:0;
   spread=bloom;
   // Silently bring out the dimpled surface once in a while at rest.
   // A real tap below always gets a full reveal, independent of the idle clock.
   const allowAuto=home&&!quiet&&!hand&&age>5800&&keystroke>2900&&(!studio||shape==='rest');
   if(!allowAuto)spontaneous=now+10500+Math.random()*3300;
   const since=now-spontaneous;
   autoAmp=allowAuto?.96*ease(0,1550,since)*(1-ease(2350,4150,since)):0;
   if(since>=4150)spontaneous=now+16200+Math.random()*9400;
   if(!home)solid=0;
   else if(quiet)solid=to===1&&now<revealUntil?1:0;
   else if(moving)solid+=(1-solid)*(1-Math.exp(-dt*5.2));
   else if(burst)solid=from*(1-ease(0,470,age))+to*ease(925,1650,age);
   else{
    const target=Math.max(autoAmp,to*(1-ease(revealUntil,revealUntil+1350,now)));
    solid=target<solid?Math.max(target,solid-dt*1.44):target;
   }
   solid=clamp(solid);
   const kind=dragging?'drag':hand?'press':burst?'burst':solid>.06?'golf':keystroke<700?'typing':shape==='search'?'search':'idle';
   if(b.dataset.motion!==kind)b.dataset.motion=kind;
   const si=Math.sin(yaw+lookX*.22),co=Math.cos(yaw+lookX*.22),st=Math.sin(pitch+lookY*.19),ct=Math.cos(pitch+lookY*.19);
   const radius=r*(1+(depth*breath+.016*impulse-.049*pressed+.023*dragPower-.028*bloom)*(1-solid*.79));
   ctx.clearRect(-w/2-1,-h/2-1,w+2,h+2);
   ctx.save();
   ctx.translate(home?lookX*1.4:0,home?-1.16*breath+lookY*1.15:0);
   ctx.rotate(-.27);
   const R=radius,vis=1-solid;
   const energy=exposure*(1+.085*breath+.095*impulse);
   ctx.globalCompositeOperation='lighter';
   light(0,0,0,R*(1.77+.18*breath+.59*bloom),(.118+.057*breath+.12*bloom)*energy);
   light(0,-.24*R,-.38*R,R*1.14,(.15+.08*bloom)*energy);
   ctx.globalCompositeOperation='source-over';
   if(solid>.001&&home){
    if(!texture)texture=surface();
    const sr=radius*1.018;
    ctx.globalAlpha=solid;ctx.drawImage(texture(si,co,st,ct),-sr,-sr,sr*2,sr*2)
   }
   let nl=0;
   if(vis>.0005||bloom>.001||dragPower>.02){
    const bend=(quiet?0:.028+.008*breath+.012*impulse+.088*bloom+.053*dragPower)*vis;
    const ax=.80*Math.sin(.71*flow),ay=.76*Math.cos(.58*flow+.7),az=.68*Math.sin(.84*flow+1);
    const turn=flow*.76,baseSize=R*(points===hero?.0468:.069);
    for(const p of points){
     let x=co*p.x+si*p.z,k=co*p.z-si*p.x,y=ct*p.y-st*k,v=ct*k+st*p.y;
     if(v<-.095)continue;
     // Smooth, time-varying shears. Each shear displaces a coordinate
     // based on the other two, preserving volume before projection.
     const sx=x+bend*(Math.sin(y*3.4+v*1.35+ax+turn)-.27*Math.sin(turn+ax));
     const sy=y+bend*(Math.sin(v*3.13-sx*2.36+ay-turn*.83)-.24*Math.sin(ay-turn*.83));
     const sz=v+bend*Math.sin(sx*3.6+sy*2.85+az+turn*.87);
     const skin=1+(.021+.013*breath)*vis*Math.sin(sy*6.95-flow*1.09)*Math.cos(sx*4.95+flow*.89);
     const ripple=burst?ease(20+p.g*150,430+p.j*325,age)*(1-ease(565+150*p.d,1240+p.g*415,age))+peak*(1-ease(0,550,age)):0;
     const smoke=clamp(ripple)+dragPower*Math.max(0,p.key-.44)*.75+impulse*.045*p.d;
     let X=sx*skin,Y=sy*skin;
     if(smoke>.001){
      const span=smoke*(.16+1.76*p.d*p.d);
      const curl=smoke*(.36+.4*p.j+.23*Math.sin(2.6*y+flow));
      const ang=Math.atan2(sy,sx)+curl+.35*smoke*(p.g-.5);
      const dx=span*(Math.cos(ang)+.12*hitX),dy=span*(Math.sin(ang)+.12*hitY);
      // Keep the light above the greeting and within the preview window.
      const l=.964*dx+.267*dy,m=-.267*dx+.964*dy;
      const u=l*(studio?1.01:1.13),q=m*(studio?.44:m>0?.33:.70);
      X+=.964*u-.267*q;Y+=.267*u+.964*q;
     }
     const lightSide=clamp(.48+sz*.48-y*.35-x*.19,.2,1);
     let strength=clamp(vis*lightSide*energy*ease(-.096,.045,v));
     const lum=clamp(.62-.31*y-.18*x+.155*sz+.12*Math.sin(4*sy+3*sx+turn));
     const dot=baseSize*(.51+.49*Math.max(0,v))*(1-.42*smoke);
     const px=X*R,py=Y*R;
     const gleam=lum>.885?2:lum>.72?1:3;
     const halo=lights[nl++];
     halo.x=px;halo.y=py;halo.tex=gleam;
     halo.r=baseSize*(2.65+lum*1.35+smoke*(1.90+3.25*p.g));
     halo.a=strength*(.125+.125*lum+.026*Math.sin(p.a+flow*1.4)+smoke*(.16+.13*p.g+.17*p.d*p.d));
     if(strength<.018)continue;
     ctx.globalAlpha=clamp(strength*(1-.63*smoke));
     ctx.fillStyle=lum>.96?'#ffbc86':lum>.85?'#ff9358':lum>.71?'#ff6c2b':p.j>.92?'#ff7939':'#eb521a';
     ctx.beginPath();ctx.arc(px,py,dot,0,TAU);ctx.fill()
    }
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<nl;i++){
     const o=lights[i];light(o.tex,o.x,o.y,o.r,o.a);
    }
   }
   ctx.restore();
  }
  function schedule(){
   if(!live||frame||reduce.matches||!visible||document.hidden||(!overlay&&modal))return;

   frame=requestAnimationFrame(loop)
  }
  function loop(now){
   frame=0;if(!live||!visible||!b.isConnected||document.hidden||(!overlay&&modal))return;
   const active=hand||now-started<900||now-at<1700||now-flash<650||swipe>.02||Math.abs(spin)+Math.abs(tilt)>.2;
   if(now-last>=(active?15:solid>.02?32:shape==='calm'||shape==='change'?60:40))draw(now);
   schedule()
  }
  function update(){if(live&&b.isConnected){draw(time());schedule()}}
  function nudge(amount){
   if(reduce.matches)return;
   if(time()-flash<85)return;
   flash=time();spin=clamp(spin+.22*amount,-1,1);update()
  }
  function explode(x=0,y=0){
   const now=time();peak=spread;from=solid;to=solid>.55?0:1;
   if(now-at<710&&solid<.55)to=1;
   at=now;revealUntil=now+(reduce.matches?2500:3950);
   hitX=x;hitY=y;swipe=0;spin=.72;tilt=-.14;
   if(reduce.matches){clearTimeout(linger);linger=setTimeout(update,2600)}
   update()
  }
  function point(e){
   const box=b.getBoundingClientRect();
   return [clamp((e.clientX-box.left-box.width/2)/r,-1,1),clamp((e.clientY-box.top-box.height/2)/r,-1,1)]
  }
  let skipClick=-1000;
  if(home){
   on(b,'pointerdown',e=>{
    if(hand||e.button!==0||e.isPrimary===false)return;
    if(e.cancelable)e.preventDefault();
    const [x,y]=point(e);aimX=x;aimY=y;
    hand={id:e.pointerId,when:time(),at:time(),ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,dx:0,dy:0,drag:false};
    try{b.setPointerCapture(e.pointerId)}catch{}
    update()
   });
   on(b,'pointermove',e=>{
    if(!hand){if(e.pointerType==='mouse'&&!reduce.matches){[aimX,aimY]=point(e);schedule()}return}
    if(e.pointerId!==hand.id)return;
    if(!hand.drag&&Math.hypot(e.clientX-hand.ox,e.clientY-hand.oy)<4)return;
    hand.drag=true;
    const dx=e.clientX-hand.x,dy=e.clientY-hand.y,dt=Math.max(12,time()-hand.at);
    yaw+=(dx*.964-dy*.267)/r;pitch-=(dy*.964+dx*.267)/r;
    hand.dx=clamp(dx/dt*21,-10,10);hand.dy=clamp(-dy/dt*21,-10,10);
    hand.at=time();hand.x=e.clientX;hand.y=e.clientY;
    swipe=clamp(swipe+.035*Math.hypot(dx,dy));to=1;at=-1e5;revealUntil=time()+2150;
    update()
   });
   const release=(e,cancel=false)=>{
    if(!hand||hand.id!==e.pointerId)return;
    const old=hand,now=time(),drag=old.drag||now-old.when>200;
    hand=null;skipClick=now;aimX=aimY=0;
    try{b.releasePointerCapture(e.pointerId)}catch{}
    if(cancel){swipe=0;update();return}
    if(!drag)return explode(...point(e));
    const f=Math.exp(-(now-old.at)/125);
    spin=old.dx*f*.67;tilt=old.dy*f*.67;swipe=Math.min(.9,Math.hypot(spin,tilt)/11);to=1;at=-1e5;
    revealUntil=now+2300;
    if(reduce.matches){clearTimeout(linger);linger=setTimeout(update,2400)}
    update()
   };
   on(b,'pointerup',e=>release(e));
   for(const ev of ['pointercancel','lostpointercapture'])on(b,ev,e=>release(e,true));
   on(b,'pointerleave',()=>{if(!hand){aimX=aimY=0;schedule()}});
   on(b,'click',e=>{if(time()-skipClick>400)explode()});
   on(b,'keydown',e=>{
    if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const d=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){spin=d*4;yaw+=d*.28}else{tilt=-d*4;pitch-=d*.28}
    nudge(.18);update()
   });
   on(b,'contextmenu',e=>e.preventDefault());
   on(b,'focus',()=>nudge(.29));
   fire=explode;
  }
  const text=!overlay&&document.getElementById('say');
  if(text){
   on(text,'focus',()=>nudge(.62));
   on(text,'input',()=>{focusStroke=time();nudge(.42)});
  }
  const pause=()=>{cancelAnimationFrame(frame);frame=0};
  on(document,'visibilitychange',()=>{if(document.hidden){hand=null;pause()}else update()});
  on(window,'pageshow',update);
  on(window,'pagehide',pause);
  if(reduce.addEventListener)on(reduce,'change',()=>{pause();at=-1e5;revealUntil=-1e5;update()});
  resize();update();
  if(window.ResizeObserver){ro=new ResizeObserver(()=>{resize();update()});ro.observe(b)}
  on(window,'resize',()=>{resize();update()});
  if(window.IntersectionObserver){
   io=new IntersectionObserver(rows=>{visible=!!rows[0]?.isIntersecting;if(visible)update();else pause()});
   io.observe(b)
  }
  wake=schedule;respond=nudge;
  stop=()=>{if(!overlay)carry={when:time(),yaw,pitch,phase,flow,tuning:tuning.slice()};live=false;pause();clearTimeout(linger);io?.disconnect();ro?.disconnect();events.forEach(off=>off())};
  // Only a local visual transfer. Never delay sending or wait for an animation.
  if(!home&&!overlay&&origin&&time()-origin.at<600&&!reduce.matches){
   const start=origin;
   requestAnimationFrame(()=>{if(b.isConnected)transfer(start,b)});
  }
  origin=null;
 }
 let cleanup=()=>{};
 function transfer(start,b){
  const box=b.getBoundingClientRect(),tx=box.left+box.width*.5,ty=box.top+box.height*.5;
  if(tx<0||ty<0||ty>innerHeight||Math.hypot(tx-start.x,ty-start.y)<28||document.hidden||reduce.matches)return;
  cleanup();
  const trail=document.createElement('div');
  trail.setAttribute('aria-hidden','true');
  trail.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:7';
  document.body.appendChild(trail);
  if(!trail.animate){trail.remove();return}
  const bend=Math.min(Math.abs(tx-start.x)*.18+17,63);
  const move=(x,y,w)=>'translate3d('+x+'px,'+y+'px,0) scale('+w+')';
  for(let j=0;j<24;j++){
   const p=hero[j],spark=document.createElement('i');
   const sz=7.5+11*p.j;
   spark.style.cssText='position:absolute;left:0;top:0;border-radius:50%;background:radial-gradient(circle,#ffd3a6 0%,#ff843994 15%,#eb521a20 44%,transparent 70%);width:'+sz+'px;height:'+sz+'px';
   trail.appendChild(spark);
   const x=start.x+Math.cos(p.a)*p.d*29,y=start.y+Math.sin(p.a)*p.d*29;
   spark.animate([
    {transform:move(x,y,.5),opacity:0},
    {transform:move(x-10+35*(p.g-.5),y-12+48*(p.d-.5),1),opacity:.65,offset:.17},
    {transform:move((x+tx)*.5-bend+22*(p.g-.5),(y+ty)*.5-15+22*(p.d-.5),.9),opacity:.45,offset:.56},
    {transform:move(tx-2,ty-2,.4),opacity:0}
   ],{duration:435+90*p.d,delay:70*p.g,easing:'cubic-bezier(.26,.34,.25,1)',fill:'both'})
  }
  const stop=()=>{trail.remove();window.removeEventListener('scroll',stop)};
  cleanup=stop;window.addEventListener('scroll',stop,{once:true});setTimeout(stop,660)
 }
 function rememberPoint(){
  const b=document.querySelector('.salutation .ball');if(!b||reduce.matches)return;
  const box=b.getBoundingClientRect();
  if(box.bottom<0||box.top>=innerHeight)return;
  origin={x:box.x+box.width*.5,y:box.y+box.height*.5,at:performance.now()}
 }
 return {attach,rememberPoint,listen:()=>choose("transient"),resume:()=>wake(),tap:()=>fire(),pulse:()=>respond(.9),setScene:name=>choose(name)}
})();
function lightBall(){GolfMotion.attach()}
