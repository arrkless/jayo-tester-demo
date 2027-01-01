'use strict';
// Attack circles: every athlete's damage by distance, drawn around the attacking athlete. A more solid circle is a harder hit.
// Looks only. Every number is read from the battle engine, nothing is set here but colors and how solid a hit looks.
window.JAYOAttackCircles=(()=>{
 const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),REACH=13.5;
 const NAMES=['CLOSE','MID','FAR','PAST FAR'],RGB=['255,82,96','255,213,81','66,231,142'],HEX=['#ff6472','#ffd551','#42e78e','#c5d5df'];
 // One scale for everyone, so two athletes can be compared. The overall view averages four attacks, so its numbers sit closer together.
 const share=(d,overall)=>overall?clamp((d-5)/13,0,1):clamp((d-3)/25,0,1),solid=(d,overall)=>.08+.72*share(d,overall);
 const sizes=f=>TurnEngine.sizesOf(f),zoneOf=(f,d)=>{const i=sizes(f).findIndex(r=>d<=r+1e-6);return i<0?3:i;};
 // Where the game itself sets close, mid and far damage, moved into this athlete's circles.
 const spots=f=>{const [c,m,r]=sizes(f);return [2.5,c+(m-c)*(2/3.5),r];};
 const attacks=f=>f.moves.map((m,i)=>m.type==='Attack'?i:-1).filter(i=>i>=0);
 const at=(f,i,gap)=>TurnEngine.movesAtGap(f,gap)[i];
 const hit=d=>mode===1?d.toFixed(1):String(Math.round(d));
 // Overall: the average damage of all four attacks from this distance.
 const overall=(f,gap)=>{const l=attacks(f);return l.reduce((s,i)=>s+at(f,i,gap).damage,0)/l.length;};
 // The hardest attack they can use from here. The ultimate counts only once it is charged.
 function best(f,gap){let top=null;for(const i of attacks(f)){const m=at(f,i,gap);if(m.ultimate&&(f.momentum||0)<100)continue;if(!top||m.damage>top.damage)top=m;}return top;}
 let pair=null,turn='p',choice=null,hover=null,shownBy=null,fade=0,fadeAt=0;
 function fighters(p,e,who){
  if(pair?.p.athlete.id!==p.athlete.id)choice=null;
  pair={p,e};turn=who;refresh();
 }
 const zoneNow=d=>pair?Math.min(2,zoneOf(pair[turn],d)):undefined;
 const aimed=()=>{const b=$('#moves .aim-selected[data-move]');return b?+b.dataset.move:null;};
 const picked=()=>{const i=turn==='p'?(aimed()??hover??choice):null;return i!==null&&pair[turn].moves[i]?.type==='Attack'?i:null;};
 const damage=(f,gap)=>{const i=picked();return i===null?overall(f,gap):at(f,i,gap).damage;};

 // Called by ranges.js in place of its own bands. v holds its canvas, floor circle path and projection.
 function draw(v){
  if(!pair)return;const {c,loop,rim,R}=v,f=pair[turn],ctr=v.center,gap=v.gap;
  const now=performance.now();if(shownBy!==turn){shownBy=turn;fade=.25;fadeAt=now;}
  fade=Math.min(1,fade+(now-fadeAt)/320);fadeAt=now;if(fade<1)v.wake();
  // While a shot is in the air the feet and volley rings matter most, so the circles step back.
  const k=fade*(v.tracking?.42:1),here=zoneOf(f,gap),[CL,MD,FAR]=sizes(f),all=picked()===null;
  // Damage slides with distance inside a circle, so each one is drawn as a few steps. Past the outer circle nothing is drawn.
  const steps=[0,2.5,(2.5+CL)/2,CL,...[1,2,3].map(i=>CL+(MD-CL)*i/3),...[1,2,3].map(i=>MD+(FAR-MD)*i/3)];
  c.save();c.clip(loop(new Path2D(),rim,R));
  for(let s=0;s<steps.length-1;s++){
   const lo=steps[s],hi=steps[s+1],mid=(lo+hi)/2,path=loop(new Path2D(),ctr,hi);if(lo)loop(path,ctr,lo);
   c.fillStyle='rgba('+RGB[zoneOf(f,mid)]+','+(solid(damage(f,mid),all)*k).toFixed(3)+')';c.fill(path,'evenodd');
  }
  for(const [r,z] of sizes(f).map((r,z)=>[r,z])){
   const ring=loop(new Path2D(),ctr,r),on=z===here;
   c.strokeStyle='rgba(6,14,24,'+.5*k+')';c.lineWidth=on?7:4.5;c.stroke(ring);
   c.strokeStyle=HEX[z];c.globalAlpha=(on?1:.72)*k;c.lineWidth=on?4:2.2;c.stroke(ring);c.globalAlpha=1;
  }
  c.restore();
  // The target: a ring at their feet in white.
  const foe=v.other,ring=loop(new Path2D(),foe,.95);c.save();c.globalAlpha=k;c.fillStyle='#ffffff40';c.fill(ring);c.strokeStyle='#ffffff';c.lineWidth=3;c.stroke(ring);c.restore();
  if(!v.tracking)labels(v,f,k);
  tag(gap);
 }
 // Name and damage of each circle, on the circle, clear of both athletes and inside the picture.
 function labels(v,f,k){
  const {c,w,h}=v,small=w<560,taken=[...v.boxes],aim=Math.atan2(v.other.z-v.center.z,v.other.x-v.center.x),size=small?10:13;
  c.save();c.font='800 '+size+'px Inter,Arial,sans-serif';c.textBaseline='middle';
  sizes(f).map((r,z)=>[r,z]).forEach(([r,z])=>{
   const text=NAMES[z]+' '+hit(damage(f,spots(f)[z])),W=c.measureText(text).width+size*1.5,H=size*1.9;
   for(const turnBy of [.5,-.5,.75,-.75,1,-1,.3,-.3,1.3,-1.3,1.7,-1.7,2.2,-2.2,0]){
    const q={x:v.center.x+r*Math.cos(aim+turnBy),z:v.center.z+r*Math.sin(aim+turnBy)};if(Math.hypot(q.x,q.z)>v.R)continue;
    const s=v.project(q);if(!s||s.x<W/2+4||s.x>w-W/2-4||s.y<v.top+H/2||s.y>h-H/2-4)continue;
    const box={l:s.x-W/2,r:s.x+W/2,t:s.y-H/2,b:s.y+H/2};if(taken.some(o=>box.l<o.r+3&&box.r>o.l-3&&box.t<o.b+2&&box.b>o.t-2))continue;
    taken.push(box);c.globalAlpha=k;c.beginPath();c.roundRect?c.roundRect(box.l,box.t,W,H,6):c.rect(box.l,box.t,W,H);
    c.fillStyle='#08121de6';c.fill();c.strokeStyle=HEX[z];c.lineWidth=1.5;c.stroke();c.fillStyle=HEX[z];c.textAlign='center';c.fillText(text,s.x,s.y+.5);break;
   }
  });c.restore();
 }
 const status=$('#rangeStatus');
 function tag(gap){
  const f=pair[turn],z=zoneOf(f,gap),i=picked(),m=TurnEngine.attackContext(f,pair[turn==='p'?'e':'p'],i===null?best(f,gap):at(f,i,gap)).m;
  const text=NAMES[z]+' · '+gap.toFixed(1)+'u · '+m.name+' '+hit(m.damage);
  if(status.textContent!==text)status.textContent=text;status.style.setProperty('--range-color',HEX[z]);
 }

 // The same circles, small: on each attack button and on the page with everyone.
 const disc=(f,i,reach)=>{const e=sizes(f).map(r=>+(r/reach*100).toFixed(1)),col=(z)=>'rgba('+RGB[z]+','+(.06+.94*share(i===null?overall(f,spots(f)[z]):at(f,i,spots(f)[z]).damage,i===null)).toFixed(3)+')',line=z=>'rgb('+RGB[z]+')';
  return 'radial-gradient(circle closest-side,'+[0,1,2].map(z=>col(z)+' '+(z?e[z-1]:0)+'% '+(e[z]-4)+'%,'+line(z)+' '+(e[z]-3.2)+'% '+(e[z]-.4)+'%').join(',')+',transparent '+e[2]+'%),#0b131d';};
 const fighterFor=a=>{const p=TurnEngine.profileAthlete({...a,rating:8,battleSize:1,battleRules:'rotation',depth:'mid'});return {athlete:p,hp:100,energy:6,momentum:100,moves:TurnEngine.buildMoves(p,MOVES).map(keeperNames(p))};};
 const view=document.createElement('button');view.id='circleView';view.type='button';$('#stage').append(view);
 const all=document.createElement('button');all.id='circleAll';all.type='button';all.textContent='All '+ROSTER.length+' athletes';$('#stage').append(all);
 function refresh(){
  if(!pair)return;const f=pair.p;
  view.innerHTML='<small>CIRCLES</small>'+(choice===null?'All 4 attacks':f.moves[choice].name);
  for(const b of document.querySelectorAll('#moves [data-move]:not(.recover-move)')){const i=+b.dataset.move;if(f.moves[i]?.type!=='Attack')continue;b.classList.add('has-disc');b.style.setProperty('--disc',disc(f,i,sizes(f)[2]));}
 }
 view.onclick=()=>{const list=[null,...attacks(pair.p)];choice=list[(list.indexOf(choice)+1)%list.length];refresh();window.JAYORanges.redraw();};
 const moves=$('#moves');new MutationObserver(()=>{hover=null;refresh();}).observe(moves,{childList:true});
 // A mouse over a button, or choosing an attack, shows that attack's own circles.
 moves.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('[data-move]:not(.recover-move)'),i=b?+b.dataset.move:null;if(i!==hover){hover=i;window.JAYORanges.redraw();}});
 moves.addEventListener('pointerleave',()=>{hover=null;window.JAYORanges.redraw();});
 new MutationObserver(()=>window.JAYORanges.redraw()).observe(moves,{subtree:true,attributes:true,attributeFilter:['class']});

 const sheet=document.createElement('dialog');sheet.id='circleSheet';sheet.setAttribute('aria-labelledby','circleTitle');document.body.append(sheet);
 function rows(){return ROSTER.map(a=>{const f=fighterFor(a),g=spots(f);return {a,f,sizes:sizes(f),overall:g.map(d=>overall(f,d)),disc:disc(f,null,REACH),moves:attacks(f).map(i=>({name:f.moves[i].name,ultimate:!!f.moves[i].ultimate,at:g.map(d=>{const m=at(f,i,d);return {damage:m.damage,acc:m.acc};})}))};});}
 const SPORT={soccer:'Football',cricket:'Cricket',tennis:'Tennis',basketball:'NBA / WNBA',nfl:'NFL',baseball:'MLB',track:'Track',golf:'Golf'};
 function openSheet(){
  if(!sheet.childElementCount){
   const list=rows(),sports=[...new Set(list.map(r=>r.a.sport))];
   const nums=l=>l.map((x,z)=>'<em style="color:'+HEX[z]+'">'+x+'</em>').join(' ');
   sheet.innerHTML='<header><div><h2 id="circleTitle">Every athlete’s attack radius</h2><p>A wider circle reaches farther. A more solid one does more damage, averaged over all four attacks, everyone rated 8.0 in a 1v1. Sizes are proposed.</p></div><button type="button" class="circle-close" aria-label="Close">×</button></header><p class="circle-key">'+['Close','Mid','Far'].map((n,z)=>'<span style="color:'+HEX[z]+'">'+n+'</span>').join('')+'</p>'+sports.map(s=>'<h3>'+(SPORT[s]||s)+'</h3><div class="circle-grid">'+list.filter(r=>r.a.sport===s).map(r=>'<section><i class="disc" style="background:'+r.disc+'"></i><div><h4>'+r.a.name+'</h4><ul><li><b>Radius</b><span>'+nums(r.sizes.map(x=>x+'u'))+'</span></li><li><b>Overall damage</b><span>'+nums(r.overall.map(x=>x.toFixed(1)))+'</span></li>'+r.moves.map(m=>'<li class="one"><b>'+(m.ultimate?'◆ ':'')+m.name+'</b><span>'+nums(m.at.map(x=>x.damage.toFixed(1)))+'</span></li>').join('')+'</ul></div></section>').join('')+'</div>').join('');
   sheet.querySelector('.circle-close').onclick=()=>sheet.close();
  }
  window.JAYORanges.stopMotion();sheet.showModal();sheet.scrollTop=0;
 }
 all.onclick=openSheet;
 const front=document.createElement('button');front.id='circleFront';front.type='button';front.textContent='All '+ROSTER.length+' circles';front.onclick=openSheet;$('#opponentSelect').append(front);
 return {HEX,NAMES,RGB,REACH,solid,share,sizes,spots,zoneOf,zoneNow,overall,best,fighters,draw,rows,fighterFor,openSheet,get state(){return {turn,choice,hover,picked:pair?picked():null};}};
})();
