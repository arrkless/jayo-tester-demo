'use strict';
// Basketball: every move has its own clip and timing, the ball leaves the shooting hand, and only a fighter with a block of their own swats a high ball back.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js');
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const {T,R,M}=c,G=require(path.join(dist,'animation-groups.js')),S=require(path.join(dist,'sport-motion.js'));
const grab=n=>app.match(new RegExp('function '+n+'\\([\\s\\S]*?\\n\\}'))[0],window={JAYOSportMotion:S,JAYOAnimationGroups:G};
const hand=new Function('window',app.match(/const shootingHand=.*/)[0]+'return shootingHand;')(window),swat=new Function('window','shootingHand','CONTACT',grab('swatFor')+'return swatFor;')(window,hand,15/24);
const wilson=R.find(a=>a.id==='women-basketball-aja-wilson'),james=R.find(a=>a.id==='men-basketball-lebron-james'),curry=R.find(a=>a.id==='men-basketball-stephen-curry'),shaq=R.find(a=>a.id==='men-basketball-shaquille-oneal');
for(const a of [wilson,james,shaq,curry]){
 const f=T.profileAthlete({...a,rating:8,battleSize:1,depth:'mid',battleRules:'rotation'}),shots=T.buildMoves(f,M).filter(m=>m.type==='Attack');assert.equal(shots.length,4);
 assert.equal(new Set(shots.map(m=>G.moveClip(a,m.name))).size,4,a.name+' has four different moves');
 for(const m of shots)assert(app.includes("'"+m.name+"':{intro:"),m.name+' has no timing');
}
assert.equal(hand(wilson),'gloveL');assert.equal(hand(james),'glove');
const shot=(a,y=0)=>({aimX:.3,x:0,aimY:y,y:0,move:{},receiver:{athlete:a}});
assert.deepEqual([swat('e',shot(wilson),{returned:true}).clip,swat('e',shot(wilson),{returned:true}).anchor],['Rim_Swat','gloveL']);
assert.equal(swat('e',shot(james),{returned:true}).clip,'Chasedown_Block');
assert.equal(swat('e',shot(curry),{returned:true}).clip,'Touch_Pass');assert.equal(hand(curry),'glove');
assert(T.buildMoves(T.profileAthlete({...curry,rating:8,battleSize:1,depth:'mid',battleRules:'rotation'}),M).find(m=>m.ultimate).sixBalls,'Splash Barrage is six balls');
assert.equal(swat('e',shot(shaq),{returned:true}).clip,'Paint_Wall');assert.equal(hand(shaq),'glove');
assert.equal(swat('e',shot(wilson,.4),{returned:true}),null,'a low ball is caught and passed back');
assert.equal(swat('e',shot({...wilson,id:'new'}),{returned:true}),null);
assert.notEqual(swat('e',shot(wilson),{deflected:true}).clip,swat('p',shot(wilson),{deflected:true}).clip,'the hand on the ball side');
console.log('Basketball: four moves each, the ball leaves the shooting hand, blocks on high balls only');
