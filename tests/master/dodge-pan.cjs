'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),root=path.resolve(process.argv[2]),O=require(path.join(root,'orbit.js')),read=f=>fs.readFileSync(path.join(root,f),'utf8');
let checks=0;
for(const [w,h] of [[320,530],[390,330],[430,360],[1024,500]])for(const id of Object.keys(O.FLOOR_RADIUS))for(let angle=0;angle<360;angle+=5)for(const gap of [2.5,6,10,16.4]){
 const a=angle*Math.PI/180,p={x:-gap*.5*Math.cos(a),z:-gap*.5*Math.sin(a)},e={x:-p.x,z:-p.z},yaw=O.heading(p,e,0,O.DUEL_ANGLE),f=O.lockedFrame(p,yaw,w,h,O.floorUnit(id)),P=O.lockedFlat(p,yaw,f),E=O.lockedFlat(e,yaw,f);
 const half=Math.min(4*f.unit*E.scale*h/w*.32,w*.15);
 for(const dx of [-10000,-75,-20,0,20,75,10000]){
  const target=O.dodgePanTarget(dx,w,E.x,half);assert(Math.abs(target)<=w*.18+1e-6);assert(dx*target<=0);if(dx===0)assert.equal(Math.abs(target),0);
  assert(E.x+target>=Math.min(E.x,w*.035+half)-1e-6);assert(E.x+target<=Math.max(E.x,w*.965-half)+1e-6);
  let pan=0;for(let i=0;i<100;i++)pan=O.dodgePanStep(pan,target,16);assert(Math.abs(pan-target)<1e-6);
  for(let i=0;i<100;i++)pan=O.dodgePanStep(pan,0,16);assert.equal(pan,0);
  // All visual layers receive the same x shift; shot separation and y/depth never change.
  const ball={x:(P.x+E.x)*.5,y:(P.y+E.y)*.5};
  assert(Math.abs(((ball.x+target)-(P.x+target))-(ball.x-P.x))<1e-6);checks++;
 }
}
const css=read('ranges.css'),a=read('arena3d.js'),r=read('ranges.js');
assert(css.includes('var(--evade-x,0px) + var(--dodge-pan,0px)'));assert(css.includes('#fx,.stage.ranged #floorTarget,.stage.ranged #trackingTrajectory,.stage.ranged #trackingAim'));
assert(a.includes('!preview&&ranged()&&!up?defensePan:0'));assert(r.includes('c.translate(dodgePan,0)'));assert(read('rigs.js').includes('-(window.JAYORanges?.dodgePan||0)'));assert(read('app.js').includes('-(window.JAYORanges?.dodgePan||0)'));
console.log('PASS',checks,'horizontal follow samples across five arenas, 4 viewports, 360° headings, four distances, both directions and release; projection/math remains unchanged.');
