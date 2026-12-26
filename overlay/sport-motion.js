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
 return {library,rally,attack};
})();
if(typeof window!=='undefined')window.JAYOSportMotion=JAYOSportMotion;
if(typeof module==='object'&&module.exports)module.exports=JAYOSportMotion;
