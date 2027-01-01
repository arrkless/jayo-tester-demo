'use strict';
// Sport-specific presentation catalog, separate from combat skills or stats.
const JAYOSportMotion=(()=>{
 const catalogs={
  track:[
   {name:'JAYO_Velocity_Strike',label:'Velocity Strike',category:'Track',duration:1,style:'velocity'},
   {name:'JAYO_Sonic_Burst',label:'Sonic Burst',category:'Track',duration:1,style:'sonic'},
   {name:'JAYO_Top_Speed_Shockwave',label:'Top-Speed Shockwave',category:'Track',duration:1,style:'topSpeed'},
   {name:'JAYO_Bolt_Thunder_Cyclone',label:'Thunder Cyclone',category:'Track',duration:1,style:'cyclone'},
   {name:'JAYO_Speed_Mirage',label:'Speed Mirage',category:'Track',duration:1,style:'mirage'},
   {name:'JAYO_Lightning_Dash',label:'Lightning Dash',category:'Track',duration:1,style:'dash'},
   {name:'JAYO_Finish_Line_Flash',label:'Finish-Line Flash',category:'Track',duration:1,style:'finish'},
   {name:'JAYO_ShaCarri_Nitro_Tornado',label:'Nitro Tornado',category:'Track',duration:1,style:'nitro'},
   {name:'Track_Rally_Ready',label:'Sprinter ready',category:'Rally',phase:'ready',duration:.35,style:'ready'},
   {name:'Track_Rally_Control',label:'Plant and redirect',category:'Rally',phase:'control',duration:.46,style:'control'},
   {name:'Track_Rally_Return',label:'Stride impulse return',category:'Rally',phase:'return',duration:1,style:'return'},
   {name:'JAYO_Sprint_Recovery',label:'Sprint Recovery',category:'Track',duration:1,style:'recovery'},
   {name:'JAYO_Flash_Dodge',label:'Flash Dodge',category:'Track',duration:1,style:'flash'},
   {name:'JAYO_Afterimage_Evasion',label:'Afterimage Evasion',category:'Track',duration:1,style:'afterimage'}
  ],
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
  track:{name:'Track_Intro',label:'Sprinter set',duration:1.6},
  soccer:{name:'Soccer_Intro',label:'Waves to the crowd',duration:1.6},
  cricket:{name:'Cricket_Intro',label:'Points the bat down the pitch',duration:1.6},
  tennis:{name:'Tennis_Intro',label:'Swings the racket loose, then points it',duration:1.6},
  basketball:{name:'Basketball_Intro',label:'Pounds the chest, then points up',duration:1.6},
  baseball:{name:'Baseball_Intro',label:'Swings the bat loose, then points it',duration:1.6},
  golf:{name:'Golf_Intro',label:'Sets the club, then points down the fairway',duration:1.6},
  nfl:{name:'Gridiron_Intro',label:'Signals first down',duration:1.6}
 };
 // authored: the clip that ships inside the player's own model. Everything else is posed in rigs.js (introPose).
 const playerIntros={
"men-cricket-jasprit-bumrah":{"name":"Bumrah_Intro","label":"Bumrah Intro","duration":1.2,"authored":"Bumrah_Intro"},"men-baseball-aaron-judge":{"name":"Judge_Intro","label":"Judge Intro","duration":1.2,"authored":"Judge_Intro"},"men-baseball-mookie-betts":{"name":"Betts_Intro","label":"Betts Intro","duration":1.2,"authored":"Betts_Intro"},"men-gridiron-odell-beckham-jr":{"name":"OBJ_Intro","label":"OBJ Intro","duration":1.2,"authored":"OBJ_Intro"},
  'men-soccer-lionel-messi':{name:'Messi_Arms_Wide',label:'Jogs up, arms wide open',duration:1.85,authored:'Arms_Wide'},
  'men-soccer-erling-haaland':{name:'Haaland_Flex',label:'Flexes both arms',duration:1.8},
  'men-cricket-virat-kohli':{name:'Kohli_Bat_Raise',label:'Raises his bat overhead',duration:1.8},
  'men-soccer-gianluigi-donnarumma':{name:'Donnarumma_Glove_Clap',label:'Claps his gloves',duration:1.85,authored:'Arena_Entrance'},
  'men-soccer-virgil-van-dijk':{name:'Van_Dijk_Arms_Folded',label:'Folds his arms and nods',duration:1.8},
  'men-tennis-carlos-alcaraz':{name:'Alcaraz_Ear',label:'Cups his ear, then pumps his fist',duration:1.85,authored:'Arena_Entrance'},
  'men-soccer-cristiano-ronaldo':{name:'Ronaldo_Siu',label:'Jumps, spins and lands wide',duration:1.85,authored:'Siu'},
  'men-basketball-lebron-james':{name:'James_Powder_Toss',label:'Tosses powder above his head',duration:1.85,authored:'Powder_Toss'},
  'women-tennis-coco-gauff':{name:'Coco_Dig',label:'Digs with her racket, then pumps her fist',duration:1.9,authored:'Arena_Entrance'},
  'men-gridiron-saquon-barkley':{name:'Barkley_Chest_Pound',label:'Pounds his chest, then a stiff arm',duration:1.85,authored:'Arena_Entrance'},
  'men-gridiron-travis-kelce':{name:'Kelce_Bow_Arrow',label:'Draws and releases an imaginary arrow',duration:1.85},
  'men-gridiron-tom-brady':{name:'Brady_Lets_Go',label:'Punches the air, then roars “Let’s go!”',duration:1.85,authored:'Arena_Entrance'},
  'men-tennis-rafael-nadal':{name:'Nadal_Ritual',label:'Tucks his hair, touches his nose, hops, then pumps his fist',duration:1.85,authored:'Arena_Entrance'},
  'men-basketball-stephen-curry':{name:'Curry_Two_Ball_Dribble',label:'Dribbles two balls, then tosses both up',duration:1.875,authored:'Two_Ball_Dribble'},
  'women-basketball-aja-wilson':{name:'Wilson_Sleeve_Pull',label:'Pulls up the sleeve, then stands tall',duration:1.85,authored:'Sleeve_Pull'},
  'men-basketball-shaquille-oneal':{name:'ONeal_Giant_Stomp',label:'Stomps twice, then flexes both arms',duration:1.85,authored:'Giant_Stomp'},
  'men-baseball-shohei-ohtani':{name:'Ohtani_Cap_Touch',label:'Touches his cap with a small bow, then points the bat',duration:1.85,authored:'Arena_Entrance'}
 };
 // Celebrations. A fighter has three moments: `before` their signature attack when its timing was perfect, `after` it when it lands,
 // and the `win`. Each time one is picked at random from the fighter's own set: the one in `wins`, and any in `celebrations`.
 // After a win it plays up close and keeps going from `loop` seconds until the next battle. Around a signature only the first `short`
 // seconds play (1.2 unless said otherwise), easing back to the idle stance.
 const wins={
  'women-tennis-serena-williams':{name:'Serena_Win',label:'Double fist pump and victory roar',duration:2.9667,authored:'Serena_Win',loop:1},
  'men-basketball-yao-ming':{name:'Yao_Win',label:'Triumphant victory salute',duration:2.9667,authored:'Yao_Win',loop:1},
"men-cricket-jasprit-bumrah":{"name":"Bumrah_Win","label":"Single-arm wicket acknowledgement","duration":2.4,"authored":"Bumrah_Win","loop":1},"men-baseball-aaron-judge":{"name":"Judge_Win","label":"Bat held securely, free-hand salute","duration":2.4,"authored":"Judge_Win","loop":1},"men-baseball-mookie-betts":{"name":"Betts_Win","label":"Compact bat-carry acknowledgement","duration":2.4,"authored":"Betts_Win","loop":1},"men-gridiron-odell-beckham-jr":{"name":"OBJ_Win","label":"One-arm receiver flex","duration":2.4,"authored":"OBJ_Win","loop":1},
  // Distinct grounded victory choreography for the track and golf figures.
  'men-track-usain-bolt':{name:'Bolt_Lightning_Win',label:'Diagonal lightning salute',duration:3,loop:1},
  'women-track-shacarri-richardson':{name:'Richardson_Crown_Win',label:'Confident shoulder turn and one-arm crown salute',duration:3,loop:1},
  'men-golf-tiger-woods':{name:'Tiger_Fist_Pump_Win',label:'Grounded free-hand fist pump, club kept in the other hand',duration:2.4,loop:.8},
  'men-soccer-lionel-messi':{name:'Messi_Win',label:'Points to the sky with both hands',duration:3,loop:1,authored:'Sky_Point',camera:[{zoom:1.3,y:.55},{zoom:.72,y:1.42},{zoom:.92,y:1.1}]},
  'men-soccer-erling-haaland':{name:'Haaland_Win',label:'Jumps, then pumps both fists',duration:3,loop:1},
  'men-cricket-virat-kohli':{name:'Kohli_Win',label:'Bat high, punching the air',duration:3,loop:1},
  'men-soccer-gianluigi-donnarumma':{name:'Donnarumma_Win',label:'Both gloves up to the crowd',duration:3,loop:1},
  'men-soccer-virgil-van-dijk':{name:'Van_Dijk_Win',label:'Arms wide open, chin up',duration:3,loop:1},
  'men-tennis-carlos-alcaraz':{name:'Alcaraz_Win',label:'Racket up, a hand to his ear',duration:3,loop:1},
  'men-soccer-cristiano-ronaldo':{name:'Ronaldo_Win',label:'Cups a hand to his ear',duration:3,loop:1},
  'men-basketball-lebron-james':{name:'James_Win',label:'Crowns himself',duration:3,loop:1},
  'women-tennis-coco-gauff':{name:'Coco_Win',label:'Racket arm straight up, the other flexing a bicep',duration:3,loop:1,authored:'Victory',camera:[{zoom:1.3,y:.55},{zoom:.72,y:1.42},{zoom:.92,y:1.1}]},
  'men-gridiron-saquon-barkley':{name:'Barkley_Win',label:'Raises his fist, then his end zone dance',duration:3,loop:1},
  'men-gridiron-travis-kelce':{name:'Kelce_Chicken_Head',label:'Shoulder, head and arm dance',duration:3,loop:1,camera:[{zoom:1.2,y:.45},{zoom:.85,y:.92},{zoom:.95,y:.90}]},
  'men-gridiron-tom-brady':{name:'Brady_Spike',label:'Spikes the ball, then pumps his fist',duration:3,loop:1,authored:'Victory',camera:[{zoom:1.2,y:.45},{zoom:.74,y:.92},{zoom:.90,y:.85}]},
  'men-tennis-rafael-nadal':{name:'Nadal_Win',label:'Leans back and roars, both fists by his head',duration:3,loop:1},
  'men-basketball-stephen-curry':{name:'Curry_Sleep',label:'Lays his head on his hands, asleep',duration:3,loop:1,authored:'Victory'},
  'women-basketball-aja-wilson':{name:'Wilson_Tambourine',label:'Shakes a pink tambourine overhead',duration:3,loop:1,authored:'Tambourine'},
  'men-basketball-shaquille-oneal':{name:'ONeal_Crowd_Wave',label:'Runs with both arms up, waving to the crowd',duration:3,loop:1,authored:'Crowd_Wave'},
  'men-baseball-shohei-ohtani':{name:'Ohtani_Eye_Line',label:'Slides two pinched fingers past his eyes, like a salute',duration:3,loop:1,authored:'Victory'}
 };
 // More of them, as many as you like, listed per fighter with the same fields as above. One with no `loop` is never a win.
 // moments: only for one that doesn't suit every moment, such as ['before'].
 const celebrations={
  'men-cricket-jasprit-bumrah':[{name:'Bumrah_Fist_Pump',label:'Low arm wicket acknowledgement',duration:2.4,loop:1,authored:'Bumrah_Fist_Pump'}],
  'men-gridiron-odell-beckham-jr':[{name:'OBJ_Flex',label:'Receiver side acknowledgement',duration:2.4,loop:1,authored:'OBJ_Flex'}],
  'men-gridiron-travis-kelce':[{name:'Kelce_Cha_Cha',label:'Alternating cha-cha steps and shoulder sway',duration:3,loop:1,moments:['after','win'],camera:[{zoom:1.1,y:.4},{zoom:.85,y:.9},{zoom:.95,y:.90}]}],
  'men-basketball-shaquille-oneal':[
   {name:'ONeal_Hand_Stare',label:'Stares at his shooting hand, amazed',duration:3,loop:1,authored:'Hand_Stare',camera:[{zoom:1.12,y:.30},{zoom:.94,y:.42},{zoom:.9,y:.85}]},
   {name:'ONeal_Big_Man_Dance',label:'Drops low and rocks side to side',duration:3,loop:1,authored:'Big_Man_Dance',camera:[{zoom:1.2,y:.25},{zoom:.98,y:.02},{zoom:.95,y:.2}]}],
  'men-baseball-shohei-ohtani':[
   {name:'Ohtani_Bat_Toss',label:'Tosses the bat, both arms up',duration:3,loop:1,authored:'Bat_Toss'},
   {name:'Ohtani_Tea_Whisk',label:'Whisks tea over his fist',duration:3,loop:1,authored:'Tea_Whisk'},
   {name:'Ohtani_Called_Shot',label:'Points the bat over the fence',duration:.75,authored:'Called_Shot',moments:['before'],short:.75}],
  'men-basketball-stephen-curry':[{name:'Curry_Shimmy',label:'Shakes his shoulders side to side',duration:3,loop:1,authored:'Shimmy'},{name:'Curry_Look_Away',label:'Holds his hand up and looks away',duration:3,loop:1,authored:'Look_Away'},{name:'Curry_Golf_Swing',label:'Swings an imaginary golf club and watches the ball fly',duration:3,loop:1,authored:'Golf_Swing',camera:[{zoom:1.12,y:.30},{zoom:.94,y:.42},{zoom:.9,y:.85}]}],
  'men-soccer-lionel-messi':[
   {name:'Messi_Shirt',label:'Holds a JAYO shirt out to the crowd',duration:3,loop:1,authored:'Shirt_Held',moments:['after','win'],camera:[{zoom:1.2,y:.45},{zoom:.64,y:.70},{zoom:.9,y:.9}]},
   {name:'Messi_Free_Kick_Walk',label:'Steps back from the ball and waits',duration:1.5,short:1.3,authored:'Free_Kick_Walk',moments:['before']},
   {name:'Messi_Arms_Open',label:'Jogs with his arms wide open',duration:1.85,authored:'Arms_Wide',moments:['before','after']},
   {name:'Messi_Boot_Lace',label:'Ties his left boot',duration:1.85,authored:'Boot_Tie',moments:['before']}
  ],
  'men-gridiron-tom-brady':[
   {name:'Brady_Fist_Pump',label:'One huge fist pump, then a roar',duration:3,loop:1,authored:'Fist_Pump',camera:[{zoom:1.25,y:.52},{zoom:.86,y:.95},{zoom:.95,y:.9}]},
   {name:'Brady_Headbutt',label:'Three headbutts, as with his teammates',duration:3,loop:1,authored:'Triple_Headbutt',camera:[{zoom:1.12,y:.30},{zoom:.74,y:.88},{zoom:.9,y:.85}]}],
  'men-cricket-virat-kohli':[{name:'Kohli_Bat_Twirl',label:'Twirls the bat, then points it',duration:.75}],
  'men-tennis-carlos-alcaraz':[{name:'Alcaraz_Racket_Twirl',label:'Twirls the racket, then points it',duration:.75,authored:'Racket_Spin'},{name:'Alcaraz_Golf_Swing',label:'Swings the racket like a golf club and watches the ball fly',duration:4,loop:1,short:1.3,authored:'Golf_Swing',camera:[{zoom:1.12,y:.30},{zoom:.94,y:.42},{zoom:.9,y:.85}]}],
  'women-tennis-coco-gauff':[{name:'Coco_Bounce',label:'One hard bounce, both hands on the racket',duration:.75,authored:'Racket_Spin',moments:['before']}]
 };
 const win=a=>wins[a?.id]||null,MOMENTS=['before','after','win'],SHORT=1.2;
 const allCelebrations=a=>[win(a),...(celebrations[a?.id]||[])].filter(Boolean);
 const suits=(c,moment)=>moment==='win'?!!c.loop&&(!c.moments||c.moments.includes('win')):!c.moments||c.moments.includes(moment);
 const celebrationsFor=(a,moment)=>allCelebrations(a).filter(c=>suits(c,moment));
 // The part that plays around a signature attack has a clip of its own, so it can end in the idle stance.
 const shortOf=c=>({name:c.name+'_Short',seconds:Math.min(c.short||SHORT,c.duration)});
 // not: the one played before this same signature, which is never repeated after it. last: the one this fighter did last, only
 // repeated when there is nothing else. Returns null when there is nothing left to play.
 function celebration(a,moment,{not=null,last=null,random=Math.random}={}){
  let all=celebrationsFor(a,moment).filter(c=>c.name!==not);
  const keep=f=>{const some=all.filter(f);if(some.length)all=some;};
  if(moment==='before'){const after=celebrationsFor(a,'after');keep(c=>after.some(x=>x!==c));} // leave one for after it lands
  keep(c=>c.name!==last);
  return all[Math.min(all.length-1,Math.floor(random()*all.length))]||null;
 }
 const playerIntro=a=>playerIntros[a?.id]||null,sportIntro=a=>sportIntros[a?.sport]||null;
 const intro=a=>playerIntro(a)||sportIntro(a);
 const introClips=a=>[sportIntro(a),playerIntro(a)].filter(Boolean);
 const isIntro=name=>[sportIntros,playerIntros].some(l=>Object.values(l).some(c=>c.name===name));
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
  const value=athlete.sport==='soccer'?athlete.dominantFoot:athlete.sport==='cricket'?(action==='bowl'?athlete.bowlingArm:athlete.battingHand):athlete.sport==='tennis'?athlete.playingHand:athlete.sport==='baseball'?(action==='throw'?athlete.throwingHand:athlete.battingHand):athlete.sport==='basketball'?athlete.shootingHand:athlete.sport==='nfl'?athlete.strongHand:athlete.sport==='golf'?athlete.dominantHand:null;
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
  if(a.sport==='track')return 'Track · Sprinter';
  if(a.sport==='golf')return 'Golf · '+(a.dominantHand==='right'?'Right-handed':'Left-handed');
  const cap=s=>s==='left'?'Left':s==='right'?'Right':s==='both'?'Both':'Unknown';
  if(a.sport==='tennis')return 'Hand: '+cap(a.playingHand)+(a.backhand?' · '+a.backhand[0].toUpperCase()+a.backhand.slice(1)+' backhand':'');
  if(a.sport==='basketball')return 'Shoots: '+cap(a.shootingHand);
  if(a.sport==='baseball')return 'Bats: '+cap(a.battingHand)+' · Throws: '+cap(a.throwingHand);
  if(a.sport==='nfl')return 'Hand: '+cap(a.strongHand);
  return a.sport==='soccer'?'Foot: '+cap(a.dominantFoot):'Bat: '+cap(a.battingHand)+' · Bowl: '+cap(a.bowlingArm);
 }
 return {intro,win,celebration,celebrationsFor,allCelebrations,shortOf,MOMENTS,sportIntro,playerIntro,introClips,isIntro,library,rally,attack,preferredSide,footMotion,mirrorSoccer,mirrorPose,label};
})();
if(typeof window!=='undefined')window.JAYOSportMotion=JAYOSportMotion;
if(typeof module==='object'&&module.exports)module.exports=JAYOSportMotion;

