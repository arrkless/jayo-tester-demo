'use strict';
// Actual Sunstone GLB-derived conservative height map. Test every legal
// sampled orientation, camera lift, ground inverse, HUD fit, and cinematic
// base camera composition. Engine state remains untouched.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]),O=require(path.join(root,'orbit.js')),unit=O.floorUnit('sunstone'),near=(a,b,m)=>assert(Math.abs(a-b)<1e-6,m||[a,b].join(' vs '));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'runtime-manifest.json')));
const mesh=fs.readFileSync(path.join(root,'assets/arenas/sunstone.glb'));
assert.equal(crypto.createHash('sha1').update('blob '+mesh.length+'\0').update(mesh).digest('hex'),manifest.cameraClearance.sourceArenaBlob,'height envelope must match the published arena');
let cases=0,lifted=0,clear=0,worst=0,projection=0;const sizes=[[390,338],[320,280],[430,620],[1280,720]];
for(const r of [0,2,4,6,7.5,8.2])for(let k=0;k<36;k++){
 const a=k*Math.PI/18,p={x:r*Math.cos(a),z:r*Math.sin(a)};
 for(let j=0;j<36;j++)for(const d of [2.5,4,7.5,10,14]){
  const b=j*Math.PI/18,e={x:p.x+d*Math.cos(b),z:p.z+d*Math.sin(b)};if(Math.hypot(e.x,e.z)>8.2001)continue;
  const yaw=b+O.DUEL_ANGLE,pr=O.clearancePitch(p,e,yaw,unit,'sunstone');
  assert(pr>=0&&pr<=O.MAX_LIFT);assert(O.clearView(p,e,yaw,unit,pr),'exterior clearance unresolved');if(pr){lifted++;worst=Math.max(worst,pr)}else clear++;cases++;
  for(const [w,h] of sizes){
   const f=O.lockedFrame(p,yaw,w,h,unit,pr,e),P=O.lockedFlat(p,yaw,f),E=O.lockedFlat(e,yaw,f);
   near(P.x,w*.24);near(P.y,h*.85);assert(E.scale>0&&Number.isFinite(E.x)&&Number.isFinite(E.y));
   if(pr){assert(E.y-3.64*unit*E.scale>=h*.30-1e-6,'opponent under HUD');assert(E.x+1.1*unit*E.scale<=w*.94+1e-6,'opponent outside stage');}
   for(const q of [p,e]){
    const v=O.lockedFlat(q,yaw,f),raw=O.rotate({x:q.x-p.x,z:q.z-p.z},yaw);
    if(pr){const inv=O.floorAt(f.A,f.A.f,f.left,f.top,v.x,v.y);near(inv.x,raw.x*unit);near(inv.z,raw.z*unit);}
    const t=O.tipWorld({x:raw.x*unit,y:0,z:raw.z*unit},f.A),D=f.A.d-t.z;
    near(f.left+f.A.f*t.x/D,v.x);near(f.top+f.A.f*(f.A.h-t.y)/D,v.y);projection++;
   }
  }
 }
}
assert(lifted>100&&clear>100);let a=0;for(let i=0;i<100;i++){const b=O.clearanceStep(a,1,16);assert(b>=a&&b<=1);a=b;}near(a,1);for(let i=0;i<150;i++){const b=O.clearanceStep(a,0,16);assert(b<=a&&b>=0);a=b;}near(a,0);assert.equal(O.clearanceStep(0,.9,16,true),.9);
assert.equal(O.clearancePitch({x:8,z:0},{x:0,z:0},0,unit,'future'),0);
// Test the actual ring and cinematic inverse/projection functions with the lifted frame.
for(const pitch of [.09,.45,.9,1.08]){
 const p={x:6,z:0},e={x:0,z:0},f=O.lockedFrame(p,Math.PI+O.DUEL_ANGLE,390,338,unit,pitch,e);
 const win={JAYOArena3D:{view:()=>f,pull:l=>({s:1,x:0,y:0,cx:0,cy:0})}};
 const ctx=vm.createContext({window:win,JAYOArena3D:win.JAYOArena3D,JAYOOrbit:O,document:{querySelector:()=>({clientWidth:390,clientHeight:338})},performance:{now:()=>0}});
 vm.runInContext(fs.readFileSync(path.join(root,'rings3d.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(root,'overhead.js'),'utf8'),ctx);
 const cam=win.JAYORings.camera(),OH=win.JAYOOverhead;
 for(const q of [{x:0,y:0,z:0},{x:2,y:0,z:-4},{x:2,y:1,z:-4}]){
  const a=cam.flat(q),b=OH.project(q,0);near(a.x,b.x);near(a.y,b.y);
  if(q.y===0){const inv=cam.floor(a.x,a.y),cin=OH.floor(a.x,a.y);near(inv.x,q.x);near(inv.z,q.z);near(cin.x,q.x);near(cin.z,q.z);}
  const top=OH.project(q,1);assert(Number.isFinite(top.x)&&Number.isFinite(top.y));
 }
}
console.log('PASS',cases,'legal Sunstone positions;',lifted,'lifted,',clear,'unchanged;',projection,'projection/inverse checks; max lift',worst,'radians; smooth rise/return, HUD fit, cinematic/ring alignment.');
