'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site');
const html=fs.readFileSync(path.join(root,'run-preview.html'),'utf8'),js=fs.readFileSync(path.join(root,'run-preview.js'),'utf8');
assert(html.includes('rigs.js?v=v110-sport-choreography')&&html.includes('run-preview.js?v=106'));assert(!html.includes('turn.js')&&!html.includes('app.js'));assert(fs.existsSync(path.join(root,'run-preview.css')));
function harness(reduce=false){
 let now=0,raf=[],moves=[],sets=[],clears=[],listeners={};
 const element=()=>({disabled:false,style:{setProperty(k,v){this[k]=v;}},textContent:'',setAttribute(k,v){this[k]=v;}});
 const nodes=Object.fromEntries(['stage','pFighter','status','toggle','restart','direction','haaland','kohli'].map(id=>[id,element()]));
 nodes.stage.clientWidth=1000;nodes.pFighter.clientWidth=300;const image={};nodes.pFighter.querySelector=()=>image;
 const media={matches:reduce,addEventListener(k,fn){listeners[k]=fn;}};
 const win={addEventListener(){},JAYORigs:{async set(side,id){sets.push([side,id]);},status(){return {ready:true};},health(){},move(side,x,y){moves.push({side,x,y});},clearMotion(side,x,y){clears.push({side,x,y});}}};
 vm.runInNewContext(js,{window:win,document:{getElementById:id=>nodes[id]},performance:{now:()=>now},requestAnimationFrame(fn){raf.push(fn);},matchMedia:()=>media});
 function step(ms){now+=ms;let pending=raf;raf=[];pending.forEach(fn=>fn(now));}
 return {nodes,sets,moves,clears,step,media};
}
(async()=>{
 const h=harness();await new Promise(setImmediate);
 assert.equal(h.sets[0][1],'men-soccer-erling-haaland');assert.equal(h.nodes.toggle.disabled,false);assert.equal(h.nodes.toggle.textContent,'Pause');
 h.step(100);h.step(825);assert(Math.abs(h.moves.at(-1).x)<1e-8,'925ms must be the new midpoint');h.step(855);const x=h.moves.map(v=>v.x);assert(x[0]<x[1]&&x[1]<x[2]);assert(x[0]<-.8&&x[2]>.8);assert.equal(h.nodes.direction.textContent,'→');
 h.step(500);h.step(825);h.step(750);const tail=h.moves.slice(-3).map(v=>v.x);assert(tail[0]>tail[1]&&tail[1]>tail[2]);assert.equal(h.nodes.direction.textContent,'←');
 h.nodes.toggle.onclick();const stopped=h.moves.length;h.step(500);assert.equal(h.moves.length,stopped);assert.equal(h.nodes.toggle.textContent,'Play');
 h.nodes.restart.onclick();h.step(40);assert(h.moves.at(-1).x<-.9);assert.equal(h.nodes.toggle.textContent,'Pause');
 h.nodes.kohli.onclick();await new Promise(setImmediate);assert.equal(h.sets.at(-1)[1],'men-cricket-virat-kohli');assert.equal(h.nodes.kohli['aria-pressed'],'true');
 const r=harness(true);await new Promise(setImmediate);r.step(300);assert.equal(r.moves.length,0);assert.equal(r.nodes.toggle.textContent,'Play');
 assert(h.moves.every(v=>v.side==='p'&&v.y===0),'single athlete only');
 assert(js.includes('runMs=1850'),'20% slower runway from V105 1480ms');
 console.log('PASS solo preview: one athlete, both lateral directions, pause, restart, athlete switch, reduced-motion default; no combat engine.');
})().catch(e=>{console.error(e);process.exitCode=1;});
