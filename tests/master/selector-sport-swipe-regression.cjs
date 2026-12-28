'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const path of process.argv.slice(2).length?process.argv.slice(2):['web-demo/choose-opponent/dist/select.js']){
 const src=fs.readFileSync(path,'utf8'),listeners={},classSet=new Set();
 const stage={addEventListener:(t,f)=>listeners[t]=f,setPointerCapture(){},releasePointerCapture(){},hasPointerCapture:()=>false};
 const names=['Football','Cricket','Tennis','NFL','NBA','MLB','Track','Golf'];
 const cards=names.flatMap((n,i)=>Array.from({length:[1,5,7].includes(i)?1:3},(_,k)=>({dataset:{id:n+k}}))).filter(c=>!path.includes('/master/')||!c.dataset.id.startsWith('Golf'));
 const row={parentElement:stage,scrollLeft:0,scrollWidth:cards.length*180+180,clientWidth:360,scrollTo(o){this.scrollLeft=o.left},classList:{add:c=>classSet.add(c),remove:c=>classSet.delete(c)},addEventListener(){}};
 const ctx=vm.createContext({row,cards,shown:cards,picked:cards[0].dataset.id,resolve:true,step:'opponent',held:false,going:null,timer:0,dragOffset:0,clearTimeout(){},center(){},settle(){},performance:{now:()=>100},wide:()=>180,at:i=>i*180,index:()=>cards.findIndex(c=>c.dataset.id===ctx.picked),pick(id){ctx.picked=id;ctx.picks.push(id)},picks:[]});
 const a=src.indexOf(' function swipeTarget('),b=src.indexOf(' // A swipe picks',a);
 assert(a>=0&&b>a);assert(!/filterSport|nextSport|visibleSport/.test(src));vm.runInContext(src.slice(a,b)+';globalThis.swipeTarget=swipeTarget;',ctx);
 function gesture(dx,dy=2,cancel=false,type='touch'){
  const event=(x,y)=>({button:0,pointerType:type,pointerId:1,isPrimary:true,target:{closest:()=>null},clientX:x,clientY:y,cancelable:true,preventDefault(){}});
  listeners.pointerdown(event(180,200));listeners.pointermove(event(180+dx,200+dy));
  if(cancel)listeners.pointercancel(event(180+dx,200+dy));else listeners.pointerup(event(180+dx,200+dy));
  assert.equal(ctx.held,false);assert.equal(classSet.size,0);assert.equal(ctx.dragOffset,0);
 }
 assert.equal(ctx.swipeTarget(-18,0,180,0,cards.length),1);assert.equal(ctx.swipeTarget(-340,3,180,0,cards.length),2);assert.equal(ctx.swipeTarget(-20,40,180,0,cards.length),0);
 for(let i=1;i<cards.length;i++){gesture(-40);assert.equal(ctx.picked,cards[i].dataset.id,'forward all cards, including sport boundaries');}
 gesture(-320);assert.equal(ctx.picked,cards.at(-1).dataset.id);
 for(let i=cards.length-2;i>=0;i--){gesture(40);assert.equal(ctx.picked,cards[i].dataset.id,'reverse all cards');}
 gesture(40);assert.equal(ctx.picked,cards[0].dataset.id);
 gesture(-340);assert.equal(ctx.picked,cards[2].dataset.id);
 gesture(-40,2,false,'mouse');assert.equal(ctx.picked,cards[3].dataset.id);
 let count=ctx.picks.length;gesture(-80,100);gesture(-320,0,true);assert.equal(ctx.picks.length,count);
 console.log('PASS',path,cards.length,'mock roster cards: repeated forward/reverse swipes, cross-sport boundaries, fast long drag, diagonal, cancel and mouse');
}
