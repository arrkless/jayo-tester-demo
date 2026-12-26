// Haaland's kicks come out at the viewer first. Looks only: they still leave from his foot and land on the aimed spot at their real size.
const path=require('path'),assert=require('assert/strict'),fs=require('fs'),T=require(path.resolve(process.argv[2]||'site','trajectory-ui.js'));
const from={x:200,y:256},to={x:250,y:160},curve={lens:{x:200,y:277},most:4.2};
for(const [t,p] of [[0,from],[1,to]]){const q=T.lensPoint(from,to,t,curve);assert(Math.hypot(q.x-p.x,q.y-p.y)<1e-6);assert(Math.abs(q.grow-1)<1e-6);}
const near=T.lensPoint(from,to,T.NEAR,curve);assert(Math.abs(near.grow-4.2)<1e-6);assert(Math.hypot(near.x-200,near.y-277)<1e-6);
let last=near.grow;for(let t=T.NEAR+.01;t<=1;t+=.01){const g=T.lensPoint(from,to,t,curve).grow;assert(g<=last+1e-9,'only shrinks after the lens');last=g;}
assert(T.lensPoint(from,to,.9,curve).grow<1.1,'real size before it arrives');
// No jumps: 60 steps a second over the shortest kick.
for(let i=1;i<=54;i++){const a=T.lensPoint(from,to,(i-1)/54,curve),b=T.lensPoint(from,to,i/54,curve);assert(Math.hypot(a.x-b.x,a.y-b.y)<20);}
// The engine knows nothing about it.
assert(!/lensPoint|lensKick/.test(fs.readFileSync(path.resolve(process.argv[2]||'site','turn.js'),'utf8')));
console.log('Haaland kicks: out at the viewer, real size and on target at the end');
