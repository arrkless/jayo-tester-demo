'use strict';
// The opponent row takes any number of fighters: three fit, more scroll with the pick in the middle of a phone.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'site'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),sel=read('select.js');
const cut=(a,b)=>{const i=sel.indexOf(a),j=sel.indexOf(b,i);assert(i>=0&&j>i,a);return sel.slice(i,j);};
const code=cut(" const row=root.querySelector('.sel-row')",' function pick(id,focus)'),near=cut(' function loadNear(){',' function open(');
function game(n,width){
 const W=width<=760?width-16:Math.min(width-40,1500),cards=Array.from({length:n},(_,i)=>({dataset:{id:'f'+i},classList:{add(){}}})),got=[],timers=[];let arrows=0;
 const row={classList:{add(){}},style:{setProperty(){}},clientWidth:W,scrollWidth:Math.max(W,W/5*n),scrollLeft:0,on:{},addEventListener(t,f){this.on[t]=f;},scrollTo({left}){this.scrollLeft=left;},parentElement:{append(){arrows++;}}};
 const s=new Function('root','cards','innerWidth','calm','document','setTimeout','clearTimeout','ResizeObserver','got',`let picked='f0',step='opponent',resolve=()=>{},loading=new Set(),models={};const view={load:async id=>(got.push(id),{})};
 ${code}${near}function pick(id){picked=id;center(true);loadNear();}
 return {pick,columns,get picked(){return picked;}};`)({querySelector:()=>row},cards,width,{matches:false},{createElement:()=>({setAttribute(){}})},(f)=>{timers.length=0;timers.push(f);return 1;},()=>{},undefined,got);
 return {s,row,cards,got,W,arrows,swipe(x){row.scrollLeft=x;row.on.scroll();timers.shift()();}};
}
{const g=game(3,390);assert.equal(g.s.columns(g.cards[1]),'1fr 1.75fr 1fr');assert.equal(g.arrows,0);g.s.pick('f1');assert.equal(g.row.scrollLeft,0);assert.equal(g.got.length,3,'three load together');}
for(const n of [4,7,9,20]){
 const g=game(n,390);
 for(let i=0;i<n;i++){g.s.pick('f'+i);const w=g.s.columns(g.cards[i]).split(' ').map(parseFloat);assert.equal(w.length,n+2);
  const mid=(w.slice(0,i+1).reduce((a,b)=>a+b)+w[i+1]/2)/100*g.W-g.row.scrollLeft;assert(Math.abs(mid-g.W/2)<.01,'fighter '+i+' of '+n+' is in the middle');}
 for(let i=n-1;i>=0;i--){g.swipe(.27*g.W*(i+.4));assert.equal(g.s.picked,'f'+i,'a swipe picks where it stops');assert(Math.abs(g.row.scrollLeft-.27*g.W*i)<.01);}
 g.swipe(1e5);assert.equal(g.s.picked,'f'+(n-1));
}
{const g=game(9,390);g.s.pick('f0');assert.deepEqual(g.got,['f0','f1','f2'],'far fighters are not downloaded yet');g.s.pick('f8');g.s.pick('f8');assert.equal(new Set(g.got).size,g.got.length,'nor twice');}
{const g=game(9,1440);assert.equal(g.arrows,2);g.s.pick('f4');assert(Math.abs(g.row.scrollWidth/9*4.5-g.row.scrollLeft-g.W/2)<.01);}
console.log('Opponent row: 3, 4, 7, 9 and 20 fighters');
