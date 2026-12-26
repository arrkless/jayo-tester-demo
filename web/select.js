'use strict';
// Opponent screen, then arena screen, shown before a battle.
// JAYOSelect.open() resolves with the chosen fighter id, or null when it was closed without starting.
window.JAYOSelect=(()=>{
 const root=document.getElementById('opponentSelect'),cards=[...root.querySelectorAll('.sel-card')],start=document.getElementById('selStart'),back=document.getElementById('selBack'),title=document.getElementById('selTitle');
 const VIRAT='men-cricket-virat-kohli',calm=matchMedia('(prefers-reduced-motion: reduce)');
 // How each fighter stands: turn toward the camera, and the middle of their boots, which goes on the middle of the pedestal.
 // tests/pedestal-center.cjs checks these, and prints them for a new fighter with PRINT=1.
 const STAND={'men-soccer-virgil-van-dijk':{az:-.30,feet:[.034,0,.093]},[VIRAT]:{az:.12,feet:[.229,0,.001]},'men-soccer-gianluigi-donnarumma':{az:.30,feet:[-.034,0,.078]}};
 let picked=VIRAT,arena='sunstone',step='opponent',view=null,models={},resolve=null,raf=0,last=0,pickedAt=0,lift={};

 function standing(model,id,t){return view.pose(model,model.clips.Idle,t%(model.clips.Idle.duration||1));}

 function paint(now){
  if(!view)return;raf=requestAnimationFrame(paint);if(document.hidden||step!=='opponent'||now-last<(window.JAYOKeys?.on?14:31))return;last=now;
  const box=root.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2,2200/Math.max(box.width,box.height));
  const items=cards.map(card=>{
   const id=card.dataset.id,on=id===picked,fig=card.querySelector('.sel-fig'),r=fig.getBoundingClientRect(),goal=on?1:0;
   lift[id]=(lift[id]??goal)+(goal-(lift[id]??goal))*(calm.matches?1:.18);
   const {unit,ped}=size(r,lift[id]),model=models[id],t=calm.matches?0:now/1000;
   fig.style.setProperty('--u',unit+'px');fig.style.setProperty('--ped',unit*ped+'px');
   return {id,model,ped,on,x:r.left-box.left+r.width/2,y:r.bottom-box.top-unit*ped*DECK,unit,az:STAND[id].az+(calm.matches?0:Math.sin(now/2600)*.05*lift[id]),dim:.34*(1-lift[id]),
    clip:'Idle',clipTime:model?t%(model.clips.Idle.duration||1):0,center:model?STAND[id].feet:null,pose:m=>standing(m,id,t)};
  }).sort((p,q)=>lift[p.id]-lift[q.id]);
  view.draw(items,box.width,box.height,dpr,window.JAYOPedestal?.draw);
 }
 // Sizes in model units: a fighter is 3.16 tall. On a phone the pedestal is narrower so the fighters can be bigger.
 const DECK=.215;
 function size(r,up){
  const phone=innerWidth<=760,ped=phone?1.75:2.75,grow=phone?0:.07;
  return {ped,unit:Math.min(r.width/(ped*1.04),r.height/((3.3+ped*.26)*(1+grow)))*(1+grow*up)};
 }

 function pick(id,focus){
  picked=id;pickedAt=performance.now();
  for(const c of cards){const on=c.dataset.id===id;c.setAttribute('aria-checked',on);c.tabIndex=on?0:-1;if(on)root.style.setProperty('--cols',cards.map(x=>x===c?'1.75fr':'1fr').join(' '));if(on&&focus)c.focus({preventScroll:true});}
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
   const mine=view;
   // All together, so nobody waits for the others. A picture is used only if a model can't load after several tries.
   cards.forEach(async card=>{const id=card.dataset.id;
    try{const m=await mine.load(id);if(view!==mine)return;models[id]=m;card.classList.add('is-3d');}catch(e){if(view===mine)card.classList.add('no-3d');console.warn('Opponent model unavailable, using picture',e);}
   });
   window.JAYOPedestal?.load(mine.gl).catch(e=>console.warn('Pedestal unavailable',e));
 }

 function open(first=false){
  if(resolve)return Promise.resolve(null);
  cancelable=!first;root.hidden=false;document.documentElement.classList.add('sel-open');document.getElementById('battle-root').inert=true;
  if(!first){picked=rivals[0];arena=map.id;}
  pick(picked);show('opponent');lift={};
  if(!view)ready();
  if(view){
   raf=requestAnimationFrame(paint);
   window.JAYOArena3D?.prepare(arena);
  }
  return new Promise(r=>{resolve=r;});
 }
 return {open,ready,get state(){return {open:!!resolve,step,picked,arena,loaded:Object.keys(models)};},_view:()=>view};
})();
