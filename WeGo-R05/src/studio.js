const flowTune={light:1,breath:1,flow:1};
const tuneRanges=[
 ['light','光晕',0.4,1.6],
 ['breath','光感节奏',0.5,1.5],
 ['flow','表面流速',0.25,1.75]
];
const tuneStorage='wg-orb-tuning';
try{
 const saved=JSON.parse(sessionStorage.getItem(tuneStorage));
 for(const [key,,min,max] of tuneRanges){
  const n=saved?.[key];
  if(Number.isFinite(n))flowTune[key]=Math.round(20*Math.max(min,Math.min(max,n)))/20;
 }
}catch{}

function showTuning(){
 const rows=tuneRanges.map(([key,title,min,max])=>
  '<div class="tuneRow"><label for="tune-'+key+'">'+title+'</label>'+
  '<input type="range" id="tune-'+key+'" min="'+min+'" max="'+max+'" step="0.05" value="'+flowTune[key]+'">'+
  '<span class="tuneValue" aria-hidden="true"><bdi class="brand-number" dir="ltr"></bdi>×</span></div>'
 ).join('');
 sheet('调光与节奏','<div class="scene5 tuneStudio" data-scene="rest">'+
  '<div class="orbStage">'+ball(118)+'</div>'+
  '<small>轻点散开，拖动旋转</small>'+rows+
  '<small>调整即时生效，仅在此标签页保留</small>'+
  actions(main('回首页看效果','home'),'<button class="soft" type="button" data-tune-reset>恢复默认</button>')+
  link('返回内部验证','showcase')+'</div>','tune');
 const studio=layer.querySelector('.tuneStudio');
 function refresh(){
  for(const [key,,min,max] of tuneRanges){
   const input=studio.querySelector('#tune-'+key);
   const n=flowTune[key];
   input.value=n;
   input.setAttribute('aria-valuetext',n+' 倍');
   input.style.setProperty('--fill',(n-min)/(max-min)*100+'%');
   input.nextElementSibling.firstElementChild.textContent=n.toFixed(2);
  }
 }
 function apply(){
  refresh();
  try{sessionStorage.setItem(tuneStorage,JSON.stringify(flowTune))}catch{}
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)GolfMotion.setScene('rest');
 }
 for(const [key] of tuneRanges){
  studio.querySelector('#tune-'+key).oninput=e=>{
   flowTune[key]=e.target.valueAsNumber;
   apply()
  };
 }
 studio.querySelector('[data-tune-reset]').onclick=()=>{
  for(const [key] of tuneRanges)flowTune[key]=1;
  apply()
 };
 refresh()
}
