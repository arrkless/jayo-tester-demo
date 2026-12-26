'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'site'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),C=require(path.join(root,'anime-cues.js'));
const html=read('index.html'),app=read('app.js'),css=read('anime-polish.css');
assert(html.indexOf('anime-cues.js?v=')>0&&html.indexOf('anime-cues.js?v=')<html.indexOf('app.js?v='));
assert(html.includes('anime-polish.css?v='));
assert(app.includes('window.JAYOAnimeCues.attackTiming(tp.windupMs)'));
assert(app.includes('window.JAYORigs.contact?.(sender);from=launchOrigin(sender,shot.move,a,true)'));
assert(app.includes("window.JAYOAnimeCues?.contact($('#fx')"));
assert(css.includes('pointer-events:none')&&css.includes('prefers-reduced-motion:reduce'));
assert(css.includes('.fighter.rig-ready:is(.hit-head,.hit-arm,.hit-leg,.hit-body) .rig-canvas'));
const {T,R,M}=Function(read('data.js')+'\n'+read('turn.js')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
const ids=['men-soccer-erling-haaland','men-cricket-virat-kohli'];
const profiles=new Set();
let timings=0;
for(const [size,rules] of [[1,'rotation'],[3,'elimination'],[3,'rotation']])for(const id of ids){
 const a=T.profileAthlete({...R.find(x=>x.id===id),rating:8,battleSize:size,battleRules:rules,depth:'mid'});
 const defender=T.profileAthlete({...R.find(x=>x.id!==id&&ids.includes(x.id)),rating:8,battleSize:size,battleRules:rules,depth:'mid'});
 const target={athlete:defender,hp:100,energy:8};
 for(const move of T.buildMoves(a,M).filter(m=>m.type==='Attack')){
  const tp=T.trackingProfile(move,target,0);profiles.add(tp.windupMs);
  const keys=C.attackTiming(tp.windupMs),w=tp.windupMs/1000;
  assert.equal(keys[5][0],w);assert.equal(keys[5][1],15/24);assert.equal(keys.at(-1)[1],35/24);
  assert(keys.every(([t,p],i)=>!i||t>keys[i-1][0]&&p>=keys[i-1][1]));
  // acceleration in final 6% of approach must be significantly faster
  // than the anticipation segment; total and release time are unchanged.
  const vel=(i)=>(keys[i][1]-keys[i-1][1])/(keys[i][0]-keys[i-1][0]);
  assert(vel(5)>vel(3)*3);timings++;
 }
}
assert(timings>0&&profiles.size>0);
assert.deepEqual(C.returnTiming()[0],[0,15/24]);assert.equal(C.returnTiming().at(-1)[0],.48);
const cases=[
 [{zone:'direct',damage:25},'direct'],[{zone:'glancing',damage:4},'glance'],
 [{zone:'glancing',deflected:true,damage:7},'deflect'],[{zone:'glancing',deflected:true,damage:0},'deflect'],
 [{returned:true,damage:0},'rally'],[{caught:true,damage:0},'catch'],
 [{zone:'miss',moved:true,damage:0},'dodge'],[{zone:'miss',moved:false},null],[{zone:'direct',damage:0},null]
];
function make(tag){return {tag,dataset:{},children:[],style:{setProperty(k,v){this[k]=v}},setAttribute(k,v){this[k]=v},appendChild(n){this.children.push(n);n.parent=this},remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}}};}
const doc={createElement:make};const layer=make('div');layer.ownerDocument=doc;
let fx=0;
for(const [contact,expected] of cases){
 const input=JSON.stringify(contact);
 assert.equal(C.kind(contact),expected);
 const plan=C.contactPlan(contact,{color:'#ffb447',power:1.4});assert.equal(plan?.kind??null,expected);
 const g=C.contact(layer,{x:100,y:120},{x:40,y:120},contact,{color:'#ffb447',power:1.4});
 assert.equal(JSON.stringify(contact),input);assert.equal(g?.dataset.kind??null,expected);
 if(g){assert.equal(g.style.left,'100px');assert.equal(g.style.top,'120px');assert.equal(g.style['--a-dir'],'0deg');assert.equal(g['aria-hidden'],'true');assert.equal(g.children.length,5+plan.shards);fx++;}
 assert.equal(C.contact(layer,{x:100,y:120},{x:40,y:120},contact,{},true),null);
}
const release=C.release(layer,{x:12,y:20},{x:12,y:40},{color:'#ffb447',power:1},false,2);
assert.equal(release.dataset.kind,'release');assert.equal(release.style['--a-dir'],'90deg');assert.equal(release.style['--a-color'],'#caff43');
assert.equal(C.release(layer,{x:NaN,y:20},{x:0,y:0},{}),null);
for(let i=0;i<40;i++)C.release(layer,{x:i,y:20},{x:40,y:40},{});
assert(layer.children.length<=4,'bounded mobile VFX groups');
C.clear(layer);assert.equal(layer.children.length,0);
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'turn.js'))).digest('hex'),'370154e11222ba346d667c0fb693a2dac067501e6977889629954378b262b5b8','combat engine changed');
console.log('PASS V109 anime polish: '+timings+' real attack timing profiles across all three modes; '+fx+' outcome styles; direction, limits, cleanup, reduced motion, exact release and unchanged combat hash.');
