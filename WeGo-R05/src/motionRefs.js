function sourceList6(){
 const studies=[
 ['Sinua · Pattern Gallery','切换 Breathing 和 Glowing。留意光晕变亮时，呼吸能否保持舒缓。','https://sinua.dev/gallery/'],
 ['Alex Dubranov · AI Orb','对比倾听和回应时的粒子密度。调节项放在内部，球友只看到变化。','https://dubralex.com/projects/ai-orb'],
 ['Animorio · Particle Sphere','看触点附近怎样先让开、再回到球面。试着慢放，观察回弹的最后一段。','https://animorio.com/en/animations/particle-sphere-that-repels-from-the-pointer/'],
 ['David Li · Fluid Particles','看一整团粒子怎样顺着惯性流动。用这种连续感衔接轻拨和松手。','https://experiments.withgoogle.com/fluid-particles'],
 ['David Li · Volumetric Particle Flow','看前后层次怎样叠出体积。球心清晰，边缘的光逐渐消散。','https://experiments.withgoogle.com/volumetric-particle-flow'],
 ['Edan Kwan · Particle Love','留意运动模糊怎样表现速度。约球时把余光缩短，让用户能静下来读字。','https://experiments.withgoogle.com/particle-love'],
 ['Codrops · Dreamy Particles','看指针速度如何影响粒子。慢慢拖动与迅速轻拨，可以有不同的反馈。','https://tympanus.net/codrops/2024/12/19/crafting-a-dreamy-particle-effect-with-three-js-and-gpgpu/']
 ];
 return sheet('动效参考','<small>点作品名打开原作或项目介绍。部分互动演示需要桌面浏览器。</small><div class="studies6">'+studies.map(([name,note,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer"><b>'+name+ic('ArrowUpRight',15)+'</b><small>'+note+'</small></a>').join('')+'</div>'+link('返回内部验证','showcase'),'sources6')
}
