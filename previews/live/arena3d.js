'use strict';
/* JAYO ambient POLISHED LOW tier. One bounded dynamic batch, no images, no physics.
   World-space coordinates use the arena renderer's x/y/z convention (y up).
   Baked existing props remain static; added foliage/lantern/banner props are independent. */
const JAYOAmbient=(()=>{
 const TAU=Math.PI*2, R={sunstone:11.2,future:10.1,coliseum:10,jade:12.2,paradise:12};
 const palette={sand:[.89,.63,.29],flame:[1,.31,.055],fireCore:[1,.8,.21],bird:[.16,.23,.30],petal:[.96,.25,.49],petal2:[1,.59,.73],leaf:[.16,.51,.09],leaf2:[.28,.65,.13],white:[.91,.94,.96],gold:[.77,.46,.10],red:[.66,.035,.05],blue:[.035,.26,.58],cyan:[.015,.79,1],dark:[.03,.06,.09],lantern:[.91,.16,.07]};
 const MAX=8192,BUF=new Float32Array(MAX*6);let at=0,ctx=null,vao,vbo;
 const frac=x=>x-Math.floor(x),rng=i=>frac(Math.sin(i*91.731+13.65)*43758.5453);
 function vertex(p,c){if(at+6>BUF.length)throw Error('ambient vertex limit');BUF.set(p,at);BUF.set(c,at+3);at+=6}
 function tri(a,b,c,col){vertex(a,col);vertex(b,col);vertex(c,col)}
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function box(x,y,z,l,h,w,col,a=0){const c=Math.cos(a),s=Math.sin(a),p=[];for(let j=0;j<8;j++){const X=(j&1?1:-1)*l/2,Z=(j&2?1:-1)*w/2;p.push([x+c*X-s*Z,y+(j&4?1:-1)*h/2,z+s*X+c*Z])} for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])quad(p[a],p[b],p[c],p[d],col)}
 function loc(r,a,y){return [r*Math.cos(a),y,r*Math.sin(a)]}
 function bird(t,i,sea=false,eagle=false){
  const a=t*(eagle?.115:sea?.17:.13)+i*2.17,r=eagle?18.6:sea?20.4+i*1.5:21.8+i*1.5,p=loc(r,a,eagle?8.2:sea?5.1+i*.55:8.25+i*.65),phase=t*(eagle?2.3:4.4)+i*2.1,glide=.35+.65*Math.pow(.5+.5*Math.sin(t*.45+i),3),flap=Math.sin(phase)*.36*glide,bank=.12*Math.sin(a*2),heading=a+Math.PI/2,c=Math.cos(heading),sn=Math.sin(heading),span=eagle?1.42:sea?.84:.55;
  p[1]+=.20*Math.sin(t*.75+i);const v=(x,y,z)=>[p[0]+c*x-sn*z,p[1]+y+bank*z,p[2]+sn*x+c*z],col=sea?palette.white:eagle?[.25,.16,.08]:palette.bird,tip=eagle?[.12,.075,.035]:palette.dark;
  for(const side of [-1,1]){const z=span*side,root=v(-.05,0,.07*side),el=v(.05,flap*.63,z*.52),tail=v(-.28,flap*.47,z*.48),end=v(-.20,flap,z),rear=v(-.43,flap*.95,z*.79);quad(root,el,tail,v(-.29,0,.08*side),col);quad(el,end,rear,tail,tip);tri(end,v(-.46,flap*.90,z*.93),rear,tip);}
  tri(v(.33,.055,0),v(-.29,.04,.12),v(-.29,.04,-.12),sea||eagle?[.84,.87,.87]:col);tri(v(-.27,0,0),v(-.53,0,.18),v(-.53,0,-.18),col);
  if(eagle)tri(v(.33,.05,0),v(.43,.005,0),v(.29,-.03,0),[.89,.53,.09]);
 }
 function movingPetals(t,r,n,sand=false){for(let i=0;i<n;i++){
  const age=frac(t/(sand?5.8+2.0*rng(i+50):7.6+3.5*rng(i+61))+rng(i+17)),a=TAU*rng(i+4)+age*(sand?.70:.40)+.07*Math.sin(age*TAU*2+i),p=loc(r+1.55*rng(i+32)+.16*Math.sin(age*TAU+i),a,sand?.35+1.2*Math.sin(Math.PI*age):1.35+(1-age)*3.5+.16*Math.sin(age*TAU*3+i));
  const ease=Math.min(1,age*10,(1-age)*10),d=(sand?.10:.15)*ease,rot=t*(1.5+rng(i+53))+i,dx=Math.cos(rot)*d,dz=Math.sin(rot)*d,lift=d*Math.sin(rot*1.7),col=sand?[.65+.19*rng(i),.39+.20*rng(i),.17+.15*rng(i)]:i%2?palette.petal:palette.petal2;
  const A=[p[0]-dx,p[1]-lift,p[2]-dz],B=[p[0]+dz*.65,p[1],p[2]-dx*.65],C=[p[0]+dx,p[1]+lift,p[2]+dz],D=[p[0]-dz*.55,p[1]+d*.32,p[2]+dx*.55];quad(A,B,C,D,col);
 }}
 function flames(t,r){for(let i=0;i<4;i++){
  const a=i*TAU/4+.58,p=loc(r,a,.18),f=.55+.45*Math.sin(t*4+i)*Math.sin(t*6.1+i),h=.46+.20*f;
  box(p[0],.13,p[2],.46,.22,.46,[.50,.31,.13],a);box(p[0],.66,p[2],.14,.93,.14,[.32,.19,.07],a);box(p[0],1.13,p[2],.43,.20,.43,palette.gold,a);
  for(let j=0;j<5;j++){let b=a+j*TAU/5,x=Math.cos(b)*.14,z=Math.sin(b)*.14,sway=.09*Math.sin(t*3.4+i+j*.56),y=1.24;tri([p[0]-x,y,p[2]-z],[p[0]+x,y,p[2]+z],[p[0]+sway,y+h*(.78+.22*Math.sin(j+t*4)),p[2]+.04*Math.sin(t*2+j)],[.96,.19+.24*f,.025]);tri([p[0]-x*.46,y+.02,p[2]-z*.46],[p[0]+x*.46,y+.02,p[2]+z*.46],[p[0]+sway*.4,y+h*.59,p[2]],palette.fireCore);}
  for(let j=0;j<3;j++){const age=frac(t*.64+i*.21+j*.31),d=.035*Math.sin(Math.PI*age),x=p[0]+.12*Math.sin(age*4+i),y=1.24+age*1.0,z=p[2]+.10*Math.cos(age*5+j);tri([x-d,y,z],[x+d,y,z],[x,y+d*2,z],palette.flame)}
 }}
 function palm(t,r,i){const a=i*TAU/4+.38,p=loc(r,a,0.05),height=1.8,sway=.10*Math.sin(t*1.4+i);box(p[0],p[1]+height/2,p[2],.16,height,.16,[.42,.25,.12]);const top=[p[0]+sway,height,p[2]];for(let j=0;j<6;j++){const b=j*TAU/6+.33*i,dx=Math.cos(b),dz=Math.sin(b),tx=top[0]+dx*.64,tz=top[2]+dz*.64;tri(top,[tx-dz*.19,top[1]-.23,tz+dx*.19],[tx+dz*.19,top[1]-.23,tz-dx*.19],j%2?palette.leaf:palette.leaf2);tri([tx-dz*.19,top[1]-.23,tz+dx*.19],[top[0]+dx*.94,top[1]-.57,top[2]+dz*.94],[tx+dz*.19,top[1]-.23,tz-dx*.19],palette.leaf)}}
 function blossom(t,r,i){const a=i*Math.PI+.42,p=loc(r,a,0),h=1.65,d=.08*Math.sin(t*1.25+i);box(p[0],h*.5,p[2],.14,h,.14,[.36,.20,.12]);for(let j=0;j<7;j++){let b=j*TAU/7,dx=Math.cos(b),dz=Math.sin(b),y=h+.15*Math.sin(j);const c=[p[0]+d+dx*.42,y,p[2]+dz*.42],c1=[c[0]+dx*.35,y-.16,c[2]+dz*.35],c2=[c[0]-dz*.24,y+.21,c[2]+dx*.24],c3=[c[0]+dz*.24,y+.21,c[2]-dx*.24];tri(c1,c2,c3,j%2?palette.petal:palette.petal2);tri(c1,c3,[c[0],y-.22,c[2]],palette.petal);tri(c1,[c[0],y-.22,c[2]],c2,palette.petal2)}}
 function banner(t,r,i){const a=i*TAU/4+.6,p=loc(r,a,0),h=3.15,dx=Math.cos(a+Math.PI/2),dz=Math.sin(a+Math.PI/2);box(p[0],h/2,p[2],.085,h,.085,palette.gold);box(p[0],.10,p[2],.28,.20,.28,palette.gold);
   const pos=(k,v)=>{const x=k*.14,wave=(.11*Math.sin(k*.68-t*2.1+i)+.035*Math.sin(k*1.8-t*3.4))*k/9;return [p[0]+dx*x+Math.cos(a)*wave,h-.18-v*(.87+.11*Math.sin(Math.PI*k/9)),p[2]+dz*x+Math.sin(a)*wave]};
   for(let k=0;k<9;k++){for(const [a,b,col] of [[0,.10,palette.gold],[.10,.90,[.60,.047,.025]],[.90,1,palette.gold]])quad(pos(k,a),pos(k+1,a),pos(k+1,b),pos(k,b),k===8?palette.gold:col);}
   // Gold sun motif follows the same cloth deformation.
   for(let k=3;k<6;k++)quad(pos(k,.34),pos(k+1,.34),pos(k+1,.65),pos(k,.65),[.82,.48,.10]);
 }
 function lantern(t,r,i){const a=i*TAU/4+.45,p=loc(r,a,1.72),phase=t*1.17+i*1.7,dx=.14*Math.sin(phase),dz=.07*Math.sin(phase*.76+i),glow=.86+.08*Math.sin(t*5.3+i)+.05*Math.sin(t*8.2+i*3);
  box(p[0],.98,p[2],.075,1.96,.075,palette.dark);box(p[0]+dx*.5,p[1]+.37,p[2]+dz*.5,.035,.48,.035,palette.gold);
  const x=p[0]+dx,y=p[1],z=p[2]+dz,ring=(a,r,dy)=>[x+r*Math.cos(a),y+dy,z+r*Math.sin(a)];
  for(let j=0;j<8;j++){const a=j*TAU/8,b=(j+1)*TAU/8,col=[.91*glow,.13*glow,.046*glow];quad(ring(a,.13,.19),ring(b,.13,.19),ring(b,.19,.02),ring(a,.19,.02),col);quad(ring(a,.19,.02),ring(b,.19,.02),ring(b,.13,-.19),ring(a,.13,-.19),[.95*glow,.20*glow,.055]);}
  box(x,y+.21,z,.26,.045,.26,palette.gold);box(x,y-.21,z,.23,.045,.23,palette.gold);box(x+dx*.28,y-.31,z+dz*.28,.028,.18,.028,palette.gold);
 }
 // V8: one reusable, smoothly colored 3D hovercar mesh; all traffic still uses the single ambient batch.
 const aeroCraft=(()=>{
   const mesh=[],TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
   const add=(v,c)=>mesh.push(...v,...c.map(clamp)),triangle=(a,b,c,ca,cb,cc)=>{add(a,ca);add(b,cb);add(c,cc)};
   const face=(a,b,c,d,ca,cb,cc,cd)=>{triangle(a,b,c,ca,cb,cc);triangle(a,c,d,ca,cc,cd)};
   // Tapered hull built from elliptical cross sections. Vertex colors provide a curved ceramic finish.
   const hull=[[-1.26,-.035,.02,.025],[-1.10,-.025,.34,.14],[-.71,0,.53,.205],[-.17,.018,.57,.225],[.42,.008,.54,.205],[.89,-.024,.42,.155],[1.17,-.047,.11,.06],[1.24,-.05,.012,.02]];
   const shell=(r,a)=>[r[0],r[1]+r[3]*Math.sin(a),r[2]*Math.cos(a)];
   const paint=a=>{const up=Math.sin(a),side=Math.cos(a),b=.60+.32*up+.09*side;return up<-.46?[.13+.11*b,.20+.14*b,.25+.16*b]:[b*.90,b*.96,b];};
   const N=12;
   for(let i=0;i<hull.length-1;i++)for(let j=0;j<N;j++){const a=j*TAU/N,b=(j+1)*TAU/N;face(shell(hull[i],a),shell(hull[i+1],a),shell(hull[i+1],b),shell(hull[i],b),paint(a),paint(a),paint(b),paint(b));}
   // Wraparound smoked glass canopy, curved from front windscreen into rear roofline.
   const canopy=[[-.88,.12,.36,.012],[-.67,.15,.415,.19],[-.30,.175,.445,.33],[.19,.17,.435,.31],[.60,.135,.375,.20],[.89,.075,.24,.012]];
   const cv=(r,a)=>[r[0],r[1]+r[3]*Math.sin(a),r[2]*Math.cos(a)];
   const glass=(a,x)=>{const shine=.018+.095*Math.pow(Math.max(0,Math.sin(a)),3)+.020*Math.max(0,Math.cos(a));return [shine*.44,shine*.9+.012,shine*1.55+.025];};
   for(let i=0;i<canopy.length-1;i++)for(let j=0;j<8;j++){const a=j*Math.PI/8,b=(j+1)*Math.PI/8;const rib=i===2&&j>=3&&j<=4,ca=rib?[.68,.76,.81]:glass(a,0),cb=rib?ca:glass(b,0);face(cv(canopy[i],a),cv(canopy[i+1],a),cv(canopy[i+1],b),cv(canopy[i],b),ca,ca,cb,cb);}
   // Twin recessed lift pods, blue-cyan emitter rims and narrow navigation strips.
   for(const side of [-1,1]){
    const pod=[[-.96,.035],[-.83,.15],[-.31,.16],[.54,.10],[.67,.016]];
    const pv=(r,a)=>[r[0],-.195+r[1]*Math.sin(a)*.63,side*.40+r[1]*Math.cos(a)];
    for(let i=0;i<pod.length-1;i++)for(let j=0;j<6;j++){const a=j*TAU/6,b=(j+1)*TAU/6,ca=j===3||j===4?[.012,.59,.85]:[.10,.17,.22];face(pv(pod[i],a),pv(pod[i+1],a),pv(pod[i+1],b),pv(pod[i],b),ca,ca,ca,ca);}
    const blue=[.02,.74,.98],white=[.72,.91,.98],red=[.75,.055,.018];
    face([.80,.020,side*.435],[1.12,-.03,side*.15],[1.08,-.062,side*.20],[.79,-.015,side*.45],white,blue,blue,white);
    face([-.82,-.015,side*.43],[-1.105,-.03,side*.30],[-1.11,-.07,side*.30],[-.82,-.055,side*.435],red,red,red,red);
    // Thin sapphire accent along the ceramic beltline.
    face([-.60,.035,side*.542],[.36,.03,side*.555],[.62,.015,side*.506],[-.60,.007,side*.55],blue,blue,[.02,.20,.36],[.02,.20,.36]);
   }
   return new Float32Array(mesh);
 })();
 function shuttle(t,i){
  const a=t*(i===1?.058:.070)+i*TAU/3+.25,r=23.7+i*1.4,p=loc(r,a,7.5+i*.92+.11*Math.sin(t*1.12+i)),h=a+Math.PI/2,c=Math.cos(h),sn=Math.sin(h);
  const bank=.12*Math.sin(a*1.4+i),bc=Math.cos(bank),bs=Math.sin(bank),pitch=.016*Math.cos(t*1.12+i),pc=Math.cos(pitch),ps=Math.sin(pitch);
  if(at+aeroCraft.length>BUF.length)throw Error('ambient vehicle capacity');
  for(let j=0;j<aeroCraft.length;j+=6){const x=aeroCraft[j],y=aeroCraft[j+1],z=aeroCraft[j+2],yy=y*bc-z*bs,zz=y*bs+z*bc,xx=x*pc-yy*ps,yyy=x*ps+yy*pc;BUF[at++]=p[0]+c*xx-sn*zz;BUF[at++]=p[1]+yyy;BUF[at++]=p[2]+sn*xx+c*zz;BUF[at++]=aeroCraft[j+3];BUF[at++]=aeroCraft[j+4];BUF[at++]=aeroCraft[j+5];}
 }

 function yacht(t,i){const a=t*.028+i*Math.PI,r=33+i*10,p=loc(r,a,.19+.07*Math.sin(t*1.25+i)),h=a+Math.PI/2,c=Math.cos(h),s=Math.sin(h),roll=.045*Math.sin(t*1.4+i),v=(x,y,z)=>[p[0]+c*x-s*z,p[1]+y+roll*z,p[2]+s*x+c*z];
  const hull=[[-1.05,-.36],[.55,-.36],[1.21,0],[.55,.36],[-1.05,.36]];for(let k=0;k<5;k++){const a=hull[k],b=hull[(k+1)%5];quad(v(a[0],.08,a[1]),v(b[0],.08,b[1]),v(b[0]*.9,-.22,b[1]*.66),v(a[0]*.9,-.22,a[1]*.66),palette.white);tri(v(a[0],.08,a[1]),v(b[0],.08,b[1]),v(0,.08,0),[.56,.66,.69]);}
  box(p[0],p[1]+.28,p[2],1.02,.36,.53,palette.blue,h);box(p[0],p[1]+.48,p[2],1.12,.105,.60,palette.white,h);box(p[0],p[1]+.59,p[2],.036,.18,.036,palette.white,h);
  for(let j=0;j<5;j++){const f=frac(t*.27+j*.2),x=-1.15-f*2.8,d=.36+f*.79,y=-.13+.012*j;for(const k of [-1,1])quad(v(x,y,k*d),v(x-.35,y,k*(d+.12)),v(x-.55,y,k*(d+.06)),v(x-.25,y,k*(d-.07)),[.65+f*.18,.83,.87]);}
 }
 function waterfall(t,i){const a=[-1.1,-2.16][i],r=12.76,normal=[Math.cos(a),Math.sin(a)],tangent=[-normal[1],normal[0]],v=(x,y,out=0)=>[(r+out)*normal[0]+x*tangent[0],y,(r+out)*normal[1]+x*tangent[1]];
  quad(v(-.65,-.04),v(.65,-.04),v(.72,-3.5,.5),v(-.72,-3.5,.5),[.10,.57,.73]);
  for(let k=0;k<10;k++){const x=-.59+k*.13,age=frac(t*(.7+k*.013)+rng(k+i*11)),y=-.08-age*3.30,w=.024+.012*Math.sin(Math.PI*age),o=.04+age*.5,len=.28+.4*rng(k+43);quad(v(x-w,y,o),v(x+w,y,o),v(x+w,Math.max(-3.5,y-len),o+.09),v(x-w,Math.max(-3.5,y-len),o+.09),k%3?[.32,.83,.93]:[.74,.94,.98]);}
 }
 function surf(t,r){for(let i=0;i<24;i++){const a=i*TAU/24+.035*Math.sin(t*.65+i);for(let j=0;j<2;j++){const f=frac(t*.29+j*.5+i*.13),rr=r+.5+f*.9,w=.09*Math.sin(Math.PI*f),col=[.65+.25*f,.84,.88];quad(loc(rr,a,.12),loc(rr,a+.09,.12),loc(rr+w,a+.09,.12),loc(rr+w,a,.12),col)}}}
 function build(id,t,reduce=false){at=0;if(id!=='future'||reduce)return BUF.subarray(0,0);const r=R[id]+2.3;t=Math.max(0,t);
  if(id==='sunstone'){movingPetals(t,R[id]+.94,44,true);flames(t,r+.7);for(let i=0;i<2;i++)palm(t,r+1.7,i);for(let i=0;i<3;i++)bird(t,i)}
  if(id==='future'){for(let i=0;i<3;i++)shuttle(t,i);for(let i=0;i<2;i++)waterfall(t,i) /* existing V7 train remains animated */}
  if(id==='coliseum'){for(let i=0;i<4;i++)banner(t,r+.5,i);bird(t,0,false,true);bird(t,1);}
  if(id==='jade'){movingPetals(t,R[id]+1.0,46);for(let i=0;i<4;i++)lantern(t,r+.5,i);for(let i=0;i<2;i++)blossom(t,r+1.8,i)}
  if(id==='paradise'){for(let i=0;i<2;i++)palm(t,r+1.8,i);for(let i=0;i<3;i++)bird(t,i,true);for(let i=0;i<2;i++)yacht(t,i);surf(t,20.7)}
  return BUF.subarray(0,at);
 }
 function draw(gl,u,id,t,reduce=false){const data=build(id,t,reduce);if(!data.length)return 0;if(ctx!==gl){ctx=gl;vao=gl.createVertexArray();vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,BUF.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,3,gl.FLOAT,false,24,12);gl.disableVertexAttribArray(1);gl.vertexAttrib3f(1,0,1,0);gl.disableVertexAttribArray(2);gl.vertexAttrib2f(2,0,0)}
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);gl.uniform1i(u.points,1);gl.uniform1i(u.kind,0);gl.uniform1f(u.scale,1);if(u.objectOffset!=null)gl.uniform3f(u.objectOffset,0,0,0);if(u.objectRot!=null)gl.uniform2f(u.objectRot,1,0);if(u.artFade!=null)gl.uniform1i(u.artFade,0);gl.depthMask(true);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,data.length/6);gl.bindVertexArray(null);return data.length/18;
 }
 return {build,draw,R,capacity:BUF.byteLength};
})();

/* JAYO ambient POLISHED LOW tier. One bounded dynamic batch, no images, no physics.
   World-space coordinates use the arena renderer's x/y/z convention (y up).
   Baked existing props remain static; added foliage/lantern/banner props are independent. */
const JAYOMapAmbient=(()=>{
 const TAU=Math.PI*2, R={sunstone:11.2,future:10.1,coliseum:10,jade:12.2,paradise:12};
 const palette={sand:[.89,.63,.29],flame:[1,.31,.055],fireCore:[1,.8,.21],bird:[.16,.23,.30],petal:[.96,.25,.49],petal2:[1,.59,.73],leaf:[.16,.51,.09],leaf2:[.28,.65,.13],white:[.91,.94,.96],gold:[.77,.46,.10],red:[.66,.035,.05],blue:[.035,.26,.58],cyan:[.015,.79,1],dark:[.03,.06,.09],lantern:[.91,.16,.07]};
 const MAX=8192,BUF=new Float32Array(MAX*6);let at=0,ctx=null,vao,vbo;
 const frac=x=>x-Math.floor(x),rng=i=>frac(Math.sin(i*91.731+13.65)*43758.5453);
 function vertex(p,c){if(at+6>BUF.length)throw Error('ambient vertex limit');BUF.set(p,at);BUF.set(c,at+3);at+=6}
 function tri(a,b,c,col){vertex(a,col);vertex(b,col);vertex(c,col)}
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function box(x,y,z,l,h,w,col,a=0){const c=Math.cos(a),s=Math.sin(a),p=[];for(let j=0;j<8;j++){const X=(j&1?1:-1)*l/2,Z=(j&2?1:-1)*w/2;p.push([x+c*X-s*Z,y+(j&4?1:-1)*h/2,z+s*X+c*Z])} for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])quad(p[a],p[b],p[c],p[d],col)}
 function loc(r,a,y){return [r*Math.cos(a),y,r*Math.sin(a)]}
 function bird(t,i,sea=false,eagle=false){
  const a=t*(eagle?.115:sea?.17:.13)+i*2.17,r=eagle?18.6:sea?20.4+i*1.5:21.8+i*1.5,p=loc(r,a,eagle?8.2:sea?5.1+i*.55:8.25+i*.65),phase=t*(eagle?2.3:4.4)+i*2.1,glide=.35+.65*Math.pow(.5+.5*Math.sin(t*.45+i),3),flap=Math.sin(phase)*.36*glide,bank=.12*Math.sin(a*2),heading=a+Math.PI/2,c=Math.cos(heading),sn=Math.sin(heading),span=eagle?1.42:sea?.84:.55;
  p[1]+=.20*Math.sin(t*.75+i);const v=(x,y,z)=>[p[0]+c*x-sn*z,p[1]+y+bank*z,p[2]+sn*x+c*z],col=sea?palette.white:eagle?[.25,.16,.08]:palette.bird,tip=eagle?[.12,.075,.035]:palette.dark;
  for(const side of [-1,1]){const z=span*side,root=v(-.05,0,.07*side),el=v(.05,flap*.63,z*.52),tail=v(-.28,flap*.47,z*.48),end=v(-.20,flap,z),rear=v(-.43,flap*.95,z*.79);quad(root,el,tail,v(-.29,0,.08*side),col);quad(el,end,rear,tail,tip);tri(end,v(-.46,flap*.90,z*.93),rear,tip);}
  tri(v(.33,.055,0),v(-.29,.04,.12),v(-.29,.04,-.12),sea||eagle?[.84,.87,.87]:col);tri(v(-.27,0,0),v(-.53,0,.18),v(-.53,0,-.18),col);
  if(eagle)tri(v(.33,.05,0),v(.43,.005,0),v(.29,-.03,0),[.89,.53,.09]);
 }
 function movingPetals(t,r,n,sand=false){for(let i=0;i<n;i++){
  const age=frac(t/(sand?5.8+2.0*rng(i+50):7.6+3.5*rng(i+61))+rng(i+17)),a=TAU*rng(i+4)+age*(sand?.70:.40)+.07*Math.sin(age*TAU*2+i),p=loc(r+1.55*rng(i+32)+.16*Math.sin(age*TAU+i),a,sand?.35+1.2*Math.sin(Math.PI*age):1.35+(1-age)*3.5+.16*Math.sin(age*TAU*3+i));
  const ease=Math.min(1,age*10,(1-age)*10),d=(sand?.10:.15)*ease,rot=t*(1.5+rng(i+53))+i,dx=Math.cos(rot)*d,dz=Math.sin(rot)*d,lift=d*Math.sin(rot*1.7),col=sand?[.65+.19*rng(i),.39+.20*rng(i),.17+.15*rng(i)]:i%2?palette.petal:palette.petal2;
  const A=[p[0]-dx,p[1]-lift,p[2]-dz],B=[p[0]+dz*.65,p[1],p[2]-dx*.65],C=[p[0]+dx,p[1]+lift,p[2]+dz],D=[p[0]-dz*.55,p[1]+d*.32,p[2]+dx*.55];quad(A,B,C,D,col);
 }}
 function flames(t,r){for(let i=0;i<4;i++){
  const a=i*TAU/4+.58,p=loc(r,a,.18),f=.55+.45*Math.sin(t*4+i)*Math.sin(t*6.1+i),h=.46+.20*f;
  box(p[0],.13,p[2],.46,.22,.46,[.50,.31,.13],a);box(p[0],.66,p[2],.14,.93,.14,[.32,.19,.07],a);box(p[0],1.13,p[2],.43,.20,.43,palette.gold,a);
  for(let j=0;j<5;j++){let b=a+j*TAU/5,x=Math.cos(b)*.14,z=Math.sin(b)*.14,sway=.09*Math.sin(t*3.4+i+j*.56),y=1.24;tri([p[0]-x,y,p[2]-z],[p[0]+x,y,p[2]+z],[p[0]+sway,y+h*(.78+.22*Math.sin(j+t*4)),p[2]+.04*Math.sin(t*2+j)],[.96,.19+.24*f,.025]);tri([p[0]-x*.46,y+.02,p[2]-z*.46],[p[0]+x*.46,y+.02,p[2]+z*.46],[p[0]+sway*.4,y+h*.59,p[2]],palette.fireCore);}
  for(let j=0;j<3;j++){const age=frac(t*.64+i*.21+j*.31),d=.035*Math.sin(Math.PI*age),x=p[0]+.12*Math.sin(age*4+i),y=1.24+age*1.0,z=p[2]+.10*Math.cos(age*5+j);tri([x-d,y,z],[x+d,y,z],[x,y+d*2,z],palette.flame)}
 }}
 // All four original capital tops, measured against Sunstone's baked mesh.
 const TEMPLE_FIRES=Object.freeze([[10.8,7.4702,-12.8,16384],[-10.8,7.4702,-12.8,1024],[12.9,7.4201,-5.2,32768],[-12.9,7.4201,-5.2,512]]);
 // The two monumental Sky Coliseum end-cap pillars, measured from props mesh.
 const COLISEUM_FIRES=Object.freeze([[11.3961,7.5002,-.2986,1],[-11.3961,7.5002,-.2986,16]]);
 const FIRE_SITES={sunstone:TEMPLE_FIRES,coliseum:COLISEUM_FIRES};
 function templeFire(t,hidden,id='sunstone'){
  const sites=FIRE_SITES[id]||[];
  for(let i=0;i<sites.length;i++){
   const [x,y,z,group]=sites[i];if(hidden&group)continue;
   const phase=i*1.73,N=14;
   const ring=(a,r,h)=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
   // Broader shallow bronze fire bowls fit entirely within the original capital.
   for(let j=0;j<N;j++){const a=j*TAU/N,b=(j+1)*TAU/N;
    quad(ring(a,.50,.015),ring(b,.50,.015),ring(b,1.02,.24),ring(a,1.02,.24),[.37,.14,.035]);
    quad(ring(a,1.02,.24),ring(b,1.02,.24),ring(b,.92,.30),ring(a,.92,.30),[.83,.46,.105]);
    quad(ring(a,.92,.30),ring(b,.92,.30),ring(b,.65,.10),ring(a,.65,.10),[.16,.065,.025]);
    tri(ring(a,.72,.12),ring(b,.72,.12),[x,y+.13,z],[.8+.13*Math.sin(t*6+j+phase),.13,.014]);
   }
   // Sparks follow the larger plume; size fades at both ends of each lifetime.
   for(let j=0;j<9;j++){
    const age=frac(t*(.52+.055*j)+rng(j+11+i*13)),a=j*2.39+phase;
    const px=x+Math.cos(a)*(.23+age*.86)+.18*Math.sin(t*1.9+j),pz=z+Math.sin(a)*(.23+age*.86),py=y+.71+age*3.72;
    const d=.044*Math.sin(Math.PI*age);
    tri([px-d,py,pz],[px+d,py,pz],[px,py+d*2,pz],[1,.40+.37*(1-age),.045]);
    tri([px,py,pz-d],[px,py,pz+d],[px,py+d*2,pz],[1,.51,.065]);
   }
  }
 }
 // Four camera-facing flame volumes. The fragment shader supplies rolling thermal
 // detail, soft edges and an emissive core. No image assets, sorting or overdraw
 // across the arena; six vertices per visible flame in one transparent batch.
 let fireVAO=null,fireVBO=null,fireContext=null;
 const fireData=new Float32Array(4*6*5);
 function drawTempleFlames(gl,u,id,angle,hidden,reduce){
  const sites=FIRE_SITES[id];if(!sites||reduce)return 0;
  const c=Math.cos(angle),s=Math.sin(angle);let j=0;
  const visible=sites.map((f,i)=>({f,i,depth:-s*f[0]+c*f[2]})).filter(({f})=>!(hidden&f[3])).sort((a,b)=>a.depth-b.depth);
  for(const {f:[x,y,z],i} of visible){
   for(const [U,V] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const d=(U-.5)*(id==='coliseum'?3.30:3.45);
    fireData.set([x+c*d,y+.16+V*(id==='coliseum'?3.68:3.92),z+s*d,U+i*2,V],j);j+=5;
   }
  }
  if(!j)return 0;
  if(fireContext!==gl){fireContext=gl;fireVAO=gl.createVertexArray();fireVBO=gl.createBuffer();gl.bindVertexArray(fireVAO);gl.bindBuffer(gl.ARRAY_BUFFER,fireVBO);gl.bufferData(gl.ARRAY_BUFFER,fireData.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,20,12);}
  gl.bindVertexArray(fireVAO);gl.bindBuffer(gl.ARRAY_BUFFER,fireVBO);gl.bufferSubData(gl.ARRAY_BUFFER,0,fireData.subarray(0,j));
  gl.uniform1f(u.scale,1);gl.uniform1i(u.flamePass,1);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,j/5);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1i(u.flamePass,0);gl.bindVertexArray(null);
  return j/15;
 }
 function palm(t,r,i){const a=i*TAU/4+.38,p=loc(r,a,0.05),height=1.8,sway=.10*Math.sin(t*1.4+i);box(p[0],p[1]+height/2,p[2],.16,height,.16,[.42,.25,.12]);const top=[p[0]+sway,height,p[2]];for(let j=0;j<6;j++){const b=j*TAU/6+.33*i,dx=Math.cos(b),dz=Math.sin(b),tx=top[0]+dx*.64,tz=top[2]+dz*.64;tri(top,[tx-dz*.19,top[1]-.23,tz+dx*.19],[tx+dz*.19,top[1]-.23,tz-dx*.19],j%2?palette.leaf:palette.leaf2);tri([tx-dz*.19,top[1]-.23,tz+dx*.19],[top[0]+dx*.94,top[1]-.57,top[2]+dz*.94],[tx+dz*.19,top[1]-.23,tz-dx*.19],palette.leaf)}}
 function blossom(t,r,i){const a=i*Math.PI+.42,p=loc(r,a,0),h=1.65,d=.08*Math.sin(t*1.25+i);box(p[0],h*.5,p[2],.14,h,.14,[.36,.20,.12]);for(let j=0;j<7;j++){let b=j*TAU/7,dx=Math.cos(b),dz=Math.sin(b),y=h+.15*Math.sin(j);const c=[p[0]+d+dx*.42,y,p[2]+dz*.42],c1=[c[0]+dx*.35,y-.16,c[2]+dz*.35],c2=[c[0]-dz*.24,y+.21,c[2]+dx*.24],c3=[c[0]+dz*.24,y+.21,c[2]-dx*.24];tri(c1,c2,c3,j%2?palette.petal:palette.petal2);tri(c1,c3,[c[0],y-.22,c[2]],palette.petal);tri(c1,[c[0],y-.22,c[2]],c2,palette.petal2)}}
 function banner(t,r,i){const a=i*TAU/4+.6,p=loc(r,a,0),h=3.15,dx=Math.cos(a+Math.PI/2),dz=Math.sin(a+Math.PI/2);box(p[0],h/2,p[2],.085,h,.085,palette.gold);box(p[0],.10,p[2],.28,.20,.28,palette.gold);
   const pos=(k,v)=>{const x=k*.14,wave=(.11*Math.sin(k*.68-t*2.1+i)+.035*Math.sin(k*1.8-t*3.4))*k/9;return [p[0]+dx*x+Math.cos(a)*wave,h-.18-v*(.87+.11*Math.sin(Math.PI*k/9)),p[2]+dz*x+Math.sin(a)*wave]};
   for(let k=0;k<9;k++){for(const [a,b,col] of [[0,.10,palette.gold],[.10,.90,[.60,.047,.025]],[.90,1,palette.gold]])quad(pos(k,a),pos(k+1,a),pos(k+1,b),pos(k,b),k===8?palette.gold:col);}
   // Gold sun motif follows the same cloth deformation.
   for(let k=3;k<6;k++)quad(pos(k,.34),pos(k+1,.34),pos(k+1,.65),pos(k,.65),[.82,.48,.10]);
 }
 function lantern(t,r,i){const a=i*TAU/4+.45,p=loc(r,a,1.72),phase=t*1.17+i*1.7,dx=.14*Math.sin(phase),dz=.07*Math.sin(phase*.76+i),glow=.86+.08*Math.sin(t*5.3+i)+.05*Math.sin(t*8.2+i*3);
  box(p[0],.98,p[2],.075,1.96,.075,palette.dark);box(p[0]+dx*.5,p[1]+.37,p[2]+dz*.5,.035,.48,.035,palette.gold);
  const x=p[0]+dx,y=p[1],z=p[2]+dz,ring=(a,r,dy)=>[x+r*Math.cos(a),y+dy,z+r*Math.sin(a)];
  for(let j=0;j<8;j++){const a=j*TAU/8,b=(j+1)*TAU/8,col=[.91*glow,.13*glow,.046*glow];quad(ring(a,.13,.19),ring(b,.13,.19),ring(b,.19,.02),ring(a,.19,.02),col);quad(ring(a,.19,.02),ring(b,.19,.02),ring(b,.13,-.19),ring(a,.13,-.19),[.95*glow,.20*glow,.055]);}
  box(x,y+.21,z,.26,.045,.26,palette.gold);box(x,y-.21,z,.23,.045,.23,palette.gold);box(x+dx*.28,y-.31,z+dz*.28,.028,.18,.028,palette.gold);
 }
 function shuttle(t,i){const a=t*.09+i*TAU/3,r=19.5+i*1.6,p=loc(r,a,7.8+i*.8+.17*Math.sin(t*1.6+i)),h=a+Math.PI/2,c=Math.cos(h),s=Math.sin(h),v=(x,y,z)=>[p[0]+c*x-s*z,p[1]+y,p[2]+s*x+c*z];
  for(let j=0;j<6;j++){let b=j*TAU/6,d=(j+1)*TAU/6;const ring=(x,a,rad)=>v(x,Math.sin(a)*rad*.50,Math.cos(a)*rad);quad(ring(-.61,b,.37),ring(.54,b,.37),ring(.54,d,.37),ring(-.61,d,.37),j===1?palette.blue:palette.white);tri(ring(.54,b,.37),v(.86,0,0),ring(.54,d,.37),palette.white);tri(ring(-.61,b,.37),ring(-.61,d,.37),v(-.81,0,0),palette.white);}
  box(p[0],p[1]+.14,p[2],.88,.16,.42,palette.blue,h);box(p[0],p[1]-.16,p[2],.85,.055,.45,palette.cyan,h);
 }
 // Three individually designed vessels. Build local meshes once; every frame only
 // applies a heading/roll transform and updates the shared ambient vertex batch.
 const BOAT_SPECS=[
  {length:2.5,beam:.86,r:30,phase:-.65,speed:.062,style:0},
  {length:4.52,beam:1.45,r:42,phase:1.22,speed:.037,style:1},
  {length:18.08,beam:4.65,r:56,phase:.30,speed:.025,style:2}
 ];
 const BOAT_MESHES=BOAT_SPECS.map(spec=>{
  const {length:L,beam:B,style}=spec, data=[];
  const white=[.94,.96,.94], pearl=[.78,.84,.86], navy=[.035,.11,.19], glass=[.08,.25,.37], teak=[.63,.41,.20], metal=[.57,.68,.72];
  const face=(a,b,c,col)=>{for(const p of [a,b,c])data.push(...p,...col)};
  const q=(a,b,c,d,col)=>{face(a,b,c,col);face(a,c,d,col)};
  const shade=(col,f)=>col.map(x=>x*f);
  const H=style===2?1.38:style===1?.62:.38;
  // Deep rounded hull, tapered bow and transom, with raised sheer and navy stripe.
  const stations=[[-.5,.72],[-.46,.91],[-.33,1],[-.05,1],[.2,.91],[.36,.65],[.45,.31],[.5,.025]];
  const rings=[[-.29,.27],[-.17,.63],[.01,.87],[.14,1],[.22,1.01],[.28,.99]];
  const p=(i,j,s)=>[stations[i][0]*L,(rings[j][0]+.11*Math.pow(Math.max(0,stations[i][0]*2),2))*H,s*stations[i][1]*B*.5*rings[j][1]];
  for(let i=0;i<stations.length-1;i++)for(const s of [-1,1]){
   for(let j=0;j<rings.length-1;j++)q(p(i,j,s),p(i+1,j,s),p(i+1,j+1,s),p(i,j+1,s),shade(j===2?navy:j===0?pearl:white,(s===1?.92:1)*(j===0?.78:j===1?.91:1)));
   if(s===1)q(p(i,5,-1),p(i+1,5,-1),p(i+1,5,1),p(i,5,1),style===0?pearl:teak);
  }
  for(let j=0;j<rings.length-1;j++)q(p(0,j,-1),p(0,j,1),p(0,j+1,1),p(0,j+1,-1),j===2?navy:pearl);
  // Rounded deckhouses made of beveled octagonal footprints, not box blocks.
  const oct=(cx,y,half,wide,bevel)=>[[-half+bevel,-wide],[half-bevel,-wide],[half,-wide+bevel],[half,wide-bevel],[half-bevel,wide],[-half+bevel,wide],[-half,wide-bevel],[-half,-wide+bevel]].map(([x,z])=>[cx+x,y,z]);
  function cabin(cx,y,len,width,height,windows,cap=true){
   const lo=oct(cx,y,len/2,width/2,Math.min(width*.19,len*.15)),mid=oct(cx-len*.045,y+height*.83,len*.45,width*.43,Math.min(width*.18,len*.14)),top=oct(cx-len*.045,y+height,len*.46,width*.46,Math.min(width*.19,len*.14));
   for(let j=0;j<8;j++){let k=(j+1)%8;q(lo[j],lo[k],mid[k],mid[j],shade(white,j===0?.84:1));q(mid[j],mid[k],top[k],top[j],pearl);face(top[j],top[k],[cx-len*.045,y+height,0],white);}
   // Individually separated dark windows, with pale jambs and blue upper reflection.
   for(const s of [-1,1])for(let j=0;j<windows;j++){
    const a=cx-len*.36+len*.71*j/windows,b=a+len*.71/windows*.80;
    const z0=s*(width*.49+.009),z1=s*(width*.445+.009),y0=y+height*.26,y1=y+height*.77;
    q([a,y0,z0],[b,y0,z0],[b-len*.025,y1,z1],[a-len*.025,y1,z1],glass);
    q([a,y0+(y1-y0)*.72,z0*.97],[b,y0+(y1-y0)*.72,z0*.97],[b-len*.025,y1,z1*1.003],[a-len*.025,y1,z1*1.003],[.26,.53,.64]);
   }
   const nose=lo[2][0]+.012,upper=mid[2][0]+.012;
   q([nose,y+height*.20,-width*.27],[nose,y+height*.20,width*.27],[upper,y+height*.77,width*.23],[upper,y+height*.77,-width*.23],navy);
   if(cap){const roof=oct(cx-len*.045,y+height+.045,len*.49,width*.49,Math.min(width*.19,len*.14));for(let j=0;j<8;j++){const k=(j+1)%8;q(top[j],top[k],roof[k],roof[j],white);face(roof[j],roof[k],[cx-len*.045,y+height+.045,0],white);}}
  }
  // Thin rails and posts use short cuboids, visible in silhouette even on mobile.
  function rail(x1,y1,z1,x2,y2,z2,r,col){
   const dx=x2-x1,dy=y2-y1,dz=z2-z1,d=Math.hypot(dx,dz)||1,ux=-dz/d*r,uz=dx/d*r;
   const a=[x1+ux,y1-r,z1+uz],b=[x1-ux,y1-r,z1-uz],c=[x2-ux,y2-r,z2-uz],d0=[x2+ux,y2-r,z2+uz],e=[a[0],y1+r,a[2]],f=[b[0],y1+r,b[2]],g=[c[0],y2+r,c[2]],h=[d0[0],y2+r,d0[2]];
   q(a,b,c,d0,col);q(e,h,g,f,col);q(a,d0,h,e,col);q(b,f,g,c,col);
  }
  const deck=H*.28;
  if(style===0){
   cabin(-L*.08,deck+.015,L*.50,B*.76,.31,2);
   rail(-L*.42,deck+.09,-B*.32,-L*.24,deck+.09,-B*.32,.012,metal);
   rail(-L*.42,deck+.09,B*.32,-L*.24,deck+.09,B*.32,.012,metal);
  }else if(style===1){
   cabin(-L*.05,deck,L*.67,B*.84,.55,4);cabin(-L*.10,deck+.60,L*.37,B*.60,.31,3);
   rail(-L*.13,deck+.95,0,-L*.13,deck+1.30,.012,.018,metal);
  }else{
   // Passenger cruiser: four terraced decks, rows of windows, bridge and twin funnels.
   cabin(-L*.025,deck,L*.82,B*.85,.84,14);
   cabin(-L*.075,deck+.88,L*.70,B*.77,.79,12);
   cabin(-L*.12,deck+1.71,L*.56,B*.67,.73,9);
   cabin(-L*.04,deck+2.49,L*.27,B*.58,.66,5);
   for(const z of [-B*.19,B*.19]){const x=-L*.27,base=deck+2.48;const a=oct(x,base,.44,.36,.10).map(p=>[p[0],p[1],p[2]+z]),b=oct(x-.12,base+.92,.36,.30,.08).map(p=>[p[0],p[1],p[2]+z]);for(let j=0;j<8;j++){const k=(j+1)%8;q(a[j],a[k],b[k],b[j],j%2?navy:glass);face(b[j],b[k],[x-.12,base+.92,z],navy);}}
   rail(-L*.035,deck+3.16,0,-L*.035,deck+4.05,.018,.035,metal);
   rail(-L*.095,deck+3.77,0,L*.012,deck+3.77,.018,.035,metal);
  }
  if(style>0)for(const s of [-1,1])for(let j=0;j<5;j++){
   const x=L*(.09+j*.065),z=s*B*(.43-j*.055),xx=x+L*.065,zz=z-s*B*.055,h=deck+.18;
   rail(x,h,z,xx,h,zz,.016*(style===2?2:1),white);
   rail(x,deck,z,x+.003,h,z,.013*(style===2?2:1),metal);
  }
  return new Float32Array(data);
 });
 function yacht(t,i){
  const spec=BOAT_SPECS[i],mesh=BOAT_MESHES[i],a=t*spec.speed+spec.phase,r=spec.r,p=loc(r,a,.11+.09*Math.sin(t*.85+i)),h=a+Math.PI/2,c=Math.cos(h),s=Math.sin(h),roll=.025*Math.sin(t*1.12+i),pitch=.014*Math.sin(t*.78+i);
  for(let j=0;j<mesh.length;j+=6){const x=mesh[j],y=mesh[j+1],z=mesh[j+2];vertex([p[0]+c*x-s*z,p[1]+y+roll*z+pitch*x,p[2]+s*x+c*z],[mesh[j+3],mesh[j+4],mesh[j+5]]);}
  // Foam streaks trail astern rather than teleporting or fading the vessel.
  const v=(x,y,z)=>[p[0]+c*x-s*z,y,p[2]+s*x+c*z],L=spec.length,B=spec.beam;
  for(let j=0;j<8;j++){const f=frac(t*.21+j/8),x=-L*.49-f*(i===2?9:3.8),d=B*.36+f*(i===2?2.9:1.0),y=.13+.004*j;
   for(const k of [-1,1]){const width=(.045+.09*f)*(i===2?2.0:1),l=.25+f*.55;quad(v(x,y,k*d),v(x-l,y,k*(d+width)),v(x-l-.16,y,k*(d+width*.63)),v(x-.16,y,k*(d-width*.35)),[.49+f*.21,.77+f*.09,.82+f*.09]);}}
 }
 function waterfall(t,i){const a=[-1.1,-2.16][i],r=12.76,normal=[Math.cos(a),Math.sin(a)],tangent=[-normal[1],normal[0]],v=(x,y,out=0)=>[(r+out)*normal[0]+x*tangent[0],y,(r+out)*normal[1]+x*tangent[1]];
  quad(v(-.65,-.04),v(.65,-.04),v(.72,-3.5,.5),v(-.72,-3.5,.5),[.10,.57,.73]);
  for(let k=0;k<10;k++){const x=-.59+k*.13,age=frac(t*(.7+k*.013)+rng(k+i*11)),y=-.08-age*3.30,w=.024+.012*Math.sin(Math.PI*age),o=.04+age*.5,len=.28+.4*rng(k+43);quad(v(x-w,y,o),v(x+w,y,o),v(x+w,Math.max(-3.5,y-len),o+.09),v(x-w,Math.max(-3.5,y-len),o+.09),k%3?[.32,.83,.93]:[.74,.94,.98]);}
 }
 function surf(t,r){for(let i=0;i<24;i++){const a=i*TAU/24+.035*Math.sin(t*.65+i);for(let j=0;j<2;j++){const f=frac(t*.29+j*.5+i*.13),rr=r+.5+f*.9,w=.09*Math.sin(Math.PI*f),col=[.65+.25*f,.84,.88];quad(loc(rr,a,.12),loc(rr,a+.09,.12),loc(rr+w,a+.09,.12),loc(rr+w,a,.12),col)}}}
 function build(id,t,reduce=false,hidden=0){at=0;if(!R[id]||reduce)return BUF.subarray(0,0);const r=R[id]+2.3;t=Math.max(0,t);
  if(id==='sunstone'){movingPetals(t,R[id]+.94,44,true);flames(t,r+.7);templeFire(t,hidden);for(let i=0;i<2;i++)palm(t,r+1.7,i);for(let i=0;i<3;i++)bird(t,i)}
  if(id==='future'){for(let i=0;i<3;i++)shuttle(t,i);for(let i=0;i<2;i++)waterfall(t,i) /* existing V7 train remains animated */}
  if(id==='coliseum'){templeFire(t,hidden,id);for(let i=0;i<4;i++)banner(t,r+.5,i);bird(t,0,false,true);bird(t,1);}
  if(id==='jade'){movingPetals(t,R[id]+1.0,46);for(let i=0;i<4;i++)lantern(t,r+.5,i);for(let i=0;i<2;i++)blossom(t,r+1.8,i)}
  if(id==='paradise'){for(let i=0;i<2;i++)palm(t,r+1.8,i);for(let i=0;i<3;i++)bird(t,i,true);for(let i=0;i<3;i++)yacht(t,i);surf(t,20.7)}
  return BUF.subarray(0,at);
 }
 function draw(gl,u,id,t,reduce=false,hidden=0){const data=build(id,t,reduce,hidden);if(!data.length)return 0;if(ctx!==gl){ctx=gl;vao=gl.createVertexArray();vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,BUF.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,3,gl.FLOAT,false,24,12);gl.disableVertexAttribArray(1);gl.vertexAttrib3f(1,0,1,0);gl.disableVertexAttribArray(2);gl.vertexAttrib2f(2,0,0)}
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);gl.uniform1i(u.points,1);gl.uniform1i(u.kind,0);gl.uniform1f(u.scale,1);if(u.objectOffset!=null)gl.uniform3f(u.objectOffset,0,0,0);if(u.objectRot!=null)gl.uniform2f(u.objectRot,1,0);if(u.artFade!=null)gl.uniform1i(u.artFade,0);gl.depthMask(true);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,data.length/6);gl.bindVertexArray(null);return data.length/18;
 }
 return {build,draw,drawTempleFlames,TEMPLE_FIRES,COLISEUM_FIRES,R,capacity:BUF.byteLength};
})();

/* JAYO 3D arenas. Draws a baked, unlit GLB behind the fighters, lined up with the 2D arena art.
   If WebGL or the download fails, a still of the same 3D arena is shown instead. */
window.JAYOArena3D=(()=>{
// Each arena keeps the camera its Blender scene was built for, measured on a 900-wide picture:
// f focal length, h height, d distance, y horizon line. pivot is the turning point between the fighters.
const VERSION='7',WIDTH=900,CX=450;
// Only Future City changes; keep the other arena caches intact.
const assetVersion=id=>id==='future'?'15':id==='coliseum'?'10':id==='jade'?'8':id==='paradise'?'9':VERSION;
const ARENA={
 sunstone:{f:640,h:3.9,d:17.5,y:120,pivot:5.2},
 future:{f:712,h:4.6,d:20.4,y:90,pivot:4.6},
 coliseum:{f:852,h:3.9,d:22.7,y:150,pivot:3.4},
 jade:{f:625,h:5.7,d:21.6,y:90,pivot:4.9},
 paradise:{f:583,h:5.57,d:22.5,y:70,pivot:4.9}
};
// Material names in the GLB that get a live shine on top of the baked light.
const KIND={gold:1,glass:2,water:3};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const clock=now=>reduced.matches?0:now;
let canvas,gl,prog,u={},current=null,box=null,yaw=0,up=0,raf=0,lastDraw=0,failed=false;
const status={ready:false,id:null,frames:0,error:null,triangles:0,previewId:null};
 // Opt-in benchmark data on the actual browser canvas. Keep normal rendering
 // free of diagnostic queries, sample buffers and additional RAF callbacks.
 const qaEnabled=typeof location!=='undefined'&&new URLSearchParams(location.search).get('arenaQA')==='1';
 let qa=null,qaLastRAF=0;
 const qaPush=(list,n)=>{if(Number.isFinite(n)&&n>=0){list.push(n);if(list.length>180)list.shift();}};
 const qaSummary=list=>{const a=[...list].sort((x,y)=>x-y),n=a.length;return {n,mean:n?+(a.reduce((x,y)=>x+y,0)/n).toFixed(2):null,p95:n?+a[Math.ceil(n*.95)-1].toFixed(2):null,max:n?+a[n-1].toFixed(2):null};};
 if(qaEnabled){const tick=now=>{if(qa&&qaLastRAF&&now-qaLastRAF<1500)qaPush(qa.raf,now-qaLastRAF);qaLastRAF=now;requestAnimationFrame(tick);};requestAnimationFrame(tick);}
 function qaPaint(start,w,h,dpr,draws,triangles){
  const mode=preview?'preview':'battle',key=[current.id,mode,w,h,dpr].join('|');
  if(qa?.key!==key){qa={key,mode,id:current.id,w,h,dpr,draws,triangles,interval:[],cpu:[],raf:[],last:0,updated:0,frames:0};qaLastRAF=0;}
  if(qa.last&&start-qa.last<1500)qaPush(qa.interval,start-qa.last);
  qa.last=start;qaPush(qa.cpu,performance.now()-start);qa.frames++;qa.draws=Math.max(qa.draws,draws);qa.triangles=Math.max(qa.triangles,triangles);
  if(start-qa.updated>=400||qa.frames===1){qa.updated=start;
   canvas.dataset.qa=JSON.stringify({id:qa.id,mode:qa.mode,w:qa.w,h:qa.h,dpr:qa.dpr,frames:qa.frames,draws:qa.draws,triangles:qa.triangles,intervalMs:qaSummary(qa.interval),cpuSubmitMs:qaSummary(qa.cpu),browserRafMs:qaSummary(qa.raf),glError:gl.getError(),contextLost:gl.isContextLost(),loadMs:status.loadMs??null,cutawayMask:status.cutawayMask});
  }
 }
const VS=`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in vec2 uv;layout(location=3) in vec3 light;
uniform float scale;uniform highp int panoLayer;uniform vec3 objectOffset;uniform vec2 objectRot;uniform vec4 cam;uniform vec4 proj;uniform vec2 rot;uniform vec2 orbitCenter;uniform vec2 viewShift;uniform vec2 tip;uniform vec4 pull;out highp vec2 t;out vec3 n;out vec3 v;out vec3 w;out vec3 col;
void main(){col=mix(light*12.92,1.055*pow(max(light,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,light));vec3 p=pos*scale; if(panoLayer==1)p.y=p.y>0.?148.:-110.;p=vec3(objectRot.x*p.x+objectRot.y*p.z,p.y,-objectRot.y*p.x+objectRot.x*p.z)+objectOffset;t=uv;w=p;
 // turn the world about the point between the fighters, then view straight along -z
 vec3 q=vec3(p.x-orbitCenter.x,p.y,p.z-orbitCenter.y);q=vec3(rot.x*q.x+rot.y*q.z,q.y,-rot.y*q.x+rot.x*q.z);q.xz+=orbitCenter+viewShift;
 vec3 objNormal=vec3(objectRot.x*nor.x+objectRot.y*nor.z,nor.y,-objectRot.y*nor.x+objectRot.x*nor.z);n=vec3(rot.x*objNormal.x+rot.y*objNormal.z,objNormal.y,-rot.y*objNormal.x+rot.x*objNormal.z);
 // raise the camera around the same point
 q=vec3(q.x,q.y*tip.x-(q.z-cam.z)*tip.y,cam.z+q.y*tip.y+(q.z-cam.z)*tip.x);
 float z=cam.y-q.z;v=vec3(q.x,q.y-cam.x,q.z-cam.y);
 gl_Position=vec4(proj.x*q.x+proj.y*z,proj.z*(q.y-cam.x)+proj.w*z,z-.6,z);
 gl_Position.xy=gl_Position.xy*pull.x+pull.yz*z;}`;
const FS=`#version 300 es
precision mediump float;in highp vec2 t;in vec3 n;in highp vec3 v;in highp vec3 w;in vec3 col;uniform int ambientFuture;uniform int futureScene;uniform highp int panoLayer;uniform int artFade;uniform int points;uniform sampler2D map;uniform sampler2D backgroundTrainMap;uniform int hasBackgroundTrain;uniform int kind;uniform int buildingFinish;uniform highp vec2 rot;uniform highp float time;out vec4 o;
void main(){vec3 c=points==1?col:texture(map,points==2?t*32.:t).rgb;if(points==2)c*=col;
 if(panoLayer==1){ // One continuous backdrop; reproject original vertical UVs rather than stretching the city.
   highp float py=clamp((87.-w.y+12.)/159.,0.001,.999);
   highp float px=fract(t.x);
   c=texture(map,vec2(t.x,py)).rgb;
   // V12: distant maglev enters and leaves enclosed stations; no opacity ramp.
   // Depth-tested foreground 3D structures still occlude it naturally.
   if(hasBackgroundTrain==1){
     highp float X=px*1774.,Y=py*887.;
     highp float center=700.-mod(time*27.+240.,790.);
     highp float sx=(X-center)/154.+.5;
     if(sx>0.&&sx<1.&&X>170.&&X<610.){
       // The painted rail rises gently into its long shallow crest and bends down at each end.
       highp float d=X-365.;
       highp float railY=449.+(d<0.?.00096:.00042)*d*d;
       highp float sy=(Y-(railY-22.))/22.;
       highp float leftLip=172.+max(0.,railY-Y-12.)*.35;
       highp float rightLip=608.-max(0.,railY-Y-12.)*.30;
       if(sy>0.&&sy<1.&&X>=leftLip&&X<=rightLip){
         vec4 train=texture(backgroundTrainMap,vec2(sx,sy));
         c=mix(c,train.rgb,train.a);
       }
     }
   }
   // Fill beyond the texture's top using its exact upper sky color, no new cloud geometry.
 }
 if(kind==1){vec3 r=reflect(normalize(v),normalize(n));
  float s=pow(max(dot(r,normalize(vec3(.62,.72,.35))),0.),14.);float band=smoothstep(.05,.45,r.y)*.16;c+=c*band+vec3(1.,.86,.55)*s*.5;}
 else if(kind==2){vec3 r=reflect(normalize(v),normalize(n));
  float s=pow(max(dot(r,normalize(vec3(.5,.6,.62))),0.),20.);c+=vec3(.55,.75,.9)*smoothstep(-.1,.9,r.y)*.22+vec3(1.)*s*.35;}
 else if(kind==3){
  highp float far=length(v);float fade=1./(1.+far*.012);
  if(abs(normalize(n).y)<.8){ // falling water: streaks running down
   highp float x=w.x*5.+w.z*3.;float s=sin(x*2.3+sin(w.y*1.3+time*5.))*.5+sin(x*5.1+w.y*.7+time*7.)*.3+sin(w.y*3.+time*9.+x)*.2;c+=vec3(.9,1.,1.)*s*.16;}
  else{ // flat water: drifting light net
   highp vec2 q=w.xz*.62;q+=vec2(sin(q.y*1.7+time*.7),sin(q.x*1.5-time*.6))*.45;
   float a=1.-abs(sin(q.x*1.9+sin(q.y*1.3+time*.4)));float b=1.-abs(sin(q.y*2.1+sin(q.x*1.6-time*.5)));
   c+=vec3(.55,.95,1.)*(pow(a,5.)+pow(b,5.))*.2*fade;c*=1.+.07*sin(w.x*.35+w.z*.21+time*.3)*fade;}
 }
 else if(kind==4){
  highp float dist=length(v);
  float fade=1./(1.+dist*.018);
  vec3 nn=normalize(n);
  float shimmer=pow(max(dot(reflect(normalize(v),nn),normalize(vec3(.45,.85,.24))),0.),24.);
  highp float glint=sin(w.x*1.45+w.z*.84+time*.85+sin(w.z*.37+time*.28))*.5+.5;
  c+=vec3(.40,.74,.88)*shimmer*.22*fade;
  c+=vec3(.12,.24,.28)*pow(glint,9.)*.20*fade;
 }
 // V7 lightweight glazing finish. Floor and artwork are textured, so untouched.
 if(futureScene==1&&buildingFinish==0&&points==1&&kind==0&&c.b>c.r*1.65&&c.g<c.b*.92&&c.b<.88&&abs(normalize(n).y)<.55&&length(w.xz)>15.0){
  highp float d=length(v);float fade=1.-smoothstep(45.,100.,d);
  highp vec2 grid=vec2((w.x-w.z)*.62,w.y*.76);
  highp vec2 edge=min(fract(grid),1.-fract(grid));
  highp vec2 aa=max(fwidth(grid),vec2(.006));
  float joint=max(1.-smoothstep(.018,.018+aa.x,edge.x),1.-smoothstep(.019,.019+aa.y,edge.y))*fade;
  vec3 rr=reflect(normalize(v),normalize(n));
  float shine=pow(max(dot(rr,normalize(vec3(.45,.7,.55))),0.),20.);
  c=mix(c,c*.68+vec3(.07,.095,.11),joint*.52)+vec3(.22,.32,.4)*shine*.32*fade;
 }
 if(futureScene==1&&buildingFinish==0&&points==1&&kind==0&&panoLayer==0&&length(w.xz)>10.85){
   vec3 nn=normalize(n);float pearl=smoothstep(.55,.90,min(c.r,min(c.g,c.b)))*(1.-smoothstep(.06,.24,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))));
   float gloss=pow(max(dot(reflect(normalize(v),nn),normalize(vec3(.44,.76,.34))),0.),18.);
   c=mix(c,c*.91+vec3(.07,.085,.10)+vec3(.18,.20,.23)*gloss,pearl*.70);
 }

 // V15: richer architectural glass and ceramic — only nearby city meshes.
 if((buildingFinish==1||buildingFinish==3)&&points==1){
   vec3 nn=normalize(n),viewDir=normalize(-v);
   vec3 wn=vec3(rot.x*nn.x-rot.y*nn.z,nn.y,rot.y*nn.x+rot.x*nn.z);
   vec3 sun=normalize(vec3(-.48,.76,.43));
   float daylight=dot(wn,sun)*.5+.5;
   float saturated=smoothstep(.08,.22,c.b-c.r);
   float glass=saturated*smoothstep(.025,.13,c.b-c.g)*(1.-smoothstep(.52,.83,abs(nn.y)));
   float accent=saturated*smoothstep(.62,.81,c.g)*(1.-smoothstep(.09,.22,c.r));
   float pearl=smoothstep(.40,.67,min(c.r,min(c.g,c.b)))*(1.-smoothstep(.09,.19,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))));
   float grazing=1.-clamp(abs(dot(nn,viewDir)),0.,1.);
   vec3 refl=reflect(-viewDir,nn);
   vec3 sunView=vec3(rot.x*sun.x+rot.y*sun.z,sun.y,-rot.y*sun.x+rot.x*sun.z);
   float glint=pow(max(dot(refl,sunView),0.),15.);
   float sky=smoothstep(-.34,.60,refl.y);
   highp float horizontal=mix(w.x,w.z,smoothstep(.25,.75,abs(wn.x)));
   // Different window rhythm for signature tower and smaller towers. Fine seams fade before aliasing.
   highp vec2 grid=vec2(horizontal*(buildingFinish==3?.59:.72),w.y*(buildingFinish==3?.67:.77));
   highp vec2 fw=max(fwidth(grid),vec2(.003));
   float detail=1.-smoothstep(.12,.44,max(fw.x,fw.y));
   highp vec2 uvCell=fract(grid),edge=min(uvCell,1.-uvCell);
   if(glass>.025){
      float mullion=max(1.-smoothstep(.016,.016+fw.x,edge.x),1.-smoothstep(.019,.019+fw.y,edge.y))*detail;
      float trim=max(1.-smoothstep(.056,.056+fw.x,edge.x),1.-smoothstep(.048,.048+fw.y,edge.y))*detail;
      float panel=fract(dot(floor(grid),vec2(.3819,.6181)));
      float sheen=1.-smoothstep(.085,.37,abs(fract(horizontal*.115+w.y*.006)-.49));
      float paneGrad=smoothstep(.04,.85,uvCell.y);
      float skyline=smoothstep(.12,.32,fract(w.y*.071+horizontal*.015))*(1.-smoothstep(.53,.79,fract(w.y*.071+horizontal*.015)));
      vec3 gc=c*(.77+.25*daylight+.17*panel)+vec3(.015,.055,.09);
      gc+=mix(vec3(.013,.037,.068),vec3(.065,.20,.28),sky)*(.38+.65*grazing*grazing);
      gc+=vec3(.055,.165,.23)*sheen+vec3(.065,.13,.18)*skyline*.55;
      gc+=vec3(-.015,.018,.06)*paneGrad*detail+vec3(.43,.72,.86)*glint*.30;
      gc=mix(gc,gc*.65+vec3(.033,.062,.087),trim*.70);
      gc=mix(gc,vec3(.48,.64,.71)*(.64+.36*daylight),mullion*.57);
      c=mix(c,gc,glass*(1.-accent*.74));
   }
   // Ceramic cladding has small bevel-like panel joins and a broad satin highlight.
   float ceramicEdge=(1.-smoothstep(.012,.012+fw.y,edge.y))*detail;
   float ceramSatin=pow(max(dot(refl,sunView),0.),5.);
   vec3 pc=c*(.85+.18*daylight)+vec3(.028,.048,.067)*(1.-daylight)+vec3(.16,.18,.19)*ceramSatin*.42;
   pc=mix(pc,pc*.80,ceramicEdge*.40*(1.-abs(nn.y)));
   c=mix(c,pc,pearl*.87);
   c=mix(c,c*1.04+vec3(.008,.048,.058)*(0.7+grazing*.3),accent*.75);
 }
 // Sculpted maglev: directional pearl highlight, dark panoramic glass, cyan light channel.
 if(buildingFinish==2&&points==1){
   vec3 nn=normalize(n),vn=normalize(-v),rr=reflect(-vn,nn);
   vec3 sun=normalize(vec3(-.48,.76,.43));
   vec3 sunView=vec3(rot.x*sun.x+rot.y*sun.z,sun.y,-rot.y*sun.x+rot.x*sun.z);
   float light=.50+.50*dot(nn,sunView);
   float fres=1.-clamp(abs(dot(nn,vn)),0.,1.);
   float spec=pow(max(dot(rr,sunView),0.),20.);
   float sky=smoothstep(-.2,.68,rr.y);
   float glass=smoothstep(.08,.30,c.b-c.r)*(1.-smoothstep(.6,.85,c.g));
   float cyan=smoothstep(.58,.85,c.g)*(1.-smoothstep(.12,.30,c.r));
   vec3 coat=c*(.82+.22*light)+vec3(.03,.05,.07)*(1.-light)+vec3(.22,.28,.32)*spec;
   vec3 windows=c*(.70+.28*light)+mix(vec3(.008,.03,.06),vec3(.085,.20,.28),sky)*(.55+.45*fres*fres)+vec3(.15,.26,.34)*spec;
   c=mix(coat,windows,glass*(1.-cyan));
   c=mix(c,c*1.13+vec3(.025,.06,.06),cyan*.75);
 }
 if(ambientFuture==1&&points==1&&c.g>.55&&c.b>.75&&c.r<.28&&abs(normalize(n).y)<.8){c*=.94+.06*sin(time*1.7+w.x*.15);}
 o=vec4(clamp(c,0.,1.),artFade==1?smoothstep(0.,.16,t.x)*(1.-smoothstep(.84,1.,t.x)):1.);}`;
const MAP_VS=`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in vec2 uv;layout(location=3) in vec3 light;layout(location=4) in float stoneMask;
uniform highp int sunstoneSky;uniform float scale;uniform vec4 cam;uniform vec4 proj;uniform vec2 rot;uniform vec2 orbitCenter;uniform vec2 viewShift;uniform vec2 tip;uniform vec4 pull;out vec2 t;out vec3 n;out vec3 v;out vec3 w;out vec3 col;out vec3 wn;flat out float stoneFlag;
void main(){stoneFlag=stoneMask;if(sunstoneSky==1){t=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;gl_Position=vec4(t,1.,1.);n=v=w=col=wn=vec3(0.);return;}col=mix(light*12.92,1.055*pow(max(light,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,light));vec3 p=pos*scale;t=uv;w=p;wn=nor;
 // turn the world about the point between the fighters, then view straight along -z
 vec3 q=vec3(p.x-orbitCenter.x,p.y,p.z-orbitCenter.y);q=vec3(rot.x*q.x+rot.y*q.z,q.y,-rot.y*q.x+rot.x*q.z);q.xz+=orbitCenter+viewShift;
 n=vec3(rot.x*nor.x+rot.y*nor.z,nor.y,-rot.y*nor.x+rot.x*nor.z);
 // raise the camera around the same point
 q=vec3(q.x,q.y*tip.x-(q.z-cam.z)*tip.y,cam.z+q.y*tip.y+(q.z-cam.z)*tip.x);
 float z=cam.y-q.z;v=vec3(q.x,q.y-cam.x,q.z-cam.y);
 gl_Position=vec4(proj.x*q.x+proj.y*z,proj.z*(q.y-cam.x)+proj.w*z,z-.6,z);
 gl_Position.xy=gl_Position.xy*pull.x+pull.yz*z;}`;
const MAP_FS=`#version 300 es
precision mediump float;in vec2 t;in vec3 n;in highp vec3 v;in highp vec3 w;in vec3 col;in vec3 wn;flat in float stoneFlag;uniform highp int sunstoneSky;uniform highp int flamePass;uniform highp vec4 proj;uniform highp vec4 pull;uniform highp vec2 tip;uniform int points;uniform sampler2D map;uniform sampler2D jadeDetail;uniform int kind;uniform highp float time;out vec4 o;
highp float fireHash(highp vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
highp float fireNoise(highp vec2 p){highp vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fireHash(i),fireHash(i+vec2(1,0)),f.x),mix(fireHash(i+vec2(0,1)),fireHash(i+vec2(1,1)),f.x),f.y);}
// Static 3D microtexture: world-anchored, so rock veins cannot slide when rotating.
highp float stoneHash(highp vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yxz+19.19);return fract((p.x+p.y)*p.z);}
highp float stoneNoise(highp vec3 p){
 highp vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(stoneHash(i),stoneHash(i+vec3(1,0,0)),f.x),mix(stoneHash(i+vec3(0,1,0)),stoneHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(stoneHash(i+vec3(0,0,1)),stoneHash(i+vec3(1,0,1)),f.x),mix(stoneHash(i+vec3(0,1,1)),stoneHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
 if(flamePass==1){
  highp float seed=floor(t.x*.5)*17.31;
  highp float y=t.y,x=(fract(t.x)*2.-1.);
  highp float tt=time+seed;
  highp vec2 p=vec2(x,y);
  highp float large=fireNoise(vec2(x*2.1+seed,y*3.2-tt*1.5));
  highp float fine=fireNoise(vec2(x*6.+seed,y*9.-tt*3.3));
  highp float curl=(fireNoise(vec2(seed+2.8,y*3.6-tt*1.2))-.5)*(.16+.52*y);
  highp float width=(.49+.24*smoothstep(0.,.16,y))*(1.-smoothstep(.10,1.02,y))+.042;
  highp float field=width-abs(x+curl)+(large-.51)*(.12+.36*y)+(fine-.5)*(.04+.17*y);
  highp float tipShape=1.-smoothstep(.69+.24*large,.96+.04*large,y);
  highp float body=smoothstep(-.09,.075,field)*tipShape;
  highp float halo=smoothstep(-.24,-.01,field)*.19*tipShape;
  highp float base=smoothstep(0.,.035,y);
  highp float heat=clamp((field+.1)*1.5+(fine-.5)*.42+(large-.5)*.34-y*.22,0.,1.);
  vec3 red=vec3(.97,.16,.018),gold=vec3(1.,.66,.09),white=vec3(1.,.97,.65);
  vec3 color=mix(red,gold,smoothstep(.05,.55,heat));
  color=mix(color,white,smoothstep(.46,.88,heat)*(1.-smoothstep(.62,.96,y)));
  highp float alpha=base*max(body*.97,halo);
  if(alpha<.015)discard;
  o=vec4(color,alpha);return;
 }
 // Same baked Sunstone gradient, sampled by world elevation on an infinite sky.
 // No finite dome edge, texture wrap seam or camera-translation parallax.
 if(sunstoneSky==1){
  highp vec2 ndc=(t-pull.yz)/pull.x;
  highp vec2 ray=(ndc-proj.yw)/proj.xz;
  highp vec3 d=vec3(ray.x,tip.x*ray.y-tip.y,-tip.y*ray.y-tip.x);
  highp float skyV=clamp(.95-1.55*(normalize(d).y+.031),.002,.998);
  o=vec4(texture(map,vec2(.5,skyV)).rgb,1.);return;
 }
 vec3 c=points==1?col:texture(map,points==2?t*32.:t).rgb;if(points==2)c*=col;
 // Only the ten verified floating limestone cliff bodies get the rock finish.
 // Preserve baked shadows and material colors, then add mineral strata and grain.
 if(stoneFlag>.75){
  highp float macro=stoneNoise(w*.32);
  highp float rock=stoneNoise(w*1.35+vec3(macro*.6,0.,macro*.5));
  highp float grain=stoneNoise(w*5.6);
  highp float strata=sin(6.28318*(w.y*.77+macro*.95+rock*.19));
  highp float seams=(1.-smoothstep(.018,.075,abs(strata)))*smoothstep(.38,.68,macro)*.12;
  highp float fracture=(1.-smoothstep(.012,.07,abs(rock-.50)))*smoothstep(.33,.64,macro);
  highp float fineFade=1.-smoothstep(.12,.6,length(fwidth(w*5.6)));
  highp float mottling=.31*(rock-.5)+.24*(macro-.5)+.38*(grain-.5)*fineFade+.075*strata-seams-.15*fracture;
  float lum=dot(c,vec3(.2126,.7152,.0722));
  vec3 limestone=mix(c,lum*vec3(1.08,1.035,.965),.46);
  // Broad weathered pale mineral deposits with darker cavities and fractured seams.
  c=limestone*(1.+mottling)+vec3(.085,.072,.047)*smoothstep(.65,.92,macro);
 }
 if(stoneFlag>.25&&stoneFlag<.75){
  highp float broad=stoneNoise(w*vec3(.25,.11,.25));
  highp float ribs=stoneNoise(w*vec3(1.10,.20,1.10)+broad*.8);
  highp float fine=stoneNoise(w*3.6);
  highp float strata=sin(w.y*1.8+broad*8.+ribs*1.6);
  highp float cracks=1.-smoothstep(.025,.095,abs(ribs-.49));
  highp float grain=1.-smoothstep(.18,.85,length(fwidth(w*3.6)));
  vec3 stone=mix(c,c*vec3(.89,1.04,.98),.45);
  stone*=1.+.24*(broad-.5)+.31*(ribs-.5)+.09*strata-.13*cracks+.46*(fine-.5)*grain;
  c=mix(stone,stone*vec3(.89,1.06,.84),smoothstep(.61,.84,broad)*.40);
 }
 if(kind==5||(stoneFlag>.1&&stoneFlag<.25)){
  highp float marble=stoneNoise(w*1.5);
  highp float vein=1.-smoothstep(.02,.10,abs(sin(w.x*1.25+w.y*.72+w.z*.81+marble*3.5)));
  if(kind!=5)c=mix(c,vec3(.79,.79,.77),.26);
  c*=1.-.045*vein+.05*(marble-.5);
 }
 if(kind==9){
  // Mipmapped flow tile, sampled in world space; no per-fragment hash loops.
  float stream=texture(jadeDetail,vec2((w.x*.73+w.z*.54)*.25,w.y*.13+time*.16)).b;
  float threads=texture(jadeDetail,vec2((w.x+w.z*.6)*.55,w.y*.24+time*.31)).b;
  c=mix(c,vec3(.91,.97,1.),smoothstep(.39,.74,stream)*.58+.15*threads);
  c=mix(c,vec3(.64,.77,.82),smoothstep(55.,125.,length(v))*.30);
 }
 if(kind==10){
  // Limestone fractures and mineral deposits baked by Blender, two directional samples.
  // Two crossed world-space projections: vertical mineral seams plus broken
  // sediment layers. Their intersecting patterns avoid one flat striped plane.
  vec2 p=vec2((w.x*.82+w.z*.58)*.16+w.y*.012,w.y*.09);
  float rock=texture(jadeDetail,p).r;
  float coarse=texture(jadeDetail,vec2((w.x*.47-w.z*.88)*.067-w.y*.018,w.y*.044)+vec2(.31,.27)).r;
  float shade=.76+.29*rock+.19*coarse;
  c*=shade;
  float moss=smoothstep(.04,.16,c.g-c.r);
  c+=vec3(.075,.056,.035)*smoothstep(.58,.83,rock)*(1.-moss);
  // Atmospheric depth, restrained at near cliffs; a warm distant valley rather than sky.
  float d=length(v);
  c=mix(c,vec3(.54,.63,.71),smoothstep(58.,137.,d)*.43);
  c=mix(c,vec3(.76,.78,.78),(1.-smoothstep(-22.,0.,w.y))*smoothstep(34.,86.,d)*.43);
 }
 if(kind==11){
  float leaf=texture(jadeDetail,vec2(w.x*.53+w.z*.37,w.y*.48)).g;
  c*=.75+.58*leaf;
  c+=vec3(.095,.11,.018)*smoothstep(.54,.82,leaf);
  c=mix(c,vec3(.54,.62,.64),smoothstep(62.,136.,length(v))*.32);
 }
 if(kind==12){
  // Original temple geometry; individual roof tiles, wood grain and stone microtexture.
  // Hue selectors exclude flowers, foliage, gold and windows. World projection keeps
  // the ceramic pattern stationary under the camera orbit.
  float horiz=abs(wn.x)>abs(wn.z)?w.z:w.x;
  float detail=texture(jadeDetail,vec2(horiz*.40,w.y*.47)).g;
  float roof=smoothstep(.025,.095,c.g-c.r)*smoothstep(-.02,.07,c.b-c.r)*smoothstep(.10,.40,abs(wn.y));
  float timber=smoothstep(.06,.20,c.r-c.g)*smoothstep(-.03,.10,c.g-c.b)*(1.-smoothstep(.72,.90,c.r))* (1.-smoothstep(.38,.65,c.g));
  float uTile=horiz*3.8;float a=fract(uTile);
  float rib=smoothstep(.03,.19,a)*(1.-smoothstep(.69,.94,a));
  float line=smoothstep(.025,.10,abs(fract(w.y*2.65+.22*a)-.5));
  vec3 ceramic=c*(.66+.35*rib+.14*line+.18*detail)+vec3(.023,.047,.039)*rib;
  c=mix(c,ceramic,roof*.95);
  float grain=texture(jadeDetail,vec2(horiz*.8,w.y*.17)).r;
  c=mix(c,c*(.66+.48*grain+.20*detail)+vec3(.028,.010,.005)*detail,timber*.91);
  float green=smoothstep(.04,.16,c.g-c.r)*smoothstep(.045,.18,c.g-c.b);
  float blossom=smoothstep(.08,.24,c.r-c.g)*smoothstep(.025,.14,c.b-c.g)*smoothstep(.30,.60,c.r);
  c*=1.+green*(.63*(detail-.50))+blossom*(.54*(detail-.50));
  c+=vec3(.09,.045,.045)*blossom*smoothstep(.55,.80,detail);
  float metal=smoothstep(.11,.28,c.r-c.b)*smoothstep(.07,.22,c.g-c.b)*smoothstep(.38,.68,c.r);
  float glint=pow(max(0.,dot(normalize(wn),normalize(vec3(-.45,.72,.50)))),7.);
  c+=vec3(.065,.040,.012)*metal*glint;
 }
 if(kind==8){
  highp float rib=stoneNoise(w*vec3(.73,.12,.73));
  highp float macro=stoneNoise(w*vec3(.19,.12,.19));
  highp float grit=stoneNoise(w*2.4);
  highp float crack=(1.-smoothstep(.018,.065,abs(rib-.49)));
  highp float detail=1.-smoothstep(.18,.88,length(fwidth(w*2.4)));
  c*=1.+.32*(rib-.5)+.24*(macro-.5)-.09*crack+.23*(grit-.5)*detail;
  float cover=smoothstep(.57,.79,macro)*smoothstep(7.,21.,w.y);c=mix(c,c*vec3(.74,1.02,.63),cover*.55);
  float d=length(v),mist=smoothstep(45.,150.,d)*.34;
  c=mix(c,vec3(.73,.76,.78),mist);
  c=mix(c,vec3(.70,.73,.72), (1.-smoothstep(-29.,-8.,w.y))*.29);
 }
 if(kind==7){
  float oldShadow=(1.-smoothstep(.23,.49,dot(c,vec3(.2126,.7152,.0722))))*smoothstep(30.,43.,length(w.xz));
  c=mix(c,vec3(.83,.65,.43),oldShadow*.84);
 }
 if(kind==6){
  highp float layer=fract((w.y+12.)*1.45);
  highp float course=1.-smoothstep(.025,.10,min(layer,1.-layer));
  highp float stone=stoneNoise(w*.85);
  c*=1.-.075*course+.16*(stone-.5);
 }
 if(kind==1){vec3 r=reflect(normalize(v),normalize(n));
  float s=pow(max(dot(r,normalize(vec3(.62,.72,.35))),0.),14.);float band=smoothstep(.05,.45,r.y)*.16;c+=c*band+vec3(1.,.86,.55)*s*.5;}
 else if(kind==2){vec3 r=reflect(normalize(v),normalize(n));
  float s=pow(max(dot(r,normalize(vec3(.5,.6,.62))),0.),20.);c+=vec3(.55,.75,.9)*smoothstep(-.1,.9,r.y)*.22+vec3(1.)*s*.35;}
 else if(kind==3){
  highp float far=length(v);float fade=1./(1.+far*.012);
  if(abs(normalize(n).y)<.8){ // falling water: streaks running down
   highp float x=w.x*5.+w.z*3.;float s=sin(x*2.3+sin(w.y*1.3+time*5.))*.5+sin(x*5.1+w.y*.7+time*7.)*.3+sin(w.y*3.+time*9.+x)*.2;c+=vec3(.9,1.,1.)*s*.16;}
  else{ // flat water: drifting light net
   highp vec2 q=w.xz*.62;q+=vec2(sin(q.y*1.7+time*.7),sin(q.x*1.5-time*.6))*.45;
   float a=1.-abs(sin(q.x*1.9+sin(q.y*1.3+time*.4)));float b=1.-abs(sin(q.y*2.1+sin(q.x*1.6-time*.5)));
   c+=vec3(.55,.95,1.)*(pow(a,5.)+pow(b,5.))*.2*fade;c*=1.+.07*sin(w.x*.35+w.z*.21+time*.3)*fade;}
 }
 else if(kind==4){
  highp float dist=length(v);
  float fade=1./(1.+dist*.018);
  vec3 nn=normalize(n);
  float shimmer=pow(max(dot(reflect(normalize(v),nn),normalize(vec3(.45,.85,.24))),0.),24.);
  highp float glint=sin(w.x*1.45+w.z*.84+time*.85+sin(w.z*.37+time*.28))*.5+.5;
  c+=vec3(.40,.74,.88)*shimmer*.22*fade;
  c+=vec3(.12,.24,.28)*pow(glint,9.)*.20*fade;
 }
 o=vec4(clamp(c,0.,1.),1.);}`;
let neutralDetail;
let otherProg,otherU={};
function initOther(){
 if(otherProg)return;
 const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
 otherProg=gl.createProgram();gl.attachShader(otherProg,sh(gl.VERTEX_SHADER,MAP_VS));gl.attachShader(otherProg,sh(gl.FRAGMENT_SHADER,MAP_FS));gl.linkProgram(otherProg);
 if(!gl.getProgramParameter(otherProg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(otherProg));
 for(const k of ['scale','cam','proj','rot','orbitCenter','viewShift','kind','points','map','time','tip','pull','sunstoneSky','flamePass','jadeDetail'])otherU[k]=gl.getUniformLocation(otherProg,k);
 neutralDetail=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,neutralDetail);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
}
function init(){
 canvas=document.createElement('canvas');canvas.className='arena-3d';canvas.setAttribute('aria-hidden','true');
 gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)throw Error('WebGL2 unavailable');
 const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 for(const k of ['futureScene','ambientFuture','panoLayer','objectOffset','objectRot','artFade','scale','cam','proj','rot','orbitCenter','viewShift','kind','points','map','backgroundTrainMap','hasBackgroundTrain','buildingFinish','time','tip','pull'])u[k]=gl.getUniformLocation(prog,k);
 canvas.addEventListener('webglcontextlost',()=>{failed=true;if(wanted)failStill(wanted);status.ready=false;canvas.remove();cancelAnimationFrame(raf);raf=0;});
 document.querySelector('.arena-bg').append(canvas);
}
// Downloads are kept, so changing arena only has to decode. A dropped connection is tried again.
const isGLB=b=>b.byteLength>=12&&new DataView(b).getUint32(0,true)===0x46546c67;
const isPacked=b=>b.byteLength>=8&&new DataView(b).getUint32(0,true)===0x314c474a;
function unpackArena(data){
 if(!isPacked(data))return data;
 const dv=new DataView(data),n=dv.getUint32(4,true);if(!n||n>100000||8+n>data.byteLength)throw Error('Invalid packed arena');
 const ops=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,n))),output=new Uint8Array(data.slice(8+n));
 for(const [start,length,stride,mode] of ops){
  if(start<0||length<0||start+length>output.length||stride<1||length%stride)throw Error('Invalid packed arena geometry');
  const src=output.slice(start,start+length),count=length/stride;
  if(mode==='delta'){for(let row=0;row<stride;row++){let k=row*count;for(let j=1;j<count;j++)src[k+j]=(src[k+j]+src[k+j-1])&255}}
  for(let j=0;j<count;j++)for(let row=0;row<stride;row++)output[start+j*stride+row]=src[row*count+j];
  if(mode==='index_delta'){const view=new DataView(output.buffer,start,length);let sum=0;for(let j=0;j<count;j++){if(stride===2){sum=(sum+view.getUint16(j*2,true))&65535;view.setUint16(j*2,sum,true)}else if(stride===4){sum=(sum+view.getUint32(j*4,true))>>>0;view.setUint32(j*4,sum,true)}else throw Error('Invalid packed index stride')}}
 }
 return output.buffer;
}
const dsFormat=list=>list.find(k=>{try{new DecompressionStream(k);return true}catch{return false}});

async function loadFutureV15(){
 const br=dsFormat(['brotli','br']),gz=dsFormat(['gzip']);
 // Older Safari uses gzip; both exact approved payloads are below 3 MB.
 const ext=br?'br':'gz',format=br||gz;
 const r=await fetch('../latest-main/assets/arenas/future.glb.'+ext+'?v=15');if(!r.ok)throw Error('Future City V15 HTTP '+r.status);
 let data=await r.arrayBuffer();
 if(!isGLB(data)&&!isPacked(data)){if(!format)throw Error('Arena decompression unsupported');data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream(format))).arrayBuffer();}
 data=unpackArena(data);if(!isGLB(data))throw Error('Invalid Future City V15 GLB');
 return data;
}


let jadeTerrain=null;
async function loadMapV15(id){
 const br=dsFormat(['brotli','br']),gz=dsFormat(['gzip']);
 // Lab assets: Sky, Jade and Paradise gzip stays under 3 MB; Sunstone
 // chooses its 2.94 MB Brotli asset when supported (gzip compatibility fallback).
 const ext=id==='sunstone'&&br?'br':'gz',format=ext==='br'?br:gz;
 const map=(async()=>{const r=await fetch('../latest-main/assets/arenas/'+id+'.glb.'+ext+'?v=maps-v15');if(!r.ok)throw Error('Arena '+id+' HTTP '+r.status);
 let data=await r.arrayBuffer();if(!isGLB(data)&&!isPacked(data)){if(!format)throw Error('Arena decompression unsupported');data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream(format))).arrayBuffer();}
 data=unpackArena(data);if(!isGLB(data))throw Error('Invalid '+id+' GLB');return data;})();
 if(id==='jade'){const terrain=(async()=>{const r=await fetch('../latest-main/assets/arenas/jade-karst-v15.bin.gz?v=15');if(!r.ok)throw Error('Jade terrain HTTP '+r.status);let a=await r.arrayBuffer();if(new DataView(a).getUint32(0,true)!==0x34534b4a)a=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(new DataView(a).getUint32(0,true)!==0x34534b4a)throw Error('Invalid Jade terrain');return a;})();
 const [model,karst]=await Promise.all([map,terrain]);jadeTerrain=karst;return model;}
 return map;
}

const files=new Map();
function download(id){
 if(!files.has(id))files.set(id,(async()=>{
  for(let n=0;;n++)try{if(id==='future')return await loadFutureV15();return await loadMapV15(id);}
  catch(e){if(n===3)throw e;await new Promise(r=>setTimeout(r,500*2**n));}
 })().catch(e=>{files.delete(id);throw e;}));
 return files.get(id);
}
// Get ready before the arena screen: this one into graphics memory, the others onto the device.
function warm(id='sunstone'){return download(id).catch(()=>null);}
function prepare(id){warm(id);if(!wanted||wanted!==id)show(id);}
 // Selection remains visible until the exact chosen arena has finished its
 // GPU upload. A download alone is not enough to enter the battlefield.
 async function prepareBattle(id,timeout=30000){
  if(!ARENA[id])throw Error('Unknown arena '+id);
  if(failed)throw Error('3D arena renderer unavailable');
  prepare(id);
  const until=performance.now()+timeout;
  while(true){
   if(failed||status.error)throw Error(status.error||'3D arena renderer unavailable');
   if(status.ready&&status.id===id&&current?.id===id)return;
   if(wanted!==id)throw Error('Arena selection changed');
   if(performance.now()>=until)throw Error('Arena loading timed out');
   await new Promise(resolve=>setTimeout(resolve,60));
  }
 }
function buildScenery(id){
 const result=[],TAU=Math.PI*2;
 function mesh(kind,cutGroup=0){
  const v=[],ix=[];
  const add=(p,color)=>{const j=v.length/6;v.push(...p,...color);return j;};
  const tri=(a,b,c)=>ix.push(a,b,c);
  const grid=(rows,cols,sample)=>{
   const base=v.length/6;
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const {p,c}=sample(j/rows,i/cols);add(p,c);}
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=base+j*(cols+1)+i,b=a+cols+1;tri(a,b,b+1);tri(a,b+1,a+1);}
  };
  function finish(){result.push({vertices:new Float32Array(v),indices:new Uint16Array(ix),kind,cutGroup});}
  return {add,tri,grid,finish};
 }
 const mul=(c,f)=>c.map(a=>a*f);
 if(id==='sunstone'){
  const m=mesh(6);
  // Six true square pyramids, with deliberately separated azimuth and depth.
  // Footings extend below the dunes, so terrain cannot create a floating base.
  const sites=[[-112,83,10,10],[-53,89,13,13],[8,81,10,10],[69,96,14,14],[128,82,11,11],[186,95,12,12]];
  for(const [deg,r,half,H] of sites){
   const a=deg*Math.PI/180,x=r*Math.cos(a),z=r*Math.sin(a),base=-1.7,top=H+base;
   const points=[[-half,-half],[half,-half],[half,half],[-half,half]].map(([X,Z])=>[x+X,base,z+Z]);
   for(let i=0;i<4;i++){const c=mul([.64,.405,.215],[.72,1,.87,.59][i]),u=m.add(points[i],c),v=m.add(points[(i+1)%4],c),w=m.add([x,top,z],c);m.tri(u,v,w);}
  }
  m.finish();
 }
 if(id==='coliseum'){
  // Both kings have the same classical sculpt language, oriented toward the ring.
  // Continuous radial facial relief creates the brow, jaw, eye sockets and nose,
  // rather than disconnected eyes/nose pieces. Existing bodies and gold remain.
  for(const [cx,cz,sign,group] of [[-13.925,-19.26,1,1<<5],[14.415,-19.26,-1,1<<7]]){
   const m=mesh(5,group),shade=(p,n,extra=1)=>{const l=.32+.68*Math.max(0,n[0]*-.43+n[1]*.75+n[2]*.51);return mul([.73,.73,.70],l*extra);};
   const G=(x,y,a,b,sx,sy)=>Math.exp(-Math.pow((x-a)/sx,2)-Math.pow((y-b)/sy,2));
   const profile=[[7.38,.20,.29],[7.53,.47,.48],[7.75,.66,.65],[8.05,.80,.77],[8.38,.86,.81],[8.72,.94,.88],[9.04,.96,.92],[9.30,.94,.92],[9.57,.98,.94],[9.80,.91,.88],[10.04,.64,.60],[10.13,.015,.02]];
   function radii(y){for(let i=0;i<profile.length-1;i++){let a=profile[i],b=profile[i+1];if(y<=b[0]){const f=(y-a[0])/(b[0]-a[0]);return [a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])];}}return profile.at(-1).slice(1);}
   function head(y,a){
    const [rx,rz]=radii(y),X=Math.sin(a)*rx,F=Math.max(0,Math.cos(a)),abs=Math.abs(X),front=F**5;
    let Z=Math.cos(a)*rz;
    // pronounced but integrated bridge and tip; recessed sockets under sculpted brows
    Z+=front*(.34*G(X,y,0,8.74,.18,.44)+.32*G(X,y,0,8.49,.24,.17)+.08*G(abs,y,.21,8.44,.13,.12)
     -.18*G(abs,y,.40,8.91,.26,.16)+.20*G(abs,y,.42,9.10,.31,.13)+.11*G(abs,y,.57,8.56,.23,.24)
     +.08*G(X,y,0,8.14,.38,.15)-.055*G(X,y,0,8.07,.37,.035)+.09*G(X,y,0,7.80,.37,.21));
    const hair=(y>9.48-.15*(1-F)||Math.abs(a)>1.12&&y>8.61),beard=y<8.13&&F>.35;
    if(hair)Z+=.024*Math.sin(a*42+y*13)*Math.cos(y*23);
    if(beard)Z+=front*.020*Math.sin(a*24+y*5)*Math.sin((y-7.38)*7);
    return [X,y,Z];
   }
   const yaw=sign*.16,c=Math.cos(yaw),s=Math.sin(yaw),world=p=>[cx+c*p[0]+s*p[2],p[1],cz-s*p[0]+c*p[2]];
   m.grid(44,48,(u,v)=>{
    const y=7.38+u*2.75,a=(v-.5)*TAU,p=head(y,a),p1=head(Math.min(10.13,y+.006),a),p2=head(y,a+.006),dy=p1.map((x,i)=>x-p[i]),da=p2.map((x,i)=>x-p[i]),N=[dy[1]*da[2]-dy[2]*da[1],dy[2]*da[0]-dy[0]*da[2],dy[0]*da[1]-dy[1]*da[0]],mag=Math.hypot(...N)||1;
    // outward-facing smooth normal; use a fixed world light, no per-frame work.
    const n=N.map(x=>-x/mag),F=Math.max(0,Math.cos(a)),abs=Math.abs(p[0]),socket=G(abs,y,.40,8.91,.26,.12)*F**5;
    const eye=G(abs,y,.40,8.90,.19,.042)*F**5,mouth=G(p[0],y,0,8.06,.31,.035)*F**5;
    const hair=y>9.48-.15*(1-F)||Math.abs(a)>1.12&&y>8.61,beard=y<8.13&&F>.35;
    let tone=1-.32*socket-.34*eye-.24*mouth-(hair?.055:0)-(beard?.06:0);
    return {p:world(p),c:shade(p,n,tone)};
   });
   // Smooth neck, and ears kept within the existing head's outline.
   function ellipsoid(x,y,z,rx,ry,rz,rows=12,cols=20){
    m.grid(rows,cols,(u,v)=>{const a=(v-.5)*TAU,b=(u-.5)*Math.PI,n=[Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)],p=[x+rx*n[0],y+ry*n[1],z+rz*n[2]];return {p:world(p),c:shade(p,n,.96)};});
   }
   ellipsoid(0,7.13,-.03,.51,.87,.50);
   for(const side of [-1,1])ellipsoid(side*.88,8.65,-.06,.19,.34,.20);
   m.finish();
  }
 }
 return result;
}
// Exact stone-only triangle spans in the approved Jade GLB. The cap, trees,
// shrines and paths remain at their original positions; only the cliff is sculpted.
const JADE_CLIFFS={
 JadePremiumLandscape:{count:26301,spans:[[1854,2183],[3096,3425],[4404,4733],[5712,5981],[6678,7007]]},
 JadePremiumSkyline:{count:50591,spans:[[8412,8741],[10858,11127],[11817,12146],[14263,14592],[15282,15611],[17728,18057],[18747,19076],[21193,21522],[22212,22541],[25750,26019],[26836,27105],[27922,28251]]}
};
// Blender-authored static geometry, decoded once and batched by original cutaway group.
function bakedJade(buf,groups){
 const dv=new DataView(buf),count=dv.getUint32(4,true),buckets=new Map();let off=8;
 if(dv.getUint32(0,true)!==0x34534b4a)throw Error('Invalid Jade terrain');
 for(let n=0;n<count;n++){
  const kind=dv.getUint8(off),part=dv.getUint8(off+1),vc=dv.getUint32(off+2,true),ic=dv.getUint32(off+6,true);off+=10;
  const group=part===255?0:groups[part]||0,key=kind+':'+group;
  if(!buckets.has(key))buckets.set(key,{kind,cutGroup:group,vertices:[],indices:[]});const b=buckets.get(key),base=b.vertices.length/6;
  if(base+vc>65535||off+vc*9+ic*2>buf.byteLength)throw Error('Invalid Jade terrain bounds');
  const P=[0,0,0],start=off;
  for(let i=0;i<vc;i++){for(let k=0;k<3;k++){const delta=(dv.getUint8(start+(k*2)*vc+i)|dv.getUint8(start+(k*2+1)*vc+i)<<8);P[k]=((P[k]+delta)<<16)>>16;}b.vertices.push(P[0]/180,P[1]/180,P[2]/180,dv.getUint8(start+6*vc+i)/255,dv.getUint8(start+7*vc+i)/255,dv.getUint8(start+8*vc+i)/255);}
  off+=vc*9;let prev=0;for(let i=0;i<ic;i++){prev=(prev+dv.getUint8(off+i)+(dv.getUint8(off+ic+i)<<8))&65535;if(prev>=vc)throw Error('Invalid Jade terrain index');b.indices.push(base+prev);}off+=ic*2;
 }
 const tw=dv.getUint16(off,true),th=dv.getUint16(off+2,true);off+=4;
 if(tw!==352||th!==352||off+tw*th*3!==buf.byteLength)throw Error('Invalid Jade detail tile');
 return {meshes:[...buckets.values()].map(b=>({...b,vertices:new Float32Array(b.vertices),indices:new Uint16Array(b.indices)})),tile:new Uint8Array(buf,off,tw*th*3),tw,th};
}
function uploadScenery(gl,id,draws,buffers,extra=[]){
 for(const m of [...buildScenery(id),...extra]){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const vb=gl.createBuffer();buffers.push(vb);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);
  for(const [loc,offset] of [[0,0],[3,12]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,offset);}
  const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);
  draws.push({vao,name:'JAYOScenery',count:m.indices.length,offset:0,type:gl.UNSIGNED_SHORT,cutGroup:m.cutGroup,scale:1,tex:null,kind:m.kind});
 }
}
async function loadOther(id){
 initOther();
 const buf=await download(id),dv=new DataView(buf);
 if(dv.getUint32(0,true)!==0x46546C67)throw Error('Not a GLB');
 const jl=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bin=28+jl;
 const bytes=i=>{const b=g.bufferViews[i];return new Uint8Array(buf,bin+(b.byteOffset||0),b.byteLength);};
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const tex=await Promise.all(g.textures.map(async t=>{
  const im=g.images[t.extensions?.EXT_texture_webp?.source??t.source],bmp=await createImageBitmap(new Blob([bytes(im.bufferView)],{type:im.mimeType}));
  const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bmp);bmp.close?.();gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,g.samplers?.[t.sampler]?.wrapS??gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,g.samplers?.[t.sampler]?.wrapT??gl.CLAMP_TO_EDGE);
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return x;}));
 const draws=[],vbo={},buffers=[],extra=[],jadeGroups=[];let tris=0,cutBounds=[];
 for(const node of g.nodes){
  const cut=JAYOCutaway.enabled(id,node)?JAYOCutaway.partition(node,g,buf,bin,id,id==='sunstone'||id==='paradise'?16:8):null;
  if(cut)cutBounds.push(...cut.bounds);
  for(const [pi,p] of g.meshes[node.mesh].primitives.entries()){
  if(id==='sunstone'&&['back','exterior_horizon'].includes(node.name))continue;
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  [['POSITION',3],['NORMAL',3],['TEXCOORD_0',2],['COLOR_0',3]].forEach(([k,n],loc)=>{if(p.attributes[k]===undefined)return;const a=g.accessors[p.attributes[k]],bv=g.bufferViews[a.bufferView];
   if(!vbo[a.bufferView]){buffers.push(vbo[a.bufferView]=gl.createBuffer());gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.bufferData(gl.ARRAY_BUFFER,bytes(a.bufferView),gl.STATIC_DRAW);}
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,a.componentType,!!a.normalized,bv.byteStride||0,a.byteOffset||0);});
  // Exact connected vertex ranges audited from the approved Coliseum v10 GLB.
  // Each listed triangle is entirely stone; roofs, columns, trees and floor are excluded.
  const stoneSpec=id==='coliseum'?{
   ColiseumPremiumLandscape:{count:30557,ranges:[[3955,4893],[8116,9060],[11921,12867],[15727,16673],[19270,20215]]},
   ColiseumPremiumSkyline:{count:57682,ranges:[[18190,19134],[27230,28176],[33012,33958],[38794,39738],[48240,49180]]}
  }[node.name]:id==='jade'?{
   JadePremiumLandscape:{count:26301,ranges:[[3030,3972],[5848,6792],[8775,9717],[11680,12452],[13949,14891]]},
   JadePremiumSkyline:{count:50591,ranges:[[10530,11468],[15161,15931],[16669,17611],[21306,22252],[22978,23920],[27613,28551],[29301,30243],[33948,34890],[35640,36582],[41263,42033],[42855,43623],[44445,45389]]}
  }[node.name]:null;
  if(stoneSpec&&g.accessors[p.attributes.POSITION].count===stoneSpec.count){
   const flag=new Uint8Array(stoneSpec.count);for(const [a,b] of stoneSpec.ranges)flag.fill(id==='jade'?128:255,a,b+1);
   const sb=gl.createBuffer();buffers.push(sb);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,flag,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,1,gl.UNSIGNED_BYTE,true,0,0);
  }
  if(id==='coliseum'&&node.name==='BackFine'&&pi===0&&g.accessors[p.attributes.POSITION].count===29970){
   const a=g.accessors[p.indices],iv=g.bufferViews[a.bufferView],view=new DataView(buf,bin+(iv.byteOffset||0)+(a.byteOffset||0),a.count*(a.componentType===5125?4:2)),flag=new Uint8Array(29970);
   for(const [lo,hi] of [[5028,10534],[15726,21558]])for(let j=lo*3;j<hi*3;j++)flag[a.componentType===5125?view.getUint32(j*4,true):view.getUint16(j*2,true)]=48;
   const sb=gl.createBuffer();buffers.push(sb);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,flag,gl.STATIC_DRAW);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,1,gl.UNSIGNED_BYTE,true,0,0);
  }
  const jadeSpec=id==='jade'&&pi===0&&JADE_CLIFFS[node.name]?.count===g.accessors[p.attributes.POSITION].count?JADE_CLIFFS[node.name]:null;
  if(jadeSpec){
   const a=g.accessors[p.indices],v=g.bufferViews[a.bufferView],data=new DataView(buf,bin+(v.byteOffset||0)+(a.byteOffset||0));const idx=i=>a.componentType===5125?data.getUint32(i*4,true):data.getUint16(i*2,true);
   const base=node.name==='JadePremiumLandscape'?0:5;for(const [j,[first]] of jadeSpec.spans.entries())jadeGroups[base+j]=cut?.groups?.[idx(first*3)]||0;
  }
  const ia=g.accessors[p.indices];const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const skip=id==='jade'&&node.name==='PropsFine'&&g.accessors[p.attributes.POSITION].count===47762?(i=>pi===0?i>=26170&&i<=29056:pi===1?i>=21599&&i<=22698:false):jadeSpec?(i=>jadeSpec.spans.some(([a,b])=>i>=a&&i<=b)||(node.name==='JadePremiumSkyline'&&[[10858,11816],[14263,15281],[17728,18746],[21193,22211],[25750,29067],[29614,30159],[30706,31251],[31798,32343],[32890,33435]].some(([a,b])=>i>=a&&i<=b))):id==='coliseum'&&node.name==='BackFine'&&pi===0&&g.accessors[p.attributes.POSITION].count===29970?(i=>i<5028||(i>=10698&&i<15726)):null;
  const split=cut?JAYOCutaway.split(g,buf,bin,p,cut.groups,skip):null;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,split?split.indices:bytes(ia.bufferView),gl.STATIC_DRAW);
  const m=g.materials[p.material];
  // Verified Sunstone v7 back mesh: first 1328 triangles are architecture/terrain;
  // the remaining 2598 triangles are nine disconnected elevated cloud meshes.
  const noClouds=id==='sunstone'&&node.name==='back'&&ia.count===3926*3;
  const count=noClouds?1328*3:ia.count;tris+=id==='sunstone'&&node.name==='sky'?1:split?split.sections.reduce((sum,x)=>sum+x.count/3,0):count/3;
  for(const section of split?.sections||[{count,offset:ia.byteOffset||0,cutGroup:0}])draws.push({vao,name:node.name,...section,type:ia.componentType,scale:node.scale?.[0]??1,tex:tex[m.pbrMetallicRoughness.baseColorTexture?.index]||null,kind:id==='jade'&&['PropsFine','BackFine','JadePremiumLandscape','JadePremiumExterior','JadePremiumSkyline'].includes(node.name)&&m.name!=='gold'?12:m.name==='ParadisePremiumWater'?4:m.name==='exterior_dunes_baked'?7:KIND[m.name]||0,vertexTexture:m.name==='ColiseumPremiumSurfaceV2'||m.name==='ParadisePremiumWater'});
 }}
 let jadeTexture=null;
 if(id==='jade'){
  const baked=bakedJade(jadeTerrain,jadeGroups);extra.push(...baked.meshes);
  jadeTexture=gl.createTexture();tex.push(jadeTexture);gl.bindTexture(gl.TEXTURE_2D,jadeTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,baked.tw,baked.th,0,gl.RGB,gl.UNSIGNED_BYTE,baked.tile);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);
 }
 uploadScenery(gl,id,draws,buffers,extra);tris+=draws.filter(d=>d.name==='JAYOScenery').reduce((sum,d)=>sum+d.count/3,0);gl.bindVertexArray(null);return {id,draws,tris,tex,buffers,cutBounds,jadeTexture};
}

async function load(id){
 if(id!=='future')return loadOther(id);
 const buf=await download(id),dv=new DataView(buf);
 if(dv.getUint32(0,true)!==0x46546C67)throw Error('Not a GLB');
 const jl=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl))),bin=28+jl;
 const bytes=i=>{const b=g.bufferViews[i];return new Uint8Array(buf,bin+(b.byteOffset||0),b.byteLength);};
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const tex=await Promise.all(g.textures.map(async (t,i)=>{
  const alpha=i===g.extras?.backgroundTrainTexture,im=g.images[t.extensions?.EXT_texture_webp?.source??t.source];let bmp=await createImageBitmap(new Blob([bytes(im.bufferView)],{type:im.mimeType}),alpha?{premultiplyAlpha:'none'}:{});
  const cap=gl.getParameter(gl.MAX_TEXTURE_SIZE);if(Math.max(bmp.width,bmp.height)>cap){const k=cap/Math.max(bmp.width,bmp.height),old=bmp;bmp=await createImageBitmap(old,{resizeWidth:Math.max(1,Math.floor(old.width*k)),resizeHeight:Math.max(1,Math.floor(old.height*k)),resizeQuality:'high'});old.close?.();}
  const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);const fmt=alpha?gl.RGBA:gl.RGB;gl.texImage2D(gl.TEXTURE_2D,0,fmt,fmt,gl.UNSIGNED_BYTE,bmp);bmp.close?.();gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,g.samplers?.[t.sampler]?.wrapS??gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,g.samplers?.[t.sampler]?.wrapT??gl.CLAMP_TO_EDGE);
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return x;}));
 const draws=[],vbo={},buffers=[];let tris=0,cutBounds=[];
 for(const node of g.nodes){
  if(id==='future'&&node.extras?.layer===1)continue; // V8: no overlapping front photo card
  if(id==='future'&&node.name==='flagship')node.extras.occlusionBounds=JAYOCutaway.aboveFloorBounds(node,g,buf,bin);
  const cut=!(id==='future'&&g.extras?.floorRawHash)&&JAYOCutaway.enabled(id,node)?JAYOCutaway.partition(node,g,buf,bin,id,id==='sunstone'||id==='paradise'?16:8):null;
  if(cut)cutBounds.push(...cut.bounds);
  for(const p of g.meshes[node.mesh].primitives){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  [['POSITION',3],['NORMAL',3],['TEXCOORD_0',2],['COLOR_0',3]].forEach(([k,n],loc)=>{if(p.attributes[k]===undefined)return;const a=g.accessors[p.attributes[k]],bv=g.bufferViews[a.bufferView];
   if(!vbo[a.bufferView]){buffers.push(vbo[a.bufferView]=gl.createBuffer());gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.bufferData(gl.ARRAY_BUFFER,bytes(a.bufferView),gl.STATIC_DRAW);}
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo[a.bufferView]);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,a.componentType,!!a.normalized,bv.byteStride||0,a.byteOffset||0);});
  const ia=g.accessors[p.indices];const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);const split=cut?JAYOCutaway.split(g,buf,bin,p,cut.groups):null;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,split?split.indices:bytes(ia.bufferView),gl.STATIC_DRAW);
  const m=g.materials[p.material];tris+=ia.count/3;
  for(const section of split?.sections||[{count:ia.count,offset:ia.byteOffset||0,cutGroup:0}])draws.push({vao,...section,meta:id==='future'?node.extras:null,name:node.name,buildingFinish:id==='future'?(node.name==='flagship'?3:/^city\d+$/.test(node.name)?1:node.extras?.train!==undefined?2:0):0,type:ia.componentType,scale:node.scale?.[0]??1,tex:tex[m.pbrMetallicRoughness.baseColorTexture?.index]||null,kind:m.name==='ParadisePremiumWater'?4:KIND[m.name]||0,vertexTexture:m.name==='ColiseumPremiumSurfaceV2'||m.name==='ParadisePremiumWater'});
 }}
 gl.bindVertexArray(null);if(id==='future')draws.sort((a,b)=>(a.meta?.layer??2)-(b.meta?.layer??2));return {id,draws,tris,tex,buffers,cutBounds,trainFrames:g.extras?.trainFrames,backgroundTrainTexture:tex[g.extras?.backgroundTrainTexture]||null};
}
// Only the arena on screen stays in graphics memory, so phones never hold all five.
function free(s){if(!s||!gl)return;new Set(s.draws.map(d=>d.vao)).forEach(vao=>gl.deleteVertexArray(vao));s.buffers.forEach(b=>gl.deleteBuffer(b));s.tex.forEach(x=>gl.deleteTexture(x));}
// Overhead camera (Meteor Punt). It backs off a little and slides the picture so both fighters fit: far and near are where they stand on the floor.
let frameOffset={zoom:1,x:0,y:0,yaw:0,center:null},defensePan=0;
const TILT=1.10;let fit={s:.6,y:.56};
function frameFor(far,near){
 const {A,k,top}=view(),cy=top+k*(A.y+A.f*A.h/(A.d-A.pivot)),c=Math.cos(TILT),s=Math.sin(TILT),at=z=>top+k*(A.y+A.f*(A.h+(z-A.pivot)*s)/(A.d-A.pivot-(z-A.pivot)*c))-cy,a=at(far),b=at(near);
 const size=Math.min(.64,.50*box.h/Math.max(1,b-a));fit={s:size,y:(.30*box.h-size*a+.80*box.h-size*b)/2/box.h};
}
function pull(l){const {A,k,left,top,CX:principal=CX}=preview?{A:ARENA[current.id],k:box.iw/WIDTH,left:(box.w-box.iw)/2,top:box.top,CX}:view(),cx=left+k*principal,cy=top+k*(A.y+A.f*A.h/(A.d-A.pivot)),s=1-(1-fit.s)*l;return {s,cx,cy,x:cx,y:cy+(box.h*fit.y-cy)*l};}
const view=(raw=false)=>box&&!preview&&ARENA[box.id]?(!raw&&ranged()&&frameOffset.follow?frameOffset.follow:{A:ARENA[box.id],k:box.iw/WIDTH*(raw?1:frameOffset.zoom),left:(box.w-box.iw)/2*(raw?1:frameOffset.zoom)+(raw?0:frameOffset.x),top:box.top*(raw?1:frameOffset.zoom)+(raw?0:frameOffset.y),CX}):null;
function ranged(){return !!document.querySelector('#stage')?.classList.contains('ranged');}
function framing(next){frameOffset=next;if(current&&box&&!preview&&!failed){if(ranged())yaw=next.yaw||0;lastDraw=performance.now();if(paint(lastDraw))canvas.classList.add('on');}}
// Render-only optical shift: view() remains the unpanned combat projection.
function panHorizontal(x){defensePan=Number.isFinite(x)?x:0;if(current&&box&&!preview&&!failed&&!up){lastDraw=performance.now();paint(lastDraw);}}
function lift(l){if(l===up)return;up=l;if(current&&box&&!preview&&!failed){lastDraw=performance.now();if(!ranged())yaw*=1-l;paint(lastDraw);}}
function paintOther(now=0){
 const u=otherU;
 // Don't paint mismatched assets even if a camera/framing callback runs while
 // another arena is downloading or the preview canvas is being reparented.
 if(!current||!box||!box.w||!box.h||failed||(!preview&&document.documentElement?.classList?.contains('sel-open'))||(preview?current.id!==preview.id:current.id!==box.id))return false;
 const qaStart=qaEnabled?performance.now():0;let drawCount=0,triCount=0;
 const w=box.w,h=box.h,phone=matchMedia('(max-width:760px)').matches,dpr=Math.min(devicePixelRatio||1,current.id==='jade'?(phone?1.35:1.65):(phone?1.5:2),1920/Math.max(w,h)),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
 const projected=preview?{A:ARENA[current.id],k:box.iw/WIDTH,left:(w-box.iw)/2,top:box.top,CX}:view();if(!projected)return;const {A,k,left,top}=projected,cx=projected.CX??CX;
 gl.viewport(0,0,cw,ch);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.55,.73,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(otherProg);
 gl.uniform1f(u.time,(clock(now)/1000)%3600);gl.uniform4f(u.cam,A.h,A.d,A.pivot,0);gl.uniform2f(u.rot,Math.cos(yaw),Math.sin(yaw));const pivot=!preview&&ranged()?frameOffset.center:null;gl.uniform2f(u.orbitCenter,pivot?.x??0,pivot?.z??A.pivot);const shift=!preview&&ranged()?frameOffset.follow?.shift:null;gl.uniform2f(u.viewShift,shift?.x??0,shift?.z??0);
 gl.uniform4f(u.proj,2*k*A.f/w,2*(left+k*cx+(!preview&&ranged()&&!up?defensePan:0))/w-1,2*k*A.f/h,1-2*(top+k*A.y)/h);gl.uniform1i(u.map,0);gl.uniform1i(u.jadeDetail,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,current.jadeTexture||neutralDetail);gl.activeTexture(gl.TEXTURE0);
 {const m=pull(up),x=2*m.cx/w-1,y=1-2*m.cy/h;gl.uniform2f(u.tip,Math.cos(TILT*up),Math.sin(TILT*up));gl.uniform4f(u.pull,m.s,2*m.x/w-1-m.s*x,1-2*m.y/h-m.s*y,0);}
 const follow=frameOffset.follow;
 const cutFrame=follow&&defensePan&&!up?{...follow,left:follow.left+defensePan}:follow;
 const hidden=!preview&&frameOffset.cutaway?JAYOCutaway.mask(cutFrame,yaw,frameOffset.fighters,current.cutBounds,(current.id==='sunstone'||current.id==='paradise')?16:8):0;
 status.cutawayMask=hidden;
 // Draw the same sky texture behind the whole viewport before opaque geometry.
 const sky=current.id==='sunstone'&&current.draws.find(d=>d.name==='sky'&&d.tex);
 if(sky){
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(sky.vao);
  gl.bindTexture(gl.TEXTURE_2D,sky.tex);gl.uniform1i(u.sunstoneSky,1);
  gl.drawArrays(gl.TRIANGLES,0,3);gl.uniform1i(u.sunstoneSky,0);
  gl.depthMask(true);gl.enable(gl.DEPTH_TEST);if(qaEnabled){drawCount++;triCount++;}
 }
 JAYOCutaway.visibleRuns(current.draws,hidden,(d,count)=>{if(sky&&d.name==='sky')return;gl.bindVertexArray(d.vao);if(d.tex)gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.uniform1i(u.points,d.vertexTexture?2:d.tex?0:1);gl.uniform1f(u.scale,d.scale);gl.uniform1i(u.kind,d.kind);gl.drawElements(gl.TRIANGLES,count,d.type,d.offset);if(qaEnabled){drawCount++;triCount+=count/3;}});
 const ambientTris=(!up&&typeof JAYOMapAmbient!=='undefined')?JAYOMapAmbient.draw(gl,u,current.id,clock(now)/1000,reduced.matches,hidden):0;
 if(qaEnabled&&ambientTris){drawCount++;triCount+=ambientTris;}
 const flameTris=!up?JAYOMapAmbient.drawTempleFlames(gl,u,current.id,yaw,hidden,reduced.matches):0;
 if(qaEnabled&&flameTris){drawCount++;triCount+=flameTris;}
 gl.bindVertexArray(null);status.frames++;
 if(canvas.dataset.arenaFrame!==current.id)canvas.dataset.arenaFrame=current.id;
 if(qaEnabled)qaPaint(qaStart,w,h,dpr,drawCount,triCount);return true;
}

function paint(now=0){
 if(current&&current.id!=='future')return paintOther(now);
 // Don't paint mismatched assets even if a camera/framing callback runs while
 // another arena is downloading or the preview canvas is being reparented.
 if(!current||!box||!box.w||!box.h||failed||(!preview&&document.documentElement?.classList?.contains('sel-open'))||(preview?current.id!==preview.id:current.id!==box.id))return false;
 const qaStart=qaEnabled?performance.now():0;let drawCount=0,triCount=0;
 const w=box.w,h=box.h,phone=matchMedia('(max-width:760px)').matches,dpr=Math.min(devicePixelRatio||1,phone?1.5:2,1920/Math.max(w,h)),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
 const projected=preview?{A:ARENA[current.id],k:box.iw/WIDTH,left:(w-box.iw)/2,top:box.top,CX}:view();if(!projected)return;const {A,k,left,top}=projected,cx=projected.CX??CX;
 gl.viewport(0,0,cw,ch);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.55,.73,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);
 gl.uniform1i(u.futureScene,current.id==='future'?1:0);gl.uniform1i(u.ambientFuture,current.id==='future'&&!reduced.matches?1:0);gl.uniform1f(u.time,((current.id==='future'?clock(now):now)/1000)%3600);gl.uniform4f(u.cam,A.h,A.d,A.pivot,0);gl.uniform2f(u.rot,Math.cos(yaw),Math.sin(yaw));const pivot=!preview&&ranged()?frameOffset.center:null;gl.uniform2f(u.orbitCenter,pivot?.x??0,pivot?.z??A.pivot);const shift=!preview&&ranged()?frameOffset.follow?.shift:null;gl.uniform2f(u.viewShift,shift?.x??0,shift?.z??0);
 gl.uniform4f(u.proj,2*k*A.f/w,2*(left+k*cx+(!preview&&ranged()&&!up?defensePan:0))/w-1,2*k*A.f/h,1-2*(top+k*A.y)/h);gl.uniform1i(u.map,0);gl.uniform1i(u.backgroundTrainMap,1);gl.uniform1i(u.hasBackgroundTrain,current.backgroundTrainTexture?1:0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,current.backgroundTrainTexture||current.tex[0]);gl.activeTexture(gl.TEXTURE0);
 {const m=pull(up),x=2*m.cx/w-1,y=1-2*m.cy/h;gl.uniform2f(u.tip,Math.cos(TILT*up),Math.sin(TILT*up));gl.uniform4f(u.pull,m.s,2*m.x/w-1-m.s*x,1-2*m.y/h-m.s*y,0);}
 const follow=frameOffset.follow;
 const cutFrame=follow&&defensePan&&!up?{...follow,left:follow.left+defensePan}:follow;
 const hidden=!preview&&frameOffset.cutaway?JAYOCutaway.mask(cutFrame,yaw,frameOffset.fighters,current.cutBounds):0;
 status.cutawayMask=hidden;
 const audit={hidden:[],visible:[],train:[],eye:null}; 
 JAYOCutaway.visibleRuns(current.draws,hidden,(d,count)=>{
 let offset=[0,0,0],angle=0,b=d.meta?.bounds;
 if(d.meta?.train!==undefined&&current.trainFrames){const a=current.trainFrames,at=((clock(now)%20000)/20000*(a.length-1)),i=Math.floor(at),j=Math.min(i+1,a.length-1),f=at-i,p=a[i][d.meta.train],q=a[j][d.meta.train];offset=p.slice(0,3).map((v,k)=>v+(q[k]-v)*f);angle=p[3]+Math.atan2(Math.sin(q[3]-p[3]),Math.cos(q[3]-p[3]))*f;const c=Math.cos(angle),s=Math.sin(angle),pts=[];for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])for(const z of [b.min[2],b.max[2]])pts.push([c*x+s*z+offset[0],y+offset[1],-s*x+c*z+offset[2]]);b={min:[0,1,2].map(k=>Math.min(...pts.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...pts.map(p=>p[k]))),group:1};audit.train.push(offset);}
 if(!preview&&d.meta?.cut&&cutFrame&&frameOffset.cutaway&&(d.name==='flagship'&&d.meta.occlusionBounds?JAYOCutaway.flagshipOccludes(cutFrame,yaw,frameOffset.fighters,d.meta.occlusionBounds):JAYOCutaway.mask(cutFrame,yaw,frameOffset.fighters,[b]))){audit.hidden.push(d.name);return;}
 if(d.meta?.cut)audit.visible.push({name:d.name,bounds:b});
 gl.uniform3f(u.objectOffset,...offset);gl.uniform2f(u.objectRot,Math.cos(angle),Math.sin(angle));gl.uniform1i(u.artFade,0);gl.uniform1i(u.panoLayer,d.meta?.layer===0?1:0);
 if(d.meta?.layer===1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}else{gl.disable(gl.BLEND);gl.depthMask(true);}
 gl.bindVertexArray(d.vao);if(d.tex)gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.uniform1i(u.points,d.vertexTexture?2:d.tex?0:1);gl.uniform1f(u.scale,d.scale);gl.uniform1i(u.kind,d.kind);gl.uniform1i(u.buildingFinish,d.buildingFinish||0);gl.drawElements(gl.TRIANGLES,count,d.type,d.offset);if(qaEnabled){drawCount++;triCount+=count/3;}});
 gl.uniform1i(u.panoLayer,0);gl.uniform1i(u.buildingFinish,0);
 const ambientTris=(!up&&current.id==='future')?JAYOAmbient.draw(gl,u,current.id,clock(now)/1000,reduced.matches):0;
 if(qaEnabled&&ambientTris){drawCount++;triCount+=ambientTris;}
 gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);status.frames++;if(qaEnabled)window.JAYOFutureAudit=audit;
 if(canvas.dataset.arenaFrame!==current.id)canvas.dataset.arenaFrame=current.id;
 if(qaEnabled)qaPaint(qaStart,w,h,dpr,drawCount,triCount);return true;
}
// Slow drift at rest; swings a few degrees with each attack so the depth is visible. 30 frames a second is enough at rest; laptops get 60 during the swing.
function aim(now){if(ranged())return frameOffset.yaw||0;const cine=document.querySelector('#stage')?.dataset.cine;const drift=Math.sin(now/5200)*.03;return cine==='windup'?-.085:cine==='release'?-.03:cine==='impact'?.075:drift;}
// Arena screen: the same canvas moves into the big preview and the camera pans slowly across the arena.
// It starts at one side each time an arena is picked, crosses over about 11 seconds, then drifts back.
const PAN=.085,PAN_MS=11000;let preview=null,stash=null;
function previewFrame(now){
 const w=preview.host.clientWidth,h=preview.host.clientHeight;if(!w||!h||current?.id!==preview.id)return;
 preview.began??=now;const k=reduced.matches?.5:(1-Math.cos((now-preview.began)/PAN_MS*Math.PI))/2;
 yaw=reduced.matches?0:PAN*(2*k-1);
 const iw=Math.max(w,h/preview.shape)*(1.10-.05*k),top=(h-iw*preview.shape)*preview.focus;box={id:preview.id,w,h,iw,top};if(paint(now)){canvas.classList.add('on');status.previewId=preview.id;if(preview.host.dataset.loading!=='false')preview.host.dataset.loading='false';}
}
function startPreview(host,id,{shape=9/16,focus=.5}={}){
 // Make the old frame invisible synchronously, even when the same map is
 // selected again or when the browser has not yet scheduled its next paint.
 host.dataset.loading='true';status.previewId=null;
 try{if(!gl&&!failed)init();}catch(e){failed=true;}
 if(failed){failStillIn(host,id);return;}
 if(!preview)stash=box;
 preview={host,id,shape,focus,began:null};canvas.classList.remove('on');
 if(canvas.parentElement!==host)host.prepend(canvas);
 show(id);run();
}
function stopPreview(){
 if(!preview)return;
 preview.host.dataset.loading='true';status.previewId=null;preview=null;box=stash;stash=null;
 canvas.classList.remove('on');yaw=ranged()?frameOffset.yaw||0:0;
 const host=document.querySelector('.arena-bg');host.prepend(canvas);
 if(box?.id){failStillIn(host,box.id);if(current?.id===box.id&&!failed&&paint(performance.now()))canvas.classList.add('on');}
}
function frame(now){raf=0;if(!current||!(box||preview)||failed)return;
 if(preview){if(!document.hidden&&now-lastDraw>=(window.JAYOKeys?.on?14:31)){lastDraw=now;previewFrame(now);}raf=requestAnimationFrame(frame);return;}
 const stage=document.querySelector('#stage');
 if(!up&&!document.hidden&&canvas.offsetParent!==null&&stage?.dataset.cine!=='portrait'&&now-lastDraw>=(window.JAYOKeys?.on&&stage?.dataset.cine?14:31)){const dt=Math.min(100,now-lastDraw);lastDraw=now;yaw=ranged()?aim(now):yaw+(aim(now)-yaw)*(1-Math.exp(-dt/220));paint(now);}
 raf=requestAnimationFrame(frame);}
function run(){if(window.JAYO_LIVE_DRAWS)return;if(!current||!(box||preview)||failed)return;if(preview){if(!raf)raf=requestAnimationFrame(frame);return;}if(reduced.matches){yaw=ranged()?frameOffset.yaw||0:0;paint();}else if(!raf)raf=requestAnimationFrame(frame);}
reduced.addEventListener?.('change',()=>{cancelAnimationFrame(raf);raf=0;run();});
let wanted=null,loading=false;
function show(id){
 if(!ARENA[id])return;
 wanted=id;status.error=null;
 if(failed){failStill(id);return;}
 if(current?.id===id){
  status.ready=true;status.id=id;
  if(!preview&&box?.id===id&&paint(performance.now()))canvas.classList.add('on');
  run();return;
 }
 // In both preview and battlefield never display a stale 3D arena. Keep the
 // selected still visible and permit only one GPU decode/upload at a time.
 status.ready=false;canvas?.classList.remove('on');
 if(!preview){const host=document.querySelector('.arena-bg');if(host)failStillIn(host,id);}
 if(!loading)loadWanted();
}
async function loadWanted(){
 loading=true;
 try{
  if(!gl)init();
  while(wanted&&!failed&&current?.id!==wanted){
   const id=wanted,start=performance.now();
   try{
    // Download first; discard obsolete requests without decoding or uploading.
    await download(id);if(wanted!==id||failed)continue;
    const s=await load(id);
    if(wanted!==id||failed){free(s);continue;}
    const old=current;current=s;free(old);
    status.ready=true;status.id=id;status.triangles=s.tris;status.loadMs=+(performance.now()-start).toFixed(1);status.error=null;
    if(preview?.id===id){preview.began=null;lastDraw=0;}
    if(!preview&&box?.id===id){window.JAYORanges?.layout();if(paint(performance.now()))canvas.classList.add('on');}
    run();
   }catch(e){if(wanted===id){wanted=null;failStill(id);status.error=String(e);console.warn('3D arena unavailable, using a still',e);}}
  }
 }catch(e){failed=true;if(wanted)failStill(wanted);status.error=String(e);}
 finally{loading=false;}
}
// Only when the 3D arena can't be shown at all.
const failStillIn=(host,id)=>{host.style.background='#101a24 url("../latest-main/assets/arenas/'+id+'.webp?v='+assetVersion(id)+'") center/cover';};
function failStill(id){status.ready=false;status.previewId=null;canvas?.classList.remove('on');if(preview?.id===id){preview.host.dataset.loading='true';failStillIn(preview.host,id);}const host=document.querySelector('.arena-bg');if(host&&(!preview||box?.id===id))failStillIn(host,id);}
function layout(b){if(preview){stash=b;return;}box=b;if(current?.id!==b.id){canvas?.classList.remove('on');const host=document.querySelector('.arena-bg');if(host)failStillIn(host,b.id);}if(b.id!==wanted)show(b.id);else if(current?.id===b.id&&!failed&&paint(performance.now())){canvas.classList.add('on');run();}}
return {framing,panHorizontal,layout,view,frameFor,pull,lift,warm,prepare,prepareBattle,preview:startPreview,stopPreview,status:()=>({...status}),test:a=>{cancelAnimationFrame(raf);raf=0;yaw=a;paint();}};
})();






