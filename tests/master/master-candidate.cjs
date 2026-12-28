'use strict';
// QA-only staging gate. Stable root and distance release tests remain unchanged.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const site=path.resolve(process.argv[2]||'site'),root=fs.existsSync(path.join(site,'master','runtime-manifest.json'))?path.join(site,'master'):site;
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const manifest=JSON.parse(read('runtime-manifest.json'));
assert.equal(R.length,18);assert.equal(T.movement.start,8);assert.equal(manifest.rigs.length,18);
assert.equal(new Set(R.map(a=>a.id)).size,18);
const ids=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(ids.slice().sort(),R.map(a=>a.id).sort());
for(const r of manifest.rigs){assert(R.some(a=>a.id===r.runtimeID));const p=path.join(root,'assets','rigs',r.file),b=fs.readFileSync(p);assert.equal(b.length,r.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),r.sha256);for(const [dir,ext] of [['fighters','png'],['faces','webp']])assert(fs.existsSync(path.join(root,'assets',dir,r.runtimeID+'.'+ext)));assert(read('rigs.js').includes(r.file));}
const groups=require(path.join(root,'animation-groups.js'));
for(const id of ['men-track-usain-bolt','women-track-shacarri-richardson']){const a=R.find(a=>a.id===id),f=T.profileAthlete({...a,rating:8,battleSize:1,depth:'mid',battleRules:'rotation'}),attacks=T.buildMoves(f,M).filter(m=>m.type==='Attack');assert.equal(attacks.length,4);for(const m of attacks)assert(groups.moveClip(a,m.name),'Track attack mapping missing for '+m.name);}
assert(read('ranges.js').includes('const visible=!!model'));assert(read('rigs.js').includes("phase==='idle'?neutralOffset(side,currentId):0"));assert(!read('index.html').includes('class="key-hint"'));
for(const file of ['energy.cjs','range-circles.cjs','distance-joystick.cjs','fight-deck.cjs','retarget-injury-regression.cjs','poses.cjs','persistent-floor.cjs','camera-orbit.cjs','free-motion.cjs','three-quarter.cjs','locked-follow.cjs','dodge-pan.cjs','rim-strafe.cjs','recover-retarget.cjs','latest-animation-retarget.cjs','rig-pixel-regression.cjs']){
 const r=spawnSync(process.execPath,[path.join(__dirname,file),root],{stdio:'inherit'});assert.equal(r.status,0,file+' failed');
}
console.log('MASTER QA: all 18 runtime hashes, selector, Track moves, energy, joystick, proximity rings, 1v1/3v3 injury mechanics and packed pose and camera orbit checks pass.');


