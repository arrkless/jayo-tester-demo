'use strict';
// Opponent screen, then arena screen, shown before a battle.
// JAYOSelect.open() resolves with the chosen fighter id, or null when it was closed without starting.
window.JAYOSelect=(()=>{
 const root=document.getElementById('opponentSelect'),cards=[...root.querySelectorAll('.sel-card')],start=document.getElementById('selStart'),back=document.getElementById('selBack'),title=document.getElementById('selTitle');
 const VIRAT='men-cricket-virat-kohli',calm=matchMedia('(prefers-reduced-motion: reduce)');
 // How each fighter stands: turn toward the camera, and the middle of their boots, which goes on the middle of the pedestal.
 // tests/pedestal-center.cjs checks these, and prints them for a new fighter with PRINT=1.
 // reach: how far their intro goes left, right and up, so the view can pull back enough to show all of it (tests/intros.cjs).
 const STAND={
  'women-tennis-coco-gauff':{az:-.34,feet:[.033,0,.096],reach:[.8,1.35,3.18]},
  'men-tennis-carlos-alcaraz':{az:-.34,feet:[.037,0,.098],reach:[.9,.8,3.18]},
  'men-basketball-lebron-james':{az:-.12,feet:[.016,0,.071],reach:[1.05,1.1,4.2]},
  'men-soccer-virgil-van-dijk':{az:-.30,feet:[.034,0,.093],reach:[.8,.7,3.13]},
  [VIRAT]:{az:.12,feet:[.229,0,.001],reach:[1.8,1.13,4.06]},
  'men-soccer-gianluigi-donnarumma':{az:.30,feet:[-.034,0,.078],reach:[1.68,1.75,3.2]},
  'men-soccer-cristiano-ronaldo':{az:.24,feet:[-.029,0,.086],reach:[1.1,1,3.72]},
  'men-gridiron-saquon-barkley':{az:-.30,feet:[.034,0,.093],reach:[.78,1.22,3.16]},
  'men-tennis-rafael-nadal':{az:.34,feet:[-.037,0,.098],reach:[.9,.9,3.4]},
  'women-basketball-aja-wilson':{az:-.16,feet:[.020,0,.074],reach:[.8,.9,3.25]}
 };
 let picked=VIRAT,arena='sunstone',step='opponent',view=null,models={},resolve=null,raf=0,last=0,pickedAt=0,lift={},pull={},loading=new Set();

 // Selecting a fighter plays their intro once on the pedestal, over the idle stance. w eases it in and out, so picking someone
 // else half way through settles the last one back to idle. It is only drawn: nothing ever waits for it.
 const EASE=140,intro={};
 function greet(id){if(!calm.matches)intro[id]={...intro[id],due:true};}
 function introNow(id,model,now){
  const s=intro[id],name=model&&window.JAYOSportMotion?.intro(model.athlete)?.name,clip=name&&model.clips[name];if(!s||!clip||calm.matches){if(s)s.w=0;return null;}
  const step=Math.min(100,now-(s.seen??now));s.seen=now;s.w??=0;
  if(s.due&&id!==picked)s.due=false;
  if(s.due&&s.w===0){s.due=false;s.from=now;}
  const time=(now-(s.from??-1e9))/1000,on=id===picked&&!s.due&&time<clip.duration-EASE/1000;
  s.w=Math.max(0,Math.min(1,s.w+(on?step:-step)/EASE));
  return s.w>0?{clip:name,time:Math.min(time,clip.duration),w:s.w*s.w*(3-2*s.w)}:null;
 }
 function standing(model,id,t,mix){const idle=view.pose(model,model.clips.Idle,t%(model.clips.Idle.duration||1));return mix?view.blendPose(idle,view.pose(model,model.clips[mix.clip],mix.time),mix.w):idle;}

 function paint(now){
  if(!view)return;raf=requestAnimationFrame(paint);if(document.hidden||step!=='opponent'||now-last<(window.JAYOKeys?.on?14:31))return;last=now;
  const box=root.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2,2200/Math.max(box.width,box.height));
  const top=title.getBoundingClientRect().bottom-box.top+6;
  const items=cards.map(card=>{
   const id=card.dataset.id,on=id===picked,fig=card.querySelector('.sel-fig'),r=fig.getBoundingClientRect(),goal=on?1:0;
   lift[id]=(lift[id]??goal)+(goal-(lift[id]??goal))*(calm.matches?1:.18);
   if(r.right<box.left-r.width||r.left>box.right+r.width)return null;
   let {unit,ped}=size(r,lift[id]);const model=models[id],t=calm.matches?0:now/1000,mix=introNow(id,model,now);let cx=r.left-box.left+r.width/2;
   pull[id]=(pull[id]??0)+((mix?1:0)-(pull[id]??0))*.2;
   if(pull[id]>.002){const [lhs,rhs,up]=STAND[id].reach,edge=box.width-4;
    // Near the edge of a phone the fighter and pedestal also slide inward a little, so they need not shrink as much.
    const fit=Math.min(unit,(cx+SLIDE-4)/lhs,(edge+SLIDE-cx)/rhs,(r.bottom-box.top-top)/(up+ped*DECK)),to=Math.max(4+fit*lhs,Math.min(edge-fit*rhs,cx));
    unit+=(fit-unit)*pull[id];cx+=(to-cx)*pull[id];}
   fig.style.setProperty('--dx',cx-(r.left-box.left+r.width/2)+'px');
   fig.style.setProperty('--u',unit+'px');fig.style.setProperty('--ped',unit*ped+'px');
   return {id,model,ped,on,x:cx,y:r.bottom-box.top-unit*ped*DECK,unit,az:STAND[id].az+(calm.matches?0:Math.sin(now/2600)*.05*lift[id]),dim:.34*(1-lift[id]),
    clip:'Idle',clipTime:model?t%(model.clips.Idle.duration||1):0,center:model?STAND[id].feet:null,mix,pose:m=>standing(m,id,t,mix)};
  }).filter(Boolean).sort((p,q)=>lift[p.id]-lift[q.id]);
  view.draw(items,box.width,box.height,dpr,window.JAYOPedestal?.draw);
 }
 // Sizes in model units: a fighter is 3.16 tall. On a phone the pedestal is narrower so the fighters can be bigger.
 const DECK=.215,SLIDE=26;
 function size(r,up){
  const phone=innerWidth<=760,ped=phone?1.75:2.75,grow=phone?0:.07;
  return {ped,unit:Math.min(r.width/(ped*1.04),r.height/((3.3+ped*.26)*(1+grow)))*(1+grow*up)};
 }

 // More than three opponents: the row scrolls, with the picked one in the middle on a phone and five in view on a laptop.
 // SIDE and MAIN are the widths of a card and the picked card on a phone, as a share of the row.
 const row=root.querySelector('.sel-row'),many=cards.length>3,SIDE=.27,MAIN=.46,narrow=()=>innerWidth<=760;
 const columns=on=>many?[SIDE,...cards.map(x=>x===on?MAIN:SIDE),SIDE].map(v=>v*100+'%').join(' '):cards.map(x=>x===on?'1.75fr':'1fr').join(' ');
 function center(smooth){
  if(!many)return;const i=cards.findIndex(c=>c.dataset.id===picked),w=row.clientWidth,to=narrow()?SIDE*w*i:row.scrollWidth/cards.length*(i+.5)-w/2;
  row.scrollTo({left:Math.max(0,to),behavior:smooth&&!calm.matches?'smooth':'instant'});
 }
 // A swipe on a phone picks whoever it stops on.
 function settle(){if(resolve&&step==='opponent'&&narrow()){const c=cards[Math.max(0,Math.min(cards.length-1,Math.round(row.scrollLeft/(SIDE*row.clientWidth))))];if(c.dataset.id!==picked)pick(c.dataset.id);else center(true);}}
 if(many){
  row.classList.add('many');row.style.setProperty('--n',cards.length);let timer=0;
  row.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(settle,140);},{passive:true});
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>center(false)).observe(row);
  for(const [d,name] of [[-1,'Previous opponent'],[1,'Next opponent']]){
   const b=document.createElement('button');b.type='button';b.className='sel-arrow '+(d<0?'prev':'next');b.setAttribute('aria-label',name);b.innerHTML='<svg viewBox="0 0 20 32" aria-hidden="true"><path d="'+(d<0?'M17 3 4 16l13 13':'M3 3l13 13L3 29')+'" fill="none" stroke="currentColor" stroke-width="5"/></svg>';
   b.onclick=()=>{const i=cards.findIndex(c=>c.dataset.id===picked);pick(cards[(i+d+cards.length)%cards.length].dataset.id);};row.parentElement.append(b);
  }
 }

 function pick(id,focus){
  const again=id===picked&&intro[id]?.w>0;picked=id;pickedAt=performance.now();if(!again)greet(id);
  for(const c of cards){const on=c.dataset.id===id;c.setAttribute('aria-checked',on);c.tabIndex=on?0:-1;if(on)root.style.setProperty('--cols',columns(c));if(on&&focus)c.focus({preventScroll:true});}
  center(true);loadNear();
 }
 cards.forEach((c,i)=>{
  c.onclick=()=>pick(c.dataset.id);
  c.onkeydown=e=>{const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!d)return;e.preventDefault();pick(cards[(i+d+cards.length)%cards.length].dataset.id,true);};
 });

 // ---- Arena step ----
 const grid=root.querySelector('.arena-row'),stagePic=root.querySelector('.arena-big'),arenaName=root.querySelector('.arena-name');
 function drawArenas(){
  if(grid.childElementCount)return;
  for(const a of ARENAS){
   const b=document.createElement('button');b.type='button';b.className='arena-card';b.dataset.id=a.id;b.setAttribute('role','radio');
   const i=new Image();i.src='assets/arenas/'+a.id+'.webp?v=5';i.alt='';b.append(i);
   const n=document.createElement('b');n.textContent=a.name;b.append(n);b.onclick=()=>pickArena(a.id);
   b.onkeydown=e=>{const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!d)return;e.preventDefault();const all=[...grid.children],n=all[(all.indexOf(b)+d+all.length)%all.length];pickArena(n.dataset.id);n.focus({preventScroll:true});};
   grid.append(b);
  }
 }
 function pickArena(id){
  arena=id;for(const b of grid.children){const on=b.dataset.id===id;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;}
  const a=ARENAS.find(x=>x.id===id);arenaName.textContent=a.name;window.JAYOArena3D?.preview(stagePic,id,{shape:941/1672,focus:.08});
 }
 function show(next){
  step=next;root.dataset.step=next;const arenas=next==='arena';
  title.textContent=arenas?'Choose your arena':'Choose your opponent';start.firstElementChild.textContent=arenas?'Confirm arena':'Choose arena';
  back.hidden=!arenas&&!cancelable;back.setAttribute('aria-label',arenas?'Back to opponents':'Back to battle');root.scrollTop=0;
  if(arenas){drawArenas();pickArena(arena);}else window.JAYOArena3D?.stopPreview();
 }
 let cancelable=false;
 function done(id){
  cancelAnimationFrame(raf);window.JAYOPedestal?.reset?.();view?.free();view=null;models={};root.hidden=true;document.documentElement.classList.remove('sel-open');document.getElementById('battle-root').inert=false;
  const r=resolve;resolve=null;r?.(id);
 }
 start.onclick=()=>{
  if(step==='opponent'){show('arena');window.JAYORigs.set('p','men-soccer-erling-haaland');window.JAYORigs.set('e',picked);grid.querySelector('[aria-checked="true"]')?.focus({preventScroll:true});return;}
  window.JAYOArena3D?.stopPreview();setMap(ARENAS.find(a=>a.id===arena));window.JAYORigs.keepOnly([picked,'men-soccer-erling-haaland']);done(picked);
 };
 back.onclick=()=>step==='arena'?show('opponent'):(setMap(map),done(null));

 // Build the 3D line-up. Called early, while the box is being opened, so the fighters are standing there on arrival.
 function ready(){
  if(view)return;
  cards.forEach(c=>{c.classList.remove('is-3d','no-3d');});
  view=window.JAYORigs.lineup(root.querySelector('.sel-stage'));
  if(!view){cards.forEach(c=>c.classList.add('no-3d'));return;}
   loading=new Set();loadNear();
   window.JAYOPedestal?.load(view.gl).catch(e=>console.warn('Pedestal unavailable',e));
 }
 // Everyone in view and one more each side, all together, so nobody waits for the others and a long row doesn't download at once.
 // A picture is used only if a model can't load after several tries.
 function loadNear(){
  if(!view)return;const mine=view,at=cards.findIndex(c=>c.dataset.id===picked),far=narrow()?2:3;
  cards.forEach(async(card,i)=>{const id=card.dataset.id;if(loading.has(id)||many&&Math.abs(i-at)>far)return;loading.add(id);
   try{const m=await mine.load(id);if(view!==mine)return;models[id]=m;card.classList.add('is-3d');}catch(e){if(view===mine)card.classList.add('no-3d');console.warn('Opponent model unavailable, using picture',e);}
  });
 }

 function open(first=false){
  if(resolve)return Promise.resolve(null);
  cancelable=!first;root.hidden=false;document.documentElement.classList.add('sel-open');document.getElementById('battle-root').inert=true;
  if(!first){picked=rivals[0];arena=map.id;}
  pick(picked);show('opponent');center(false);lift={};pull={};
  if(!view)ready();
  if(view){
   raf=requestAnimationFrame(paint);
   window.JAYOArena3D?.prepare(arena);
  }
  return new Promise(r=>{resolve=r;});
 }
 return {open,ready,get state(){return {open:!!resolve,step,picked,arena,loaded:Object.keys(models)};},_view:()=>view};
})();
