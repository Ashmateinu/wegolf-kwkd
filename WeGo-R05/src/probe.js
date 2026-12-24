window.inspectPage=tag=>{
try{command('doReset');
if(tag==='home')return;
if(tag==='review'){startPrompt('周三晚上七点半南山模拟器，我和朋友去，左手，不主动指点是必须的，少聊天只是偏好，预算常规');return}
if(tag==='short')return command('jump:short');
command('jump:change');
if(tag==='change'||tag==='tiny')return;
command('replace');if(tag==='replace')return;
command('acceptChange');if(tag==='approval'||tag==='small')return;
if(tag==='partial')command('agree4:1:ok');
}catch(e){document.body.innerHTML='<main>'+e.message+'</main>'}}
