'use strict';
(() => {
 const $=id=>document.getElementById(id),stage=$('stage'),host=$('pFighter'),status=$('status'),toggle=$('toggle'),restart=$('restart'),direction=$('direction');
 const athletes={haaland:'men-soccer-erling-haaland',kohli:'men-cricket-virat-kohli'};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let athlete='haaland',ready=false,playing=false,start=0,pausedTime=0,loadSerial=0;
 const runMs=1480,turnMs=210,period=2*(runMs+turnMs);
 function sample(elapsed){
  const t=((elapsed%period)+period)%period;
  if(t<runMs)return {x:-1+2*t/runMs,dir:1,moving:true};
  if(t<runMs+turnMs)return {x:1,dir:1,moving:false};
  if(t<2*runMs+turnMs)return {x:1-2*(t-runMs-turnMs)/runMs,dir:-1,moving:true};
  return {x:-1,dir:-1,moving:false};
 }
 function offset(x){
  const range=Math.max(0,(stage.clientWidth-host.clientWidth)/2-6);
  host.style.setProperty('--run-x',x*range+'px');
 }
 function draw(now){
  requestAnimationFrame(draw);
  if(!ready||!playing)return;
  const q=sample(now-start);offset(q.x);
  if(q.moving){window.JAYORigs.move('p',q.x,0);direction.textContent=q.dir===1?'→':'←';}else{window.JAYORigs.clearMotion('p',q.x,0);direction.textContent='';}
 }
 function reset(){pausedTime=0;start=performance.now();offset(-1);window.JAYORigs.clearMotion('p',-1,0);}
 function setPlaying(next){
  if(!ready)return;
  if(next&&!playing){start=performance.now()-pausedTime;const q=sample(pausedTime);window.JAYORigs.clearMotion('p',q.x,0);}
  if(!next&&playing){pausedTime=performance.now()-start;const q=sample(pausedTime);window.JAYORigs.clearMotion('p',q.x,0);}
  playing=next;toggle.textContent=playing?'Pause':'Play';
 }
 async function load(name){
  const token=++loadSerial;athlete=name;ready=false;playing=false;toggle.disabled=restart.disabled=true;
  $('haaland').setAttribute('aria-pressed',String(name==='haaland'));$('kohli').setAttribute('aria-pressed',String(name==='kohli'));
  status.textContent='Loading 3D athlete…';host.querySelector('img').src='assets/fighters/'+athletes[name]+'.png';
  host.querySelector('img').alt=name==='haaland'?'Erling Haaland':'Virat Kohli';
  await window.JAYORigs.set('p',athletes[name]);if(token!==loadSerial)return;
  if(!window.JAYORigs.status('p').ready){status.textContent='3D animation unavailable on this device.';return;}
  window.JAYORigs.health('p',100,'body',0);ready=true;toggle.disabled=restart.disabled=false;status.textContent='';reset();
  setPlaying(!reduced.matches);
 }
 $('haaland').onclick=()=>{if(athlete!=='haaland')load('haaland');};
 $('kohli').onclick=()=>{if(athlete!=='kohli')load('kohli');};
 toggle.onclick=()=>setPlaying(!playing);
 restart.onclick=()=>{reset();setPlaying(true);};
 window.addEventListener('resize',()=>{if(ready)offset(sample(playing?performance.now()-start:pausedTime).x);});
 reduced.addEventListener?.('change',e=>{if(e.matches)setPlaying(false);});
 requestAnimationFrame(draw);load('haaland');
})();
