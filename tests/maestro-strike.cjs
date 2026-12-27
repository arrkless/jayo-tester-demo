// Messi: Maestro Strike is his curling signature, Dribble Shot replaces the header, and his model has every clip the page asks for.
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib'),assert=require('assert/strict');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js'),ID='men-soccer-lionel-messi',G=require(require('node:path').resolve(process.argv[2]||'site','animation-groups.js')),S=require(require('node:path').resolve(process.argv[2]||'site','sport-motion.js'));
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Lionel_Messi.glb.pack'))),j=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))),clips=j.animations.map(a=>a.name);
for(const n of ['Idle','Maestro_Strike','Free_Kick_Walk','Dribble_Shot','Boot_Tie','Arms_Wide','Sky_Point','Shirt_Held'])assert(clips.includes('JAYO_'+n),n);
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const {T,R,M}=c;
const make=id=>{const a=T.profileAthlete({...R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:8,momentum:100,moves:T.buildMoves(a,M)};};
const m=make(ID),h=make('men-soccer-cristiano-ronaldo'),u=m.moves.find(x=>x.ultimate),named=(f,n)=>f.moves.find(x=>x.name===n),a=m.athlete;
assert.equal(a.dominantFoot,'left');assert.equal(u.name,'Maestro Strike');assert.equal(u.tag,'precision');
for(const [move,clip] of [['Maestro Strike','Maestro_Strike'],['Dribble Shot','Dribble_Shot']]){assert.equal(G.moveClip(a,move),clip);assert(app.includes("'"+move+"':{intro"),move+' has its own timing and colour');assert(!S.mirrorSoccer(a,clip),clip+' is already left-footed');}
// The pointing fingers and the shirt are hidden outside their own clips.
for(const n of j.nodes.filter(n=>/^(grip|prop)/.test(n.name)))assert(Math.max(...n.scale)<.01,n.name);
// Same numbers as the forward's header, but along the ground; nobody else loses theirs.
const d=named(m,'Dribble Shot'),r=named(h,'Rocket Header');assert(!named(m,'Rocket Header')&&r&&!named(h,'Dribble Shot'));assert.equal(d.tag,'ground');assert.equal(d.cost,r.cost);assert.equal(d.acc,r.acc);assert(Math.abs(d.damage/r.damage-a.strikeAt[2]/h.athlete.strikeAt[2])<1e-6);
assert(!T.headerTuning.athletes.includes(ID),'he does not head volleys');assert(M.some(x=>x.move==='Rocket Header'),'the shared list is untouched');
// It can be dodged and it can be volleyed back.
const n={dodge:0,volley:0};for(let i=0;i<4000;i++){const x=T.modeledExchange(m,h,u).tracking.history[0];if(x.zone==='miss'&&x.moved)n.dodge++;if(x.returned)n.volley++;}
console.log('Ronaldo against Maestro Strike: dodged',(n.dodge/40).toFixed(1)+'%, volleyed',(n.volley/40).toFixed(1)+'%');assert(n.dodge>200&&n.volley>200);
