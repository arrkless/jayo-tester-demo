'use strict';
// Tennis: every stroke is in the packed model, the return matches the side the ball comes to, and the slice follows longest.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),vm=require('node:vm'),assert=require('node:assert/strict');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js'),ID='men-tennis-carlos-alcaraz';
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const {T,R,M}=c;
let seed=11;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const make=id=>{const a=T.profileAthlete({...R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:8,momentum:100,moves:T.buildMoves(a,M)};};
const me=make(ID),him=make('men-soccer-erling-haaland');
// Each move has its own clip and its own timing on screen.
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Carlos_Alcaraz.glb.pack'))),clips=new Set(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).animations.map(a=>a.name.replace('JAYO_','')));
const groups=require(path.join(dist,'animation-groups.js')),athlete=R.find(x=>x.id===ID),table=Object.fromEntries(me.moves.map(m=>[m.name,groups.moveClip(athlete,m.name)]));
const shots=me.moves.filter(m=>m.type==='Attack'||m.ultimate);assert.equal(shots.length,4);
for(const m of shots){assert(table[m.name],m.name+' has no swing');assert(clips.has(table[m.name]),table[m.name]+' is not in the model');assert(app.includes("'"+m.name+"':{intro:"),m.name+' has no timing');}
assert.equal(new Set(shots.map(m=>table[m.name])).size,4,'four different swings');
// The stroke is on the side the ball comes to, seen from either end of the court.
const strokeFor=new Function('CONTACT','return '+app.match(/function strokeFor\([\s\S]*?\n\}/)[0])(15/24);
const ball=(x,tag='power',depth=0)=>({aimX:x,x:0,move:{tag},profile:{depth}}),pick=(side,x,k,tag,depth)=>strokeFor(side,ball(x,tag,depth),k)?.clip;
assert.equal(pick('e',-.3,{returned:true}),'Forehand_Return');assert.equal(pick('e',.3,{returned:true}),'Backhand_Return');
assert.equal(pick('p',.3,{returned:true}),'Forehand_Return');assert.equal(pick('p',-.3,{returned:true}),'Backhand_Return');
assert.equal(pick('e',.3,{returned:true},'aerial'),'High_Volley');assert.equal(pick('e',.3,{returned:true},'aerial',1),'Backhand_Return');
assert.equal(pick('e',.3,{deflected:true}),'Defensive_Slice');assert.equal(pick('e',-.3,{deflected:true}),'Reflex_Volley');
assert.equal(pick('e',.3,{attempted:true,zone:'miss'}),'Swing_Miss');assert.equal(pick('e',.3,{zone:'miss'}),undefined);
for(const n of ['Forehand_Return','Backhand_Return','High_Volley','Defensive_Slice','Reflex_Volley','Swing_Miss','Racket_Spin','Arena_Entrance'])assert(clips.has(n),n);
// The slice follows longest: it locks closer to the hit than any other shot of his, which is what the hint in guide.js says.
const profile=m=>T.trackingExchangeShot(T.trackingExchangeStart(me,him,m),me,him,random).profile,slice=shots.find(m=>m.ultimate),sp=profile(slice);
assert.equal(slice.name,'Slice, Nice');const free=p=>p.contactMs-p.lockMs;for(const m of shots)if(m!==slice)assert(free(sp)<free(profile(m))-20,'follows longer than '+m.name);assert(read('guide.js').includes('His slice follows you the longest.'));
// Haaland can get out of its way.
let out=0,n=2000;for(let i=0;i<n;i++){const s=T.trackingExchangeShot(T.trackingExchangeStart(me,him,slice),me,him,random),p=s.profile,a=random()*Math.PI*2;let k=1;for(let t=0;t<p.contactMs;t+=25){if(t>=p.lockMs)k=-1;const on=t>=p.windupMs+300?k:0;T.trackingStep(s,{x:Math.cos(a)*on,y:Math.sin(a)*on},Math.min(p.contactMs,t+25));}if(s.contact.zone==='miss')out++;}
assert(out/n>.5,'cutting back at the lock gets clear '+out/n);
// Coco Gauff: the same three shots, plus a backhand that arrives sooner than any other shot of hers.
{const id='women-tennis-coco-gauff',coco=make(id),g=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Coco_Gauff.glb.pack'))),has=new Set(JSON.parse(g.subarray(20,20+g.readUInt32LE(12))).animations.map(a=>a.name.replace('JAYO_','')));
 const own=coco.moves.filter(m=>m.type==='Attack'||m.ultimate),tableC=Object.fromEntries(own.map(m=>[m.name,groups.moveClip(R.find(x=>x.id===id),m.name)])),blast=own.find(m=>m.ultimate),land=m=>{const p=profile2(m);return p.contactMs-p.windupMs;},profile2=m=>T.trackingExchangeShot(T.trackingExchangeStart(coco,him,m),coco,him,random).profile;
 assert.equal(blast.name,'Backhand Blast');assert.equal(new Set(own.map(m=>tableC[m.name])).size,4);
 for(const m of own){assert(has.has(tableC[m.name]),tableC[m.name]+' is not in her model');assert(app.includes("'"+m.name+"':{intro:"),m.name+' has no timing');if(m!==blast)assert(land(blast)<land(m)-100,'the Blast arrives before '+m.name);}
 for(const n of ['Forehand_Return','Backhand_Return','High_Volley','Defensive_Slice','Reflex_Volley','Swing_Miss','Racket_Spin','Arena_Entrance','Victory'])assert(has.has(n),n);
 assert(read('guide.js').includes('Her Backhand Blast gets to you fastest.'));}
console.log('Tennis: four swings, returns on the ball side, slice locks '+Math.round(free(sp))+' ms before the hit, cut back clears '+Math.round(out/n*100)+'%');
