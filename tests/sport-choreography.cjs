'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'site'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),S=require(path.join(root,'sport-motion.js'));
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const app=read('app.js'),html=read('index.html'),rigs=read('rigs.js');
const KEEPER='men-soccer-gianluigi-donnarumma',DEFENDER='men-soccer-virgil-van-dijk';
const clipsIn=file=>{const b=require('node:zlib').gunzipSync(fs.readFileSync(path.join(root,'assets/rigs',file)));return JSON.parse(b.subarray(20,20+b.readUInt32LE(12))).animations.map(a=>a.name.replace(/^JAYO_/,''));};
const own={[KEEPER]:clipsIn('Gianluigi_Donnarumma.glb.pack'),[DEFENDER]:clipsIn('Virgil_van_Dijk.glb.pack')};
const mapper=app.slice(app.indexOf('const pilotMoves='),app.indexOf('const regionalChoreo='));
const {moveClip,baseMoveClip}=Function('window','KEEPER','DEFENDER',mapper+';return {moveClip,baseMoveClip};')({JAYOSportMotion:S},KEEPER,DEFENDER);
for(const page of [html])assert(page.indexOf('sport-motion.js?v=')>0&&page.indexOf('sport-motion.js?v=')<page.indexOf('rigs.js?v='));
assert(app.includes("play(sender,volley?.clip||rallyClip(a,'return'),false,"));
assert(app.includes("rallyClip(shot.receiver.athlete,'control')"));
assert(rigs.includes("window.JAYOSportMotion?.rally(active.hasBat?'cricket':'soccer','ready')"));
assert(/Test all \d+ character clips/.test(html));
assert(app.includes("qaClips('p').length+qaClips('e').length"));
const lists=['soccer','cricket'].map(s=>S.library(s));
for(const list of lists){assert.equal(list.length,7);assert.equal(list.filter(c=>c.category==='Windup').length,4);assert.equal(list.filter(c=>c.category==='Rally').length,3);}
assert.equal(new Set(lists.flat().map(c=>c.name)).size,14);
let mappings=0,ownClips=0;
for(const [size,rules] of [[1,'rotation'],[3,'elimination'],[3,'rotation']])for(const row of R){
 if(!['soccer','cricket'].includes(row.sport))continue;
 const athlete=T.profileAthlete({...row,rating:8,battleSize:size,battleRules:rules,depth:'mid'});
 const library=S.library(row.sport);
 for(const move of T.buildMoves(athlete,M)){
  const before=baseMoveClip(move,athlete),after=moveClip(move,athlete);
  if(move.type==='Defense'){assert.equal(after,before);continue;}
  if(move.type!=='Attack')continue;
  if(own[row.id]&&!library.some(c=>c.name===after)){assert(own[row.id].includes(after),row.name+' has no clip '+after);ownClips++;continue;}
  const spec=library.find(c=>c.name===after);
  assert(spec,'no sport-specific windup for '+row.id+' '+move.name);
  assert.equal(spec.base,move.ultimate?(row.sport==='cricket'?'Six_Smash':'Cannon_Shot'):before,'authored contact anchor changed');
  mappings++;
 }
 assert.equal(S.rally(row.sport,'return'),moveClip({name:'Counter Return',type:'Attack'},athlete));
}
assert(mappings>0&&ownClips>0);
console.log('PASS sport choreography: 14 named sport-only motions; '+mappings+' roster/mode attack mappings; '+ownClips+' own-clip attacks found in the Donnarumma and Van Dijk models; exact prior base preserved, rally stance and return wiring.');
