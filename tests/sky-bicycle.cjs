// Ronaldo: Sky Bicycle is his signature, his model has every clip the page asks for, and he heads volleys like Haaland.
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib'),assert=require('assert/strict');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js'),ID='men-soccer-cristiano-ronaldo';
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Cristiano_Ronaldo.glb.pack'))),clips=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).animations.map(a=>a.name);
for(const n of ['Idle','Siu','Sky_Bicycle','Header_Volley'])assert(clips.includes('JAYO_'+n),n);
assert.equal(require(require('node:path').resolve(process.argv[2]||'site','animation-groups.js')).moveClip({id:ID,sport:'soccer',role:'Forward'},'Sky Bicycle'),'Sky_Bicycle');assert.match(app,/'Sky Bicycle':\{intro/);
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const {T,R,M}=c;
const make=id=>{const a=T.profileAthlete({...R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:8,momentum:100,moves:T.buildMoves(a,M)};};
const r=make(ID),h=make('men-soccer-erling-haaland'),u=r.moves.find(m=>m.ultimate);
assert.equal(u.name,'Sky Bicycle');assert.equal(h.moves.find(m=>m.ultimate).name,'Thunder Volley','Haaland keeps his');
assert(T.headerTuning.athletes.includes(ID));
// It can be dodged and it can be volleyed back.
const n={dodge:0,volley:0};for(let i=0;i<4000;i++){const x=T.modeledExchange(r,h,u).tracking.history[0];if(x.zone==='miss'&&x.moved)n.dodge++;if(x.returned)n.volley++;}
console.log('Haaland against Sky Bicycle: dodged',(n.dodge/40).toFixed(1)+'%, volleyed',(n.volley/40).toFixed(1)+'%');assert(n.dodge>200&&n.volley>200);
