'use strict';
// The winner celebrates up close, then the XP appears. The upright phone layout stays readable.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),app=read('app.js'),css=read('fit.css'),rigs=read('rigs.js');
const i=app.indexOf('const WIN_MS='),j=app.indexOf('function drawMaps',i);assert(i>0&&j>i);
function game({still=false,ready=true}={}){
 const timers=new Map(),calls=[];let id=0,now=0;
 const els={},el=k=>els[k]??={dataset:{},classList:{remove(){},add(){}},innerHTML:''};
 const f=(n,hp)=>({hp,athlete:{id:n}}),P=f('me',40),E=f('them',0),state={round:9,done:false};
 const window={JAYOSportMotion:{win:a=>({name:a.id+'_Win'})},JAYORigs:{camera:(...a)=>calls.push(['rig',...a]),status:()=>({ready}),play:(...a)=>{calls.push(['play',...a]);return true;}},JAYORewards:{settle:()=>({win:true}),html:()=>'<XP>'}};
 const api=new Function('$','state','window','reduced','p','e','render','camera','playCosmetic','setTimeout','clearTimeout','performance','newBattle','switchRival','log',`let probEvent,busy=true;${app.slice(i,j)};return {finish,endCelebration,WIN_MS};`)(
  el,state,window,()=>still,()=>P,()=>E,()=>{},(...a)=>calls.push(['camera',...a]),(...a)=>calls.push(['cosmetic',...a]),(fn,ms)=>{timers.set(++id,[fn,ms]);return id;},k=>timers.delete(k),{now:()=>now},()=>{},()=>{},()=>{});
 return {api,calls,timers,stage:el('#stage'),result:el('#result'),P,E,wait:ms=>now+=ms,fire(){for(const [k,[fn]] of [...timers]){timers.delete(k);fn();}}};
}
{const g=game();g.api.finish('VICTORY!');assert.equal(g.stage.dataset.win,'show');assert.deepEqual(g.calls,[['play','p','me_Win',true,null],['camera','p','victory']]);g.stage.dataset.focus='p';
 assert(g.result.innerHTML.includes('win-confetti')&&g.result.innerHTML.includes('<XP>'));assert.deepEqual([...g.timers.values()].map(t=>t[1]),[g.api.WIN_MS]);g.fire();assert.equal(g.stage.dataset.win,'xp','the XP follows');assert.deepEqual(g.calls.at(-1),['rig','p','victory-xp'],'and the camera eases back');}
{const g=game();g.E.hp=30;g.P.hp=0;g.api.finish('DEFEAT');assert.deepEqual(g.calls[1],['camera','e','victory'],'the rival celebrates a loss');assert(!g.result.innerHTML.includes('win-confetti'));}
{const g=game();g.api.finish('VICTORY!');g.wait(200);g.result.onpointerdown();assert.equal(g.stage.dataset.win,'show','a leftover tap does not skip it');g.wait(400);g.result.onpointerdown();assert.equal(g.stage.dataset.win,'xp');assert.equal(g.timers.size,0);}
{const g=game();g.api.finish('VICTORY!');g.api.endCelebration();assert.equal(g.stage.dataset.win,undefined);assert.equal(g.timers.size,0,'no XP slides into the next battle');assert.deepEqual(g.calls.slice(-2),[['camera','e','idle'],['camera','p','idle']]);}
{const g=game({still:true});g.api.finish('VICTORY!');assert.equal(g.stage.dataset.win,'xp','Reduce Motion goes straight to the XP');assert.equal(g.timers.size,0);assert.equal(g.calls[0][4][0][1],g.calls[0][4][1][1],'on a still pose');assert(!g.result.innerHTML.includes('win-confetti'));}
{const g=game({ready:false});g.api.finish('VICTORY!');assert.equal(g.stage.dataset.win,undefined);assert(g.result.innerHTML.includes('<XP>'),'a fighter that has not loaded never hides the result');}
{const g=game();g.api.finish('DRAW');assert.deepEqual(g.calls,[]);assert.equal(g.stage.dataset.win,undefined);}
assert(/function newBattle\(preview=false\)\{endCelebration\(\);/.test(app));
const c=require('node:vm').createContext({window:{}});require('node:vm').runInContext(read('sport-motion.js'),c);const M=c.window.JAYOSportMotion,ids=['men-soccer-erling-haaland','men-cricket-virat-kohli','men-soccer-gianluigi-donnarumma','men-soccer-virgil-van-dijk','men-tennis-carlos-alcaraz','men-tennis-rafael-nadal','men-soccer-cristiano-ronaldo','women-tennis-coco-gauff','men-basketball-lebron-james','men-gridiron-saquon-barkley','women-basketball-aja-wilson'];
assert.equal(new Set(ids.map(id=>M.win({id}).name)).size,ids.length,'each fighter has their own');
for(const id of ids){const w=M.win({id});assert(w.loop===1&&w.duration===3);assert(!M.isIntro(w.name));}
assert(/const PUSH=\[\{zoom:1\.12,y:\.30\},\{zoom:\.64,y:1\.22\}\],PUSH_MS=1700/.test(rigs)&&/pushAt=phase==='victory'\?performance\.now\(\):0/.test(rigs),'the camera pushes in from the full body, and stops for anything else');
{const shots=M.win({id:'women-tennis-coco-gauff'}).camera;assert(shots.length===3&&shots.every(c=>c.zoom>0&&1.65+c.y+2*c.zoom>4.35),'the racket Coco holds straight up stays in the picture');}
assert(/function camera\(side,phase\)\{if\(\$\('#stage'\)\.dataset\.win&&!phase\.startsWith\('victory'\)\)return;/.test(app),'nothing pulls the camera off the winner');
assert(rigs.includes('protective&&!c.win&&'),'a hurt winner still celebrates');assert(rigs.includes('if(c.loop)t=c.loop+(t-c.loop)%(dur-c.loop)'));
const phone=css.slice(css.indexOf('/* Upright phones: slim'));assert(phone.length>500);
for(const m of phone.matchAll(/font-size:(?:clamp\()?([\d.]+)px/g))assert(+m[1]>=11,'text under 11px: '+m[0]);
console.log('Victory: celebration, then XP; readable phone screen');
