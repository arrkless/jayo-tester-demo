// The bomb punt looks huge at the top, but it starts and lands at its real size and still lands on the aimed spot.
const path=require('path'),assert=require('assert/strict'),T=require(path.resolve(process.argv[2]||'site','trajectory-ui.js'));
assert.equal(T.swell(0),0);assert(T.swell(.45)>.999);for(const t of [.9,.95,1])assert.equal(T.swell(t),0);
for(let t=.45;t<.9;t+=.01)assert(T.swell(t+.01)<=T.swell(t),'only shrinks on the way down');
const from={x:900,y:250},to={x:450,y:240},end=T.point(from,to,1,'BOMB',462),start=T.point(from,to,0,'BOMB',462);
for(const [a,b] of [[end,to],[start,from]]){assert(Math.abs(a.x-b.x)<1e-6);assert(Math.abs(a.y-b.y)<1e-6);}
console.log('Bomb punt: big at the top, real size and on target at the end');
