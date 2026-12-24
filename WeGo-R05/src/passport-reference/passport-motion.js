'use strict';
// Keep the original leather and book. Move around the same spine, including
// the layout change when the chapter navigation appears or disappears.
coverTurn=function(closing,automatic=false){
 if(turning)return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){show(closing?'closed-book':'book');return}
 const before=app.querySelector('.book-shell')?.getBoundingClientRect();
 if(!closing&&state.stage!=='book')show('book');
 const shell=app.querySelector('.book-shell');if(!shell)return;
 const base=shell.getBoundingClientRect();let destination=base;
 if(closing){
  const measure=app.cloneNode(false);measure.removeAttribute('id');measure.setAttribute('aria-hidden','true');measure.inert=true;
  Object.assign(measure.style,{position:'fixed',left:app.getBoundingClientRect().left+'px',top:app.getBoundingClientRect().top+'px',width:app.getBoundingClientRect().width+'px',visibility:'hidden',pointerEvents:'none'});
  measure.innerHTML=header()+closedBook();document.body.append(measure);
  destination=measure.querySelector('.book-shell').getBoundingClientRect();measure.remove();
 }
 const start=before||base;
 turning=true;
 const turn=document.createElement('div');turn.className='book-turn-driver match-book-turn';turn.setAttribute('aria-hidden','true');turn.inert=true;
 turn.innerHTML='<div class="turn-front">'+coverImage()+coverMark()+'<div class="turn-glint"></div></div><div class="turn-back"></div>';
 const shade=document.createElement('div');shade.className='match-spine-shade';shade.setAttribute('aria-hidden','true');
 shell.classList.add('driver-active');shell.append(shade,turn);
 const front=turn.querySelector('.turn-front'),back=turn.querySelector('.turn-back'),img=front.querySelector('img'),glint=turn.querySelector('.turn-glint');
 const chrome=[app.querySelector('.tabs'),app.querySelector('.foot .nav-icons')].filter(Boolean);
 const reduced=x=>Math.max(0,Math.min(1,x));
 const ease=x=>{x=reduced(x);return x*x*x*(x*(x*6-15)+10)};
 const duration=closing?1040:1320,hold=automatic?320:0;let elapsed=0,last=null,frame=0,started=false,finished=false;
 function draw(progress){
  const travel=ease(progress),opening=closing?1-travel:travel,angle=Math.PI*opening,c=Math.cos(angle),bend=Math.sin(angle);
  const layout=closing?travel:1-travel;
  const box=closing?destination:start;
  shell.style.transformOrigin='left top';
  shell.style.transform='translate('+((box.left-base.left)*layout)+'px,'+((box.top-base.top)*layout)+'px) scale('+(1+(box.width/base.width-1)*layout)+','+(1+(box.height/base.height-1)*layout)+')';
  front.style.visibility=c>=0?'visible':'hidden';back.style.visibility=c<0?'visible':'hidden';
  const face=el=>el.style.transform='matrix('+(el===front?Math.max(.004,c):Math.min(-.004,c))+','+(-.035*bend)+',0,'+(1+.018*bend)+',0,'+(-base.height*.009*bend)+')';
  face(front);face(back);
  back.style.opacity=String(1-ease((opening-.69)/.31));
  front.style.filter='brightness('+(1-.18*bend)+')';
  shade.style.opacity=String(.27*bend);shade.style.width=(14+38*bend)+'%';
  glint.style.opacity=String(.22*bend);glint.style.transform='translateX('+(-70+130*opening)+'%)';
  const reveal=ease((opening-.13)/.72);
  chrome.forEach(el=>{el.style.opacity=String(reveal);el.style.transform='translateY('+(4*(1-reveal))+'px)'});
 }
 function finish(){
  if(finished)return;finished=true;cancelAnimationFrame(frame);window.removeEventListener('resize',finish);
  const connected=shell.isConnected;turn.remove();shade.remove();shell.classList.remove('driver-active');shell.style.removeProperty('transform');shell.style.removeProperty('transform-origin');
  chrome.forEach(el=>{el.style.removeProperty('opacity');el.style.removeProperty('transform')});turning=false;
  if(closing&&connected&&state.stage==='book')show('closed-book');
 }
 function tick(now){
  if(!turn.isConnected){finish();return}
  if(last!==null&&!document.hidden)elapsed+=Math.min(50,now-last);last=now;
  const progress=reduced((elapsed-hold)/duration);draw(progress);
  if(progress===1){finish();return}frame=requestAnimationFrame(tick);
 }
 function begin(){if(started||finished)return;started=true;requestAnimationFrame(()=>{if(turn.isConnected)frame=requestAnimationFrame(tick);else finish()})}
 draw(0);window.addEventListener('resize',finish,{once:true});
 if(img.decode)img.decode().then(begin).catch(begin);else if(img.complete)begin();else{img.addEventListener('load',begin,{once:true});img.addEventListener('error',finish,{once:true})}
};

// Turn the actual printed leaf, in the same direct-child layout as at rest.
// A nested clone loses the book's typography, container queries and scroll.
setPage=function(i){
 const n=Math.max(0,Math.min(4,i));
 if(turning||(n===state.page&&state.stage==='book'))return;
 const prior=app.querySelector('#leaf'),direction=n>=state.page?1:-1;
 let layout;
 if(prior){
  const rect=prior.getBoundingClientRect(),shell=prior.parentElement;
  const box=shell.getBoundingClientRect(),style=getComputedStyle(shell);
  layout={width:rect.width,height:rect.height,left:rect.left-box.left-parseFloat(style.borderLeftWidth),top:rect.top-box.top-parseFloat(style.borderTopWidth),scrollTop:prior.scrollTop,scrollLeft:prior.scrollLeft};
 }
 state.page=n;state.stage='book';play('page');render(false);
 if(prior)flipLeaf(prior,direction,layout);
 window.scrollTo(0,0);
};
flipLeaf=function(prior,direction,layout){
 const shell=app.querySelector('.book-shell');
 if(!shell||!layout||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 turning=true;
 const way=direction<0?'backward':'forward';
 prior.removeAttribute('id');prior.removeAttribute('role');
 prior.classList.remove('turn');prior.classList.add('physical-leaf','turn-page-front',way);
 prior.setAttribute('aria-hidden','true');prior.inert=true;
 const back=document.createElement('div');back.className='turn-page-back '+way;
 back.setAttribute('aria-hidden','true');back.inert=true;
 for(const face of [prior,back]){
  face.style.setProperty('--turn-width',layout.width+'px');
  face.style.setProperty('--turn-height',layout.height+'px');
  face.style.setProperty('--turn-left',layout.left+'px');
  face.style.setProperty('--turn-top',layout.top+'px');
 }
 shell.append(prior,back);
 prior.scrollTop=layout.scrollTop;prior.scrollLeft=layout.scrollLeft;
 let finished=false,timer;
 function finish(){
  if(finished)return;finished=true;clearTimeout(timer);
  window.removeEventListener('resize',finish);
  prior.remove();back.remove();turning=false;
 }
 prior.addEventListener('animationend',e=>{if(e.target===prior)finish()});
 prior.addEventListener('animationcancel',e=>{if(e.target===prior)finish()});
 window.addEventListener('resize',finish,{once:true});
 timer=setTimeout(finish,1700);
};

// A page edge is a tap target, not a transparent overlay over the paper.
// Existing controls keep receiving their own clicks, while the footer buttons
// remain the keyboard and screen-reader route through the same setPage().
const matchClickTurnRender=render;
function decoratePageEdges(){
 const shell=app.querySelector('.book-shell:not(.closed-shell)');
 if(state.stage!=='book'||!shell||!shell.querySelector('#leaf'))return;
 shell.classList.toggle('can-turn-back',state.page>0);
 shell.classList.toggle('can-turn-next',state.page<4);
 if(!shell.querySelector('.page-edge-cue')){
  for(const side of ['back','next']){
   const cue=document.createElement('span');
   cue.className='page-edge-cue edge-'+side;cue.setAttribute('aria-hidden','true');
   cue.innerHTML='<svg viewBox="0 0 16 24" fill="none"><path d="'+(side==='back'?'M10 6 4 12l6 6':'m6 6 6 6-6 6')+'"/></svg>';
   shell.append(cue);
  }
 }
}
render=function(turn=false){matchClickTurnRender(turn);decoratePageEdges()};
decoratePageEdges();
(() => {
 let gesture=null,lastGesture=null;
 const isControl=target=>!!target.closest('button,a,input,textarea,select,option,summary,details,label,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="link"],[role="slider"]');
 const paperOf=target=>target instanceof Element?target.closest('#leaf'):null;
 const moved=e=>gesture&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8;
 document.addEventListener('pointerdown',e=>{
  const leaf=paperOf(e.target);lastGesture=null;gesture=null;
  if(!leaf||e.button!==0)return;
  gesture={leaf,id:e.pointerId,x:e.clientX,y:e.clientY,scroll:leaf.scrollTop,at:performance.now(),moved:false};
 },true);
 document.addEventListener('pointermove',e=>{if(gesture&&gesture.id===e.pointerId&&moved(e))gesture.moved=true},true);
 document.addEventListener('scroll',e=>{if(gesture&&e.target===gesture.leaf)gesture.moved=true},true);
 const finish=(e,cancelled=false)=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  lastGesture={leaf:gesture.leaf,at:performance.now(),blocked:cancelled||gesture.moved||moved(e)||gesture.leaf.scrollTop!==gesture.scroll||performance.now()-gesture.at>700};
  gesture=null;
 };
 document.addEventListener('pointerup',e=>finish(e),true);
 document.addEventListener('pointercancel',e=>finish(e,true),true);
 document.addEventListener('click',e=>{
  const leaf=paperOf(e.target);
  if(!leaf||state.stage!=='book'||turning||dlg.open||isControl(e.target))return;
  if(lastGesture?.leaf===leaf&&performance.now()-lastGesture.at<600&&lastGesture.blocked)return;
  if(!document.getSelection()?.isCollapsed)return;
  const r=leaf.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  // Keep the tappable strip around the visible cue, away from the page's
  // title, sticky action and most reading text. No full-page click handler.
  if(Math.abs(y-r.height/2)>66)return;
  const direction=x>=0&&x<=44?-1:x>=r.width-44&&x<=r.width?1:0;
  if(!direction||(direction<0&&state.page===0)||(direction>0&&state.page===4))return;
  e.preventDefault();setPage(state.page+direction);
 });
})();
