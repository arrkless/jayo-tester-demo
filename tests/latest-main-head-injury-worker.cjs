'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dist=path.resolve(process.argv[2]||'site','latest-main'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),out=[];
const ctx=vm.createContext({onmessage:null,postMessage:x=>out.push(x),console});
ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(read(f.split('?')[0]),ctx));
vm.runInContext(read('momentum-worker.js'),ctx);
const state=vm.runInContext(`(()=>{const f=a=>{const athlete=TurnEngine.profileAthlete({...a,rating:8,battleSize:1,battleRules:'rotation',depth:'mid'});return {athlete,hp:100,energy:6,momentum:75,moves:TurnEngine.buildMoves(athlete,MOVES),ownerSkill:'Intermediate'}};const p=f(ROSTER[0]),e=f(ROSTER[1]);TurnEngine.startMovement([p,e]);TurnEngine.applyInjury(p,'head',20);return {p:[p],e:[e],pi:0,ei:0,round:1,order:['p','e'],step:0,turn:'p',lastSwitch:{p:-100,e:-100},mode:1,rules:'rotation',freeMovement:true};})()`,ctx);
ctx.onmessage({data:{type:'estimate',id:1,state,trials:16,seed:123}});assert.equal(out[0].type,'estimate',JSON.stringify(out[0]));assert.equal(out[0].trials,16);
ctx.onmessage({data:{type:'review',id:2,state,trials:4,seed:912}});assert.equal(out[1].type,'review',JSON.stringify(out[1]));assert(out[1].rows.length>=4);assert(out[1].rows.every(x=>Number.isFinite(x.percent)));

console.log('Momentum worker estimate and legal-action review pass with live movement data, head injury and cache version.');
