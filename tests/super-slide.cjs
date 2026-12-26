// Super Slide is Van Dijk's ultimate: same engine numbers as before, its own clip, and the engine still lets Haaland dodge or volley it.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),zlib=require('zlib');
const dist=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(dist,f),'utf8'),app=read('app.js'),html=read('index.html');
assert.match(app,/\[DEFENDER\]:'Super Slide'/);assert.match(app,/'Super Slide':'Super_Slide'/);assert(html.indexOf('super-slide.js')>0&&html.indexOf('super-slide.js')<html.indexOf('app.js?'));
const glb=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/rigs/Virgil_van_Dijk.glb.pack'))),clips=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12))).animations.map(a=>a.name);
for(const n of ['JAYO_Super_Slide','JAYO_Tower_Header'])assert(clips.includes(n),n);
const window={};Function('window','performance','requestAnimationFrame',read('super-slide.js'))(window,{now:()=>0},()=>0);const S=window.JAYOSuperSlide;
// The slash lands on the engine's release, and clip time never runs backward.
const t=S.timing(450);assert.deepEqual(t.find(k=>k[1]===15/24),[.45,15/24]);t.reduce((a,b)=>(assert(b[0]>a[0]&&b[1]>=a[1]),b));
const c=require('vm').createContext({});require('vm').runInContext(read('data.js')+read('turn.js')+';this.T=TurnEngine;this.R=ROSTER;this.M=MOVES',c);const T=c.T;
const make=id=>{const a=T.profileAthlete({...c.R.find(x=>x.id===id),rating:8,battleSize:1,depth:'mid',battleRules:'rotation'});return {athlete:a,hp:100,energy:8,momentum:100,moves:T.buildMoves(a,c.M)};};
const v=make('men-soccer-virgil-van-dijk'),h=make('men-soccer-erling-haaland'),u=v.moves.find(m=>m.ultimate),n={dodge:0,volley:0};
for(let i=0;i<4000;i++){const r=T.modeledExchange(v,h,u).tracking.history[0];if(r.zone==='miss'&&r.moved)n.dodge++;if(r.returned)n.volley++;}
console.log('Haaland against Super Slide: dodged',(n.dodge/40).toFixed(1)+'%, volleyed',(n.volley/40).toFixed(1)+'%');assert(n.dodge>200&&n.volley>200);
