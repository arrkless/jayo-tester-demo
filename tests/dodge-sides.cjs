// A dodge must lean to the side of the ball the athlete is actually on, left or right, for every fighter.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const dist=path.resolve(process.argv[2]||'site'),app=fs.readFileSync(path.join(dist,'app.js'),'utf8'),rigs=fs.readFileSync(path.join(dist,'rigs.js'),'utf8');
const rule=app.match(/const lateral=shot\.x-shot\.aimX,side=(.*?),x=pos\(/)[1],leanSide=Function('shot','aim','from','const lateral=shot.x-shot.aimX;return '+rule);
const fromRight={x:300},fromLeft={x:0},aim={x:100};
assert.equal(leanSide({x:-.8,aimX:-.3},aim,fromRight),-1);assert.equal(leanSide({x:.8,aimX:.3},aim,fromRight),1);
assert.equal(leanSide({x:.1,aimX:.5},aim,fromRight),-1,'drifted right, but the ball is further right');
assert.equal(leanSide({x:.3,aimX:.32},aim,fromRight),1,'in line: follow the run');
assert.equal(leanSide({x:0,aimX:0},aim,fromRight),1);assert.equal(leanSide({x:0,aimX:0},aim,fromLeft),-1);
// Over many clean dodges in random directions, neither side dominates and the lean is away from the ball. (An accurate shot can be ahead of a runner who stops short of it.)
{
 const c=require('vm').createContext({});require('vm').runInContext(['data.js','turn.js'].map(f=>fs.readFileSync(path.join(dist,f),'utf8')).join('')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const T=c.T;
 let seed=11;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const make=(id,rating)=>{const a=T.profileAthlete({...c.R.find(x=>x.id===id),rating,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:6,momentum:75,moves:T.buildMoves(a,c.M)};};
 const h=make('men-soccer-erling-haaland',8),foes=['men-cricket-virat-kohli','men-soccer-gianluigi-donnarumma','men-soccer-virgil-van-dijk','men-tennis-carlos-alcaraz','men-tennis-rafael-nadal','women-tennis-coco-gauff','men-gridiron-saquon-barkley','men-soccer-cristiano-ronaldo','men-basketball-lebron-james','women-basketball-aja-wilson'].map(id=>make(id,8));
 for(const [foe,me,from] of foes.flatMap(k=>[[k,h,fromRight],[h,k,fromLeft]])){
  let n=0,right=0,against=0;
  while(n<1500){
   const s=T.trackingExchangeShot(T.trackingExchangeStart(foe,me,foe.moves[0]),foe,me,random),p=s.profile,start=p.windupMs+random()*500,a=random()*Math.PI*2;
   for(let i=1;i<=20;i++)T.trackingStep(s,p.contactMs*(i-1)/20<start?{x:0,y:0}:{x:Math.cos(a),y:Math.sin(a)},p.contactMs*i/20);
   if(s.contact.zone!=='miss'||!s.contact.movementCost)continue;
   const side=leanSide(s,aim,from);n++;if(side>0)right++;if(Math.abs(s.x-s.aimX)>.08&&side!==Math.sign(s.x-s.aimX))against++;
  }
  console.log(me.athlete.id,'vs',foe.athlete.id,'right',(right/n).toFixed(3));
  assert(right/n>.4&&right/n<.6,'right '+right/n);assert(against/n<.05,'toward the ball '+against/n);
 }
}
// The rig turns that screen side into a lean, whichever way its camera faces. Other clips keep their default.
const lean=rigs.match(/if\(active\)active\.evadeDir=(.*?);/)[1],dir=Function('screenSide','shownAz','side','return '+lean);
for(const side of ['p','e'])for(const [az,view] of [[-.38,1],[.52,1],[-2.31,-1]])for(const s of [-1,1])assert.equal(dir(s,az,side),s*view);
assert.equal(dir(0,-.38,'p'),-1);assert.equal(dir(0,.52,'e'),1);
assert.match(app,/play\(side,name,hold,timing,screenSide\)/);assert.match(rigs,/views\[side\]\.play\(clip,freeze,timing,screenSide\)/);
console.log('Dodges lean both ways for every fighter, away from the ball');
