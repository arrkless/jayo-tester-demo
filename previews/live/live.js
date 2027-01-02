'use strict';
// LIVE 2v2 page: draws the match and turns touches into moves. The rules are in sim.js.
(()=>{
 const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),HEX=['#ff6472','#ffd551','#42e78e','#c5d5df'],RGB=['255,82,96','255,213,81','66,231,142'],ZONES=['CLOSE','MID','FAR','OUT OF REACH'];
 const MODEL=1.05,TAU=Math.PI*2,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const face=id=>'../latest-main/assets/faces/'+id+'.webp',last=n=>({'LeBron James':'LeBron','Shaquille O\'Neal':'Shaq','A\'ja Wilson':'A\'ja','Odell Beckham Jr.':'Odell','Yao Ming':'Yao','Coco Gauff':'Coco','Serena Williams':'Serena'})[n]||n.replace(/ (Jr\.?|Junior)$/,'').split(' ').slice(n.includes('van Dijk')?1:-1).join(' ');
 const known=id=>ROSTER.some(a=>a.id===id),saved=(()=>{try{return JSON.parse(localStorage.getItem('jayo-live-2v2'))||{};}catch{return {};}})();
 const START=['men-basketball-stephen-curry','men-soccer-erling-haaland','men-basketball-lebron-james','men-cricket-virat-kohli'];
 const set={ids:saved.ids?.length===4&&saved.ids.every(known)?saved.ids:START,scale:saved.v===2&&[1.5,1.8,2.2].includes(saved.scale)?saved.scale:1.8,v:2,arena:saved.arena||'sunstone'};
 const ARENAS={sunstone:'Sunstone Ruins',coliseum:'Sky Coliseum',future:'Future City',jade:'Jade Summit',paradise:'Paradise Pier'};if(!ARENAS[set.arena])set.arena='sunstone';
 const q=new URLSearchParams(location.search);if(+q.get('map'))set.scale=+q.get('map');
 let sim=null,paused=false,playing=false,view=null,cam=null,slot=null,lastT=0,acc=0,lineup=null,cards=[],hintAt=0,shake=0;
 const looks=new Map(),balls=new Map(),pops=[],models=new Map();

 // ---- Setup ----
 const slots=$('#slots'),roster=$('#roster');
 function drawSetup(){
  slots.innerHTML=set.ids.map((id,i)=>'<button type="button" class="slot '+(i>1?'them':'us')+'" data-i="'+i+'" aria-pressed="'+(slot===i)+'"><small>'+['YOU','TEAMMATE','OPPONENT','OPPONENT'][i]+'</small><img src="'+face(id)+'" alt=""><b>'+ROSTER.find(a=>a.id===id).name+'</b></button>').join('');
  roster.hidden=slot===null;roster.innerHTML=slot===null?'':ROSTER.map(a=>'<button type="button" data-id="'+a.id+'" '+(set.ids.includes(a.id)?'disabled':'')+'><img loading="lazy" src="'+face(a.id)+'" alt="">'+last(a.name)+'</button>').join('');
  $('#size').innerHTML=[[1.5,'Smaller'],[1.8,'Standard'],[2.2,'Very large']].map(([s,t])=>'<button type="button" data-s="'+s+'" aria-pressed="'+(set.scale===s)+'">'+s+'x<small>'+t+'</small></button>').join('');
  $('#arena').innerHTML=Object.entries(ARENAS).map(([id,n])=>'<button type="button" data-a="'+id+'" aria-pressed="'+(set.arena===id)+'">'+n+'</button>').join('');
  try{localStorage.setItem('jayo-live-2v2',JSON.stringify(set));}catch{}
 }
 slots.onclick=e=>{const b=e.target.closest('[data-i]');if(b){slot=slot===+b.dataset.i?null:+b.dataset.i;drawSetup();}};
 roster.onclick=e=>{const b=e.target.closest('[data-id]');if(b&&!b.disabled){set.ids[slot]=b.dataset.id;slot=null;drawSetup();}};
 $('#size').onclick=e=>{const b=e.target.closest('[data-s]');if(b){set.scale=+b.dataset.s;drawSetup();}};
 $('#arena').onclick=e=>{const b=e.target.closest('[data-a]');if(b){set.arena=b.dataset.a;drawSetup();}};
 drawSetup();
 $('#start').onclick=$('#again').onclick=begin;
 $('#change').onclick=()=>{$('#end').hidden=true;$('#setup').hidden=false;$('#hud').hidden=$('#controls').hidden=true;playing=false;};

 async function begin(){
  const start=$('#start'),load=$('#load');start.disabled=$('#again').disabled=true;load.textContent='Loading the arena and four 3D fighters…';
  try{
   lineup??=JAYORigs.lineup($('#rigs'));if(!lineup?.worldDraw)throw Error('3D is not available in this browser');
   for(const id of [...models.keys()])if(!set.ids.includes(id)){lineup.drop(id);models.delete(id);}
   size();let done=0;const tick=()=>{load.textContent='Loading… '+(++done)+' of 5';};
   await Promise.all([JAYOArena3D.prepareBattle(set.arena,90000).then(tick),JAYOBall.ready(),...set.ids.map(async id=>{models.set(id,await lineup.load(id));tick();})]);
   size();
  }catch(e){console.error(e);load.textContent='Loading failed: '+e.message+'. Check the connection and press Start again.';start.disabled=$('#again').disabled=false;return;}
  start.disabled=$('#again').disabled=false;load.textContent='';
  sim=JAYOLive.create({T:TurnEngine,MOVES,ROSTER,names:JAYOAttacks.names,profile:JAYOAttacks.profile},{teams:{us:set.ids.slice(0,2),them:set.ids.slice(2)},scale:set.scale,human:q.get('watch')!=='1'});
  looks.clear();for(const f of sim.all)looks.set(f,{clip:'Idle',t:0,run:0,phase:0,yaw:f.face,from:null,shown:null,blend:1,speed:1});
  balls.forEach(b=>b.remove());balls.clear();pops.length=0;cam=null;endStick();keys.clear();
  for(const s of ['#setup','#end'])$(s).hidden=true;for(const s of ['#hud','#controls'])$(s).hidden=false;
  buildHud();paused=false;playing=true;lastT=0;acc=0;
  hint(matchMedia('(pointer: coarse)').matches?'Drag the stick to move, tap it to fire. Out of energy? Stand still and RECOVER.':'WASD or arrows to move. Space fires, R recovers, 1 to 4 aims, Tab changes target.',5200);
  requestAnimationFrame(frame);
 }
 function hint(text,ms){const h=$('#hint');h.textContent=text;h.hidden=false;hintAt=performance.now()+ms;}

 // ---- Camera: the arena's own lens, placed behind and above your fighter. World and arena share the same floor. ----
 const floor=$('#floor'),air=$('#air'),fc=floor.getContext('2d'),ac=air.getContext('2d');
 function size(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2);
  for(const c of [floor,air]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
  view={w,h,dpr};JAYOArena3D.layout({id:set.arena,w,h,iw:w,top:0});
 }
 addEventListener('resize',()=>{if(view){size();if(sim)draw();}});
 function aimCamera(dt){
  const own=sim.me||sim.all[0],lead=sim.alive(own)?own:sim.all.find(f=>f.side==='us'&&sim.alive(f))||own,t=lead.pick.target;
  // Your fighter stays near the middle; the picture leans toward the locked opponent.
  let x=lead.x,z=lead.z;if(t){const d=sim.dist(lead,t),k=Math.min(.34,4/Math.max(d,.1));x+=(t.x-lead.x)*k;z+=(t.z-lead.z)*k;}
  const ease=cam?1-Math.exp(-dt*5):1;cam={x:(cam?.x??x)+(x-(cam?.x??x))*ease,z:(cam?.z??z)+(z-(cam?.z??z))*ease,lead};
  const {w,h}=view,tall=w<h,unit=JAYOOrbit.floorUnit(set.arena,sim.R),d=20,ch=tall?14.5:12,f=Math.min(w*(tall?1.28:.8),h*(tall?1.1:1.28)),cy=h*(tall?.52:.54);
  Object.assign(cam,{d,ch,f,left:w/2,top:cy-f*ch/d,unit});
  cam.follow={A:{f,h:ch*unit,d:d*unit,y:0,pivot:0},k:1,left:cam.left,top:cam.top,CX:0,shift:{x:-cam.x*unit,z:-cam.z*unit},unit,body:4*unit,width:w,height:h};
 }
 const project=(x,z,y=0)=>{const D=Math.max(.8,cam.d-(z-cam.z)),s=cam.f/D;return {x:cam.left+s*(x-cam.x),y:cam.top+s*(cam.ch-y),s};};
 function matrix(){
  // Same picture as project(), as a WebGL matrix in model units.
  const {w,h}=view,{f,d,ch,left,top}=cam,n=.5,far=90,D=d+cam.z,s=MODEL,ax=2*f/w,bx=2*left/w-1,ay=2*f/h,by=1-2*top/h;
  // clip.w = D - z, clip.x = ax*(x-cam.x) + bx*w, clip.y = ay*(y-ch) + by*w
  const A=(far+n)/(far-n),B=-2*far*n/(far-n);
  return new Float32Array([ax*s,0,0,0, 0,ay*s,0,0, -bx*s,-by*s,-A*s,-s, -ax*cam.x+bx*D,-ay*ch+by*D,A*D+B,D]);
 }
 const ring=(c,x,z,r,a0=0,a1=TAU)=>{const n=Math.max(8,Math.ceil(56*(a1-a0)/TAU));for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,p=project(x+r*Math.cos(a),z+r*Math.sin(a));i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}if(a1-a0>=TAU-1e-6)c.closePath();};

 // ---- Floor: circles around you, color at each opponent's feet, red spots to leave. ----
 function drawFloor(now){
  const c=fc,{w,h,dpr}=view,me=sim.me&&sim.alive(sim.me)?sim.me:null;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  c.save();c.beginPath();ring(c,0,0,sim.R);c.strokeStyle='#ffffff55';c.lineWidth=2;c.stroke();c.clip();
  if(me){
   // Overall circles stay faint. A tapped attack shows its own circles, brighter.
   const picked=me.manualMove??(me.act?me.act.i:null),S=sim.circles(me,picked),lit=picked!==null,here=me.pick.target?sim.zone(me,me.pick.d,picked):3;
   S.forEach((r,z)=>{
    c.beginPath();ring(c,me.x,me.z,r);if(z)ring(c,me.x,me.z,S[z-1]);c.fillStyle='rgba('+RGB[z]+','+(lit?(z===here?.26:.11):(z===here?.13:.045))+')';c.fill('evenodd');
    c.beginPath();ring(c,me.x,me.z,r);c.strokeStyle='rgba(6,14,24,'+(lit?.5:.22)+')';c.lineWidth=lit?5:3;c.stroke();c.strokeStyle='rgba('+RGB[z]+','+(lit?1:.62)+')';c.lineWidth=lit?3:2;c.stroke();
   });
  }
  for(const f of sim.all){
   if(!sim.alive(f))continue;const p=project(f.x,f.z);
   c.beginPath();c.ellipse(p.x,p.y,p.s*.8,p.s*.8*cam.ch/(cam.d-(f.z-cam.z)),0,0,TAU);c.fillStyle='#03080e66';c.fill();
   const color=f===me?'#ffffff':f.side==='us'?'#3fa9ff':me?HEX[sim.zone(me,sim.dist(me,f),me.manualMove)]:'#ff6472',target=me?.pick.target===f;
   c.beginPath();ring(c,f.x,f.z,.95);c.strokeStyle='#06101ab0';c.lineWidth=target?8:5;c.stroke();c.strokeStyle=color;c.lineWidth=target?4.5:2.6;c.stroke();
   if(f.rec){const r=f.rec;c.beginPath();ring(c,f.x,f.z,1.15,-TAU/4,-TAU/4+TAU*clamp(r.got/r.goal,.02,1));c.strokeStyle='#8dfff0';c.lineWidth=5;c.stroke();}
   if(target){for(let i=0;i<4;i++){c.beginPath();ring(c,f.x,f.z,1.35,i*TAU/4+now/1400+.3,i*TAU/4+now/1400+1.1);c.strokeStyle='#fff';c.lineWidth=3.5;c.stroke();}}
  }
  // The no-pass zone around each opponent, drawn as in the game: thin grey ring, soft stripes.
  if(me)for(const f of sim.foes(me)){
   const box=[0,1,2,3].map(i=>project(f.x+JAYOLive.live.foeGap*Math.cos(i*TAU/4),f.z+JAYOLive.live.foeGap*Math.sin(i*TAU/4))),l=box[2].x,r=box[0].x,t=box[3].y,b=box[1].y,H=b-t;
   c.save();c.beginPath();ring(c,f.x,f.z,JAYOLive.live.foeGap);c.save();c.clip();c.fillStyle='#20262e38';c.fillRect(l-4,t-4,r-l+8,H+8);
   c.strokeStyle='#c3cad24d';c.lineWidth=2;c.beginPath();for(let x=l-H-11;x<r+11;x+=11){c.moveTo(x,b+4);c.lineTo(x+H+8,t-4);}c.stroke();c.restore();
   c.beginPath();ring(c,f.x,f.z,JAYOLive.live.foeGap);c.strokeStyle='#10151b59';c.lineWidth=4;c.stroke();c.strokeStyle='#c3cad2a6';c.lineWidth=2;c.stroke();c.restore();
  }
  for(const s of sim.shots){
   const ours=s.f.side==='us',left=clamp(1-s.t/s.flight,0,1),mine=me&&!ours&&sim.dist(me,s.spot)<=s.r;
   c.beginPath();ring(c,s.spot.x,s.spot.z,s.r);
   if(ours){c.strokeStyle='rgba(255,255,255,'+(s.locked?.9:.45)+')';c.lineWidth=2;c.setLineDash([5,5]);c.stroke();c.setLineDash([]);continue;}
   c.fillStyle='rgba(255,40,54,'+(s.locked?(mine?.62:.42):.16)+')';c.fill();c.strokeStyle=s.locked?'#fff':'#ff6472';c.lineWidth=s.locked?3:1.6;c.stroke();
   c.beginPath();ring(c,s.spot.x,s.spot.z,s.r*(1+left*1.3));c.strokeStyle='rgba(255,90,100,.9)';c.lineWidth=2.5;c.stroke();
  }
  c.restore();
 }

 // ---- Fighters ----
 const turnTo=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
 function startClip(f,clip,speed=1,t=0){const l=looks.get(f),m=models.get(f.id);if(!m.clips[clip])return;l.from=l.shown;l.blend=0;l.clip=clip;l.t=t;l.speed=speed;}
 // Some attacks run or leap forward inside the animation (Bolt: 3.5u). How far the body is from its mark, in the arena.
 const marks=new Map();
 function travel(m,values,yaw){
  let k=marks.get(m);if(!k){const rest=lineup.pose(m,m.clips.Idle,0),at=m.j.nodes.map((n,i)=>/^(root|pelvis)$/i.test(n.name||'')?i:-1).filter(i=>i>=0);marks.set(m,k={at,rest});}
  let x=0,z=0;for(const i of k.at){x+=values[i].translation[0]-k.rest[i].translation[0];z+=values[i].translation[2]-k.rest[i].translation[2];}
  const c=Math.cos(yaw),s=Math.sin(yaw);return {x:(x*c+z*s)*MODEL,z:(z*c-x*s)*MODEL};
 }
 // The body stays out of the no-pass zone too: an attack plays shorter when there is no room for the run.
 function holdBack(list){
  const k=list.map(()=>1),gap=(i,j,u)=>Math.hypot(list[i].f.x+list[i].x*k[i]*u-list[j].f.x-list[j].x*k[j]*u,list[i].f.z+list[i].z*k[i]*u-list[j].f.z-list[j].z*k[j]*u);
  for(let pass=0;pass<4;pass++)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i].f,b=list[j].f;if(!sim.alive(a)||!sim.alive(b))continue;const need=Math.min(a.side===b.side?JAYOLive.live.mateGap:JAYOLive.live.foeGap,gap(i,j,0));if(gap(i,j,1)>=need-1e-3)continue;
   let lo=0,hi=1;for(let n=0;n<14;n++){const u=(lo+hi)/2;if(gap(i,j,u)>=need-1e-3)lo=u;else hi=u;}k[i]*=lo;k[j]*=lo;
  }
  bodies=list.map((a,i)=>({f:a.f,x:a.f.x+a.x*k[i],z:a.f.z+a.z*k[i]}));return k;
 }
 let bodies=[];
 function drawFighters(dt,now){
  const items=[],leaps=[];
  for(const f of sim.all){
   const l=looks.get(f),m=models.get(f.id),v=Math.hypot(f.vx,f.vz),moving=sim.alive(f)&&v>.5,clip=m.clips[l.clip];
   if(l.clip!=='Idle'){
    l.t+=dt*l.speed;const end=clip.duration,out=l.clip==='Knockdown'||l.win;
    // Steps take over again once the ball is away.
    if(l.clip==='Recover_Energy'&&!f.rec||!out&&(l.t>=end||!f.act&&moving&&l.t>.95)){l.from=l.shown;l.blend=0;l.clip='Idle';l.t=0;l.speed=1;}
    else if(l.t>end)l.t=l.win&&clip.loop?clip.loop+(l.t-clip.loop)%(end-clip.loop):end;
   }
   const t=f.act?.target||(sim.alive(f)&&l.clip!=='Idle'?f.pick.target:null);
   const aim=l.win?0:t&&l.clip!=='Idle'?Math.atan2(t.x-f.x,t.z-f.z):moving?Math.atan2(f.vx,f.vz):f.pick.target&&sim.alive(f)?Math.atan2(f.pick.target.x-f.x,f.pick.target.z-f.z):l.yaw;
   l.yaw=turnTo(l.yaw,aim,1-Math.exp(-dt*13));l.blend=Math.min(1,l.blend+dt/.11);
   let values,name=l.clip,time=l.t;
   if(name==='Idle'){
    const idle=m.clips.Idle;time=(now/1000+f.slot*.4)%idle.duration;values=lineup.pose(m,idle,time);
    l.run+=((moving?1:0)-l.run)*(1-Math.exp(-dt*11));l.phase=(l.phase+v*dt/3.1)%1;
    if(l.run>.02){const r=m.clips.Forward_Run;values=lineup.blendPose(values,lineup.pose(m,r,l.phase*r.duration),l.run);}
   }else{l.run=0;values=lineup.pose(m,clip,Math.min(l.t,clip.duration));}
   if(l.from&&l.blend<1)values=lineup.blendPose(l.from,values,l.blend);else l.from=null;
   l.shown=values;l.flash=Math.max(0,(l.flash||0)-dt*4);
   leaps.push({f,...travel(m,values,l.yaw)});
   items.push({model:m,values,clip:name,clipTime:time,x:f.x/MODEL,z:f.z/MODEL,yaw:l.yaw,dim:sim.alive(f)||l.win?0:.35,flash:l.flash});
  }
  holdBack(leaps).forEach((k,i)=>{const a=leaps[i];items[i].x-=a.x*(1-k)/MODEL;items[i].z-=a.z*(1-k)/MODEL;});
  lineup.worldDraw(items,matrix(),[cam.x/MODEL,cam.ch/MODEL,(cam.z+cam.d)/MODEL],view.w,view.h,Math.min(devicePixelRatio||1,view.w<760?1.75:2));
 }
 function drawBalls(){
  const used=new Set();
  for(const s of sim.shots){
   let b=balls.get(s.id);if(!b){b=document.createElement('div');b.className='ball';b.style.setProperty('--c',s.p.color);$('#balls').append(b);balls.set(s.id,b);}used.add(s.id);
   const u=clamp(s.t/s.flight,0,1),d=Math.hypot(s.spot.x-s.from.x,s.spot.z-s.from.z),lob=s.m.tag==='aerial'||/Lob|Three|Punt|Six|Smash|Homer|Home Run/.test(s.m.name),p=project(s.from.x+(s.spot.x-s.from.x)*u,s.from.z+(s.spot.z-s.from.z)*u,1.7*(1-u)+.4*u+Math.sin(Math.PI*u)*(lob?2.6:.9)*Math.min(1.3,d/7));
   b.style.transform='translate('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px) scale('+(p.s*(s.m.ultimate?1.25:.85)/64).toFixed(3)+')';
   JAYOBall.draw(b,lob?'HIGH ARC':'STRAIGHT',u,s.f.side==='us'?'p':'e',0,64);
  }
  for(const [id,b] of balls)if(!used.has(id)){b.remove();balls.delete(id);}
 }

 // ---- Names, health and words over the arena ----
 const pill=(c,x,y,text,bg,color='#fff',size=11)=>{c.font='800 '+size+'px Montserrat,Arial,sans-serif';const W=c.measureText(text).width+size*1.2,H=size*1.7;c.fillStyle=bg;c.beginPath();c.roundRect?c.roundRect(x-W/2,y-H/2,W,H,6):c.rect(x-W/2,y-H/2,W,H);c.fill();c.fillStyle=color;c.fillText(text,x,y+.5);};
 function drawAir(now){
  const c=ac,{w,h,dpr}=view,me=sim.me;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';
  const top=$('#hud').offsetHeight+18,bottom=$('#controls').offsetTop-12;
  for(const f of [...sim.all].sort((a,b)=>a.z-b.z)){
   if(!sim.alive(f))continue;const p=project(f.x,f.z,3.75),feet=project(f.x,f.z),target=me?.pick.target===f&&sim.alive(me),us=f.side==='us',bg=us?'#1467b8f0':'#b82230f0';
   const off=feet.x<14||feet.x>w-14||feet.y<top||feet.y>bottom+34;
   if(off){
    // Someone outside the picture: an arrow at the edge with the distance.
    const x=clamp(feet.x,34,w-34),y=clamp(feet.y,top+12,bottom-8),a=Math.atan2(feet.y-y,feet.x-x);
    pill(c,x,y,last(f.name)+(me?' '+sim.dist(me,f).toFixed(1)+'u':''),bg);c.save();c.translate(x+Math.cos(a)*(Math.abs(Math.cos(a))>.7?26:16),y+Math.sin(a)*16);c.rotate(a);c.beginPath();c.moveTo(7,0);c.lineTo(-4,-6);c.lineTo(-4,6);c.fillStyle='#fff';c.fill();c.restore();continue;
   }
   const y=Math.max(top+14,p.y),W=clamp(p.s*2.1,40,84);
   c.fillStyle='#06101ad9';c.fillRect(p.x-W/2-1.5,y-4.5,W+3,8);c.fillStyle=f===me?'#4be28f':us?'#3fa9ff':'#ff5b66';c.fillRect(p.x-W/2,y-3,W*f.hp/100,5);
   if(target){pill(c,p.x,y-15,last(f.name)+'  '+me.pick.d.toFixed(1)+'u',bg,'#fff',12);}
   else pill(c,p.x,y-13,f===me?'YOU':last(f.name),f===me?'#0d1d2fe0':us?'#1467b8b0':'#b82230b0','#fff',10);
  }
  // The game's RECOVER... lettering, over whoever is recovering. Yours is the largest.
  for(const f of sim.all)if(f.rec){const s=project(f.x,f.z,3.75),size=f===me?clamp(w*.085,30,46):17,n=reduced.matches?3:Math.floor(f.rec.t/.35)%4;c.font='italic 900 '+size+'px Montserrat,Arial,sans-serif';const W=c.measureText('RECOVER...').width,x=clamp(s.x,W/2+6,w-W/2-6);s.y=Math.max(top+size*.6,s.y-26-size*.55);c.textAlign='left';c.lineJoin='round';c.lineWidth=size*.16;c.strokeStyle='#0c3034';c.strokeText('RECOVER'+'.'.repeat(n),x-W/2,s.y);c.fillStyle='#8dfff0';c.fillText('RECOVER'+'.'.repeat(n),x-W/2,s.y);c.textAlign='center';}
  for(let i=pops.length-1;i>=0;i--){const p=pops[i],u=(now-p.at)/p.ms;if(u>=1){pops.splice(i,1);continue;}const s=project(p.x,p.z,p.y);c.globalAlpha=Math.min(1,(1-u)*3);c.font='900 '+p.size+'px Montserrat,Arial,sans-serif';c.lineWidth=5;c.strokeStyle='#06101a';c.lineJoin='round';const y=s.y-(reduced.matches?0:u*34);c.strokeText(p.text,s.x,y);c.fillStyle=p.color;c.fillText(p.text,s.x,y);c.globalAlpha=1;}
 }
 const pop=(f,text,color,size=22,ms=900)=>pops.push({x:f.x,z:f.z,y:2.6,text,color,size,ms,at:performance.now()});

 function happen(){
  for(const e of sim.events()){
   if(e.type==='windup'){const clip=JAYOAttacks.clip(e.m,e.f.athlete);startClip(e.f,clip,(15/24)/e.f.act.windup);if(e.m.ultimate)pop(e.f,e.m.name+'!','#ffd551',20,1300);}
   if(e.type==='recover'){const d=models.get(e.f.id).clips.Recover_Energy?.duration;if(d)startClip(e.f,'Recover_Energy',d/JAYOLive.live.recover.time);}
   if(e.type==='recovered'&&e.got>=.5)pop(e.f,'+'+Math.floor(e.got+.05)+' ENERGY','#8dfff0',e.f===sim.me?20:14);
   if(e.type==='release')looks.get(e.f).speed=1.1;
   if(e.type==='hit'){const l=looks.get(e.f);l.flash=1;if(!e.f.act)startClip(e.f,'Body_Recoil',1.5);pop(e.f,'-'+Math.round(e.damage),e.f.side==='us'?'#ff8a93':'#fff');if(e.f===sim.me)navigator.vibrate?.(35);}
   if(e.type==='ko'){startClip(e.f,'Knockdown',1);pop(e.f,'K.O.!','#ffd551',30,1500);if(e.f===sim.me)hint('You are out. '+last(sim.all.find(f=>f.side==='us'&&!f.human).name)+' fights on.',2600);}
   if(e.type==='miss'&&e.f&&sim.alive(e.f)){if(e.f===sim.me)pop(e.f,'DODGED','#42e78e',16);else if(e.by===sim.me)pop(e.f,'MISS','#c5d5df',16);}
   if(e.type==='over')finish(e);
  }
 }
 function finish(o){
  endStick();keys.clear();
  for(const f of sim.all)if(sim.alive(f)&&f.side===o.winner){const l=looks.get(f);l.win=true;startClip(f,'Victory',1);}
  const match=sim;setTimeout(()=>{if(sim!==match||!playing)return;
   $('#endTitle').textContent=!o.winner?'Draw':o.winner==='us'?'Your team wins!':'Opponents win';$('#endText').textContent=(o.byClock?'On health at the bell, after ':'In ')+Math.floor(o.time/60)+':'+String(Math.floor(o.time%60)).padStart(2,'0')+' on the '+set.scale+'x map.';
   $('#endTable').innerHTML='<tr><th>Fighter</th><th>Health</th><th>Hits</th><th>Damage</th><th>Dodged</th><th>Recovers</th></tr>'+sim.all.map(f=>'<tr><td>'+f.name+(f.human?' (you)':'')+'</td><td>'+Math.ceil(f.hp)+'</td><td>'+f.stats.hits+' of '+f.stats.shots+'</td><td>'+Math.round(f.stats.dealt)+'</td><td>'+f.stats.dodged+'</td><td>'+f.stats.recovers+'</td></tr>').join('');
   $('#end').hidden=false;},2300);
 }

 // ---- Panels ----
 let chips=[];
 function buildHud(){
  const chip=f=>'<'+(f.side==='us'?'div':'button type="button"')+' class="chip" data-k="'+f.key+'"><img src="'+face(f.id)+'" alt=""><div><span>'+(f.human?'You':last(f.name))+'</span><span class="bar"><i></i></span></div></'+(f.side==='us'?'div':'button')+'>';
  $('#usTeam').innerHTML=sim.all.filter(f=>f.side==='us').map(chip).join('');$('#themTeam').innerHTML=sim.all.filter(f=>f.side==='them').map(chip).join('');
  chips=sim.all.map(f=>{const el=$('[data-k="'+f.key+'"]');if(f.side==='them')el.onclick=()=>sim.tapTarget(f);return {f,el,bar:el.querySelector('i')};});
  const me=sim.me||sim.all[0];
  $('#moves').innerHTML='<div class="energy" style="grid-column:1/-1" aria-hidden="true">'+'<i><u></u></i>'.repeat(8)+'</div>'+me.moves.map((m,i)=>'<button type="button" class="move'+(m.ultimate?' ult':'')+'" data-m="'+i+'"><i class="cool"></i><b>'+(m.ultimate?'◆ ':'')+m.name+'</b><span><em></em><strong></strong></span>'+(m.ultimate?'<i class="load"></i>':'')+'</button>').join('');
  cards=[...document.querySelectorAll('#moves .move')].map(el=>({el,cool:el.querySelector('.cool'),zone:el.querySelector('em'),num:el.querySelector('strong'),load:el.querySelector('.load')}));
 }
 // pointerdown, not click: a second finger has to work while the first one is on the stick.
 $('#moves').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-m]');if(b&&sim&&!paused){e.preventDefault();sayTap(sim.tapMove(+b.dataset.m),+b.dataset.m);}});
 $('#moves').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b&&e.detail===0&&sim&&!paused)sayTap(sim.tapMove(+b.dataset.m),+b.dataset.m);});
 function sayTap(r,i){const me=sim.me;if(!me||!sim.alive(me)||r==='fired'||r==='aimed')return;const m=me.moves[i];if(me.rec){hint('Recovering. Move to stop.',900);return;}
  if(r==='no')hint(m.name+' charges as you land hits: '+Math.round(me.momentum)+'%',1300);else if(!me.pick.inRange)hint('Move '+(me.pick.d-sim.reach(me,i)).toFixed(1)+'u closer',1000);else if(me.energy<m.cost)hint('Needs '+m.cost+' energy',900);}
 const rest=()=>{const me=sim.me;if(!me||!sim.alive(me)||me.rec)return;if(!sim.recover(me)&&me.energy>=JAYOLive.live.energyMax-.01)hint('Energy is full',900);};
 $('#recover').addEventListener('pointerdown',e=>{if(sim&&!paused){e.preventDefault();rest();}});$('#recover').addEventListener('click',e=>{if(e.detail===0&&sim&&!paused)rest();});
 const put=(el,k,v)=>{if(el[k]!==v)el[k]=v;};
 function drawPanels(){
  const me=sim.me||sim.all[0],p=me.pick,left=Math.max(0,JAYOLive.live.clock-sim.time);put($('#clock'),'textContent',Math.floor(left/60)+':'+String(Math.floor(left%60)).padStart(2,'0'));
  for(const {f,el,bar} of chips){bar.style.transform='scaleX('+f.hp/100+')';el.classList.toggle('out',!sim.alive(f));el.classList.toggle('target',p.target===f);}
  document.querySelectorAll('.energy u').forEach((u,i)=>{u.style.transform='scaleX('+clamp(me.energy-i,0,1)+')';});
  const z=p.target?sim.zone(me,p.d,p.move):3,color=p.inRange?HEX[Math.min(z,2)]:HEX[3];
  cards.forEach((c,i)=>{const m=me.moves[i],d=p.target?p.d:6,zi=sim.zone(me,d,i),on=i===p.move,ready=sim.ready(me,i);
   c.el.classList.toggle('on',on);c.el.classList.toggle('off',!ready||zi>2);c.el.style.setProperty('--c',HEX[zi]);c.cool.style.transform='scaleY('+clamp(me.cool[i]/(JAYOLive.live.cooldown[m.cost]||3),0,1)+')';
   put(c.zone,'textContent',zi>2?'TOO FAR':ZONES[zi]);c.zone.style.color=HEX[zi];c.zone.style.fontStyle='normal';put(c.num,'textContent',m.ultimate&&me.momentum<100?Math.round(me.momentum)+'%':(zi>2?'':Math.round(sim.at(me,i,d).damage)+(view.w<640?'  ':' dmg '))+'⚡'+m.cost);if(c.load)c.load.style.transform='scaleX('+me.momentum/100+')';});
  const rb=$('#recover'),out=sim.alive(me)&&sim.spent(me)&&!me.rec;rb.classList.toggle('on',!!me.rec);rb.classList.toggle('needed',out);rb.classList.toggle('off',!me.rec&&!sim.canRecover(me));
  put(rb.lastElementChild,'textContent',me.rec?'+'+Math.floor(me.rec.got+.05)+' ⚡':'+'+Math.min(TurnEngine.tuning.recoverEnergy,Math.round(JAYOLive.live.energyMax-me.energy))+' ⚡');
  const text=!sim.alive(me)?'You are out':me.rec?'RECOVERING · no guard, move to stop':out?'Out of energy · choose Recover':!p.target?'':(me.manualMove!==null||me.manualTarget?'YOUR PICK':'AUTO')+' · '+me.moves[p.move].name+' → '+last(p.target.name)+(p.inRange?'':' · move closer');
  put($('#lock'),'textContent',text);$('#lock').style.setProperty('--c',color);$('#stick').style.setProperty('--c',color);$('#stick').classList.toggle('ready',sim.canFire(me));
  const hintEl=$('#hint');if(!hintEl.hidden&&performance.now()>hintAt)hintEl.hidden=true;
 }

 // ---- One joystick: drag to move, tap to attack. A drag can also start anywhere on the arena; a tap there picks the opponent. ----
 const stick=$('#stick'),knob=$('#knob'),field=$('#field'),keys=new Set();let hold=null;
 const REACH=46,DEAD=7;
 function endStick(){hold=null;knob.style.transform='';if(sim){sim.input.x=sim.input.z=0;}}
 function down(e,onStick){if(!playing||paused||hold||e.button>0)return;e.preventDefault();hold={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),moved:false,onStick};try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}}
 function move(e){if(!hold||hold.id!==e.pointerId)return;const dx=e.clientX-hold.x,dy=e.clientY-hold.y,n=Math.hypot(dx,dy);if(n>10)hold.moved=true;if(!hold.moved&&!hold.onStick)return;
  const k=n<DEAD?0:Math.min(1,(n-DEAD)/(REACH-DEAD)),ux=n?dx/n:0,uy=n?dy/n:0;sim.input.x=ux*k;sim.input.z=uy*k;knob.style.transform='translate('+ux*Math.min(n,REACH)*.8+'px,'+uy*Math.min(n,REACH)*.8+'px)';}
 function up(e,cancel){if(!hold||hold.id!==e.pointerId)return;const h=hold;endStick();if(cancel||h.moved||paused||!sim.me)return;
  if(h.onStick){if(!sim.fire(sim.me))sayTap('wait',sim.me.pick.move);}
  else{let best=null;for(const f of sim.foes(sim.me)){const p=project(f.x,f.z,1.6),d=Math.hypot((p.x-e.clientX)/1,(p.y-e.clientY)/1.5);if(d<Math.max(38,p.s*1.3)&&(!best||d<best.d))best={f,d};}sim.tapTarget(best?.f||null);}}
 for(const [el,on] of [[stick,true],[field,false]]){el.addEventListener('pointerdown',e=>down(e,on));el.addEventListener('pointermove',move);el.addEventListener('pointerup',e=>up(e));el.addEventListener('pointercancel',e=>up(e,true));el.addEventListener('lostpointercapture',e=>up(e,true));}
 const DIR={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
 const steer=()=>{let x=0,z=0;for(const k of keys){x+=DIR[k][0];z+=DIR[k][1];}const n=Math.hypot(x,z)||1;sim.input.x=x/n;sim.input.z=z/n;};
 addEventListener('keydown',e=>{if(!playing||!sim||$('#hud').hidden)return;if(e.code==='Escape'||e.code==='KeyP'){pause();return;}if(paused||sim.over||e.ctrlKey||e.metaKey)return;
  if(DIR[e.code]){e.preventDefault();keys.add(e.code);steer();}
  else if(/^Digit[1-4]$/.test(e.code)&&!e.repeat){const i=+e.code[5]-1;sayTap(sim.tapMove(i),i);}
  else if(e.code==='KeyR'){if(!e.repeat)rest();}
  else if(e.code==='Space'){e.preventDefault();if(!e.repeat&&sim.me&&!sim.fire(sim.me))sayTap('wait',sim.me.pick.move);}
  else if(e.code==='Tab'&&sim.me){e.preventDefault();const l=sim.foes(sim.me),i=l.indexOf(sim.me.pick.target),n=l[(i+1)%l.length];if(n){sim.me.manualTarget=null;sim.tapTarget(n);}}});
 addEventListener('keyup',e=>{if(keys.delete(e.code)&&sim)steer();});
 function pause(force){if(!playing||!sim||sim.over)return;paused=force??!paused;endStick();keys.clear();$('#pause').textContent=paused?'▶':'II';$('#pause').setAttribute('aria-label',paused?'Continue':'Pause');if(paused)hint('Paused. Press ▶ to go on.',1e9);else $('#hint').hidden=true;lastT=0;}
 $('#pause').onclick=()=>pause();document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});addEventListener('blur',()=>{keys.clear();endStick();});
 document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());

 // ---- Loop ----
 function draw(dt=0,now=performance.now()){
  aimCamera(dt);const near=sim.all.filter(sim.alive),t=cam.lead.pick.target||cam.lead;
  JAYOArena3D.framing({zoom:1,x:0,y:0,yaw:0,center:{x:0,z:0},follow:cam.follow,cutaway:true,fighters:{p:{x:cam.lead.x,z:cam.lead.z},e:{x:t.x,z:t.z}}});
  drawFloor(now);drawFighters(dt,now);drawBalls();drawAir(now);drawPanels();
 }
 const perf=[];
 function frame(now){
  if(!playing)return;requestAnimationFrame(frame);if(window.JAYOLiveTest.held){lastT=0;return;}const dt=lastT?Math.min(.1,(now-lastT)/1000):0;lastT=now;if(paused){drawPanels();return;}
  const t0=performance.now();acc+=dt;while(acc>=1/60){acc-=1/60;sim.step(1/60);}happen();draw(dt,now);perf.push([dt*1000,performance.now()-t0]);if(perf.length>240)perf.shift();
 }
 window.JAYOLiveTest={get sim(){return sim;},get bodies(){return bodies;},get cam(){return cam;},project,perf,set,pause,draw,held:false,clips:id=>Object.keys(models.get(id)?.clips||{}),advance(dt){for(let i=Math.round(dt*60);i>0;i--)sim.step(1/60);happen();draw(dt,performance.now());}};
})();
