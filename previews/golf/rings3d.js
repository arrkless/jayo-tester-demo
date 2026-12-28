'use strict';
/* The two defense rings, drawn as solid 3D objects. Looks only.
   Feet: a raised glowing band standing on the arena floor, built from floor points with the arena's own camera, so its walls,
   thickness and near and far edges are in true perspective. Its outer edge is the engine's hit area.
   Body: a round hoop facing the ball. Both are plain canvas drawings a couple of hundred pixels wide. */
window.JAYORings=(()=>{
 const TAU=Math.PI*2,STEPS=60,$=s=>document.querySelector(s),mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const PAINT={red:{top:[255,74,52],wall:[196,24,14],deep:[92,8,6],core:[255,190,160],glow:'255,60,30'},green:{top:[132,255,66],wall:[46,170,24],deep:[14,74,12],core:[236,255,196],glow:'120,255,60'}};
 const rgb=(c,k=1)=>'rgb('+c.map(v=>Math.round(clamp(v*k,0,255))).join()+')';
 // The arena's camera, or a plain one when the 3D arena can't run.
 function camera(raw=false){
  const live=window.JAYOArena3D?.view?.(raw),stage=$('#stage');
  const {A,k,left,top,CX}=live||{A:{f:640,h:4.4,d:20,y:0,pivot:5},k:stage.clientWidth/900,left:0,top:stage.clientHeight*.3,CX:450};
  const frame=!raw&&!live?window.JAYORanges?.camera:null,z=frame?.zoom||1,f=k*A.f*z,hx=(left+k*CX)*z+(frame?.tx||0),hy=(top+k*A.y)*z+(frame?.ty||0);
  const tip=p=>A.pitch?JAYOOrbit.tipWorld(p,A):p;return {live:!!live,horizon:hy,depth:p=>A.d-tip(p).z,floor(x,y){if(A.pitch)return JAYOOrbit.floorAt(A,f,hx,hy,x,y);const depth=f*A.h/Math.max(1,y-hy);return {x:(x-hx)*depth/f,y:0,z:A.d-depth};},
   flat(p){p=tip(p);const depth=A.d-p.z;return {x:hx+f*p.x/depth,y:hy+f*(A.h-p.y)/depth,scale:f/depth};}};
 }
 function sheet(canvas,x,y,w,h){
  const dpr=Math.min(devicePixelRatio||1,2),W=Math.ceil(w),H=Math.ceil(h),cw=Math.round(W*dpr),ch=Math.round(H*dpr);
  if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
  Object.assign(canvas.style,{left:x+'px',top:y+'px',width:W+'px',height:H+'px'});
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);c.translate(-x,-y);c.lineJoin='round';c.lineCap='butt';return c;
 }
 const quad=(c,a,b,d,e,fill)=>{c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.lineTo(e.x,e.y);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=fill;c.lineWidth=.6;c.stroke();};
 let rise=0,riseAt=0;
 function reset(){rise=0;riseAt=0;}
 /* ring: centre and size on the normal picture. feetY: where the athlete stands; what is nearer than that is drawn in front of them. */
 function floor(back,front,{x,y,w,h,floorY,feetY,locked,safe,split,dodged,pieces,lift=0,area=0,follow=.6}){
  const cam=camera(),up=lift>0&&window.JAYOOverhead?.active?.(),k=up?mix(1,.43/.75,lift):1,cy=floorY+(y-floorY)*k,rx=w/2,ry=h/2*k;
  const show=up?p=>JAYOOverhead.project(p,lift):cam.flat,mid=cam.flat(cam.floor(x,cy)).scale;
  // It lies low while the shot still follows you, grows as the lock gets close, and stands up when the spot is fixed.
  const now=performance.now(),dt=riseAt?Math.min(60,now-riseAt):16;riseAt=now;rise+=((locked?1:mix(.12,.55,follow))-rise)*(1-Math.exp(-dt/55));
  const px=clamp($('#stage').clientHeight*.031,9,15),tall=px*rise/mid,thick=px*1.05/Math.max(rx,1);
  const at=(t,r,H)=>{const p=cam.floor(x+Math.cos(t)*rx*r,cy+Math.sin(t)*ry*r);p.y=H;return show(p);};
  const seg=[];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<STEPS;i++){
   const a=i/STEPS*TAU-Math.PI/2,b=a+TAU/STEPS,n=pieces?i/(STEPS/pieces):0,piece=Math.floor(n),frac=n-piece;
   if(pieces&&(frac<.05||frac>.93))continue;
   const green=safe||split&&piece<Math.round(dodged*pieces),H=split&&green?tall*.4:tall;
   const s={mid:(a+b)/2,green,H,y:cy+Math.sin((a+b)/2)*ry,o0:at(a,1,0),o1:at(b,1,0),O0:at(a,1,H),O1:at(b,1,H),i0:at(a,1-thick,0),i1:at(b,1-thick,0),I0:at(a,1-thick,H),I1:at(b,1-thick,H),first:pieces&&frac<.12,last:pieces&&frac>.85};
   for(const p of [s.o0,s.O0,s.I0]){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}seg.push(s);
  }
  const room=px*3;x0-=room;y0-=room;x1+=room;y1+=room;
  const layers=[sheet(back,x0,y0,x1-x0,y1-y0),sheet(front,x0,y0,x1-x0,y1-y0)],line=(c,list,a,b,style,width)=>{c.strokeStyle=style;c.lineWidth=width;c.beginPath();for(const s of list){c.moveTo(s[a].x,s[a].y);c.lineTo(s[b].x,s[b].y);}c.stroke();};
  const B=layers[0];
  if(area&&!safe){B.beginPath();seg.forEach((s,i)=>i?B.lineTo(s.i0.x,s.i0.y):B.moveTo(s.i0.x,s.i0.y));B.closePath();B.fillStyle='rgba(255,40,24,'+area+')';B.fill();}
  // Light spilling onto the floor on both sides of the band.
  B.globalCompositeOperation='lighter';B.lineCap='round';
  for(const green of [false,true]){const list=seg.filter(s=>s.green===green);if(list.length)for(const [wide,a] of [[4.6,.05],[3,.08],[1.7,.13]])line(B,list,'o0','o1','rgba('+PAINT[green?'green':'red'].glow+','+a*(.45+.55*rise)+')',px*wide);}
  B.globalCompositeOperation='source-over';B.lineCap='butt';
  seg.sort((a,b)=>a.y-b.y);
  const nearer=s=>feetY!==null&&s.y>feetY;
  layers.forEach((c,front)=>{
   const list=seg.filter(s=>nearer(s)===!!front);if(!list.length)return;
   // A dark contact edge, so it reads on pale floors too.
   line(c,list,'o0','o1','rgba(12,5,5,.85)',px*.42);line(c,list,'i0','i1','rgba(12,5,5,.6)',px*.3);line(c,list,'O0','O1','rgba(12,5,5,.85)',px*.3);line(c,list,'I0','I1','rgba(12,5,5,.7)',px*.24);
   for(const s of list){
    const p=PAINT[s.green?'green':'red'],nx=Math.cos(s.mid),ny=Math.sin(s.mid),light=.86-.26*nx-.10*ny;
    const wall=(a,b,A,Bt,k)=>{const g=c.createLinearGradient(0,Math.max(a.y,b.y),0,Math.min(A.y,Bt.y)-.01);g.addColorStop(0,rgb(p.deep,k));g.addColorStop(1,rgb(p.wall,k));quad(c,a,b,Bt,A,g);};
    // Far half shows its inside wall, near half its outside wall.
    if(ny<0)wall(s.i0,s.i1,s.I0,s.I1,light*1.35);else wall(s.o0,s.o1,s.O0,s.O1,light*1.12);
    if(s.first)wall(s.o0,s.i0,s.O0,s.I0,light);if(s.last)wall(s.o1,s.i1,s.O1,s.I1,light*.8);
    quad(c,s.O0,s.O1,s.I1,s.I0,rgb(p.top,light+.12));
   }
   // Bright core running along the top face.
   for(const green of [false,true]){const l=list.filter(s=>s.green===green).map(s=>({a:{x:(s.O0.x+s.I0.x)/2,y:(s.O0.y+s.I0.y)/2},b:{x:(s.O1.x+s.I1.x)/2,y:(s.O1.y+s.I1.y)/2}}));if(l.length){c.globalAlpha=.4+.6*rise;line(c,l,'a','b',rgb(PAINT[green?'green':'red'].core),px*.2);c.globalAlpha=1;}}
  });
  const front0=at(Math.PI/2,1-thick/2,tall);return {x:front0.x,y:front0.y};
 }
 /* Hoop: a solid ring square to the ball's path. dir points from the hit spot back to the sender, whose side is nearer to us. */
 function hoop(canvas,{x,y,r,dir,close,ready,green,still}){
  const len=Math.hypot(dir.x,dir.y)||1,d={x:dir.x/len,y:dir.y/len},n={x:-d.y,y:d.x},flat=mix(.58,.86,close),deep=Math.sqrt(1-flat*flat);
  const beat=green&&!still?.5+.5*Math.sin(performance.now()/26):0,R=r*(1+beat*.10),tube=(green?.30:ready?.25:.17)*r/(1+.7*(1-close)),side=R+tube*3+8,c=sheet(canvas,x-side,y-side,side*2,side*2),N=48,pts=[];
  for(let i=0;i<=N;i++){const t=i/N*TAU,u=Math.cos(t),v=Math.sin(t),near=1+.20*v*deep;pts.push({x:x+(n.x*u+d.x*v*flat)*R*near,y:y+(n.y*u+d.y*v*flat)*R*near,w:tube*(1+.42*v*deep),v});}
  const pass=(style,grow,shift,k=1)=>{for(let i=0;i<N;i++){const a=pts[i],b=pts[i+1];c.beginPath();c.moveTo(a.x+shift.x*a.w,a.y+shift.y*a.w);c.lineTo(b.x+shift.x*b.w,b.y+shift.y*b.w);c.lineWidth=Math.max(.5,a.w*k+grow);c.strokeStyle=typeof style==='function'?style(a,b):style;c.stroke();}};
  c.lineCap='round';const zero={x:0,y:0};
  if(green){const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,'rgba(233,255,192,'+(.30+.35*beat)+')');g.addColorStop(1,'rgba(140,255,60,.18)');c.fillStyle=g;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.fill();
   c.globalCompositeOperation='lighter';pass('rgba(130,255,60,.07)',tube*2.6,zero);c.globalCompositeOperation='source-over';}
  pass('#0a1420',3,zero);
  const lo=green?[52,150,22]:[112,128,146],hi=green?[176,255,84]:[238,245,252];
  // Tube shading: dark body, lit from the upper left, then a thin shine.
  pass((a,b)=>{const tx=b.x-a.x,ty=b.y-a.y,l=Math.hypot(tx,ty)||1,s=.62+.2*a.v*deep+.12*Math.abs(tx/l);return rgb(lo,s+.35);},0,zero);
  pass((a,b)=>{const s=.84+.16*a.v*deep;return rgb(hi,s);},0,{x:-.12,y:-.16},.58);
  pass('rgba(255,255,255,.95)',0,{x:-.2,y:-.26},.17);
 }
 return {floor,hoop,reset,camera};
})();
