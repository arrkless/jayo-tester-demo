'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||'site'),floor=require(path.join(root,'floor-target.js'));
const app=fs.readFileSync(path.join(root,'app.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(app.includes('JAYOFloorTarget?.draw')&&app.includes('JAYOFloorTarget?.clear'));
assert(app.includes('outerRadius:tp.outerRadius,directRadius:tp.directRadius'));
assert(html.includes('id="floorTarget"')&&html.includes('floor-target.js?v='));
let n=0;
for(const width of [320,390,768,1280]) for(const aimX of [-.7,0,.7]) for(const aimY of [-.4,0,.4]){
 const p={baseX:width*.6,floorY:173,radius:width*.18,aimX,aimY,outerRadius:.8,directRadius:.35,elapsed:400,windupMs:200,centerMs:800,locked:false,cleanWindowMs:240,canVolley:true,committed:false};
 const original=JSON.stringify(p),early=floor.sample(p);
 assert.equal(JSON.stringify(p),original);assert(!early.green&&!early.locked);
 assert.equal(early.x,p.baseX+aimX*p.radius);
 assert.equal(early.y,p.floorY+aimY*p.radius*.43);
 assert(Math.abs(early.core-.4375)<1e-9);assert(early.ring>1);
 const hit={...p,elapsed:800,locked:true},at=floor.sample(hit);assert(at.green&&at.locked&&at.ring===1);
 for(const [delta,expected] of [[-121,false],[-120,true],[120,true],[121,false]])assert.equal(floor.sample({...hit,elapsed:800+delta}).green,expected);
 assert(!floor.sample({...hit,canVolley:false}).green);assert(!floor.sample({...hit,committed:true}).green);
 assert.equal(floor.sample({...p,reduced:true}).ring,1);
 const el={dataset:{},style:{setProperty(k,v){this[k]=v}},hidden:true};floor.draw(el,hit);assert(!el.hidden&&el.dataset.green==='true');floor.clear(el);assert(el.hidden);floor.draw(el,{...hit,radius:NaN});assert(el.hidden);
 n++;
}
console.log('PASS floor target: '+n+' viewport/aim combinations, exact timing boundaries, lock, energy gate, committed state, reduced motion, cleanup; source integration.');
