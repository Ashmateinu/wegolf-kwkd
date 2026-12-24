// State follows concrete UI events. There is no biometric or sentiment inference.
const ballScenes=[
 ['rest','默认','平时保持安静，轻点后再给出反馈。','tryBall'],
 ['search','查找球局','查找时，光轻轻流动。','jump:search'],
 ['calm','核对安排','核对时，光放慢下来。','jump:order'],
 ['joy','确认完成','演示确认完成时，给出短暂的柔光反馈。','jump:ready']
];
function moodForStep(){
 if(page!=='chat'||!s)return 'rest';
 if(s.answer)return 'calm';
 if(s.f)return ({offer:'rest',approval:'calm',change:'calm',retry:'calm',late:'calm',blocked:'calm',arrived:'joy',missed:'calm',filed:'calm',roster:'calm'})[s.f.stage]||'calm';
 return ({ask:'rest',review:'calm',search:'search',rec:'rest',order:'calm',pay:'calm',
  change:'calm',refund:'calm',late:'calm',forfeit:'calm',denied:'calm',empty:'calm',
  ready:'joy',arrival:'joy',peer:'calm',short:'calm',waiting:'calm',approval:'calm',
  private:'rest',mutual:'rest',scheduled:'rest',found:'rest',played:'rest'})[s.step]||'calm'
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
 sheet('场景反馈','<div class="scene5" data-scene="rest"><div class="orbStage">'+ball(112)+'</div><p>'+ballScenes[0][2]+'</p><div class="states5">'+ballScenes.map(([k,t],i)=>btn(t,'tone:'+i,'tone','aria-pressed="'+(i===0)+'"')).join('')+'</div>'+actions(main('体验这个场景','runScene'),btn('连续播放','playTones'))+link('返回内部验证','showcase')+'</div>','motion')
}

// Four restrained responses follow the task, without a named personality layer.
// Inputs and output are in ball radii for both the preview and the conversation.
// This uses only UI state and a visual clock, never microphone amplitude.
function orbShape6(name,p,index,x,y,z,clock,breath){
 const theta=p.a;
 switch(name){
  case 'search':{
   const band=index%4;if(!band)return [x*.35,y*.35,z,.86];
   const a=theta+clock*(band===2?-.34:.31),r=1.07+.032*p.x;
   const turn=[0,-.78,.68,1.63][band],u=Math.cos(a)*r,v=Math.sin(a)*r*.32;
   return [u*Math.cos(turn)-v*Math.sin(turn),u*Math.sin(turn)+v*Math.cos(turn),.40+.42*Math.sin(a),.78];
  }
  case 'calm':{
   if(index%5===0)return [x*.22,y*.22,z,.76];
   const a=theta+clock*.07,r=.84+.025*p.x;
   return [Math.cos(a)*r,Math.sin(a)*r,.68+.17*Math.sin(a),.32];
  }
  case 'joy':{
   if(index%3!==0)return [x*.77,y*.77,z,1];
   const progress=((clock*.16)%1+1)%1,r=1.02+progress*.48+.018*p.x;
   return [Math.cos(theta)*r,Math.sin(theta)*r,.77,.8*Math.sin(Math.PI*progress)**2];
  }
  default:return [x,y,z,1];
 }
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
 // The resting sphere keeps its original surface and soft light envelope.
 // Other states morph the point positions, not just their brightness or speed.
 const rhythm={
  rest:  [5.6,.041,.12,.84,.96,.00],
  search:[3.5,.047,.27,1.34,.97,.08],
  calm:  [7.1,.022,.07,.55,.88,.00],
  joy:   [3.2,.065,.20,1.17,1.07,.32]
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
  const rippleLayer=heroPage?silkLayer(b):null;
  const voice=heroPage?wireVoiceOrb(b):null;
  let holdTimer=0,confirmationTimer=0;
  const burstPace=heroPage?1.52:1;
  if(heroPage){
   b.setAttribute('aria-label','轻点让光散开再聚成高尔夫球，按住说话，横向轻拨换灵感');
   b.title='点一下试试 · 按住说话 · 轻拨换灵感';
  }
  const points=home||overlay?hero:mini,events=[],time=()=>performance.now();
  let side,w,h,r,scale,texture,frame=0,visible=true,live=true,ro,io;
  const born=time(),prior=carry&&born-carry.when<700&&!overlay?carry:null;
  let yaw=prior?.yaw??.23,pitch=prior?.pitch??-.17,spin=0,tilt=0,hand=null,solid=0,flash=-1e5,revealUntil=-1e5,at=-1e5,
      last=born,linger=0,from=0,to=1,aimX=0,aimY=0,lookX=0,lookY=0,hitX=0,hitY=0,swipe=0,pressed=0;
  let base=studio?(b.closest('.scene5').dataset.scene||'rest'):overlay?'rest':heroPage?'rest':moodForStep();
  let shape=base,phase=prior?.phase??-.63,flow=prior?.flow??1.38;
  let joyUntil=base==='joy'?(prior?.base==='joy'?prior.joyUntil:born+3000):0,spread=0,peak=0;
  const tuning=(prior?.tuning||rhythm[base]).slice();
  const formNames=Object.keys(rhythm),forms=prior?.forms?.slice()||formNames.map(name=>name===base?1:0);
  if(!glow)glow=[haze('255,80,14'),haze('255,129,50',true),haze('255,197,130',true),haze('255,93,24',true)];
  b.dataset.scene=base;
  function morph(name){
    shape=name;b.dataset.scene=name;
  }
  function settleConfirmation(){
   clearTimeout(confirmationTimer);
   if(base==='joy'&&!studio)confirmationTimer=setTimeout(update,Math.max(0,joyUntil-time())+20);
  }
  choose=name=>{
   if(name==='transient'){nudge(.42,true);return update()}
   if(!rhythm[name])return;
   base=name;joyUntil=name==='joy'?time()+3000:0;
   if(studio){to=0;revealUntil=-1e5;at=-1e5}
   morph(name);settleConfirmation();update()
  };
  function resize(){
   side=b.offsetWidth||parseFloat(b.style.getPropertyValue('--ball-size'));r=side*.452;
   w=Math.round(Math.min(home?side*4.6:side*2.8,Math.max(90,innerWidth)));
   h=Math.round(side*(home?3.28:2.8));
   scale=home?Math.min(3,Math.max(devicePixelRatio||1,2)):3;
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   canvas.style.width=w+'px';canvas.style.height=h+'px';
   ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
   ctx.imageSmoothingEnabled=true;
  }
  const on=(t,k,fn,opt)=>{t.addEventListener(k,fn,opt);events.push(()=>t.removeEventListener(k,fn,opt))};
  // Indexed by particle, independent of visibility and draw order.
  const waves=new Float32Array(points.length),seeds=new Float32Array(points.length);
  const lights=points.map(()=>({x:0,y:0,r:0,a:0,tex:0}));
  const light=(tex,x,y,r,a)=>{
   if(a<.002||r<=0)return;
   ctx.globalAlpha=clamp(a*flowTune.light);ctx.drawImage(glow[tex],x-r,y-r,2*r,2*r)
  };
  function draw(now){
   const quiet=reduce.matches,dt=quiet?0:clamp((now-last)*.001,0,.068);
   last=now;
   const age=(now-at)*burstPace,keystroke=now-flash,held=hand&&now-hand.when>200,dragging=hand?.drag;
   const moving=dragging||(held&&!heroPage);
   // Typing and voice input keep the current silhouette. A confirmation
   // settles back after its brief response; only the internal preview loops.
   const next=base==='joy'&&!studio&&now>=joyUntil?'rest':base;
   if(next!==shape)morph(next);
   const goal=rhythm[shape];
   const follow=1-Math.exp(-dt*2.9);
   for(let j=0;j<tuning.length;j++)tuning[j]+=(goal[j]-tuning[j])*follow;
   const formFollow=quiet?1:1-Math.exp(-dt*4.5);
   for(let j=0;j<forms.length;j++)forms[j]+=((formNames[j]===shape?1:0)-forms[j])*formFollow;
   const [period,,speed,eddies,exposure,swing]=tuning;
   const impulse=quiet?0:1-ease(0,860,keystroke);
   phase+=dt*flowTune.breath*TAU/period*(1+.052*Math.sin(.49*flow));
   flow+=dt*flowTune.flow*eddies;
   // Soft asymmetry lets each exhale run a little longer. A harmonic
   // reinforces a happy response without changing the silhouette.
   const breath=quiet?0:Math.sin(phase+.13*Math.sin(phase-.75))+.07*Math.sin(phase*2+.4)
                     +swing*.5*Math.sin(2*phase-.7);
   if(moving||hand)spin=tilt=0;
   yaw+=((moving?0:flowTune.flow*speed*(1+breath*.16))+spin)*dt;pitch+=tilt*dt;
   const friction=Math.exp(-dt*3.2);
   spin*=friction;tilt*=friction;swipe*=Math.exp(-dt*3.8);
   const dragPower=quiet?0:clamp(swipe);
   lookX+=(aimX-lookX)*(1-Math.exp(-dt*5.8));lookY+=(aimY-lookY)*(1-Math.exp(-dt*5.8));
   pressed+=((hand&&!dragging?1:0)-pressed)*(1-Math.exp(-dt*12));
   const burst=!quiet&&age<1660&&!moving;
   const lift=burst?ease(0,565,age)*(1-ease(555,1520,age)):0;
   const bloom=burst?lift+peak*(1-ease(0,565,age)):0;
   spread=bloom;
   // The dimpled surface appears only after a tap or drag, never on its own.
   if(!home)solid=0;
   else if(quiet)solid=to===1&&now<revealUntil?1:0;
   else if(moving)solid+=(1-solid)*(1-Math.exp(-dt*5.2));
   else if(burst)solid=from*(1-ease(0,470,age))+to*ease(heroPage?760:925,1650,age);
   else{
    const target=to*(1-ease(revealUntil,revealUntil+1350,now));
    solid=target<solid?Math.max(target,solid-dt*1.44):target;
   }
   solid=clamp(solid);
   const kind=dragging?'drag':hand?'press':burst?'burst':solid>.06?'golf':keystroke<700?'typing':shape==='search'?'search':'idle';
   if(b.dataset.motion!==kind)b.dataset.motion=kind;
   const si=Math.sin(yaw+lookX*.22),co=Math.cos(yaw+lookX*.22),st=Math.sin(pitch+lookY*.19),ct=Math.cos(pitch+lookY*.19);
   const radius=r*(1+(-.049*pressed+.023*dragPower-.028*bloom)*(1-solid*.79));
   if(rippleLayer)rippleLayer(now,flow,breath,bloom,flowTune.light,quiet);
   ctx.clearRect(-w/2-1,-h/2-1,w+2,h+2);
   ctx.save();
   ctx.translate(home?lookX*1.4:0,home?-1.16*breath+lookY*1.15:0);
   ctx.rotate(-.27);
   const R=radius,vis=1-solid;
   const energy=exposure*(1+.085*breath+.095*impulse);
   ctx.globalCompositeOperation='lighter';
   const ambientForm=.38+.62*forms[0];
   light(0,0,0,R*(1.77+.18*breath+.59*bloom),(.118+.057*breath+.12*bloom)*energy*ambientForm);
   light(0,-.24*R,-.38*R,R*1.14,(.15+.08*bloom)*energy*ambientForm);
   ctx.globalCompositeOperation='source-over';
   if(solid>.001&&home){
    if(!texture)texture=surface();
    const sr=radius*1.018;
    ctx.globalAlpha=solid;ctx.drawImage(texture(si,co,st,ct),-sr,-sr,sr*2,sr*2)
   }
   let nl=0;
   if(vis>.0005||bloom>.001||dragPower>.02){
    const bend=(quiet?0:.028+.008*breath+.088*bloom+.053*dragPower)*vis;
    const ax=.80*Math.sin(.71*flow),ay=.76*Math.cos(.58*flow+.7),az=.68*Math.sin(.84*flow+1);
    const turn=flow*.76,baseSize=R*(points===hero?.0468:.069);
    for(let index=0;index<points.length;index++){
     const p=points[index];
     let x=co*p.x+si*p.z,k=co*p.z-si*p.x,y=ct*p.y-st*k,v=ct*k+st*p.y;
     const launch=ease(20+p.g*150,430+p.j*325,age);
     const ripple=waves[index]=burst?(launch+seeds[index]*(1-launch))*(1-ease(565+150*p.d,1240+p.g*415,age)):0;
     if(forms[0]>.999&&v<-.13-bend)continue;
     // Smooth, time-varying shears. Each shear displaces a coordinate
     // based on the other two, preserving volume before projection.
     const sx=x+bend*(Math.sin(y*3.4+v*1.35+ax+turn)-.27*Math.sin(turn+ax));
     const sy=y+bend*(Math.sin(v*3.13-sx*2.36+ay-turn*.83)-.24*Math.sin(ay-turn*.83));
     const sz=v+bend*Math.sin(sx*3.6+sy*2.85+az+turn*.87);
     const skin=1+(.021+.013*breath)*vis*Math.sin(sy*6.95-flow*1.09)*Math.cos(sx*4.95+flow*.89);
     // Preserve tangential drift, keep radial movement small at the limb.
     const inv=1/Math.sqrt(sx*sx+sy*sy+sz*sz);
     let front=sz*inv;
     const shell=(1+(inv-1)*(.92-.35*bloom))*(1+(skin-1)*.55);
     const smoke=clamp(ripple)+dragPower*Math.max(0,p.key-.44)*.75;
     let X=sx*shell,Y=sy*shell;
     let formAlpha=1;
     if(forms[0]<.999){
      const ox=X,oy=Y,oz=front;X=Y=front=formAlpha=0;
      for(let j=0;j<forms.length;j++){
       const weight=forms[j];if(weight<.0001)continue;
       const point=orbShape6(formNames[j],p,index,ox,oy,oz,quiet?1.38:flow,quiet?0:breath);
       X+=point[0]*weight;Y+=point[1]*weight;front+=point[2]*weight;formAlpha+=point[3]*weight;
      }
     }
     if(front<-.095)continue;
     if(smoke>.001){
      const offsetX=heroPage?hitX*.62:0,offsetY=heroPage?hitY*.62:0;
      const ax=sx-offsetX,ay=sy-offsetY;
      const span=smoke*(.16+1.76*p.d*p.d);
      const curl=smoke*(.36+.4*p.j+.23*Math.sin(2.6*y+flow));
      // A rotating vector with a soft centre avoids the atan2 pole on return.
      const ang=curl+.35*smoke*(p.g-.5),cs=Math.cos(ang),sn=Math.sin(ang);
      const invD=1/Math.sqrt(ax*ax+ay*ay+.023);
      const dx=span*((ax*cs-ay*sn)*invD+(heroPage?0:.12*hitX)),dy=span*((ax*sn+ay*cs)*invD+(heroPage?0:.12*hitY));
      // Keep the light above the greeting and within the preview window.
      const l=.964*dx+.267*dy,m=-.267*dx+.964*dy;
      const u=l*(studio?.93:heroPage?Math.min(1.08,innerWidth/R*.14):1),q=m*(studio?.40:m>0?.29:.60);
      X+=.964*u-.267*q;Y+=.267*u+.964*q;
     }
     const lightSide=clamp(.48+(forms[0]>.999?sz:front)*.48-y*.35-x*.19,.2,1);
     let strength=clamp(vis*lightSide*energy*ease(-.096,.045,front)*formAlpha);
     if(heroPage&&smoke>0)strength*=1-ease(.392*w,.488*w,Math.abs((.964*X+.267*Y)*R));
     const lum=clamp(.62-.31*y-.18*x+.155*sz+.12*Math.sin(4*sy+3*sx+turn));
     const dot=baseSize*(.51+.49*Math.max(0,front))*(1-.42*smoke);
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
   draw(now);
   schedule()
  }
  // Coalesce pointer/resize/state changes into one paint per display frame.
  // Reduced motion still responds immediately with a single static frame.
  function update(){if(live&&b.isConnected){if(reduce.matches)draw(time());else schedule()}}
  function resume(){last=time();update()}
  function nudge(amount,lightOnly=false){
   if(reduce.matches)return;
   if(time()-flash<85)return;
   flash=time();if(!lightOnly)spin=clamp(spin+.22*amount,-1,1);update()
  }
  function explode(x=0,y=0){
   const now=time();peak=spread;from=solid;to=heroPage?1:(solid>.55?0:1);
   if(heroPage||now-at<710&&solid<.55)to=1;
   at=now;revealUntil=now+(reduce.matches?2500:heroPage?5300:3950);
   if(peak>0)seeds.set(waves);
   else seeds.fill(0);
   const c=Math.cos(.27),s=Math.sin(.27);
   hitX=heroPage?x*c-y*s:x;hitY=heroPage?x*s+y*c:y;
   swipe=0;spin=.72;tilt=-.14;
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
    if(voice)holdTimer=setTimeout(()=>{
     if(!hand||hand.drag||modal)return;hand.voice=true;voice.begin();update()
    },450);
    try{b.setPointerCapture(e.pointerId)}catch{}
    update()
   });
   on(b,'pointermove',e=>{
    if(!hand){if(e.pointerType==='mouse'&&!reduce.matches){[aimX,aimY]=point(e);schedule()}return}
    if(e.pointerId!==hand.id)return;
    if(hand.voice){
     voice.aim(outsideOrb(e));return
    }
    if(!hand.drag&&Math.hypot(e.clientX-hand.ox,e.clientY-hand.oy)<(heroPage?10:4))return;
    clearTimeout(holdTimer);
    hand.drag=true;
    const dx=e.clientX-hand.x,dy=e.clientY-hand.y,dt=Math.max(12,time()-hand.at);
    yaw+=(dx*.964-dy*.267)/r;pitch-=(dy*.964+dx*.267)/r;
    hand.dx=clamp(dx/dt*21,-10,10);hand.dy=clamp(-dy/dt*21,-10,10);
    hand.at=time();hand.x=e.clientX;hand.y=e.clientY;
    swipe=clamp(swipe+.035*Math.hypot(dx,dy));to=1;at=-1e5;revealUntil=time()+2150;
    update()
   });
   function outsideOrb(e){
    const box=b.getBoundingClientRect();return Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2)>box.width*.54
   }
   const release=(e,cancel=false)=>{
    if(!hand||hand.id!==e.pointerId)return;
    clearTimeout(holdTimer);const old=hand,now=time(),drag=old.drag||(!heroPage&&now-old.when>200);
    hand=null;skipClick=now;aimX=aimY=0;
    try{b.releasePointerCapture(e.pointerId)}catch{}
    if(old.voice){voice.end(cancel||outsideOrb(e));update();return}
    if(cancel){swipe=0;update();return}
    if(!drag)return explode(...point(e));
    const dx=e.clientX-old.ox,dy=e.clientY-old.oy;
    if(heroPage&&Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.3)nextIdea(dx<0?1:-1);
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
    if(heroPage&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();return nextIdea(e.key==='ArrowRight'?1:-1)}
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
   on(text,'focus',()=>nudge(.62,true));
   on(text,'input',()=>nudge(.42,true));
  }
  const pause=()=>{cancelAnimationFrame(frame);frame=0};
  on(document,'visibilitychange',()=>{if(document.hidden){clearTimeout(holdTimer);hand=null;pause()}else resume()});
  on(window,'pageshow',resume);
  on(window,'pagehide',pause);
  if(reduce.addEventListener)on(reduce,'change',()=>{pause();at=-1e5;revealUntil=-1e5;update()});
  resize();settleConfirmation();update();
  if(window.ResizeObserver){ro=new ResizeObserver(()=>{resize();update()});ro.observe(b)}
  on(window,'resize',()=>{resize();update()});
  if(window.IntersectionObserver){
   io=new IntersectionObserver(rows=>{visible=!!rows[0]?.isIntersecting;if(visible)resume();else pause()});
   io.observe(b)
  }
  wake=schedule;respond=nudge;
  stop=()=>{if(!overlay)carry={when:time(),yaw,pitch,phase,flow,base,joyUntil,tuning:tuning.slice(),forms:forms.slice()};live=false;clearTimeout(holdTimer);clearTimeout(confirmationTimer);voice?.cleanup();pause();clearTimeout(linger);io?.disconnect();ro?.disconnect();events.forEach(off=>off())};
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
