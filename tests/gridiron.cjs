'use strict';
// American football on the page: Saquon Barkley's own clips exist, his hurdle is the dodge on both sides, his moves are wired,
// and the whirlwind only hides the ball before the throw, never after it.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js'),rigs=read('rigs.js'),ID='men-gridiron-saquon-barkley';
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);
const make=id=>{const a=c.T.profileAthlete({...c.R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:8,momentum:100,moves:c.T.buildMoves(a,c.M)};};
const saquon=make(ID),names=saquon.moves.map(m=>m.name);
for(const n of ['Spin Typhoon','Halfback Pass','Shoulder Truck','Reverse Hurdle'])assert(names.includes(n),n);
const spin=saquon.moves.find(m=>m.name==='Spin Typhoon');
assert(spin.type==='Attack'&&saquon.moves.find(m=>m.name==='Reverse Hurdle').ultimate,'the hurdle is the signature');
assert(saquon.moves.every(m=>m===spin||m.cost<spin.cost),'Spin Typhoon costs the most energy');
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Saquon_Barkley.glb.pack'))),clips=new Set(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).animations.map(a=>a.name.replace(/^JAYO_/,'')));
const G=require(require('node:path').resolve(process.argv[2]||'site','animation-groups.js')),row=c.R.find(x=>x.id===ID);
for(const m of saquon.moves.filter(m=>m.type!=='Recovery'&&m.name!=='Recover'))assert(clips.has(G.moveClip(row,m.name)),m.name+' has its own clip');
for(const n of ['Hurdle_Dodge','Hurdle_Dodge_R','Goal_Line_Smash','Goal_Line_Smash_L','Stiff_Arm','Stiff_Arm_L','Arena_Entrance'])assert(clips.has(n),n);
// Which arm answers: the hand on the side the ball comes to, seen from his side of the arena.
const run=Function('CONTACT',app.match(/function runFor[\s\S]*?\n}/)[0]+'return runFor')(.6);
for(const side of ['p','e'])for(const s of [-1,1]){const shot={x:0,aimX:s*.1},r=run(side,shot,{returned:true}),d=run(side,shot,{deflected:true});
 assert.equal(r.clip.endsWith('_L'),r.anchor==='gloveL');assert.equal(d.clip.endsWith('_L'),r.clip.endsWith('_L'));assert.match(d.clip,/^Stiff_Arm/);
 assert.notEqual(run(side,{x:0,aimX:-s*.1},{returned:true}).clip,r.clip);}
assert.equal(run('e',{x:0,aimX:0},{}),null,'a hit stays a hit');
// Every dodge the page asks for becomes his hurdle, one clip each way.
const swap=rigs.match(/if\(active\?\.clips\.Hurdle_Dodge&&(\/.*?\/)\.test\(name\)\)name=(.*?);/),re=Function('return '+swap[1])(),pick=Function('active','return '+swap[2]);
for(const n of ['Sidestep_Dodge','Duck_Dodge','Jump_Dodge','Backward_Dodge'])assert(re.test(n),n);
assert.equal(pick({evadeDir:1}),'Hurdle_Dodge');assert.equal(pick({evadeDir:-1}),'Hurdle_Dodge_R');
assert.match(app.match(/function runBall[\s\S]*?\n}/)[0],/now-start>=windupMs/,'the ball shows again at the release');
assert(rigs.includes("name==='Barkley_Win'")&&read('sport-motion.js').includes("name:'Barkley_Win'"),'his own celebration');
// Every position in the move list has a place in the animation groups; a tight end is a kind of wide receiver.
for(const role of new Set(c.M.filter(m=>m.sport==='Gridiron').map(m=>m.position)))assert(G.positionOf({sport:'nfl',role}),role);
assert.deepEqual(Array.from(G.positionsOf({sport:'nfl',role:'Tight End'}),p=>p.label),['Wide receiver','Tight end']);
console.log('Barkley: '+names.join(', ')+'; '+clips.size+' clips');
