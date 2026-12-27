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
 // Intros, in three layers. A player's own intro replaces their sport's; the sport's is for anyone without one.
 const sportIntros={
  soccer:{name:'Soccer_Intro',label:'Waves to the crowd',duration:1.6},
  cricket:{name:'Cricket_Intro',label:'Points the bat down the pitch',duration:1.6},
  tennis:{name:'Tennis_Intro',label:'Swings the racket loose, then points it',duration:1.6},
  basketball:{name:'Basketball_Intro',label:'Pounds the chest, then points up',duration:1.6},
  nfl:{name:'Gridiron_Intro',label:'Signals first down',duration:1.6}
 };
 // authored: the clip that ships inside the player's own model. Everything else is posed in rigs.js (introPose).
 const playerIntros={
  'men-soccer-erling-haaland':{name:'Haaland_Flex',label:'Flexes both arms',duration:1.8},
  'men-cricket-virat-kohli':{name:'Kohli_Bat_Raise',label:'Raises his bat overhead',duration:1.8},
  'men-soccer-gianluigi-donnarumma':{name:'Donnarumma_Glove_Clap',label:'Claps his gloves',duration:1.85,authored:'Arena_Entrance'},
  'men-soccer-virgil-van-dijk':{name:'Van_Dijk_Arms_Folded',label:'Folds his arms and nods',duration:1.8},
  'men-tennis-carlos-alcaraz':{name:'Alcaraz_Ear',label:'Cups his ear, then pumps his fist',duration:1.85,authored:'Arena_Entrance'},
  'men-soccer-cristiano-ronaldo':{name:'Ronaldo_Siu',label:'Jumps, spins and lands wide',duration:1.85,authored:'Siu'},
  'men-basketball-lebron-james':{name:'James_Powder_Toss',label:'Tosses powder above his head',duration:1.85,authored:'Powder_Toss'},
  'women-tennis-coco-gauff':{name:'Coco_Dig',label:'Digs with her racket, then pumps her fist',duration:1.9,authored:'Arena_Entrance'},
  'men-gridiron-saquon-barkley':{name:'Barkley_Chest_Pound',label:'Pounds his chest, then a stiff arm',duration:1.85,authored:'Arena_Entrance'},
  'men-tennis-rafael-nadal':{name:'Nadal_Ritual',label:'Tucks his hair, touches his nose, hops, then pumps his fist',duration:1.85,authored:'Arena_Entrance'},
  'women-basketball-aja-wilson':{name:'Wilson_Sleeve_Pull',label:'Pulls up the sleeve, then stands tall',duration:1.85,authored:'Sleeve_Pull'}
 };
 // Played just before a signature attack winds up. It ends before the engine's clock starts, so it never changes the dodge timing.
 const signatureIntros={
  'men-cricket-virat-kohli':{name:'Kohli_Bat_Twirl',label:'Twirls the bat, then points it',duration:.75},
  'men-tennis-carlos-alcaraz':{name:'Alcaraz_Racket_Twirl',label:'Twirls the racket, then points it',duration:.75,authored:'Racket_Spin'},
  'women-tennis-coco-gauff':{name:'Coco_Bounce',label:'One hard bounce, both hands on the racket',duration:.75,authored:'Racket_Spin'}
 };
 // The winner's celebration, up close after the last hit. It keeps going from `loop` seconds until the next battle.
 const wins={
  'men-soccer-erling-haaland':{name:'Haaland_Win',label:'Jumps, then pumps both fists',duration:3,loop:1},
  'men-cricket-virat-kohli':{name:'Kohli_Win',label:'Bat high, punching the air',duration:3,loop:1},
  'men-soccer-gianluigi-donnarumma':{name:'Donnarumma_Win',label:'Both gloves up to the crowd',duration:3,loop:1},
  'men-soccer-virgil-van-dijk':{name:'Van_Dijk_Win',label:'Arms wide open, chin up',duration:3,loop:1},
  'men-tennis-carlos-alcaraz':{name:'Alcaraz_Win',label:'Racket up, a hand to his ear',duration:3,loop:1},
  'men-soccer-cristiano-ronaldo':{name:'Ronaldo_Win',label:'Cups a hand to his ear',duration:3,loop:1},
  'men-basketball-lebron-james':{name:'James_Win',label:'Crowns himself',duration:3,loop:1},
  'women-tennis-coco-gauff':{name:'Coco_Win',label:'Racket arm straight up, the other flexing a bicep',duration:3,loop:1,authored:'Victory',camera:[{zoom:1.3,y:.55},{zoom:.72,y:1.42},{zoom:.92,y:1.1}]},
  'men-gridiron-saquon-barkley':{name:'Barkley_Win',label:'Raises his fist, then his end zone dance',duration:3,loop:1},
  'men-tennis-rafael-nadal':{name:'Nadal_Win',label:'Leans back and roars, both fists by his head',duration:3,loop:1},
  'women-basketball-aja-wilson':{name:'Wilson_Tambourine',label:'Shakes a pink tambourine overhead',duration:3,loop:1,authored:'Tambourine'}
 };
 const win=a=>wins[a?.id]||null;
 const playerIntro=a=>playerIntros[a?.id]||null,sportIntro=a=>sportIntros[a?.sport]||null,signatureIntro=a=>signatureIntros[a?.id]||null;
 const intro=a=>playerIntro(a)||sportIntro(a);
 const introClips=a=>[sportIntro(a),playerIntro(a),signatureIntro(a)].filter(Boolean);
 const isIntro=name=>[sportIntros,playerIntros,signatureIntros].some(l=>Object.values(l).some(c=>c.name===name));
 function library(sport){return (catalogs[sport]||[]).map(c=>({...c,sport}));}
 function rally(sport,phase){return library(sport).find(c=>c.phase===phase)?.name||({ready:'Capture_Ready',control:'Capture_Control',return:'Rally_Return'})[phase];}
 // Preserve the exact authored base clip selected by the previous version.
 function attack(sport,move,oldClip){
  if(move?.name==='Counter Return')return rally(sport,'return');
  if(move?.ultimate&&oldClip!=='Ultimate_Attack')return oldClip; // a signature attack with a clip of its own
  const clips=library(sport);
  const c=move?.ultimate?clips.find(x=>x.style==='ultimate'):clips.find(x=>x.category==='Windup'&&x.style!=='ultimate'&&x.base===oldClip);
  return c?.name||oldClip;
 }
 // Handedness is descriptive metadata, not an ability modifier.
 function preferredSide(athlete,action='stroke'){
  if(!athlete)return null;
  const value=athlete.sport==='soccer'?athlete.dominantFoot:athlete.sport==='cricket'?(action==='bowl'?athlete.bowlingArm:athlete.battingHand):athlete.sport==='tennis'?athlete.playingHand:athlete.sport==='basketball'?athlete.shootingHand:athlete.sport==='nfl'?athlete.strongHand:null;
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
  if(a.sport==='tennis')return 'Hand: '+cap(a.playingHand)+(a.backhand?' · '+a.backhand[0].toUpperCase()+a.backhand.slice(1)+' backhand':'');
  if(a.sport==='basketball')return 'Shoots: '+cap(a.shootingHand);
  if(a.sport==='nfl')return 'Hand: '+cap(a.strongHand);
  return a.sport==='soccer'?'Foot: '+cap(a.dominantFoot):'Bat: '+cap(a.battingHand)+' · Bowl: '+cap(a.bowlingArm);
 }
 return {intro,win,sportIntro,playerIntro,signatureIntro,introClips,isIntro,library,rally,attack,preferredSide,footMotion,mirrorSoccer,mirrorPose,label};
})();
if(typeof window!=='undefined')window.JAYOSportMotion=JAYOSportMotion;
if(typeof module==='object'&&module.exports)module.exports=JAYOSportMotion;
