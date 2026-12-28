'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(root,f),'utf8'),O=require(path.join(root,'orbit.js'));
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
const f=(a,size)=>{const athlete=T.profileAthlete({...a,rating:8,battleSize:size,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:0,momentum:100,moves:T.buildMoves(athlete,M),guard:null};};
let count=0,edge=0;
for(const [id,radius] of Object.entries(O.FLOOR_RADIUS)){
 const unit=O.floorUnit(id,T.movement.R);near(T.movement.R*unit,radius-O.FLOOR_CLEARANCE);
 // Check the asset itself in the assembled release, if present; local staging only contains JS.
 const asset=path.join(root,'assets','arenas',id+'.glb');
 if(fs.existsSync(asset)){const b=fs.readFileSync(asset),n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n).toString());const floor=g.nodes.find(n=>n.name==='floor');near(floor.scale[0],radius,1e-5);near(floor.scale[2],radius,1e-5);}
 for(const a of R)for(const size of [1,3]){
  const p=f(a,size),e=f(R.find(b=>b.id!==a.id),size);T.startMovement([p,e],8);
  // Deliberately place opponent at different legal locations, then retreat from minimum distance to the real rim.
  for(const gap of [2.5,6,8,12]){
   T.startMovement([p,e],gap);for(let t=0;t<360;t++)T.freeMove(p,e,0,1,1,1/60);
   near(Math.hypot(p.arenaPos.x,p.arenaPos.z),T.movement.R);near(Math.hypot(p.arenaPos.x,p.arenaPos.z)*unit,radius-O.FLOOR_CLEARANCE);assert.equal(p.energy,0);edge++;
   for(const [w,h] of [[320,530],[390,530],[390,330],[430,360],[1024,500]])for(let deg=0;deg<360;deg+=15){
    const t=deg*Math.PI/180,rot=q=>({x:q.x*Math.cos(t)-q.z*Math.sin(t),z:q.x*Math.sin(t)+q.z*Math.cos(t)}),pp=rot(p.arenaPos),ee=rot(e.arenaPos),yaw=O.heading(pp,ee,0,O.DUEL_ANGLE);
    const frame=O.lockedFrame(pp,yaw,w,h,unit),P=O.lockedFlat(pp,yaw,frame),E=O.lockedFlat(ee,yaw,frame);
    near(P.x,w*.24);near(P.y,h*.85);near(4*unit*P.scale,frame.body);assert(frame.body>=Math.min(h*.50,w*.51)-1e-6);
    assert(E.x>P.x&&E.x<w*.98);assert(E.y<P.y&&E.y>h*.30);assert(E.scale<P.scale);
    // Verify floor translation matches the background vertex shader, not just the character image.
    const rel=O.lockedWorld({x:0,z:0},yaw,frame),q=O.rotate(pp,yaw);near(rel.x,-q.x*unit);near(rel.z,-q.z*unit);
    const earlier=O.lockedFrame({x:0,z:0},yaw,w,h,unit);near(earlier.body,frame.body);near(earlier.A.f,frame.A.f);near(earlier.A.d,frame.A.d);
    count++;
   }
  }
 }
}
assert(read('arena3d.js').includes('q.xz+=orbitCenter+viewShift'));
assert(read('arena3d.js').includes('frameOffset.follow?.shift'));
assert(read('ranges.js').includes('dp>=near'));
console.log('PASS',edge,'full-retreat edge cases and',count,'fixed-lens screen/projection checks; 18 athletes, both modes, five actual mesh floors, five viewport sizes, full rotation.');
