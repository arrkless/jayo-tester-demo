'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]),s=fs.readFileSync(path.join(root,'rigs.js'),'utf8'),start=s.indexOf(' const RUN_RATE=.80;'),end=s.indexOf(' const injuryBlendMs',start);
assert(start>=0&&end>start);
const names=['pelvis','spine','chest','neck','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R','upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'];
const pose=()=>names.map(()=>({rotation:[0,0,0,1],translation:[0,0,0],scale:[1,1,1]}));
const model={j:{nodes:names.map(name=>({name,rotation:[0,0,0,1],translation:[0,0,0]}))},clips:{Forward_Run:{duration:1},Backpedal:{duration:1}}};
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],norm=q=>{let l=Math.hypot(...q)||1;return q.map(v=>v/l);};
let stamp=100,reduce=false,limp=0;
const ctx=vm.createContext({performance:{now:()=>stamp},matchMedia:()=>({matches:reduce}),limpOf:()=>limp,injuryRegion:'body',healthHP:100,injurySeverity:0,side:'p',clip:'Idle',reset(){ctx.clip='Idle';},brakeFXKind:'',clearBrakeDust(){},I,mul:I,trs:I,norm,dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),choreoPose:()=>{const p=pose();p[4].rotation=[-.45,0,0,.893];return p;},blendPose:(a,b,t)=>a.map((v,i)=>({...v,rotation:norm(v.rotation.map((x,k)=>x+(b[i].rotation[k]-x)*t))}))});
vm.runInContext(s.slice(start,end)+';globalThis.api={freeLocomotion,haltFree,moveEnvelope,motionPose,snapshot:()=>({...motion})}',ctx);
const a=ctx.api;const input=(dx,dy,travel=.09)=>({dx,dy,travel,pressure:1,seconds:.016});
a.freeLocomotion(input(1,0));let first=a.snapshot().phase;const p=a.motionPose(model,pose(),stamp,0);assert(Math.abs(p[4].rotation[0])+Math.abs(p[7].rotation[0])>.2,'lateral legs animate');
for(let i=0;i<30;i++){stamp+=16;a.freeLocomotion(input(1,0));assert(a.moveEnvelope(stamp)>.9);}
assert.notEqual(a.snapshot().phase,first);assert.equal(a.snapshot().dx,1);
stamp+=16;a.freeLocomotion(input(-1,0));assert.equal(a.snapshot().dx,-1);assert.equal(a.snapshot().pivotAt,stamp);
for(const dy of [-1,1]){stamp+=16;a.freeLocomotion(input(0,dy));assert(Math.abs(a.motionPose(model,pose(),stamp,0)[4].rotation[0])>.1,'advance/backpedal animate');}
reduce=true;stamp+=16;a.freeLocomotion(input(1,0));assert(Math.abs(a.motionPose(model,pose(),stamp,0)[4].rotation[0])+Math.abs(a.motionPose(model,pose(),stamp,0)[7].rotation[0])>.05,'essential gait visible even with reduced decorative motion');
a.haltFree();stamp+=250;assert.equal(a.moveEnvelope(stamp),0);
ctx.clip='Recover_Energy';stamp+=16;a.freeLocomotion(input(1,0));assert.equal(ctx.clip,'Idle');
assert(s.includes("views[side].freeLocomotion?.(params)"));assert(fs.readFileSync(path.join(root,'ranges.js'),'utf8').includes("travel:moved.travel"));
console.log('PASS',root,'distance-driven stride, sustained held input, direction reversal, advance and backpedal, reduced-motion essential gait, release fade and stale clip reset');
