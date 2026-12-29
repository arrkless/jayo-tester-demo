'use strict';
// The published /golf preview is the latest 19-athlete build. Test its
// selector and injury mechanics as well as the existing /master gate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const site=path.resolve(process.argv[2]||'site');
const master=path.join(site,'master'),golf=path.join(site,'golf');
function run(file,...args){
 const r=spawnSync(process.execPath,[path.join(__dirname,'master',file),...args],{stdio:'inherit'});
 assert.equal(r.status,0,file+' failed');
}
for(const [root,expected] of [[master,18],[golf,19]]){
 const read=f=>fs.readFileSync(path.join(root,f),'utf8'),m=JSON.parse(read('runtime-manifest.json'));
 const roster=Function(read('data.js')+';return ROSTER')();
 assert.equal(roster.length,expected);assert.equal(m.rigs.length,expected);
 const ids=[...read('index.html').matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(ids.sort(),roster.map(a=>a.id).sort());assert.equal(new Set(m.rigs.map(r=>r.runtimeID)).size,expected);
 assert.deepEqual(m.rigs.map(r=>r.runtimeID).sort(),roster.map(a=>a.id).sort());
 assert.equal(m.arenaAvailability.active,'sunstone');assert.equal(m.arenaAvailability.selectionEnabled,false);
 assert.equal(m.selectorSportSwipe.version,'athlete-swipe-2');assert.equal(m.cameraCutaway.version,'cutaway-2');assert.equal(m.selectorCelebration.version,'victory-spotlight-1');
 assert.equal(m.rigSurfaceRepair.supplements.length,expected);
 for(const r of [...m.rigs,...m.rigSurfaceRepair.supplements]){
  const b=fs.readFileSync(path.join(root,'assets','rigs',r.file));assert.equal(b.length,r.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),r.sha256);
 }
 assert.equal(roster.some(a=>a.id==='men-golf-tiger-woods'),expected===19);
 // The tennis subtitle hotfix changed the JS cache key, not the swipe implementation.
 assert(read('index.html').includes('select.js?v=tennis-no-subtitle-1'));assert(read('index.html').includes('select.css?v=athlete-swipe-2'));assert(read('select.js').includes("isTennis=a.sport==='tennis'"));
 assert.equal(m.freeLocomotion.version,'locomotion-2');assert.equal(m.neutralMovement.version,'movement-balance-2');assert.equal(m.movementBalance.pairs,expected*(expected-1)/2);assert.equal(m.neutralMovement.distancePerEnergy,2);
 run('paid-neutral-movement.cjs',root);
 run('movement-balance.cjs',root);
 run('free-gait.cjs',root);
 run('selector-release.cjs',root);
 run('selector-victory-regression.cjs',root);
}
run('selector-sport-swipe-regression.cjs',path.join(master,'select.js'),path.join(golf,'select.js'));
run('retarget-injury-regression.cjs',golf);
console.log('SELECTOR RELEASE: both preview manifests, packed rig hashes, winning animations, swipe navigation, Sunstone lock and golf injury mechanics passed.');
