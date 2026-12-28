'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const path of process.argv.slice(2).length?process.argv.slice(2):['web-demo/choose-opponent/dist/select.js']){
const src=fs.readFileSync(path,'utf8'),listeners={},classSet=new Set(),stage={addEventListener:(t,f)=>listeners[t]=f,setPointerCapture(){},releasePointerCapture(){},hasPointerCapture:()=>false};
const names=['Football','Cricket','Tennis','NFL','NBA','MLB','Track','Golf'];const SPORTS=names.map(n=>[n,[n]]);
const cards=names.flatMap((n,i)=>Array.from({length:i===1||i===5||i===7?1:3},(_,k)=>({dataset:{id:n+k}}))).filter(c=>!path.includes('/master/')||!c.dataset.id.startsWith('Golf'));
const sportOf=id=>names.findIndex(n=>id.startsWith(n)),row={parentElement:stage,scrollLeft:0,scrollWidth:380,clientWidth:380,classList:{add:c=>classSet.add(c),remove:c=>classSet.delete(c)},addEventListener(){}};
const ctx=vm.createContext({row,cards,SPORTS,sportOf,picked:'Cricket0',active:'foe',resolve:true,step:'opponent',held:false,going:null,timer:0,dragOffset:0,clearTimeout(){},center(){ctx.centerCount++},settle(){},centerCount:0,performance:{now:()=>100},holds:()=>ctx.other,other:'Football0',pick(id){ctx.picked=id;ctx.shown=cards.filter(c=>sportOf(c.dataset.id)===sportOf(id));ctx.picks.push(id)},picks:[],shown:cards.filter(c=>sportOf(c.dataset.id)===1)});
const a=src.indexOf(' function swipeKind('),b=src.indexOf(' // A swipe picks',a),c=src.indexOf(' function pickSport('),d=src.indexOf(' for(const [i,[name]]',c);
vm.runInContext(src.slice(c,d)+src.slice(a,b)+';globalThis.swipeKind=swipeKind;',ctx);
function gesture(dx,dy,hor=true,cancel=false){const event=(x,y)=>({pointerType:'touch',pointerId:1,isPrimary:true,target:{closest:()=>null},clientX:x,clientY:y,cancelable:true,preventDefault(){}});listeners.pointerdown(event(180,200));if(hor)listeners.pointermove(event(180+dx,200+dy));if(cancel)listeners.pointercancel(event(180+dx,200+dy));else listeners.pointerup(event(180+dx,200+dy));assert.equal(ctx.held,false);assert.equal(classSet.size,0);assert.equal(ctx.dragOffset,0);}
assert.equal(ctx.swipeKind(-180,5,380,3),'sport');assert.equal(ctx.swipeKind(-70,5,380,3),'athlete');assert.equal(ctx.swipeKind(140,120,380,3),null);assert.equal(ctx.swipeKind(-105,5,380,1),'sport');assert.equal(ctx.swipeKind(-45,5,380,1),null);
gesture(-165,3);assert.equal(ctx.picked,'Tennis0');gesture(-65,3);assert.equal(ctx.picked,'Tennis1');gesture(65,3);assert.equal(ctx.picked,'Tennis0');gesture(160,4);assert.equal(ctx.picked,'Cricket0');gesture(160,4);assert.equal(ctx.picked,'Football1','skip currently selected other fighter when alternatives exist');gesture(190,2);assert.equal(ctx.picked,'Football1','no wrap before first sport');
let count=ctx.picks.length;gesture(-170,150);assert.equal(ctx.picks.length,count);gesture(-170,0,true,true);assert.equal(ctx.picks.length,count,'cancelled swipe must not change sport');
ctx.picked='MLB0';ctx.shown=cards.filter(c=>sportOf(c.dataset.id)===5);gesture(-160,2);assert.equal(ctx.picked,'Track0');gesture(-160,2);assert.equal(ctx.picked,path.includes('/master/')?'Track0':'Golf0');gesture(-160,2);assert.equal(ctx.picked,path.includes('/master/')?'Track0':'Golf0','no wrap at last nonempty sport');
console.log('PASS',path,'long/short swipes, reverse, single-athlete tabs, empty sport skipping, boundaries, diagonal/cancel, selected warrior preserved');
}

