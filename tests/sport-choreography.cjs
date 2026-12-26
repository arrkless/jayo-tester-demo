'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'site'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),S=require(path.join(root,'sport-motion.js'));
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const app=read('app.js'),html=read('index.html'),run=read('run-preview.html'),rigs=read('rigs.js');
const mapper=app.slice(app.indexOf('const pilotMoves='),app.indexOf('const regionalChoreo='));
const {moveClip,baseMoveClip}=Function('window',mapper+';return {moveClip,baseMoveClip};')({JAYOSportMotion:S});
for(const page of [html,run])assert(page.indexOf('sport-motion.js?v=')>0&&page.indexOf('sport-motion.js?v=')<page.indexOf('rigs.js?v='));
assert(app.includes("play(sender,rallyClip(a,'return'),false,"));
assert(app.includes("rallyClip(shot.receiver.athlete,'control')"));
assert(rigs.includes("window.JAYOSportMotion?.rally(active.hasBat?'cricket':'soccer','ready')"));
assert(html.includes('Test all 104 character clips'));
for(const category of ['Soccer · Windup','Soccer · Rally','Cricket · Windup','Cricket · Rally'])assert(app.includes(category));
assert(app.includes("qaClips('p').length+qaClips('e').length"));
const lists=['soccer','cricket'].map(s=>S.library(s));
for(const list of lists){assert.equal(list.length,7);assert.equal(list.filter(c=>c.category==='Windup').length,4);assert.equal(list.filter(c=>c.category==='Rally').length,3);}
assert.equal(new Set(lists.flat().map(c=>c.name)).size,14);
let mappings=0;
for(const [size,rules] of [[1,'rotation'],[3,'elimination'],[3,'rotation']])for(const row of R){
 if(!['soccer','cricket'].includes(row.sport))continue;
 const athlete=T.profileAthlete({...row,rating:8,battleSize:size,battleRules:rules,depth:'mid'});
 const library=S.library(row.sport);
 for(const move of T.buildMoves(athlete,M)){
  const before=baseMoveClip(move,athlete),after=moveClip(move,athlete);
  if(move.type==='Defense'){assert.equal(after,before);continue;}
  if(move.type!=='Attack')continue;
  const spec=library.find(c=>c.name===after);
  assert(spec,'no sport-specific windup for '+row.id+' '+move.name);
  assert.equal(spec.base,move.ultimate?(row.sport==='cricket'?'Six_Smash':'Cannon_Shot'):before,'authored contact anchor changed');
  mappings++;
 }
 assert.equal(S.rally(row.sport,'return'),moveClip({name:'Counter Return',type:'Attack'},athlete));
}
assert(mappings>0);
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'turn.js'))).digest('hex'),'370154e11222ba346d667c0fb693a2dac067501e6977889629954378b262b5b8');
console.log('PASS sport choreography: 14 named sport-only motions; '+mappings+' roster/mode attack mappings; exact prior base preserved, separate pilot categories, rally stance and return wiring, same combat engine.');
