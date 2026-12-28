'use strict';
// V109 visual-only timing choreography. No game clock, random roll,
// input state, damage calculation, or athlete positioning is owned here.
const JAYOAnimeCues=(()=>{
 const CONTACT=15/24,END=35/24;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const finite=(v,d=0)=>Number.isFinite(v)?v:d;
 const safeColor=(v,fallback)=>typeof v==='string'&&/^#[0-9a-f]{3,8}$/i.test(v)?v:fallback;
 function attackTiming(ms){
  const w=Math.max(1,finite(ms,1))/1000;
  // Build tension early; hold the silhouette, accelerate into authored contact.
  // Wall-clock release is EXACTLY the existing engine windup.
  return [[0,0],[w*.20,.17],[w*.63,.35],[w*.82,.39],[w*.94,.46],[w,CONTACT],[w+.095,.82],[w+.245,1.10],[w+.55,END]];
 }
 function returnTiming(){return [[0,CONTACT],[.075,.80],[.22,1.07],[.48,END]];}
 function kind(c){
  if(!c)return null;
  if(c.returned)return 'rally';
  if(c.caught)return 'catch';
  if(c.deflected)return 'deflect';
  if(c.zone==='miss')return c.moved?'dodge':null;
  if(!(c.damage>0))return null;
  return c.zone==='glancing'?'glance':'direct';
 }
 function contactPlan(c,profile={}){
  const k=kind(c);if(!k)return null;
  const power=clamp(finite(profile.power,1),.65,2),force=clamp(finite(c.damage,0)/27,0,1);
  const color=safeColor(profile.color,'#aefaff');
  const data={
   direct:{color,scale:.88+force*.45+power*.12,shards:8,ttl:460},
   glance:{color:'#ffc38b',scale:.69+force*.2,shards:5,ttl:350},
   deflect:{color:'#ffd36c',scale:.91+force*.16,shards:6,ttl:400},
   rally:{color:'#caff43',scale:1.04,shards:6,ttl:340},
   catch:{color:'#caff43',scale:.87,shards:4,ttl:330},
   dodge:{color:'#d0e7f0',scale:.72,shards:3,ttl:270}
  }[k];
  return {kind:k,...data};
 }
 function angle(from,to){return Math.atan2(finite(to?.y)-finite(from?.y),finite(to?.x)-finite(from?.x))*180/Math.PI;}
 // Local bounded effects. No camera/stage transform or pointer interception.
 const active=new Map();
 function dispose(node){const record=active.get(node);if(record){clearTimeout(record.timer);active.delete(node);}node.remove();}
 function clear(layer){for(const node of [...active.keys()])if(!layer||active.get(node)?.layer===layer)dispose(node);}
 function element(doc,cls){const n=doc.createElement('i');n.className=cls;return n;}
 function emit(layer,point,dir,plan,reduce=false){
  if(reduce||!layer||!plan||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
  const doc=layer.ownerDocument;if(!doc)return null;
  const siblings=[...active.keys()].filter(n=>active.get(n)?.layer===layer);
  while(siblings.length>=4)dispose(siblings.shift());
  const n=doc.createElement('div');n.className='anime-event-v109';n.dataset.kind=plan.kind;n.setAttribute('aria-hidden','true');
  n.style.left=point.x+'px';n.style.top=point.y+'px';
  n.style.setProperty('--a-color',plan.color);
  n.style.setProperty('--a-dir',finite(dir)+'deg');n.style.setProperty('--a-scale',String(plan.scale));n.style.setProperty('--a-time',plan.ttl+'ms');
  for(const name of ['outer','inner','ink','core','slash'])n.appendChild(element(doc,'a109-'+name));
  for(let i=0;i<plan.shards;i++){
   const shard=element(doc,'a109-shard'),spread=plan.kind==='direct'?360:plan.kind==='release'?115:plan.kind==='dodge'?70:205;
   shard.style.setProperty('--a-ray',(i*spread/Math.max(plan.shards-1,1)-spread/2+(plan.kind==='dodge'?180:0))+'deg');
   shard.style.setProperty('--a-distance',(42+(i%3)*17)+'px');
   shard.style.setProperty('--a-length',(19+(i%3)*13)+'px');n.appendChild(shard);
  }
  layer.appendChild(n);
  active.set(n,{layer,timer:setTimeout(()=>dispose(n),plan.ttl+60)});
  return n;
 }
 function release(layer,point,target,profile={},reduce=false,depth=0){
  return emit(layer,point,angle(point,target),{kind:'release',color:depth?'#caff43':safeColor(profile.color,'#aefaff'),scale:clamp(.88+finite(profile.power,1)*.15+finite(depth)*.05,1,1.36),shards:5,ttl:310},reduce);
 }
 function contact(layer,point,from,c,profile={},reduce=false){
  return emit(layer,point,angle(from,point),contactPlan(c,profile),reduce);
 }
 return {attackTiming,returnTiming,kind,contactPlan,release,contact,clear};
})();
if(typeof window!=='undefined')window.JAYOAnimeCues=JAYOAnimeCues;
if(typeof module==='object'&&module.exports)module.exports=JAYOAnimeCues;
