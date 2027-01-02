'use strict';
// Attack circles: both athletes stand in the middle of their own circles (JAYO_ATTACK_CIRCLES in data.js). A more solid circle is a harder hit.
// Before an attack is picked they show the average of all four; a picked attack shows its own.
// Looks only. Sizes and damage are read from the battle engine, nothing is set here but colors and how solid a hit looks.
window.JAYOAttackCircles=(()=>{
 const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),REACH=15;
 const NAMES=['CLOSE','MID','FAR','PAST FAR'],RGB=['255,82,96','255,213,81','66,231,142'],HEX=['#ff6472','#ffd551','#42e78e','#c5d5df'];
 // One scale for everyone, so two athletes can be compared. The overall view averages four attacks, so its numbers sit closer together.
 const share=(d,overall)=>overall?clamp((d-5)/13,0,1):clamp((d-3)/25,0,1);
 // A light tint so the floor stays readable. Only the circle the target stands in is brighter. More solid is still more damage.
 const tint=(d,overall,lit)=>lit?.28+.34*share(d,overall):.03+.17*share(d,overall);
 // Reach of the close, mid and far circle. i: one attack's own circles. Without it, the athlete's overall ones.
 const sizes=(f,i=null)=>TurnEngine.circlesOf(f,i);
 const zoneOf=(f,d,i)=>{const z=sizes(f,i).findIndex(r=>d<=r+1e-6);return z<0?3:z;};
 // Where close, mid and far damage is read: point blank, inside mid, and the edge of far.
 const spots=(f,i)=>{const [c,m,r]=sizes(f,i);return [2.5,c+(m-c)*(2/3.5),r];};
 const attacks=f=>f.moves.map((m,i)=>m.type==='Attack'?i:-1).filter(i=>i>=0);
 const at=(f,i,gap)=>TurnEngine.movesAtGap(f,gap)[i];
 const hit=d=>mode===1?d.toFixed(1):String(Math.round(d));
 // Overall: the average damage of all four attacks from this distance.
 const overall=(f,gap)=>{const l=attacks(f);return l.reduce((s,i)=>s+at(f,i,gap).damage,0)/l.length;};
 // The hardest attack they can use from here. The ultimate counts only once it is charged.
 function best(f,gap){let top=null;for(const i of attacks(f)){const m=at(f,i,gap);if(m.ultimate&&(f.momentum||0)<100)continue;if(!top||m.damage>top.damage)top=m;}return top;}
 let pair=null,turn='p',hover=null,shownBy=null,fade=0,fadeAt=0;
 function fighters(p,e,who){
  pair={p,e};turn=who;refresh();
 }
 // The circle of the athlete whose turn it is that holds this distance. Past their far circle counts as far, as in the engine.
 const zoneNow=d=>pair?Math.min(2,zoneOf(pair[turn],d,own(pair[turn]))):undefined;
 const aimed=()=>{const b=$('#moves .aim-selected[data-move]');return b?+b.dataset.move:null;};
 const picked=()=>{const i=turn==='p'?(aimed()??hover):null;return i!==null&&pair[turn].moves[i]?.type==='Attack'?i:null;};
 // The selected attack for the athlete whose turn it is: the floor then shows that attack's own circles.
 const own=f=>f===pair[turn]?picked():null;
 const damage=(f,gap)=>{const i=own(f);return i===null?overall(f,gap):at(f,i,gap).damage;};

 // Called by ranges.js in place of its own bands. v holds its canvas, floor circle path and projection.
 function draw(v){
  if(!pair)return;const {c,loop,rim,R}=v,f=pair[turn],gap=v.gap;
  const now=performance.now();if(shownBy!==turn){shownBy=turn;fade=.6;fadeAt=now;}
  fade=Math.min(1,fade+(now-fadeAt)/320);fadeAt=now;if(fade<1)v.wake();
  // While a shot is in the air the dodge ring matters most (red means hit, green means clear), so the circles step back.
  const k=fade*(v.tracking?.4:1);
  c.save();c.clip(loop(new Path2D(),rim,R));
  {
   // Each athlete's color stops halfway to the other, so two colors never mix. Past halfway the other athlete's rings carry on as faint dashes.
   const rival=pair[turn==='p'?'e':'p'],a=v.center,b=v.other,d=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/d,uz=(b.z-a.z)/d,mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},FAR=300,here=zoneOf(f,gap,own(f)),S=sizes(f,own(f));
   const half=s=>({x:mid.x+s*ux*FAR,z:mid.z+s*uz*FAR});
   c.save();c.clip(loop(new Path2D(),half(1),FAR));
   // The lit circle is drawn whole, so the other athlete's tint leaves it free.
   if(here<3){const [lo,hi]=[[0,...S][here],S[here]],free=loop(loop(new Path2D(),a,FAR),a,hi);if(lo)loop(free,a,lo);c.save();c.clip(free,'evenodd');bands(v,rival,b,k);c.restore();}else bands(v,rival,b,k);
   rings(v,rival,b,k,-1);c.restore();
   c.save();c.clip(loop(new Path2D(),half(-1),FAR));c.save();if(here<3){const lo=[0,...S][here],free=loop(loop(new Path2D(),a,FAR),a,S[here]);if(lo)loop(free,a,lo);c.clip(free,'evenodd');}bands(v,f,a,k);c.restore();c.restore();
   if(here<3)bands(v,f,a,k,here);
   rings(v,rival,b,k*.4,-1,true);rings(v,f,a,k,here);
  }
  c.restore();
  // The target: a ring at their feet in white.
  if(!v.tracking){const ring=loop(new Path2D(),v.other,.95);c.save();c.globalAlpha=k;c.fillStyle='#ffffff40';c.fill(ring);c.strokeStyle='#ffffff';c.lineWidth=3;c.stroke(ring);c.restore();}
  if(!v.tracking){labels(v,f,k);tag(gap);}
 }
 // Damage slides with distance inside a circle, so each one is drawn as a few steps. Past the outer circle nothing is drawn.
 function bands({c,loop},f,ctr,k,lit=null){
  const sel=own(f),[CL,MD,FAR]=sizes(f,sel),all=sel===null,steps=[0,2.5,(2.5+CL)/2,CL,...[1,2,3].map(i=>CL+(MD-CL)*i/3),...[1,2,3].map(i=>MD+(FAR-MD)*i/3)];
  for(let s=0;s<steps.length-1;s++){
   const lo=steps[s],hi=steps[s+1],mid=(lo+hi)/2;if(lit!==null&&zoneOf(f,mid,sel)!==lit)continue;const path=loop(new Path2D(),ctr,hi);if(lo)loop(path,ctr,lo);
   c.fillStyle='rgba('+RGB[zoneOf(f,mid,sel)]+','+(tint(damage(f,mid),all,lit!==null)*k).toFixed(3)+')';c.fill(path,'evenodd');
  }
 }
 function rings({c,loop},f,ctr,k,here,dashed=false){
  sizes(f,own(f)).forEach((r,z)=>{
   const ring=loop(new Path2D(),ctr,r),on=z===here&&!dashed;if(dashed)c.setLineDash([9,7]);
   c.strokeStyle='rgba(6,14,24,'+.5*k+')';c.lineWidth=on?7:4.5;c.stroke(ring);
   c.strokeStyle=HEX[z];c.globalAlpha=(dashed?.72:1)*k;c.lineWidth=on?4:dashed?2.2:2.8;c.stroke(ring);c.globalAlpha=1;c.setLineDash([]);
  });
 }
 // Name and damage of each circle, on the circle, clear of both athletes and inside the picture.
 function labels(v,f,k){
  const {c,w,h}=v,small=w<560,taken=[...v.boxes],aim=Math.atan2(v.other.z-v.center.z,v.other.x-v.center.x),size=small?10:13;
  c.save();c.font='800 '+size+'px Inter,Arial,sans-serif';c.textBaseline='middle';
  sizes(f,own(f)).map((r,z)=>[r,z]).forEach(([r,z])=>{
   const text=NAMES[z]+' '+hit(damage(f,spots(f,own(f))[z])),W=c.measureText(text).width+size*1.5,H=size*1.9;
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
  const f=pair[turn],i=picked(),m=TurnEngine.attackContext(f,pair[turn==='p'?'e':'p'],i===null?best(f,gap):at(f,i,gap)).m;
  const text=gap.toFixed(1)+'u · '+m.name+' '+hit(m.damage);
  if(status.textContent!==text)status.textContent=text;status.style.setProperty('--range-color','#dbe7f1');
 }

 // The same circles, small, on each attack button.
 const disc=(f,i)=>{const e=sizes(f,i).map(r=>+(r/REACH*100).toFixed(1)),col=(z)=>'rgba('+RGB[z]+','+(.06+.94*share(at(f,i,spots(f,i)[z]).damage,false)).toFixed(3)+')',line=z=>'rgb('+RGB[z]+')';
  return 'radial-gradient(circle closest-side,'+[0,1,2].map(z=>col(z)+' '+(z?e[z-1]:0)+'% '+(e[z]-4)+'%,'+line(z)+' '+(e[z]-3.2)+'% '+(e[z]-.4)+'%').join(',')+',transparent '+e[2]+'%),#0b131d';};
 function refresh(){
  if(!pair)return;const f=pair.p;
  for(const b of document.querySelectorAll('#moves [data-move]:not(.recover-move)')){const i=+b.dataset.move;if(f.moves[i]?.type!=='Attack')continue;b.classList.add('has-disc');b.style.setProperty('--disc',disc(f,i));}
 }
 const moves=$('#moves');new MutationObserver(()=>{hover=null;refresh();}).observe(moves,{childList:true});
 // A mouse over a button, or choosing an attack, shows that attack's own circles.
 moves.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('[data-move]:not(.recover-move)'),i=b?+b.dataset.move:null;if(i!==hover){hover=i;window.JAYORanges.redraw();}});
 moves.addEventListener('pointerleave',()=>{hover=null;window.JAYORanges.redraw();});
 new MutationObserver(()=>window.JAYORanges.redraw()).observe(moves,{subtree:true,attributes:true,attributeFilter:['class']});

 return {HEX,NAMES,RGB,REACH,share,sizes,spots,at,zoneOf,zoneNow,overall,best,fighters,draw,get state(){return {turn,hover,picked:pair?picked():null};}};
})();
