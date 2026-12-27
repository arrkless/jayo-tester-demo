'use strict';
// A dodged ball at head height is ducked, whichever attack it is, and flies on over the athlete. Only the animation depends on this.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js');
const line=k=>app.split('\n').find(l=>l.startsWith(k)),i=app.indexOf('const DUCK_HEIGHT='),j=app.indexOf('function evadeClip',i);assert(i>0&&j>i);
const c=vm.createContext({});vm.runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const T=c.T;
let clip,ball,frame;const calls={};
const past=new Function('window','$','pos','playCosmetic','pulse','reduced','fxElement','requestAnimationFrame','performance','clamp','setTimeout',app.slice(i,j)+line('function evadeClip')+line('function trajectory')+'return dodgePast;')(
 {JAYOTrajectory:{point:(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})},JAYOCombatAssist:{ballScale:()=>1}},()=>({clientHeight:340,clientWidth:360,style:{}}),()=>({x:150,y:180}),(side,name)=>{clip=name;},()=>{},()=>false,
 ()=>ball={isConnected:true,style:{setProperty(){}},dataset:{},remove(){}},f=>{frame=f;},{now:()=>0},(v,a,b)=>Math.max(a,Math.min(b,v)),()=>{});
const go=(who,move,x,y,aimX,aimY)=>{const from=who==='p'?{x:260,y:110}:{x:110,y:230};clip=ball=null;past(who,{move,x,y,aimX,aimY,profile:{flightMs:900}},from,{x:150+aimX*90,y:180+aimY*68},'STRAIGHT',{color:'#fff'},'soccer');return clip;};
const kick={tag:'power',acc:80},skim={tag:'ground',acc:80},lob={tag:'aerial',acc:80},bomb={tag:'power',bomb:true,acc:80};
for(const m of [kick,skim,lob,{tag:'speed',acc:80},{tag:'precision',acc:80}])for(const who of ['p','e'])assert.equal(go(who,m,.3,.3,0,-.2),'Duck_Dodge','high '+m.tag);
assert.equal(go('p',kick,0,.6,0,0),'Duck_Dodge','running back from it no longer hides the duck');
assert.equal(go('p',kick,.6,0,0,0),'Sidestep_Dodge');assert.equal(go('p',skim,.6,0,0,0),'Jump_Dodge');assert.equal(go('p',lob,.6,0,0,0),'Duck_Dodge');
assert.equal(go('e',kick,0,-.6,0,0),'Backward_Dodge');assert.equal(go('p',kick,.1,.62,0,.45),'Backward_Dodge');
for(const y of [.3,.6])assert.notEqual(go('p',bomb,.2,y,0,-.2),'Duck_Dodge','a bomb lands at the feet');
go('p',kick,-.1,.4,0,-.1);const y0=parseFloat(ball.style.top||'0');frame(300);assert(parseFloat(ball.style.top)<=180-.1*68+.01,'the ball does not drop onto a ducked head');assert(parseFloat(ball.style.left)<150-20,'it flies on past');
// In real exchanges every fighter ducks a fair share of dodges, against every attack that is not a bomb.
let seed=7;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const make=id=>{const a=T.profileAthlete({...c.R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:6,momentum:100,moves:T.buildMoves(a,c.M)};};
const h=make('men-soccer-erling-haaland'),foes=['men-cricket-virat-kohli','men-soccer-gianluigi-donnarumma','men-soccer-virgil-van-dijk'].map(make);
for(const [foe,me,who] of foes.flatMap(k=>[[k,h,'p'],[h,k,'e']])){let least=1,most=0;
 for(const mv of foe.moves.filter(m=>m.type==='Attack'&&!m.bomb&&m.tag!=='aerial')){let n=0,ducks=0;
  while(n<300){const s=T.trackingExchangeShot(T.trackingExchangeStart(foe,me,mv),foe,me,random),p=s.profile,start=p.windupMs+random()*500,a=random()*Math.PI*2;
   for(let k=1;k<=20;k++)T.trackingStep(s,p.contactMs*(k-1)/20<start?{x:0,y:0}:{x:Math.cos(a),y:Math.sin(a)},p.contactMs*k/20);
   if(s.contact.zone!=='miss'||!s.contact.movementCost)continue;n++;if(go(who,mv,s.x,s.y,s.aimX,s.aimY)==='Duck_Dodge')ducks++;}
  least=Math.min(least,ducks/n);most=Math.max(most,ducks/n);}
 console.log(me.athlete.name.padEnd(22),'ducks',Math.round(least*100)+'-'+Math.round(most*100)+'% of dodges vs',foe.athlete.name);assert(least>.2&&most<.55);}
console.log('Ducking: any ball at head height, whichever attack');
