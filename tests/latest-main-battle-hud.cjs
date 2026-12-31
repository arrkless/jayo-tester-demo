'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),app=read('app.js'),css=read('battle-hud.css'),html=read('index.html');
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{dataset:{},textContent:'',style:{p:{},setProperty(k,v){this.p[k]=v;}}});return nodes.get(id);};
const context=vm.createContext({console,window:{JAYOBoosts:{label:()=>''}},document:{getElementById:get},JAYOKeys:{say:x=>x},setTimeout:()=>1,clearTimeout:()=>{},matchMedia:()=>({matches:true}),});
vm.runInContext(read('data.js')+'\n'+read('turn.js')+'\n'+read('timing-ui.js')+'\n'+app.slice(app.indexOf('const faceAsset='),app.indexOf('const STARTER='))+'\n'+app.slice(app.indexOf('function pips('),app.indexOf('function teamHtml('))+'\nconst clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),reduced=()=>true;let state={};',context);
const roster=vm.runInContext('ROSTER.map(a=>({id:a.id,name:a.name}))',context);assert.equal(roster.length,26);
for(let i=0;i<roster.length;i++){
 const a=roster[i];assert(fs.existsSync(path.join(root,'assets/faces',a.id+'.webp')),a.id+' portrait');
 const result=vm.runInContext(`(()=>{const f={athlete:TurnEngine.profileAthlete(ROSTER[${i}]),hp:100,energy:6,momentum:75},o={athlete:TurnEngine.profileAthlete(ROSTER[(${i}+1)%ROSTER.length]),hp:100};const p=TurnEngine.attackTimingProfile(f);window.JAYOTimingHUD.attackFrame(p.centerMs,0,p,TurnEngine.attackTiming(0,0,f).quality,0);return {p,html:hud(f,'YOU',o)};})()`,context);
 assert(result.html.includes('assets/faces/'+a.id+'.webp'));assert(result.html.includes('100/100'));assert(result.html.includes(a.name));
 const b=get('timingPanel').style.p,p=result.p,end=p.centerMs+p.earlyLateRadiusMs+80;
 assert(Math.abs(parseFloat(b['--timing-green-left'])-(p.centerMs-p.perfectRadiusMs)/end*100)<1e-6);
 assert(Math.abs(parseFloat(b['--timing-green-width'])-2*p.perfectRadiusMs/end*100)<1e-6);
 assert.equal(get('timingStatus').textContent,'RELEASE NOW!');
}
assert.match(css,/height:18px;border-radius:5px/);assert.match(css,/timing-zone\{inset-block:2px;border-radius:3px/);
assert.match(css,/enemy-hud .hud-portrait\{transform:scaleX\(-1\)/);
assert.match(css,/data-ultimate-ready=true/);assert.match(html,/battle-hud\.css\?v=portrait-hud-2/);
assert.match(css,/\.hud \.hud-portrait\{\s*grid-column:auto;grid-row:auto;left:1px;right:auto;top:auto;bottom:1px/);
assert.match(css,/\.enemy-hud \.hud-portrait\{left:auto;right:1px\}/);
assert.match(css,/\.hud \.tag\{grid-column:auto;grid-row:auto\}/);
assert.match(read('momentum-ui.js'),/const split=w\*val\/100/);
console.log('HUD unit: 26 real portrait files, 26 unchanged attack timing profiles, compact CSS and proportional momentum contract passed.');

require('./momentum-finish.cjs');
