'use strict';
// Sport-specific presentation catalog, separate from combat skills or stats.
const JAYOSportMotion=(()=>{
 const catalogs={
  soccer:[
   {name:'Soccer_Power_Windup',label:'Power kick windup',category:'Windup',base:'Cannon_Shot',style:'power'},
   {name:'Soccer_Curve_Windup',label:'Placed curve windup',category:'Windup',base:'Curve_Shot',style:'curve'},
   {name:'Soccer_Header_Windup',label:'Header load & leap',category:'Windup',base:'Rocket_Header',style:'header'},
   {name:'Soccer_Ultimate_Windup',label:'Ultimate kick windup',category:'Windup',base:'Cannon_Shot',style:'ultimate'},
   {name:'Soccer_Rally_Ready',label:'Foot trap ready',category:'Rally',phase:'ready',duration:.35},
   {name:'Soccer_Rally_Control',label:'Trap & load kick',category:'Rally',phase:'control',duration:.46},
   {name:'Soccer_Rally_Return',label:'Snap-foot return',category:'Rally',phase:'return',base:'Cannon_Shot',style:'return'}
  ],
  cricket:[
   {name:'Cricket_Power_Windup',label:'High backswing windup',category:'Windup',base:'Six_Smash',style:'power'},
   {name:'Cricket_Drive_Windup',label:'Compact drive windup',category:'Windup',base:'Cover_Drive',style:'drive'},
   {name:'Cricket_Sweep_Windup',label:'Low sweep windup',category:'Windup',base:'Sweep_Strike',style:'sweep'},
   {name:'Cricket_Ultimate_Windup',label:'Ultimate bat windup',category:'Windup',base:'Six_Smash',style:'ultimate'},
   {name:'Cricket_Rally_Ready',label:'Bat receive ready',category:'Rally',phase:'ready',duration:.35},
   {name:'Cricket_Rally_Control',label:'Receive & coil bat',category:'Rally',phase:'control',duration:.46},
   {name:'Cricket_Rally_Return',label:'Compact bat return',category:'Rally',phase:'return',base:'Cover_Drive',style:'return'}
  ]
 };
 function library(sport){return (catalogs[sport]||[]).map(c=>({...c,sport}));}
 function rally(sport,phase){return library(sport).find(c=>c.phase===phase)?.name||({ready:'Capture_Ready',control:'Capture_Control',return:'Rally_Return'})[phase];}
 // Preserve the exact authored base clip selected by the previous version.
 function attack(sport,move,oldClip){
  if(move?.name==='Counter Return')return rally(sport,'return');
  const clips=library(sport);
  const c=move?.ultimate?clips.find(x=>x.style==='ultimate'):clips.find(x=>x.category==='Windup'&&x.style!=='ultimate'&&x.base===oldClip);
  return c?.name||oldClip;
 }
 // Handedness is descriptive metadata, not an ability modifier.
 function preferredSide(athlete,action='stroke'){
  if(!athlete)return null;
  const value=athlete.sport==='soccer'?athlete.dominantFoot:athlete.sport==='cricket'?(action==='bowl'?athlete.bowlingArm:athlete.battingHand):null;
  return value==='left'||value==='right'?value:null;
 }
 function footMotion(name){return /^(Cannon_Shot|Curve_Shot|Power_Kick|Rally_Return|Ultimate_Attack|Soccer_(Power_Windup|Curve_Windup|Ultimate_Windup|Rally_(Ready|Control|Return)))$/.test(name);}
 function mirrorSoccer(athlete,name){return athlete?.sport==='soccer'&&preferredSide(athlete)==='left'&&footMotion(name);}
 function mirrorPose(nodes,values){
  const ids=new Map(nodes.map((n,i)=>[n.name,i]));
  return values.map((v,i)=>{
   const name=nodes[i].name||'',other=name.replace(/\.([LR])$/,(_,side)=>'.'+(side==='L'?'R':'L'));
   if(!ids.has(other))return v;
   const a=values[ids.get(other)];
   const [x,y,z,w]=a.rotation;return {translation:[-a.translation[0],a.translation[1],a.translation[2]],rotation:[x,-y,-z,w],scale:[...a.scale]};
  });
 }
 function label(a){
  const cap=s=>s==='left'?'Left':s==='right'?'Right':s==='both'?'Both':'Unknown';
  return a.sport==='soccer'?'Foot: '+cap(a.dominantFoot):'Bat: '+cap(a.battingHand)+' · Bowl: '+cap(a.bowlingArm);
 }
 return {library,rally,attack,preferredSide,footMotion,mirrorSoccer,mirrorPose,label};
})();
if(typeof window!=='undefined')window.JAYOSportMotion=JAYOSportMotion;
if(typeof module==='object'&&module.exports)module.exports=JAYOSportMotion;
