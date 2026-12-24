Object.defineProperties(document,{hidden:{get(){return false}},visibilityState:{get(){return 'visible'}}});
window.requestAnimationFrame=cb=>setTimeout(()=>cb(performance.now()),17);window.cancelAnimationFrame=clearTimeout;
window.inspectPage=tag=>{
command('doReset');
if(tag==='tuning')return showTuning();if(tag==='draft'){const inp=$('#say');inp.value='周三晚上七点半，我和朋友在南山打两小时模拟器';return inp.dispatchEvent(new Event('input',{bubbles:true}))}if(tag==='gameslist'){command('jump:rec');command('jump:ready');return command('games')} if(tag.startsWith('tone')){showOrbDemo();scene5(+tag.slice(4));return}
if(tag.startsWith('impact')){GolfMotion.tap();return}
if(tag==='hub')return command('showcase');
if(tag.startsWith('games'))return command('games');
if(tag.startsWith('passport'))return command('passport');
if(tag.startsWith('home'))return;
command('jump:'+tag)
};
