'use strict';
// Tom Brady: every move has a clip that is in his model, he throws back from the side the ball comes to, and his arms stay natural.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js'),ID='men-gridiron-tom-brady';
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);
const row=c.R.find(x=>x.id===ID),a=c.T.profileAthlete({...row,rating:8,battleSize:1,depth:'mid',battleRules:'rotation'}),moves=c.T.buildMoves(a,c.M),G=require(require('node:path').resolve(process.argv[2]||'site','animation-groups.js'));
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Tom_Brady.glb.pack'))),clips=new Set(JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).animations.map(x=>x.name.replace(/^JAYO_/,'')));
for(const n of ['Deep Bomb','Precision Pass','Quick Pass','Perfect Spiral']){const m=moves.find(m=>m.name===n);assert(m,n);assert(clips.has(G.moveClip(row,n)),n+' has its own clip');assert(app.includes("'"+n+"':{intro:"),n+' has its timing');assert(m.acc<=99,n+' accuracy '+m.acc);}
const best=moves.find(m=>m.ultimate);assert.equal(best.name,'Perfect Spiral');assert.equal(best.path,'SPIRAL');assert(read('ball.js').includes('SPIRAL:{axis:'),'the ball spins in a spiral');
assert.equal(row.strongHand,'right');assert.deepEqual(Array.from(G.missing(row)),[],'intro, win and signature');
const pass=Function('CONTACT',app.match(/function passFor[\s\S]*?\n}/)[0]+'return passFor')(.6);
for(const side of ['p','e'])for(const s of [-1,1]){const shot={x:0,aimX:s*.1},r=pass(side,shot,{returned:true}),d=pass(side,shot,{deflected:true});
 assert(clips.has(r.clip)&&clips.has(d.clip));assert.equal(r.clip,r.anchor==='gloveL'?'Shovel_Pass':'Quick_Release');assert.equal(d.anchor,r.anchor);assert.equal(d.clip.endsWith('_L'),d.anchor==='gloveL');
 assert.notEqual(pass(side,{x:0,aimX:-s*.1},{returned:true}).clip,r.clip);}
assert.equal(pass('e',{x:0,aimX:0},{}),null,'a hit stays a hit');
assert(/a\.id===BACK\?'hurdle':'spiral'/.test(app)&&read('signature-vfx.js').includes("kind==='spiral'"),'his signature has its own look');
// His own attack and celebrations
{const names=app.match(/ownAttacks=(\{.*?\}\})/)[1],own=vm.runInNewContext('('+names+')')[ID];for(const [from,to] of Object.entries(own)){assert(moves.some(m=>m.name===from),from+' is still his to replace');assert(clips.has(G.moveClip(row,to)));assert(app.includes("'"+to+"':{intro:"));}}
{const s=vm.createContext({window:{}});vm.runInContext(read('sport-motion.js'),s);const M=s.window.JAYOSportMotion,list=M.allCelebrations(row);
 assert(list.length>=3);assert.equal(new Set(list.map(x=>x.name)).size,list.length);for(const x of list){assert(clips.has(x.authored),x.name);assert(x.duration===3&&x.loop===1);assert(G.groupOf(row,x.authored)?.level==='athlete');if(x.camera)assert.equal(x.camera.length,3);}}
console.log(execFileSync('node',[path.join(__dirname,'tennis-arms.cjs'),process.argv[2]||'site'],{env:{...process.env,ID,PRINT:''}}).toString().trim());
console.log('Brady: '+moves.map(m=>m.name).join(', ')+'; '+clips.size+' clips');
