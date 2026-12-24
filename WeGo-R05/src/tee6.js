// A single tee sheet for the ordinary matching flow. All existing actions,
// consent, payment and timeout handlers stay in their original modules.
function teeSheet6(){
 if(page!=='chat'||!s||s.answer||s.f)return;
 const step=s.step, rec=step==='rec', ready=step==='ready', review=step==='order'||step==='pay';
 if(!rec&&!ready&&!review&&!['peer','short','waiting'].includes(step))return;
 const root=document.querySelector('#now .reply');
 if(!root||root.hasAttribute('data-tee'))return;
 const proposal=root.querySelector('.proposal'), panelEl=root.querySelector(ready?'.heroPanel':'.panel');
 if(rec?!proposal:!panelEl)return;
 const go=ready&&canGo(s);
 if(ready&&!go)return;
 const strip=rec?btn('<span>候选名单</span>'+ic('ChevronRight',15),'group','t6strip','aria-label="查看同组球友候选名单"'):
   review?'<div class="t6strip"><span>尚未占位</span></div>':'';
 const head='<section class="t6head" aria-label="本场安排">'+
   '<div class="t6top"><span>'+esc(labelDay())+' · '+esc(kinds[s.p.kind])+'</span><span>模拟场次'+(rec?' · 未报名':'')+'</span></div>'+
   '<div class="t6when"><strong>'+esc(s.p.time)+'</strong>集合<span>'+esc(startTime())+' 开打</span></div>'+
   '<div class="t6where">'+esc(locationName())+'</div>'+
   (rec?'<div class="t6agenda">'+esc(agenda())+'</div>':'')+strip+'</section>';
 root.dataset.tee=step;
 if(rec){
   const lead=root.querySelector('.leadIn');
   if(lead&&!s.change&&!s.note&&!s.parent&&!s.blind)lead.remove();
   const proof=proposal.querySelector('[data-a="proof"]');
   const reason=proposal.querySelector('.evidence');
   const people=party();
   if(reason){
     reason.textContent=safety()+'。'+(people>1?'含你共 '+people+' 人同行，未占位。':'')+(s.p.adjacent&&splitBays()?'相邻偏好未满足。':'');
     if(proof)reason.append(proof);
   }
   proposal.querySelectorAll('.when,h2,.meet,.meet + p,.eLinks').forEach(e=>e.remove());
   proposal.className='t6info';
   proposal.insertAdjacentHTML('beforebegin',head);
 }else{
   if(review){
     panelEl.querySelector('h3')?.remove();
     if(step==='pay')panelEl.querySelector('.row')?.remove();
   }else if(ready){
     panelEl.querySelector('.visual')?.remove();
     root.querySelector('.readyCheck')?.remove();
   }else{
     // Four small status items preserve independent confirmation and payment
     // counts without repeating the old combined person-dot progress strip.
     panelEl.querySelector('h3')?.remove();
   }
   // On decision and waiting screens the status is the lead; the meeting
   // time is supporting context. The recommendation alone leads with time.
   const status=root.querySelector(':scope > h2');
   if(status){
     status.classList.add('t6statusTitle');
     const after=status.nextElementSibling?.tagName==='P'?status.nextElementSibling:status;
     after.insertAdjacentHTML('afterend',head);
   }else root.insertAdjacentHTML('afterbegin',head);
 }
}
