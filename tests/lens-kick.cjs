// Haaland's kicks come out at the viewer first. Looks only: they still leave from his foot and land on the aimed spot at their real size.
const path=require('path'),assert=require('assert/strict'),fs=require('fs'),T=require(path.resolve(process.argv[2]||'site','trajectory-ui.js'));
const from={x:200,y:256},to={x:250,y:160},curve={lens:{x:200,y:277},most:4.2};
for(const [t,p] of [[0,from],[1,to]]){const q=T.lensPoint(from,to,t,curve);assert(Math.hypot(q.x-p.x,q.y-p.y)<1e-6);assert(Math.abs(q.grow-1)<1e-6);}
const near=T.lensPoint(from,to,T.NEAR,curve);assert(Math.abs(near.grow-4.2)<1e-6);assert(Math.hypot(near.x-200,near.y-277)<1e-6);
let last=near.grow;for(let t=T.NEAR+.01;t<=1;t+=.01){const g=T.lensPoint(from,to,t,curve).grow;assert(g<=last+1e-9,'only shrinks after the lens');last=g;}
assert(T.lensPoint(from,to,.9,curve).grow<1.1,'real size before it arrives');
// No jumps: 60 steps a second over the shortest kick.
for(let i=1;i<=54;i++){const a=T.lensPoint(from,to,(i-1)/54,curve),b=T.lensPoint(from,to,i/54,curve);assert(Math.hypot(a.x-b.x,a.y-b.y)<20);}
// Curve Shot against Cannon Shot, with the app's own numbers, at phone and laptop size and in both directions.
const app=fs.readFileSync(path.resolve(process.argv[2]||'site','app.js'),'utf8'),src=app.match(/function lensKick\([\s\S]*?\n\}/)[0];
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
for(const [W,H,a,b,own] of [[376,338,[160,262],[247,163],28],[376,338,[247,262],[160,163],28],[1406,462,[560,350],[925,130],42]]){
 const kickOf=new Function('$','return '+src)(()=>({clientWidth:W,clientHeight:H})),A={x:a[0],y:a[1]},B={x:b[0],y:b[1]},dir=B.x>=A.x?1:-1;
 const haaland={id:'men-soccer-erling-haaland'},ways=calm=>[['Cannon Shot','STRAIGHT'],['Curve Shot','CURVE']].map(([name,p])=>{const k=kickOf(haaland,{name},p,0,own,calm,dir);return Array.from({length:101},(_,i)=>T.lensPoint(A,B,i/100,k));});
 const [cannon,curl]=ways(false),peak=l=>Math.max(...l.map(p=>p.grow));
 for(const l of [cannon,curl]){assert(gap(l[0],A)<1e-6&&gap(l[100],B)<1e-6,'same start and landing spot');assert(Math.abs(l[0].grow-1)<1e-6&&Math.abs(l[100].grow-1)<1e-6);}
 assert(peak(curl)<peak(cannon)*.62,'the curve stays further from the camera');assert(peak(curl)>1.3,'but still comes forward');assert(curl[90].grow<1.15,'real size before it arrives');
 // Most of the bend is in the second half: it swings out past the opponent, then comes back in.
 const over=curl.map(p=>(p.x-B.x)*dir),out=Math.max(...over),at=over.indexOf(out);assert(out>H*.12,'swings out past the opponent');assert(at>=50&&at<=90,'hooks back late, at '+at);
 assert(Math.max(...cannon.map(p=>(p.x-B.x)*dir))<W*.02,'the cannon does not hook');
 assert(gap(cannon[60],curl[60])>H*.12&&gap(cannon[75],curl[75])>H*.12,'clearly apart on the way in');
 for(let i=1;i<=100;i++)assert(gap(curl[i],curl[i-1])<W*.05,'no jumps');
 for(const p of curl)assert(p.x-own*p.grow/2>0&&p.x+own*p.grow/2<W&&p.y+own*p.grow/2<H,'stays on the pitch');
 const calm=ways(true)[1];assert(peak(calm)<=1.3+1e-9,'Reduce Motion barely grows');
}
// The engine knows nothing about it.
assert(!/lensPoint|lensKick|curlPoint/.test(fs.readFileSync(path.resolve(process.argv[2]||'site','turn.js'),'utf8')));
console.log('Haaland kicks: out at the viewer, real size and on target at the end, and Curve Shot hooks where Cannon Shot goes straight');
