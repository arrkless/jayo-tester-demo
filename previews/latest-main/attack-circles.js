'use strict';
// Attack circles: the athlete whose turn it is stands in the middle of their own circles (JAYO_ATTACK_CIRCLES in data.js). A more solid circle is a harder hit.
// Before an attack is picked they show the average of all four; a picked attack shows its own.
// Looks only. Sizes and damage are read from the battle engine, nothing is set here but colors and how solid a hit looks.
window.JAYOAttackCircles=(()=>{
 const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),REACH=15;
 const RGB=['255,82,96','255,213,81','66,231,142'],HEX=['#ff6472','#ffd551','#42e78e','#c5d5df'];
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
  const here=zoneOf(f,gap,own(f));bands(v,f,v.center,k,here);rings(v,f,v.center,k,here);
  if(turn==='p'&&!v.tracking)stop(v,k);
  c.restore();
  // The target: a ring at their feet in white.
  if(!v.tracking){const ring=loop(new Path2D(),v.other,.95);c.save();c.globalAlpha=k;c.fillStyle='#ffffff40';c.fill(ring);c.strokeStyle='#ffffff';c.lineWidth=1.5;c.stroke(ring);c.restore();}
  if(!v.tracking)tag(gap);
 }
 // Where the player is really stopped: nobody can walk closer than this to the other. Soft grey stripes, so it is not read as an attack range.
 function stop({c,loop,w,h,other},k){
  const edge=loop(new Path2D(),other,TurnEngine.movement.MIN);c.save();c.globalAlpha=k;
  c.save();c.clip(edge);c.fillStyle='#20262e38';c.fill(edge);c.strokeStyle='#c3cad24d';c.lineWidth=2;c.beginPath();for(let x=-h;x<w;x+=11){c.moveTo(x,h);c.lineTo(x+h,0);}c.stroke();c.restore();
  c.strokeStyle='#10151b59';c.lineWidth=4;c.stroke(edge);c.strokeStyle='#c3cad2a6';c.lineWidth=2;c.stroke(edge);c.restore();
 }
 // Damage slides with distance inside a circle, so each one is drawn as a few steps. Past the outer circle nothing is drawn.
 function bands({c,loop},f,ctr,k,here){
  const sel=own(f),[CL,MD,FAR]=sizes(f,sel),all=sel===null,steps=[0,2.5,(2.5+CL)/2,CL,...[1,2,3].map(i=>CL+(MD-CL)*i/3),...[1,2,3].map(i=>MD+(FAR-MD)*i/3)];
  for(let s=0;s<steps.length-1;s++){
   const lo=steps[s],hi=steps[s+1],mid=(lo+hi)/2;const path=loop(new Path2D(),ctr,hi);if(lo)loop(path,ctr,lo);
   c.fillStyle='rgba('+RGB[zoneOf(f,mid,sel)]+','+(tint(damage(f,mid),all,zoneOf(f,mid,sel)===here)*k).toFixed(3)+')';c.fill(path,'evenodd');
  }
 }
 function rings({c,loop},f,ctr,k,here){
  sizes(f,own(f)).forEach((r,z)=>{
   const ring=loop(new Path2D(),ctr,r),on=z===here;
   c.strokeStyle='rgba(6,14,24,'+.5*k+')';c.lineWidth=on?7:4.5;c.stroke(ring);
   c.strokeStyle=HEX[z];c.globalAlpha=k;c.lineWidth=on?4:2.8;c.stroke(ring);c.globalAlpha=1;
  });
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

 return {HEX,RGB,REACH,share,sizes,spots,at,zoneOf,zoneNow,overall,best,fighters,draw,get state(){return {turn,hover,picked:pair?picked():null};}};
})();
