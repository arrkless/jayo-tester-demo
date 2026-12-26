// The feet ring must tell the truth: feet inside it exactly when the engine says the ball hits.
const assert=require('node:assert'),path=require('node:path'),dist=path.resolve(process.argv[2]||'site');
const F=require(path.join(dist,'floor-target.js')),radius=92,floorY=279,baseX=144;
let n=0;
for(const outerRadius of [.41,.70,.78])for(let i=0;i<4000;i++){
 const aimX=Math.random()-.5,aimY=Math.random()-.5,x=aimX+(Math.random()-.5)*2,y=aimY+(Math.random()-.5)*2;
 const zone=Math.hypot(aimX-x,aimY-y)>=outerRadius?'miss':'glancing';
 const r=F.sample({baseX,floorY,radius,aimX,aimY,outerRadius,locked:true,zone});
 // trackingOffset moves the athlete by x*radius and y*radius*.75
 const fx=baseX+x*radius,fy=floorY+y*radius*.75,inside=((fx-r.x)/(r.w/2))**2+((fy-r.y)/(r.h/2))**2<1;
 assert.equal(inside,zone!=='miss');assert.equal(r.safe,!inside);n++;
}
const s=o=>F.sample({baseX,floorY,radius,aimX:0,aimY:0,outerRadius:.41,...o});
assert.equal(s({locked:false,zone:'miss'}).safe,false,'never green while the shot still follows you');
assert.equal(s({locked:true,zone:'glancing',sixLeft:2}).dodged,4/6);
assert.equal(s({locked:true,zone:'direct',sixLeft:6}).split,false);
console.log('Defense rings: feet inside the ring exactly when hit, '+n+' positions');
