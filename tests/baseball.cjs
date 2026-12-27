'use strict';
// Baseball: he bats left and throws right, every move has its own clip and timing, and a ball is hit back from the side it comes to.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),vm=require('node:vm'),assert=require('node:assert/strict');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js'),ID='men-baseball-shohei-ohtani';
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const {T,R,M}=c,G=require(path.join(dist,'animation-groups.js')),S=require(path.join(dist,'sport-motion.js'));
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Shohei_Ohtani.glb.pack'))),clips=new Set(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).animations.map(a=>a.name.replace('JAYO_','')));
const a=R.find(x=>x.id===ID),f=T.profileAthlete({...a,rating:8,battleSize:1,depth:'mid',battleRules:'rotation'}),shots=T.buildMoves(f,M).filter(m=>m.type==='Attack');
assert.deepEqual([S.preferredSide(a),S.preferredSide(a,'throw')],['left','right']);assert.equal(S.label(a),'Bats: Left · Throws: Right');
assert.deepEqual([...shots.map(m=>m.name)].sort(),['Fastball','Home Run','Sweeper','Two-Way Blast']);
const anchor=n=>app.match(new RegExp("'"+n+"':\\{intro:.*anchor:'(\\w+)'"))?.[1];
for(const m of shots){const clip=G.moveClip(a,m.name);assert(clips.has(clip),m.name+' has no clip in the model');assert.equal(anchor(m.name),/Fastball|Sweeper/.test(m.name)?'glove':'racket',m.name+' leaves from the wrong hand');}
assert.equal(new Set(shots.map(m=>G.moveClip(a,m.name))).size,4);
const swing=new Function('CONTACT','return '+app.match(/function swingFor\([\s\S]*?\n\}/)[0])(15/24);
const ball=(x,tag='power',depth=0,bats='left')=>({aimX:x,x:0,move:{tag},profile:{depth},receiver:{athlete:{battingHand:bats}}}),pick=(side,k,...b)=>swing(side,ball(...b),k)?.clip,hit={returned:true};
assert.equal(pick('e',hit,.3),'Line_Drive');assert.equal(pick('e',hit,-.3),'Pull_Shot');assert.equal(pick('p',hit,-.3),'Line_Drive');assert.equal(pick('p',hit,.3),'Pull_Shot');
assert.equal(pick('e',hit,.3,'power',0,'right'),'Pull_Shot','a right-handed hitter is the other way round');
assert.equal(pick('e',hit,.3,'aerial'),'High_Heat');assert.equal(pick('e',hit,.3,'aerial',1),'Line_Drive');
assert.equal(pick('e',{deflected:true},.3),'Bunt');assert.equal(pick('e',{attempted:true,zone:'miss'},.3),'Swing_Miss');assert.equal(pick('e',{zone:'miss'},.3),undefined);
for(const n of ['Line_Drive','Pull_Shot','High_Heat','Bunt','Swing_Miss','Capture_Ready','Capture_Control','Called_Shot','Arena_Entrance','Victory','Bat_Toss','Tea_Whisk'])assert(clips.has(n),n);
console.log('Baseball: bats left, throws right, two pitches and two hits, returns on the ball side');
