'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||path.join(__dirname,'candidate');
const {R,M,T}=new Function(fs.readFileSync(path.join(root,'data.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'turn.js'),'utf8')+'\nreturn {R:ROSTER,M:MOVES,T:TurnEngine}')();
let checks=0;
function ok(value,message){assert(value,message);checks++;}
function make(a,rating=8){const athlete=T.profileAthlete({...a,rating,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete,hp:100,energy:6,momentum:T.startingMomentum(1),moves:T.buildMoves(athlete,M),guard:null};}
for(const a of R) for(const rating of [7,8,9]){
 const f=make(a,rating),g=make(R.find(x=>x.id!==a.id),rating);T.startMovement([f,g]);
 ok(f.moves.length===5,'4 attacks + recover');let ag=f.athlete.agility, vol=f.athlete.volley;
 T.applyInjury(f,'leg',30);T.applyInjury(f,'arm',30);
 ok(f.athlete.agility<ag,'leg injury decreases agility');ok(f.athlete.volley<vol,'arm injury decreases volley');ok(T.maxSteps(f)===1,'leg restricts travel');
 for(let z=0;z<3;z++){
  T.setRange([f,g],z);ok(f.moves.every(m=>Number.isFinite(m.damage)&&Number.isFinite(m.acc)),'finite move values');
  ok(!T.canUse({...f,energy:0},f.moves[0]),'energy gate');
  ok(!T.canUse({...f,momentum:99},f.moves[3]),'ultimate charge gate');
  ok(T.canUse({...f,momentum:100,energy:8},f.moves[3]),'charged ultimate usable');
  ok(T.canUse({...f,energy:0},f.moves[4]),'recover allowed without energy');
 }
 T.apply(f,g,f.moves[4],{});ok(f.energy===8,'recover is capped');
}
ok(R.length===18,'all 18 included');
console.log('PASS',checks,'assertions — ability, injury, energy, range, action count, charge and recover');
