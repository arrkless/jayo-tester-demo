'use strict';
// One tap on Recover, or any move, is enough: with a thumb still on the stick, a moment early, or while the buttons are redrawn.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),app=read('app.js');
const cut=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);assert(i>=0&&j>i,a);return app.slice(i,j);};
const tapCode=cut('const moveTap=','function clearPlacement'),wire=app.match(/\$\$\('\[data-move\]'\)\.forEach\(b=>b\.onclick=[\s\S]*?setTimeout\(takeEarlyTap,0\);/)[0];
function game({practicing=false}={}){
 const on={},timers=[],got=[];let now=1000,buttons=[];
 const moves={addEventListener:(t,f)=>on['moves '+t]=f,setPointerCapture(){}},win={addEventListener:(t,f)=>on[t]=f,JAYOGuide:{practicing}};
 // Recover is move 4, a full-width bar above the four attacks.
 const make=busy=>[4,0,1,2,3].map((i,k)=>({dataset:{move:i},disabled:busy,contains(t){return t===this;},getBoundingClientRect:()=>k?{left:(k-1)*90,right:(k-1)*90+85,top:50,bottom:120}:{left:0,right:360,top:0,bottom:44}}));
 const api=new Function('$','$$','window','performance','setTimeout','got',`let busy=true,state={done:false},turnToken=1;function choosePlacement(i){if(!busy)got.push(i);}
 ${tapCode}
 return {render(){${wire}},set busy(v){busy=v;},get busy(){return busy;},newBattle(){turnToken++;}};`)(()=>moves,q=>buttons,win,{now:()=>now},(f,ms)=>timers.push(f),got);
 const draw=busy=>{api.busy=busy;buttons=make(busy);api.render();while(timers.length)timers.shift()();};
 // On a phone a disabled button lets the touch through to the row behind it.
 const ev=(id,x,y,type)=>{const b=buttons.find(b=>{const r=b.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;});return {pointerId:id,pointerType:type,clientX:x,clientY:y,target:b&&!b.disabled?b:moves,currentTarget:moves};};
 return {got,draw,api,wait:ms=>now+=ms,down:(id,x,y,t='touch')=>on['moves pointerdown'](ev(id,x,y,t)),up:(id,x,y,t='touch')=>on.pointerup(ev(id,x,y,t)),cancel:id=>on.pointercancel({pointerId:id}),click:i=>buttons.find(b=>b.dataset.move===i)?.onclick()};
}
const RX=100,RY=20,tap=(g,id=1)=>{g.down(id,RX,RY);g.wait(80);g.up(id,RX,RY);};
{const g=game();g.draw(false);tap(g);g.click(4);assert.deepEqual(g.got,[4],'one tap, and the click that follows does not count twice');}
{const g=game();g.draw(false);tap(g,2);assert.deepEqual(g.got,[4],'a second finger works with no click at all');}
{const g=game();g.draw(false);g.click(4);assert.deepEqual(g.got,[4],'mouse and keyboard click');}
{const g=game();g.draw(false);g.down(1,RX,RY,'mouse');g.up(1,RX,RY,'mouse');g.click(4);assert.deepEqual(g.got,[4],'a mouse press counts once');}
{const g=game();g.draw(true);tap(g);assert.deepEqual(g.got,[]);g.wait(400);g.draw(false);assert.deepEqual(g.got,[4],'a tap just before the turn waits for it');g.draw(false);assert.deepEqual(g.got,[4],'once');}
{const g=game();g.draw(true);g.down(1,RX,RY);g.wait(60);g.draw(false);g.wait(60);g.up(1,RX,RY);assert.deepEqual(g.got,[4],'pressed before the turn, lifted after');}
{const g=game();g.draw(false);g.down(1,RX,RY);g.draw(false);g.up(1,RX,RY);assert.deepEqual(g.got,[4],'buttons redrawn under the finger');}
{const g=game();g.draw(true);tap(g);g.wait(2000);g.draw(false);assert.deepEqual(g.got,[],'an old tap is forgotten');}
{const g=game();g.draw(true);tap(g);g.api.newBattle();g.draw(false);assert.deepEqual(g.got,[],'nor carried into a new battle');}
{const g=game();g.draw(false);g.down(1,RX,RY);g.cancel(1);g.up(1,RX,RY);g.down(1,RX,RY);g.up(1,20,80);g.down(1,20,30);g.up(1,120,30);assert.deepEqual(g.got,[],'scrolling or sliding off is not a tap');}
{const g=game({practicing:true});g.draw(true);tap(g);g.draw(false);assert.deepEqual(g.got,[],'practice keeps its own steps');}
assert(/#moves \.move\{[^}]*touch-action:manipulation/.test(read('fit.css'))&&/#moves \.move:disabled\{[^}]*pointer-events:none/.test(read('fit.css')));
const c=require('node:vm').createContext({});require('node:vm').runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;',c);const T=c.T;
assert.equal(T.attackReleaseLabel({quality:'perfect',streak:4,boost:.15}),'STREAK! +15%');
for(const f of fs.readdirSync(root).filter(f=>/\.(js|html|css)$/.test(f)))assert(!/bandwagon/i.test(read(f)),f+' still says Bandwagon');
console.log('One tap: Recover and the attacks, 11 ways of tapping');
