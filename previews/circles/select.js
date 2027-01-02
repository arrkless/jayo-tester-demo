'use strict';
// Choose two different fighters, then choose one of the available arenas.
// JAYOSelect.open() resolves with {me,foe,arena}, or null when closed without starting.
window.JAYOSelect=(()=>{
 // Tabs in order, and the ROSTER sports each one holds. A tab with nobody in it says so and can't be picked.
 const SPORTS=[['Football',['soccer']],['Cricket',['cricket']],['Tennis',['tennis']],['NFL',['nfl','football']],['NBA',['basketball','nba']],['MLB',['baseball']],['Track',['track']],['Golf',['golf']]];
 // Default showcase edition, independent of competitive rating and owned collectible boosts.
 const PEDESTAL_SKIN=Object.freeze({"women-tennis-serena-williams":"legendary","men-basketball-yao-ming":"legendary","men-soccer-erling-haaland":"legendary","women-tennis-coco-gauff":"rare","men-tennis-carlos-alcaraz":"epic","men-basketball-lebron-james":"legendary","men-soccer-virgil-van-dijk":"epic","men-cricket-virat-kohli":"legendary","men-soccer-gianluigi-donnarumma":"rare","men-soccer-cristiano-ronaldo":"legendary","men-soccer-lionel-messi":"legendary","men-gridiron-saquon-barkley":"epic","men-gridiron-tom-brady":"legendary","men-gridiron-travis-kelce":"epic","men-tennis-rafael-nadal":"legendary","men-basketball-stephen-curry":"legendary","women-basketball-aja-wilson":"epic","men-basketball-shaquille-oneal":"legendary","men-baseball-shohei-ohtani":"legendary","men-track-usain-bolt":"legendary","men-golf-tiger-woods":"legendary","women-track-shacarri-richardson":"rare","men-cricket-jasprit-bumrah":"epic","men-baseball-aaron-judge":"epic","men-baseball-mookie-betts":"epic","men-gridiron-odell-beckham-jr":"rare"});
 const HAALAND='men-soccer-erling-haaland',athlete=id=>ROSTER.find(a=>a.id===id);
 // Left to right by sport, and within a sport in the order of index.html.
 function bySport(list){const k=c=>{const i=SPORTS.findIndex(s=>s[1].includes(athlete(c.dataset.id)?.sport));return i<0?SPORTS.length:i;};const all=list.map((c,i)=>[k(c),i,c]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);all.forEach(c=>c.parentElement.append(c));return all;}
 const root=document.getElementById('opponentSelect'),cards=bySport([...root.querySelectorAll('.sel-card')]),start=document.getElementById('selStart'),back=document.getElementById('selBack'),title=document.getElementById('selTitle');
const VIRAT='men-cricket-virat-kohli',calm=matchMedia('(prefers-reduced-motion: reduce)');
 // How each fighter stands: turn toward the camera, and the middle of their boots, which goes on the middle of the pedestal.
 // tests/pedestal-center.cjs checks these, and prints them for a new fighter with PRINT=1.
 // reach: how far their intro goes left, right and up, so the view can pull back enough to show all of it (tests/intros.cjs).
 const STAND={
"women-tennis-serena-williams":{"az":-0.28,"feet":[0.018,0,0.041],"reach":[.68,.80,3.07]},
"men-basketball-yao-ming":{"az":-0.28,"feet":[0.015,0,0.053],"reach":[1.09,.67,3.78]},
"men-cricket-jasprit-bumrah":{"az":-0.28,"feet":[0.027,0,0.054],"reach":[.81,.54,3.11]},"men-baseball-aaron-judge":{"az":-0.28,"feet":[-0.086,0,-0.075],"reach":[.57,.61,4.09]},"men-baseball-mookie-betts":{"az":-0.28,"feet":[-0.093,0,-0.037],"reach":[.58,.57,3.76]},"men-gridiron-odell-beckham-jr":{"az":-0.28,"feet":[-0.009,0,-0.132],"reach":[.88,1.02,3.02]},
  [HAALAND]:{az:-.30,feet:[0.0046,0,0.0357],reach:[1.02,1.02,3.27]},
  'women-tennis-coco-gauff':{az:-.34,feet:[0.1526,0,0.136],reach:[1.78,1.10,3.25]},
  'men-tennis-carlos-alcaraz':{az:-.34,feet:[0.1542,0,0.036],reach:[1.30,.87,3.18]},
  'men-basketball-lebron-james':{az:-.12,feet:[0.0445,0,0.0216],reach:[1.10,.90,3.45]},
  'men-soccer-virgil-van-dijk':{az:-.30,feet:[0.0199,0,0.0236],reach:[0.8,0.7,3.21]},
  [VIRAT]:{az:.12,feet:[0.092,0,0.0251],reach:[2.34,1.20,4.23]},
  'men-soccer-gianluigi-donnarumma':{az:.30,feet:[0.0023,0,-0.0183],reach:[1.60,1.60,3.2]},
  'men-soccer-cristiano-ronaldo':{az:.24,feet:[-0.0182,0,0.0129],reach:[0.96,1,3.72]},
  'men-soccer-lionel-messi':{az:-.30,feet:[0.0498,0,0.0784],reach:[1.21,1.14,3.12]},
  'men-gridiron-saquon-barkley':{az:-.30,feet:[0.0169,0,0.0323],reach:[0.78,1.3,3.29]},
  'men-gridiron-travis-kelce':{az:-.30,feet:[0.015,0,0.076],reach:[.9,1.17,3.22]},
  'men-gridiron-tom-brady':{az:-.30,feet:[0.0369,0,0.0314],reach:[0.82,0.92,3.25]},
  'men-tennis-rafael-nadal':{az:.34,feet:[-0.1068,0,0.0188],reach:[.90,1.25,3.4]},
  'men-basketball-stephen-curry':{az:-.16,feet:[0.0216,0,0.0099],reach:[.96,.93,3.24]},
  'women-basketball-aja-wilson':{az:-.16,feet:[0.0189,0,0.0525],reach:[0.8,0.78,3.25]},
  'men-basketball-shaquille-oneal':{az:-.16,feet:[0.0143,0,0.0175],reach:[1.1,1.1,3.28]},
  'men-baseball-shohei-ohtani':{az:.32,feet:[-0.0936,0,0.0202],reach:[1.55,.82,3.24]}

  ,'women-track-shacarri-richardson':{az:-.20,feet:[0.0211,0,0.0692],reach:[.71,.90,3.32]},
  'men-track-usain-bolt':{az:-.20,feet:[0.0145,0,0.0274],reach:[0.7,0.91,3.17]},
  'men-golf-tiger-woods':{az:-.22,feet:[0.007,0,0.011],reach:[2.28,.75,3.14]}
 };
 let arena=JAYO_ACTIVE_ARENA,step='opponent',view=null,models={},resolve=null,raf=0,last=0,pickedAt=0,lift={},pull={},loading=new Set();

 // Play the athlete's own winning move once when the selection settles. No gameplay wait.
 const EASE=190,intro={},lastWin={};let previewFrame={dpr:0,liveModels:0,clip:null,flash:0,ms:0,seq:0},lastCelebration=null;
 const winClip=model=>{
  const id=model.athlete.id,all=(window.JAYOSportMotion?.celebrationsFor(model.athlete,'win')||[]).filter(c=>model.clips[c.name]);
  const fresh=all.filter(c=>c.name!==lastWin[id]),pool=fresh.length?fresh:all;
  const name=pool.length?pool[Math.floor(Math.random()*pool.length)].name:'Victory';
  if(!model.clips[name])return null;
  lastWin[id]=name;return name;
 };
 function greet(id){if(greeted&&greeted!==id)delete intro[greeted];greeted=id;lastCelebration=null;if(!calm.matches)intro[id]={due:true,w:0};}
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 function introNow(id,model,now){
  const s=intro[id];if(!s||!model||calm.matches||id!==picked)return null;
  if(s.due&&(held||going!==null||lift[id]<.85||!cardOf(id).classList.contains('is-3d')))return null;
  if(!s.clip)s.clip=winClip(model);const name=s.clip,clip=model.clips[name];if(!clip)return null;
  const dt=Math.min(100,now-(s.seen??now));s.seen=now;
  if(s.due&&id!==picked){s.due=false;return null;}
  if(s.due){if(lift[id]<.85)return null;s.due=false;s.elapsed=0;}
  s.elapsed=(s.elapsed??0)+dt;const time=s.elapsed/1000,end=clip.duration+.20;
  const on=id===picked&&time<end-EASE/1000;
  s.w=Math.max(0,Math.min(1,s.w+(on?dt:-dt)/EASE));
  const flash=id===picked?smooth(time/.09)*(1-smooth((time-.24)/.85)):0;
  return s.w>0||flash>0?{clip:name,time:Math.min(time,clip.duration),w:smooth(s.w),flash}:null;
 }
 // Golf's source bind is a T-pose. Use a dedicated upright, grounded display pose.
 const TIGER_STAND=Object.freeze({"upper_arm.L":[-0.31340823925634476,0.6506334148811203,-0.41169369718338544,0.5558414654430207],"forearm.L":[0.13206897824309619,0.1476593056372386,-0.14563231370855145,0.969301678348102],"upper_arm.R":[-0.1927536448281693,-0.7940142209360219,0.08614764203725989,0.570057920853871],"forearm.R":[0.6501507906495628,-0.17726761981975087,0.2686591799997966,0.6882604052123189],"hand.R":[-0.36628234579806435,0.299120443968245,0.6090743508207894,0.6367045141422678]});
 function standing(model,id,t,mix){
  const golf=id==='men-golf-tiger-woods'&&model.j.extras?.jayoGolf;
  let idle=model.j.extras?.jayoFourRelease&&model.hasBat?view.pose(model,model.clips.Idle,t%(model.clips.Idle.duration||1)):golf||model.j.extras?.jayoRetarget?model.j.nodes.map(n=>({translation:[...(n.translation||[0,0,0])],rotation:[...(golf?(TIGER_STAND[n.name]||n.rotation||[0,0,0,1]):(n.rotation||[0,0,0,1]))],scale:[...(n.scale||[1,1,1])]})):view.pose(model,model.clips.Idle,t%(model.clips.Idle.duration||1));
  // Bumrah's selection is a collectible stand, not the empty-hands catching stance.
  if(!mix)return idle;
  let victory=view.pose(model,model.clips[mix.clip],mix.time);
  if(golf){
   // Transfer the existing victory motion relative to its start onto Tiger's
   // approved upright display pose; keep the club's local attachment unchanged.
   const zero=view.pose(model,model.clips[mix.clip],0),mul=(a,b)=>{const [x,y,z,w]=a,[X,Y,Z,W]=b;return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z];};
   victory=victory.map((p,i)=>{const b=idle[i],z=zero[i];if(model.j.nodes[i].name==='golf_club')return b;const q=z.rotation,r=mul(mul(p.rotation,[-q[0],-q[1],-q[2],q[3]]),b.rotation),n=Math.hypot(...r)||1;return {translation:b.translation.map((v,k)=>v+p.translation[k]-z.translation[k]),rotation:r.map(x=>x/n),scale:b.scale.map((v,k)=>v*p.scale[k]/(z.scale[k]||1))};});
  }
  return view.blendPose(idle,victory,mix.w);
 }

 function paint(now){
  raf=requestAnimationFrame(paint);if(document.hidden||step!=='opponent'||now-last<(window.JAYOKeys?.on?14:31))return;last=now;
  const box=root.getBoundingClientRect();if(!box.width||!box.height)return;
  const moving=held||going!==null,quality=narrow()?(moving?1:1.5):2,dpr=Math.min(devicePixelRatio||1,quality,2200/Math.max(box.width,box.height));
  const top=tabs.getBoundingClientRect().bottom-box.top+4;
  // Read visible geometry in a batch before changing styles. Avoid traversing all 24 on every frame.
  const rowBox=row.getBoundingClientRect(),mid=Math.round(row.scrollLeft/wide()),span=narrow()?3:4;
  const visible=shown.slice(Math.max(0,mid-span),mid+span+1).map(card=>{const fig=card.querySelector('.sel-fig');return {card,fig,r:fig.getBoundingClientRect()};});
  const items=visible.map(({card,fig,r})=>{
   const id=card.dataset.id,on=id===picked;lift[id]=Math.max(0,1-Math.abs(r.left+r.width/2-rowBox.left-rowBox.width/2)/r.width);
   if(r.right<box.left-r.width||r.left>box.right+r.width)return null;
   let {unit,ped}=size(r,lift[id]);const model=(!narrow()||on)&&!moving?models[id]:null,t=calm.matches?0:now/1000,mix=introNow(id,model,now);let cx=r.left-box.left+r.width/2+dragOffset;
   pull[id]=(pull[id]??0)+((mix?1:0)-(pull[id]??0))*.2;
   if(pull[id]>.002){const [lhs,rhs,up]=mix?.clip&&mix.clip!==window.JAYOSportMotion?.win(model?.athlete)?.name&&!['men-golf-tiger-woods','men-cricket-jasprit-bumrah','men-gridiron-odell-beckham-jr'].includes(id)?[2.05,2.05,4.65]:(WIN_REACH[id]||STAND[id].reach),edge=box.width-4;
    // Near the edge of a phone the fighter and pedestal also slide inward a little, so they need not shrink as much.
    const fit=Math.min(unit,(cx+SLIDE-4)/lhs,(edge+SLIDE-cx)/rhs,(r.bottom-box.top-top)/(up+ped*DECK)),to=Math.max(4+fit*lhs,Math.min(edge-fit*rhs,cx));
    unit+=(fit-unit)*pull[id];cx+=(to-cx)*pull[id];}
   fig.style.setProperty('--dx',cx-(r.left-box.left+r.width/2)+'px');
   fig.style.setProperty('--u',unit+'px');fig.style.setProperty('--ped',unit*ped+'px');
   fig.style.setProperty('--preview-size',unit*512/120+'px');fig.style.setProperty('--preview-bottom',unit*(ped*DECK+(1-lift[id])*.3-48/120)+'px');fig.style.setProperty('--preview-bright',1-.55*(1-lift[id]));fig.style.setProperty('--spot',mix?.flash||0);
   fig.style.setProperty('--pedestal-width',unit*ped*768/(200*3.4)+'px');
   fig.style.setProperty('--pedestal-bottom',unit*(ped*DECK+(1-lift[id])*.3-ped*(256-70)/(200*3.4))+'px');
   if(!model)card.classList.remove('is-3d');
   return {id,model,ped,on,x:cx,y:r.bottom-box.top-unit*(ped*DECK+(1-lift[id])*.3),unit,az:STAND[id].az+(calm.matches?0:Math.sin(now/2600)*.05*lift[id]),dim:.55*(1-lift[id]),flash:mix?.flash||0,
    clip:'Idle',clipTime:model?t%(model.clips.Idle.duration||1):0,center:model?STAND[id].feet:null,mix,pose:m=>standing(m,id,t,mix)};
  }).filter(Boolean).sort((p,q)=>lift[p.id]-lift[q.id]);
  if(view){const before=performance.now();view.draw(items,box.width,box.height,dpr);const selected=items.find(x=>x.on);previewFrame={dpr,liveModels:items.filter(x=>x.model).length,clip:selected?.mix?.clip||null,flash:selected?.flash||0,ms:performance.now()-before,seq:previewFrame.seq+1};if(selected?.mix?.clip&&selected.flash>.05&&previewFrame.liveModels===1&&!view.gl.isContextLost?.()&&!lastCelebration)lastCelebration={id:selected.id,...previewFrame};if(!view.gl.isContextLost?.())for(const item of items)if(item.model)cardOf(item.id).classList.add('is-3d');else cardOf(item.id).classList.remove('is-3d');}
 }
 // Sizes in model units: a fighter is 3.16 tall. The ones to the sides stand a little further back.
 const WIN_REACH={"women-tennis-serena-williams":[1.45,1.45,3.85],"men-basketball-yao-ming":[1.5,1.5,4.1],"men-cricket-jasprit-bumrah":[1.2,1.2,3.40],"men-gridiron-odell-beckham-jr":[1.25,1.25,3.40],"men-soccer-erling-haaland":[1.15,1.27,3.55],"men-soccer-virgil-van-dijk":[1.21,1.43,3.46],"men-soccer-gianluigi-donnarumma":[1.8,1.87,3.52],"men-cricket-virat-kohli":[2.52,1.25,4.74],"men-tennis-carlos-alcaraz":[1.53,0.96,4.62],"men-soccer-cristiano-ronaldo":[1.23,1.13,3.85],"women-tennis-coco-gauff":[1.04,1.48,3.3],"men-gridiron-saquon-barkley":[1.05,1.45,3.54],"men-tennis-rafael-nadal":[1.23,1.23,4.41],"men-basketball-lebron-james":[1.17,1.23,4.32],"women-basketball-aja-wilson":[1.04,1.02,3.8],"men-basketball-shaquille-oneal":[1.23,1.23,3.32],"men-baseball-shohei-ohtani":[0.92,0.92,3.67],"men-basketball-stephen-curry":[0.98,1.02,3.8],"men-soccer-lionel-messi":[1.33,1.39,3.75],"men-gridiron-tom-brady":[0.94,1.04,3.32],"women-track-shacarri-richardson":[1.15,1.27,3.52],"men-track-usain-bolt":[1.17,1.25,3.49],"men-golf-tiger-woods":[1.23,0.97,3.35]};
 const DECK=.215,SLIDE=26;
 function size(r,up){
  const phone=innerWidth<=760,ped=phone?2.1:2.6;
  return {ped,unit:Math.min(r.width/(ped*(phone?.86:1.04)),r.height/(3.3+ped*.26))*(.8+.2*up)};
 }

 // ---- The slider ----
 // One card per slot of the row, with the picked one in the middle. Size and light follow the slide itself.
 let shown=cards.slice();
 const row=root.querySelector('.sel-row'),narrow=()=>innerWidth<=760,index=()=>shown.findIndex(c=>c.dataset.id===picked);
 const near=r=>{const w=row.getBoundingClientRect();return Math.max(0,1-Math.abs(r.left+r.width/2-w.left-w.width/2)/r.width);};
 // Exact, not offsetWidth: that is rounded, and ten cards along the row would be a few pixels out.
 const wide=()=>shown[0]?.getBoundingClientRect().width||1,at=i=>Math.max(0,i)*wide();
 let going=null,timer=0,held=false,was=0,dragOffset=0; // going: where the row is being taken, null when a finger or wheel moves it. held: a finger is on it. was: card width when last centered.
 // Never center a hidden row: its measured width is zero during the arena step.
 const rowReady=()=>step==='opponent'&&!root.hidden&&!!shown[0]?.getBoundingClientRect().width;
 function centered(){clearTimeout(timer);going=null;if(greeted!==picked)greet(picked);loadNear();}
 function center(smooth,tries=0){
  if(!rowReady()||index()<0)return;const to=at(index());going=to;was=wide();
  row.scrollTo({left:to,behavior:smooth&&!calm.matches&&Math.abs(row.scrollLeft-to)<=3*was?'smooth':'instant'});
  // An instant snap is already settled. Waiting for a scroll event or timeout
  // here can leave the selected 3D model gated behind a stale target.
  if(Math.abs(row.scrollLeft-to)<=1){centered();return;}
  settle(tries);
 }
 const under=()=>shown[Math.max(0,Math.min(shown.length-1,Math.round(row.scrollLeft/wide())))].dataset.id;
 // One carousel across every sport; short pulls select one, longer pulls several.
 function swipeTarget(dx,dy,width,from,count){
  const x=Math.abs(dx),y=Math.abs(dy);
  if(x<Math.max(16,Math.min(26,width*.08))||x<y*1.15)return from;
  return Math.max(0,Math.min(count-1,from+(dx<0?1:-1)*Math.max(1,Math.round(x/Math.max(1,width)))));
 }
 const stage=row.parentElement;let swipe=null,suppressClick=0;
 function clearSwipe(){const g=swipe;swipe=null;held=false;dragOffset=0;row.classList.remove('sport-drag');if(g&&stage.hasPointerCapture?.(g.pointer))stage.releasePointerCapture(g.pointer);}
 stage.addEventListener('pointerdown',e=>{
  if(!resolve||step!=='opponent'||e.button!==0||!e.isPrimary||e.target.closest?.('.sel-arrow'))return;
  suppressClick=0;clearTimeout(timer);going=null;held=true;
  swipe={pointer:e.pointerId,x:e.clientX,y:e.clientY,left:row.scrollLeft,from:index(),dragging:false};
 });
 stage.addEventListener('pointermove',e=>{
  const g=swipe;if(!g||e.pointerId!==g.pointer)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.dragging){if(Math.abs(dx)<5||Math.abs(dx)<Math.abs(dy)*1.10)return;g.dragging=true;row.classList.add('sport-drag');g.left=at(g.from);row.scrollTo({left:g.left,behavior:'instant'});stage.setPointerCapture?.(e.pointerId);}
  if(e.cancelable)e.preventDefault();
  const goal=g.left-dx,max=Math.max(0,row.scrollWidth-row.clientWidth),left=Math.min(max,Math.max(0,goal));row.scrollLeft=left;
  dragOffset=Math.max(-38,Math.min(38,(left-goal)*.22));
 },{passive:false});
 stage.addEventListener('pointerup',e=>{
  const g=swipe;if(!g||e.pointerId!==g.pointer)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y,target=swipeTarget(dx,dy,wide(),g.from,shown.length),didDrag=g.dragging;
  clearSwipe();
  if(didDrag||target!==g.from){suppressClick=performance.now()+450;if(e.cancelable)e.preventDefault();}
  if(target!==g.from){pick(shown[target].dataset.id);return;}
  if(didDrag)center(true);else settle();
 });
 function cancelSwipe(e){if(!swipe||e.pointerId!==swipe.pointer)return;clearSwipe();center(false);}
 stage.addEventListener('pointercancel',cancelSwipe);stage.addEventListener('lostpointercapture',cancelSwipe);
 stage.addEventListener('click',e=>{if(e.detail&&performance.now()<suppressClick){e.preventDefault();e.stopImmediatePropagation();}},true);
 row.addEventListener('wheel',()=>{if(!swipe)going=null;},{passive:true});
 // A swipe picks the fighter it stops on. A tap is the other way round: the pick stands, and the row must get there. On a page that
 // stutters, a row that has not moved yet looks just like one that has stopped, so send it again, and the last time without the slide.
 function settle(tries=0){
  clearTimeout(timer);const before=row.scrollLeft;
  timer=setTimeout(()=>{
   if(!resolve||!rowReady()||held)return;const off=Math.abs(row.scrollLeft-at(index()))>1;
   if(going!==null&&off){
    if(Math.abs(row.scrollLeft-before)>.5&&tries<3){settle(tries+1);return;}
    if(tries<3){center(tries<2,tries+1);return;}
    row.scrollTo({left:at(index()),behavior:'instant'});
    if(Math.abs(row.scrollLeft-at(index()))>1){settle(tries);return;}
    centered();return;
   }
   if(off){choose(under());if(Math.abs(row.scrollLeft-at(index()))>1){center(true);return;}}
   centered();
  },going===null?140:260);
 }
 row.addEventListener('scroll',()=>{
  if(!resolve||!rowReady()||held)return;
  if(Math.abs(wide()-was)>.5){center(false);return;} // the screen was turned or resized
  if(going!==null&&Math.abs(row.scrollLeft-at(index()))<=1){centered();return;}
  if(going===null&&under()!==picked)choose(under()); // names follow the finger
  settle();
 },{passive:true});
 row.style.setProperty('--n',shown.length);
 const arrows=[];
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(rowReady()&&Math.abs(wide()-was)>.5)center(false);}).observe(row);
 for(const [d,name] of [[-1,'Previous fighter'],[1,'Next fighter']]){
  const b=document.createElement('button');b.type='button';b.className='sel-arrow '+(d<0?'prev':'next');b.setAttribute('aria-label',name);b.innerHTML='<svg viewBox="0 0 20 32" aria-hidden="true"><path d="'+(d<0?'M17 3 4 16l13 13':'M3 3l13 13L3 29')+'" fill="none" stroke="currentColor" stroke-width="4"/></svg>';
  b.onclick=()=>pick(shown[(index()+d+shown.length)%shown.length].dataset.id,false,narrow());row.parentElement.append(b);arrows.push(b);
 }

 // ---- Who is in each box ----
 // Two different fighters always. Landing on the one in the other box swaps them; sliding on past gives the other box its fighter back.
 const boxes=[...root.querySelectorAll('.vs-box')],who=root.querySelector('.sel-who'),dots=root.querySelector('.sel-dots'),tabs=root.querySelector('.sel-tabs');
 const editionPanel=document.getElementById('boostEditionPanel'),editionSelect=document.getElementById('boostEdition'),editionStatus=document.getElementById('boostEditionStatus');
 const preferences=new Map();
 function updateEdition(){
  if(!editionPanel||!editionSelect||!editionStatus||!window.JAYOBoosts)return;
  const a=athlete(holds('me')),items=window.JAYOBoosts.options(a).slice().sort((a,b)=>b.boost-a.boost||a.editionId.localeCompare(b.editionId));
  editionPanel.hidden=!items.length;
  if(!items.length){editionSelect.replaceChildren();editionStatus.textContent='';return;}
  const chosen=preferences.has(a.id)?preferences.get(a.id):items[0].editionId;
  editionSelect.replaceChildren(new Option('Standard (no permanent moment)',''),...items.map(e=>new Option((e.boost?'Moment +'+e.boost+'%':'Standard collectible')+' · '+e.editionId,e.editionId)));
  editionSelect.value=items.some(e=>e.editionId===chosen)?chosen:'';
  const profile=window.JAYOBoosts.active(a,8,1,'rotation',editionSelect.value||null,true);
  editionStatus.textContent=window.JAYOBoosts.label(profile)||'No active boost';
 }
 editionSelect?.addEventListener('change',()=>{preferences.set(holds('me'),editionSelect.value);updateEdition();});
 const want={me:HAALAND,foe:VIRAT};let active='foe',spare=VIRAT,picked=VIRAT,greeted=null;
 const holds=slot=>slot!==active&&want[slot]===want[active]?spare:want[slot];
 const cardOf=id=>cards.find(c=>c.dataset.id===id),sportOf=id=>SPORTS.findIndex(s=>s[1].includes(athlete(id)?.sport));
 function pickSport(i){
  if(i===sportOf(picked))return false;
  const all=cards.map(c=>c.dataset.id).filter(id=>sportOf(id)===i);if(!all.length)return false;
  pick(all.find(id=>id!==holds(active==='me'?'foe':'me'))||all[0]);return true;
 }
 for(const [i,[name]] of SPORTS.entries()){
  const b=document.createElement('button'),empty=!cards.some(c=>sportOf(c.dataset.id)===i);b.type='button';b.textContent=name;b.disabled=empty;if(empty)b.insertAdjacentHTML('beforeend','<small>Soon</small>');
  b.onclick=()=>pickSport(i);tabs.append(b);
 }
 // Sport tabs jump to a card; never filter the full row.
 function initCarousel(){
  for(const c of cards){c.hidden=false;const fig=c.querySelector('.sel-fig');if(!fig.querySelector('.sel-pedestal')){const img=document.createElement('img');img.className='sel-pedestal';img.alt='';img.decoding='async';img.src='../latest-main/assets/select/pedestal-'+(PEDESTAL_SKIN[c.dataset.id]||'rare')+'.webp?v=selection-rarity-8';fig.prepend(img);}}
  row.style.setProperty('--n',shown.length);dots.innerHTML='<i></i>'.repeat(shown.length);
  for(const b of arrows)b.hidden=shown.length<2;
 }
 function revealSport(i){
  const tab=tabs.children[i];if(!tab)return;
  const r=tab.getBoundingClientRect(),v=tabs.getBoundingClientRect(),left=tabs.scrollLeft;
  if(r.left<v.left||r.right>v.right)tabs.scrollTo({left:left+(r.left-v.left)-(v.width-r.width)/2,behavior:calm.matches?'instant':'smooth'});
 }
 // Show a fighter as picked, everywhere but the slider itself.
 function choose(id){
  picked=want[active]=id;const a=athlete(id);
  for(const c of cards){const on=c.dataset.id===id;c.setAttribute('aria-checked',on);c.tabIndex=on?0:-1;}
  for(const b of boxes){const slot=b.dataset.slot,on=slot===active,has=holds(slot),img=b.querySelector('img'),src='faces/'+has+'.webp?v='+(['men-baseball-aaron-judge','men-baseball-mookie-betts','men-cricket-jasprit-bumrah','men-gridiron-odell-beckham-jr','men-gridiron-travis-kelce','men-basketball-yao-ming'].includes(has)?'centered-2':has==='men-golf-tiger-woods'?'centered-3':'centered-1');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(img.getAttribute('src')!==src)img.src=src;b.querySelector('b').textContent=cardOf(has).querySelector('.sel-name b').textContent;}
  who.firstElementChild.textContent=a.name;const subtitle=who.lastElementChild,isTennis=a.sport==='tennis';subtitle.textContent=isTennis?'':(a.playstyle || a.role);subtitle.style.display=isTennis?'none':'';
  [...dots.children].forEach((d,i)=>d.classList.toggle('on',i===index()));
  [...tabs.children].forEach((b,i)=>{b.classList.toggle('on',i===sportOf(id));b.setAttribute('aria-pressed',i===sportOf(id));});revealSport(sportOf(id));updateEdition();
 }
 function pick(id,focus,instant=false){
  const again=id===picked&&!!intro[id];choose(id);if(!again)greet(id);
  if(focus)cardOf(id).focus({preventScroll:true});center(!instant);previewNear();if(!narrow())loadNear();
 }
 function edit(slot){
  if(slot===active)return;const now={me:holds('me'),foe:holds('foe')};Object.assign(want,now);active=slot;spare=now[slot];pick(now[slot]);
 }
 for(const b of boxes)b.onclick=()=>edit(b.dataset.slot);
 cards.forEach((c,i)=>{
  c.onclick=()=>pick(c.dataset.id);
  c.onkeydown=e=>{const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!d)return;e.preventDefault();pick(shown[(index()+d+shown.length)%shown.length].dataset.id,true);};
 });

 // Rendered from the shipping GLBs: all five frames are decoded before the arena picker opens.
 // Keep the frames mounted so switching maps never swaps a canvas, uploads meshes, or paints a placeholder.
 const arenaRow=root.querySelector('.arena-row'),arenaHost=document.getElementById('arenaPreview'),arenaName=document.getElementById('arenaPreviewName');
 const availableArenas=ARENAS.filter(a=>a.available&&!a.comingSoon),arenaCards=[],arenaFrames=new Map(),arenaPairs=[];
 const arenaAsset=id=>'../latest-main/assets/arenas/'+id+'.webp?v='+({sunstone:7,future:9,coliseum:10,jade:8,paradise:9}[id]||7);
 const previewAsset=id=>'../latest-main/assets/arenas/previews/'+id+'.webp?v=1';
 let previewsReady=false,previewLoading=null,previewTicket=0,arenaWarmTimer;
 arenaHost.dataset.previewMode='baked';arenaHost.dataset.loading='true';
 function decodeFrame(img){return typeof img.decode==='function'?img.decode():Promise.resolve();}
 function warmArenaPreviews(){
  if(!previewLoading)previewLoading=Promise.all(arenaPairs.map(async({id,hero,thumb})=>{
   try{await Promise.all([decodeFrame(hero),decodeFrame(thumb)]);}
   catch(e){hero.src=thumb.src=arenaAsset(id);try{await Promise.all([decodeFrame(hero),decodeFrame(thumb)]);}catch(e){console.warn('Arena preview unavailable',id,e);}}
  })).then(()=>{previewsReady=true;arenaHost.dataset.loading='false';});
  return previewLoading;
 }
 function stopArenaPreview(){clearTimeout(arenaWarmTimer);previewTicket++;start.disabled=false;}
 function chooseArena(id,focus=false){
  const a=availableArenas.find(a=>a.id===id);if(!a)return;
  start.firstElementChild.textContent='Start battle';
  arena=a.id;arenaName.textContent=a.name;arenaHost.dataset.renderedArena=id;
  for(const [key,img] of arenaFrames)img.hidden=key!==id;
  for(const c of arenaCards){const on=c.dataset.arena===id;c.setAttribute('aria-checked',on);c.tabIndex=on?0:-1;if(on&&focus)c.focus();}
  // Fetch the chosen battle model only after the selection settles; no preview GPU work.
  clearTimeout(arenaWarmTimer);
  arenaWarmTimer=setTimeout(()=>{if(step==='arena'&&arena===id)window.JAYOArena3D?.warm(id);},450);
 }
 for(const a of availableArenas){
  const c=document.createElement('button'),img=document.createElement('img'),hero=document.createElement('img'),label=document.createElement('b'),thumb=document.createElement('span');
  c.type='button';c.className='arena-card';c.dataset.arena=a.id;c.setAttribute('role','radio');c.setAttribute('aria-label',a.name);
  c.setAttribute('aria-checked','false');c.tabIndex=-1;
  hero.className='arena-render';hero.dataset.arena=a.id;hero.hidden=true;
  for(const frame of [hero,img]){frame.alt='';frame.loading='eager';frame.decoding='async';frame.fetchPriority='low';frame.src=previewAsset(a.id);}
  arenaHost.append(hero);arenaFrames.set(a.id,hero);arenaPairs.push({id:a.id,hero,thumb:img});label.textContent=a.name;
  thumb.className='arena-thumb';thumb.setAttribute('aria-hidden','true');thumb.append(img);
  c.append(thumb,label);c.onclick=()=>chooseArena(a.id);
  c.onkeydown=e=>{const delta={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!delta)return;e.preventDefault();chooseArena(availableArenas[(availableArenas.indexOf(a)+delta+availableArenas.length)%availableArenas.length].id,true);};
  arenaCards.push(c);arenaRow.append(c);
 }
 warmArenaPreviews();
 function show(){step='opponent';root.dataset.step='opponent';title.textContent='Choose your battle';start.firstElementChild.textContent='Choose arena';back.hidden=!cancelable;back.setAttribute('aria-label','Back to battle');root.scrollTop=0;stopArenaPreview();}
 function showArena(){
  clearSwipe();clearTimeout(timer);going=null;cancelAnimationFrame(raf);raf=0;step='arena';root.dataset.step='arena';title.textContent='Choose your arena';start.firstElementChild.textContent='Start battle';back.hidden=false;back.setAttribute('aria-label','Back to fighters');root.scrollTop=0;chooseArena(arena);
 }
 let cancelable=false,starting=false;
 function done(id){
  stopArenaPreview();clearSwipe();clearTimeout(timer);cancelAnimationFrame(raf);window.JAYOPedestal?.reset?.();view?.free();view=null;models={};root.hidden=true;document.documentElement.classList.remove('sel-open');document.getElementById('battle-root').inert=false;
  const r=resolve;resolve=null;r?.(id);
 }
 start.onclick=async()=>{
  if(starting)return;
  if(step==='opponent'){
   if(previewsReady){showArena();return;}
   const ticket=++previewTicket;start.disabled=true;start.firstElementChild.textContent='Loading arenas…';
   warmArenaPreviews().then(()=>{if(ticket!==previewTicket||step!=='opponent'||!resolve)return;start.disabled=false;showArena();});
   return;
  }
  const both={me:holds('me'),foe:holds('foe'),arena,...(editionSelect?.value?{editionId:editionSelect.value}:{})};
  starting=true;start.disabled=true;back.disabled=true;arenaCards.forEach(c=>c.disabled=true);
  start.firstElementChild.textContent='Loading arena…';
  try{
   await window.JAYOArena3D.prepareBattle(both.arena);
   start.firstElementChild.textContent='Preparing fighters…';
   window.JAYORigs.keepOnly([both.me,both.foe]);
   // Wait for selected rig uploads, but preserve the existing portrait fallback
   // if a rig fails. No other arena or fighter is fetched by this gate.
   let rigTimer;
   try{await Promise.race([Promise.allSettled([window.JAYORigs.set('p',both.me),window.JAYORigs.set('e',both.foe)]),new Promise(r=>{rigTimer=setTimeout(r,15000);})]);}
   finally{clearTimeout(rigTimer);}
   // GPU context loss during rig preparation must not reveal a blank arena.
   await window.JAYOArena3D.prepareBattle(both.arena);
   done(both);
  }catch(e){
   console.warn('Battle arena not ready',e);
   start.firstElementChild.textContent='Retry loading arena';
  }finally{
   starting=false;start.disabled=false;back.disabled=false;arenaCards.forEach(c=>c.disabled=false);
  }
 };
 back.onclick=()=>{
  if(starting)return;
  if(step==='arena'){show();greet(picked);center(false);loadNear();raf=requestAnimationFrame(paint);window.JAYOArena3D?.prepare(map.id);return;}
  if(cancelable){window.JAYOArena3D?.prepare(map.id);done(null);}
 };

 // Build the 3D line-up. Called early, while the box is being opened, so the fighters are standing there on arrival.
 function ready(){
  if(view)return;
  cards.forEach(c=>{c.classList.remove('is-3d','no-3d');});
  view=window.JAYORigs.lineup(root.querySelector('.sel-stage'));
  if(!view){cards.forEach(c=>c.classList.add('no-3d'));return;}
   loading=new Set();loadNear();

 }
 // The fighters in view first, then one more each side, so a phone on a slow line is ready soon and never fetches the whole row.
 // Far from the middle they are let go again. A picture is used only if a model can't load after several tries.
 const FAR=()=>narrow()?[0,1,1]:[2,3,4];
 async function load(card){
  const id=card.dataset.id,mine=view;if(!mine||models[id]||loading.has(id))return;loading.add(id);
  try{const m=await mine.load(id);if(view!==mine||!loading.has(id))return;if(narrow()&&id!==picked&&Math.abs(shown.indexOf(card)-index())>1){mine.drop(id);return;}models[id]=m;card.classList.remove('no-3d');letGo();}
  catch(e){if(view===mine)card.classList.add('no-3d');console.warn('Opponent model unavailable, using picture',e);}
  finally{if(view===mine)loading.delete(id);}
 }
 function letGo(){
  const here=index(),keep=FAR()[2];
  cards.forEach(c=>{const id=c.dataset.id,i=shown.indexOf(c);if((i<0||Math.abs(i-here)>keep)&&models[id]){delete models[id];loading.delete(id);c.classList.remove('is-3d');view.drop(id,id===holds('me')||id===holds('foe'));}});
 }
 function previewNear(){const here=index();shown.forEach((c,i)=>{if(Math.abs(i-here)>2)return;const img=c.querySelector('.sel-photo');if(img){img.loading='eager';img.fetchPriority=i===here?'high':'low';}});}
 async function loadNear(){
  if(step!=='opponent')return;
  previewNear();const here=index(),list=shown.slice(),center=list[here];if(!center)return;
  const ids=list.filter((c,i)=>Math.abs(i-here)<=1).map(c=>c.dataset.id);
  window.JAYORigs.keepOnly([holds('me'),holds('foe')]);
  window.JAYORigs.preload([center.dataset.id],{priority:'high'});if(!narrow())window.JAYORigs.preload(ids.filter(id=>id!==center.dataset.id));
  if(!view)return;const mine=view,[seen,next]=FAR();letGo();await load(center);
  if(view!==mine||step!=='opponent'||picked!==center.dataset.id||!models[center.dataset.id])return;
  if(narrow()){window.JAYORigs.preload(ids.filter(id=>id!==center.dataset.id));return;}
  for(const c of list.filter((c,i)=>i!==here&&Math.abs(i-here)<=seen)){
   if(view!==mine||step!=='opponent'||picked!==center.dataset.id)return;await load(c);
  }
 }
 // Who to fetch while the box is still being opened: everyone in view when the screen first shows.
 const first=()=>{const list=shown,here=index();return list.filter((c,i)=>Math.abs(i-here)<=1).map(c=>c.dataset.id);};

 const thumbWarm=new Map();let warmed=false;
 function prewarm(){if(warmed)return;warmed=true;
  const heads=SPORTS.map((_,i)=>cards.find(c=>sportOf(c.dataset.id)===i)?.dataset.id).filter(Boolean);
  const initial=narrow()?[holds('foe')]:[holds('me'),holds('foe')];for(const id of new Set([...initial,...heads])){const img=new Image();img.fetchPriority=initial.includes(id)?'high':'low';img.src=cardOf(id).querySelector('.sel-photo').getAttribute('src');thumbWarm.set(id,img);}
  window.JAYORigs.keepOnly(initial);
  window.JAYORigs.preload(initial,{priority:'high'}).then(()=>{if(!narrow()){window.JAYOArena3D?.warm(JAYO_ACTIVE_ARENA);window.JAYORigs.preload(heads.filter(id=>!initial.includes(id)));}});
 }
 function open(first=false){
  if(resolve)return Promise.resolve(null);
  cancelable=!first;root.hidden=false;window.JAYOBoosts?.refresh(ROSTER).then(()=>{if(!root.hidden&&step==='opponent')updateEdition();});active='foe';document.documentElement.classList.add('sel-open');document.getElementById('battle-root').inert=true;
  if(!first){want.me=defaultIds[0];want.foe=rivals[0];}arena=map?.id||JAYO_ACTIVE_ARENA;
  spare=want.foe;show('opponent');greet(want.foe);pick(want.foe);center(false);lift={};pull={};
  if(!view)ready();
  loadNear();raf=requestAnimationFrame(paint);
  window.JAYOArena3D?.prepare(arena);
  return new Promise(r=>{resolve=r;});
 }
 initCarousel();
 return {open,ready,first,prewarm,get state(){return {open:!!resolve,step,picked,warrior:holds('me'),opponent:holds('foe'),active,arena,settling:going!==null,loaded:Object.keys(models),frame:{...previewFrame},lastCelebration:lastCelebration?{...lastCelebration}:null};},_view:()=>view};
})();



