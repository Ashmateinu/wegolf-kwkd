// The list uses the time requested in the conversation, never an inferred tee time.
function games6(){
 const top='<div class="titleline"><h1>我的球局</h1>'+btn(ic('Plus',17)+'约一局','home','tool')+'</div><p class="fine">本次演示记录 · 只保存在当前浏览器标签页</p>';
 if(!S.sessions.length)return top+'<div class="rounds6"></div>';
 return top+'<div class="rounds6">'+S.sessions.map(x=>{
   const fill=x.f||x.step==='fill', p=x.p, time=fill?'08:30':p.time;
   const day=fill?'周六':p.day?(p.again?'下':'')+p.day:'日期待定';
   const place=fill?'深圳三缺一':[p.area,kinds[p.kind]].filter(Boolean).join(' · ')||'深圳约球';
   const bill=x.paid?' · 组局费'+(x.refunded?'已退':x.step==='refund'?'退款中':x.step==='forfeit'?'未退':'已付'):'';
   const next=fill?'查看补位':({ask:'接着聊',review:'核对条件',empty:'调整条件',rec:'查看推荐',order:'核对费用',pay:'查看付款',approval:'核对名单',ready:'查看集合',arrival:'查看到场',refund:'查看退款',found:'查看新局'})[x.step]||'查看详情';
   return btn('<div class="when6"><small>'+esc(day)+'</small><div class="gameNumber'+(time?'':' pending6')+'">'+esc(time||p.period||'待定')+'</div></div>'+
    '<div class="gameTxt"><small>'+esc(stateName(x))+'</small><b>'+esc(place)+'</b><small>委托 '+String(x.id).padStart(3,'0')+bill+'</small></div>'+
    '<span class="next6">'+next+ic('ArrowUpRight',16)+'</span>','open:'+x.id,'game');
 }).join('')+'</div>'
}

// Fine engraved strokes share a moving highlight, leaving the text stationary.
function engraving6(){
 return `<svg class="etch6" viewBox="0 0 260 260" fill="none" aria-hidden="true">
 <defs><linearGradient id="copper6" x1="0" y1="0" x2="1" y2=".4">
 <stop stop-color="#883212"/><stop offset=".35" stop-color="#EB521A"/>
 <stop offset=".51" stop-color="#ffd5ae"/><stop offset=".63" stop-color="#fe6729"/>
 <stop offset="1" stop-color="#631e0b"/></linearGradient></defs>
 <g stroke="url(#copper6)" stroke-width=".78">`+
 Array.from({length:60},(_,i)=>'<ellipse cx="130" cy="130" rx="122" ry="'+(62+13*Math.cos(i*Math.PI/10)).toFixed(2)+'" transform="rotate('+i*3+' 130 130)"/>').join('')+
 '</g></svg>'
}

// The whole Magic18 passport is reused in an isolated, same-origin book surface.
function passport6(){
 return '<iframe id="passportFrame" class="passportFrame" src="passport/index.html?embedded=1" title="高尔夫护照 · 五章书册" loading="eager"></iframe>'
}
