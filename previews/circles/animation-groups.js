'use strict';
// Every animation in the game, grouped: everyone, then sport, then position, then athlete.
// A fighter gets all four. When the same name is in two groups, the more specific one is that fighter's own version.
// Intros, wins and windups are listed in sport-motion.js and join their group from there, so never enter them twice.
// moves: which clip plays for a move name. The most specific group wins.
const JAYOAnimationGroups=(()=>{
 const everyone=['Idle','Forward_Run','Backpedal','Pivot_Plant','Brake_Stop',
  'Sidestep_Dodge','Duck_Dodge','Jump_Dodge','Backward_Dodge',
  'Head_Clutch','Arm_Grab','Limp','Body_Recoil','Knockdown','Knockout_Flyout','Knockout_Rollout','Light_Fatigue','Recover_Energy',
  'Capture_Ready','Capture_Control','Rally_Return','Glancing_Deflect','Failed_Rally',
  'Deflect_Head','Deflect_Arm','Deflect_Leg','Deflect_Body','Failed_Rally_Head','Failed_Rally_Arm','Failed_Rally_Leg','Failed_Rally_Body',
  'Ultimate_Attack','Arena_Entrance','Switch_Out','Switch_In','Victory','Defeat'];
 // roles: the values of `role` in data.js that belong to the position.
 // of: the position this one is a type of. It gets all of that position's animations, then its own.
 const position=(label,roles,clips=[],moves={},of=null)=>({label,roles,clips,moves,of});
 const sports={
  golf:{label:'Golf',clips:['Golf_Drive','Golf_Address','Golf_Chip_Shot','Golf_Iron_Strike','Golf_Power_Drive','Golf_Club_Guard','Golf_Backward_Dodge','Golf_Capture_Ready','Golf_Capture_Control','Golf_Rally_Return','Golf_Glancing_Deflect','Golf_Swing_Miss','Body_Shield','Cannon_Shot'],moves:{'Chip Shot':'Golf_Chip_Shot','Iron Strike':'Golf_Iron_Strike','Power Drive':'Golf_Power_Drive',"Tiger's Roar":'Golf_Drive'},positions:{golfer:position('Golfer',['Golfer'])}},
  track:{label:'Track',clips:['Header_Volley','Track_Match_Start','Track_Rally_Ready','Track_Rally_Control','Track_Rally_Return'],positions:{sprinter:position('Sprinter',['Sprinter'])}},
  soccer:{label:'Soccer',clips:['Cannon_Shot','Curve_Shot','Rocket_Header','Power_Kick','Body_Shield'],positions:{
   goalkeeper:position('Goalkeeper',['Goalkeeper'],
    ['Capture_Ready','Capture_Control','Power_Punt','Drop_Kick','Quick_Throw','Derby_Stretch','Derby_Stretch_L','Wembley_Save','Wembley_Save_R'],
    {'Power Punt':'Power_Punt','Drop Kick':'Drop_Kick','Quick Throw':'Quick_Throw'}),
   defender:position('Defender',['Defender'],
    ['Capture_Ready','Slide_Tackle','Shoulder_Charge','Clearance_Blast','Slide_Block','Slide_Block_L','Slide_Volley','Slide_Volley_L','Iron_Wall','Header_Clear'],
    {'Tackle Strike':'Slide_Tackle','Clearance Blast':'Clearance_Blast','Shoulder Charge':'Shoulder_Charge'}),
   midfielder:position('Midfielder',['Midfielder']),
   forward:position('Forward',['Forward'])}},
  cricket:{label:'Cricket',clips:['Forward_Block'],positions:{
   batter:position('Batter',['Batter'],['Six_Smash','Cover_Drive','Sweep_Strike','Bat_Swing','Batter_Ready','Backfoot_Dodge','Bat_Deflection','Batter_Control','Batter_Return','Batter_Miss']),bowler:position('Bowler',['Bowler'],['Bowling_Rally_Ready','Bowling_Rally_Control','Bowling_Rally_Return','Bowler_Ready','Follow_Through','Misdirection','Reflex_Catch']),allRounder:position('All-rounder',['All-rounder'],['Six_Smash','Cover_Drive','Sweep_Strike','Bat_Swing']),wicketkeeper:position('Wicketkeeper',['Wicketkeeper'],['Six_Smash','Cover_Drive','Sweep_Strike','Bat_Swing'])}},
  // Tennis has no positions.
  tennis:{label:'Tennis',clips:['Capture_Ready','Capture_Control','Forehand_Drive','Topspin_Lob','Overhead_Smash','Forehand_Return','Backhand_Return','High_Volley','Reflex_Volley','Defensive_Slice','Swing_Miss'],
   moves:{'Forehand Drive':'Forehand_Drive','Topspin Lob':'Topspin_Lob','Overhead Smash':'Overhead_Smash'},positions:{}},
  basketball:{label:'Basketball',clips:['Capture_Ready','Capture_Control','Swat_Aside','Swat_Aside_L'],positions:{
   guard:position('Guard (PG/SG)',['Guard','PG','SG'],['Deep_Three','Three_Point_Shot','Quick_Release'],{'Deep Three':'Deep_Three','Three-Point Shot':'Three_Point_Shot','Quick Release':'Quick_Release'}),wing:position('Wing',['Wing','SF'],['Power_Dunk','Step_Back_Three','Bullet_Pass'],{'Power Dunk':'Power_Dunk','Step-Back Three':'Step_Back_Three','Bullet Pass':'Bullet_Pass'}),big:position('Big man',['Big Man','Big man','Big','PF','C'],['Drop_Step','Turnaround_Jumper','Outlet_Pass'],{'Drop Step':'Drop_Step','Turnaround':'Turnaround_Jumper','Outlet Pass':'Outlet_Pass'})}},
  // Everyone in baseball holds a bat, so the swings that send a ball back are shared. Pitches belong to those who pitch.
  baseball:{label:'Baseball',clips:['Capture_Ready','Capture_Control','Line_Drive','Pull_Shot','High_Heat','Bunt','Swing_Miss'],positions:{
   pitcher:position('Pitcher',['Pitcher','P'],['Fastball','Sweeper'],{'Fastball':'Fastball','Sweeper':'Sweeper'}),
   hitter:position('Hitter',['Hitter','Batter','DH'],['Home_Run'],{'Home Run':'Home_Run'}),
   outfielder:position('Outfielder',[],['Betts_High_Catch','Betts_Quick_Throw'],{},'hitter'),
   twoWay:position('Two-way player',['Two-way'],['Fastball','Sweeper','Home_Run'],{'Fastball':'Fastball','Sweeper':'Sweeper','Home Run':'Home_Run'})}},
  football:{label:'NFL',clips:[],positions:{
   quarterback:position('Quarterback',['Quarterback','QB'],
    ['Capture_Ready','Deep_Bomb','Precision_Pass','QB_Deep_Bomb_V5','QB_Precision_Pass_V5','QB_Pocket_Forward','QB_Pocket_Back','QB_Pocket_Left','QB_Pocket_Right','Quick_Pass','Quick_Release','Shovel_Pass','Bat_Down','Bat_Down_L'],
    {'Deep Bomb':'QB_Deep_Bomb_V5','Precision Pass':'QB_Precision_Pass_V5','Quick Pass':'Quick_Pass'}),runningBack:position('Running back',['Running Back','Running back','RB'],
    ['Spin_Typhoon','Breakout_Run','Halfback_Pass','Shoulder_Truck','Catch_And_Dash','Goal_Line_Smash','Goal_Line_Smash_L','Stiff_Arm','Stiff_Arm_L'],
    {'Spin Typhoon':'Spin_Typhoon','Breakout Run':'Breakout_Run','Shoulder Truck':'Shoulder_Truck'}),receiver:position('Wide receiver',['Wide Receiver','Wide receiver','WR']),
   // Bigger than the other receivers and better at blocking.
   tightEnd:position('Tight end',['Tight End','Tight end','TE'],['TE_Seam_Buster','TE_Kelce_Lateral','TE_Crack_Block','TE_Perfect_Catch','TE_High_Catch','TE_Hand_Block','TE_Block_Return','TE_Spin_Dodge','TE_Ready'],{'Seam Buster':'TE_Seam_Buster','Kelce Lateral':'TE_Kelce_Lateral','Chip and Release':'TE_Kelce_Lateral','Crack Block':'TE_Crack_Block'},'receiver'),
   offensiveLine:position('Offensive line',['Offensive Line','Offensive line','OL']),
   defensiveLine:position('Defensive line',['Defensive Line','Defensive line','DL']),linebacker:position('Linebacker',['Linebacker','LB']),defensiveBack:position('Defensive back',['Defensive Back','Defensive back','DB']),kicker:position('Kicker',['Kicker','K'])}}
 };
 const aliases={nfl:'football','american-football':'football',american_football:'football',nba:'basketball',wnba:'basketball',mlb:'baseball'};
 // What a fighter should have that nobody else does. Top athletes get all eight, everyone else the first three.
 const slots={intro:'Intro',win:'Win celebration',signature:'Signature attack',lead:'Second celebration around the signature attack',volley:'Own volley or block',attack:'Own regular attack',secondWin:'Second win celebration',loss:'Own reaction to losing'};
 const basic=['intro','win','signature'],full=Object.keys(slots);
 // own: the clip for each slot (intro, win, lead and secondWin come from sport-motion.js). clips: anything else only they have.
 const athletes={
"men-cricket-jasprit-bumrah":{"own":{"signature":"Boom_Yorker","volley":"Bowling_Rally_Return"},"clips":["Thunder_Yorker","Reverse_Swing","Short_Bouncer","Boom_Yorker","Bowling_Windup","Bowling_Rally_Ready","Bowling_Rally_Control","Bowling_Rally_Return","Bumrah_Intro","Bumrah_Win","Bumrah_Fist_Pump"],"moves":{"Thunder Yorker":"Thunder_Yorker","Reverse Swing":"Reverse_Swing","Short Bouncer":"Short_Bouncer","Boom Yorker":"Boom_Yorker"}},
"men-baseball-aaron-judge":{"own":{"signature":"All_Rise","volley":"Line_Drive"},"clips":["Home_Run_Blast","Line_Drive","Bunt_Shot","All_Rise","Home_Run","Pull_Shot","High_Heat","Bunt","Swing_Miss","Baseball_Windup","Baseball_Rally_Ready","Baseball_Rally_Control","Baseball_Rally_Return","Rally_Return","Glancing_Deflect","Judge_Intro","Judge_Win","Judge_Bat_Raise"],"moves":{"Home Run Blast":"Home_Run_Blast","Line Drive":"Line_Drive","Bunt Shot":"Bunt_Shot","All Rise":"All_Rise"}},
"men-baseball-mookie-betts":{"position":"outfielder","own":{"signature":"Mookie_Magic","volley":"Line_Drive"},"clips":["Precision_Homer","Gap_Shot","Safety_Squeeze","Mookie_Magic","Home_Run","Line_Drive","Pull_Shot","High_Heat","Bunt","Swing_Miss","Baseball_Windup","Baseball_Rally_Ready","Baseball_Rally_Control","Baseball_Rally_Return","Rally_Return","Glancing_Deflect","Betts_Intro","Betts_Win"],"moves":{"Precision Homer":"Precision_Homer","Gap Shot":"Gap_Shot","Safety Squeeze":"Safety_Squeeze","Mookie Magic":"Mookie_Magic"}},
"men-gridiron-odell-beckham-jr":{"own":{"signature":"One_Hand_Wonder","volley":"Receiver_Return"},"clips":["High_Point_Spike","Sideline_Spiral","Route_Cutter","One_Hand_Wonder","Receiver_Ready","Receiver_Control","Receiver_Return","One_Hand_Catch","High_Catch","Hand_Block","Route_Dodge","OBJ_Intro","OBJ_Win","OBJ_Flex"],"moves":{"High Point Spike":"High_Point_Spike","Receiver Return":"Receiver_Return","Route Cutter":"Route_Cutter","One-Hand Wonder":"One_Hand_Wonder"}},
  'men-golf-tiger-woods':{own:{signature:'Golf_Drive',volley:'Golf_Drive',attack:'Golf_Drive'}},
  'men-track-usain-bolt':{own:{signature:'JAYO_Bolt_Thunder_Cyclone',volley:'Track_Rally_Return'},clips:['JAYO_Sprint_Recovery','JAYO_Velocity_Strike','JAYO_Sonic_Burst','JAYO_Top_Speed_Shockwave','Sprint_Recovery','Velocity_Strike','Sonic_Burst','Top_Speed_Shockwave'],moves:{'Velocity Strike':'JAYO_Velocity_Strike','Sonic Burst':'JAYO_Sonic_Burst','Top-Speed Shockwave':'JAYO_Top_Speed_Shockwave','Thunder Cyclone':'JAYO_Bolt_Thunder_Cyclone'}},
  'women-track-shacarri-richardson':{own:{signature:'JAYO_ShaCarri_Nitro_Tornado',volley:'Track_Rally_Return'},clips:['JAYO_Flash_Dodge','JAYO_Afterimage_Evasion','JAYO_Speed_Mirage','JAYO_Lightning_Dash','JAYO_Finish_Line_Flash','Flash_Dodge','Afterimage_Evasion','Speed_Mirage','Lightning_Dash','Finish_Line_Flash'],moves:{'Speed Mirage':'JAYO_Speed_Mirage','Lightning Dash':'JAYO_Lightning_Dash','Finish-Line Flash':'JAYO_Finish_Line_Flash','Nitro Tornado':'JAYO_ShaCarri_Nitro_Tornado'}},
  'men-soccer-erling-haaland':{top:true,own:{volley:'Header_Volley'}},
  'men-soccer-cristiano-ronaldo':{top:true,own:{signature:'Sky_Bicycle',volley:'Header_Volley'},clips:['Arena_Entrance','Victory','Siu'],moves:{'Sky Bicycle':'Sky_Bicycle'}},
  'men-soccer-lionel-messi':{top:true,own:{signature:'Maestro_Strike',attack:'Dribble_Shot'},clips:['Arms_Wide','Sky_Point','Shirt_Held','Free_Kick_Walk','Boot_Tie'],moves:{'Dios Messi':'Maestro_Strike','Dribble Shot':'Dribble_Shot'}},
  'men-soccer-gianluigi-donnarumma':{own:{},clips:['Arena_Entrance','Victory','Golden_Glove','Wingspan'],moves:{'Golden Glove':'Golden_Glove','Meteor Punt':'Power_Punt'}},
  'men-soccer-virgil-van-dijk':{own:{signature:'Super_Slide'},clips:['Arena_Entrance','Victory','Tower_Header'],moves:{'Super Slide':'Super_Slide','Tower Header':'Tower_Header'}},
  'men-cricket-virat-kohli':{top:true,own:{}},
  'men-basketball-lebron-james':{top:true,own:{signature:'Royal_Tomahawk',volley:'Chasedown_Block'},clips:['Powder_Toss','Victory'],moves:{'Royal Tomahawk':'Royal_Tomahawk'}},
  'men-tennis-carlos-alcaraz':{top:true,own:{signature:'Nice_Slice'},clips:['Arena_Entrance','Victory','Racket_Spin','Golf_Swing'],moves:{'Slice, Nice':'Nice_Slice'}},
  'women-tennis-serena-williams':{top:true,own:{signature:'Queens_Ace'},clips:['Serena_Win'],moves:{"Queen's Ace":'Queens_Ace'}},
  'men-basketball-yao-ming':{top:true,own:{signature:'Great_Wall_Hook'},clips:['Yao_Win'],moves:{'Great Wall Hook':'Great_Wall_Hook'}},
  'women-tennis-coco-gauff':{own:{signature:'Backhand_Blast'},clips:['Arena_Entrance','Victory','Racket_Spin'],moves:{'Backhand Blast':'Backhand_Blast'}},
  'men-gridiron-saquon-barkley':{own:{signature:'Reverse_Hurdle'},clips:['Arena_Entrance','Victory','Hurdle_Dodge','Hurdle_Dodge_R'],moves:{'Reverse Hurdle':'Reverse_Hurdle'}},
  'men-gridiron-travis-kelce':{own:{signature:'TE_87_Special',volley:'TE_Block_Return',attack:'TE_Seam_Buster'},clips:['TE_Chip_Release'],moves:{'87 Special':'TE_87_Special'}},
  'men-gridiron-tom-brady':{own:{signature:'Perfect_Spiral',attack:'Quarterback_Sneak'},clips:['Arena_Entrance','Victory','Fist_Pump','Triple_Headbutt'],moves:{'Piss Missile':'Perfect_Spiral','QB Sneak':'Quarterback_Sneak'}},
  'men-tennis-rafael-nadal':{top:true,own:{signature:'Lasso_Whip'},clips:['Arena_Entrance','Victory'],moves:{'Lasso Whip':'Lasso_Whip'}},
  'men-basketball-stephen-curry':{top:true,own:{signature:'Splash_Barrage',volley:'Touch_Pass'},clips:['Insane_Handles','Two_Ball_Dribble','Victory','Shimmy','Look_Away','Golf_Swing'],moves:{'Chef Special':'Splash_Barrage','Insane Handles':'Insane_Handles'}},
  'women-basketball-aja-wilson':{top:true,own:{signature:'Ace_High',volley:'Rim_Swat'},clips:['Sleeve_Pull','Tambourine','Victory'],moves:{'Ace High':'Ace_High'}},
  'men-basketball-shaquille-oneal':{top:true,own:{signature:'Earthshaker_Dunk',volley:'Paint_Wall',attack:'Black_Tornado'},clips:['Shaq_Pass','Giant_Stomp','Crowd_Wave','Victory','Hand_Stare','Big_Man_Dance'],moves:{'Earthshaker Dunk':'Earthshaker_Dunk','Drop Step':'Drop_Step','Shaq Pass':'Shaq_Pass'}},
  'men-baseball-shohei-ohtani':{top:true,own:{signature:'Two_Way_Blast'},clips:['Arena_Entrance','Victory','Called_Shot','Bat_Toss','Tea_Whisk'],moves:{'Two-Way Blast':'Two_Way_Blast'}}
 };
 const motion=()=>typeof window!=='undefined'&&window.JAYOSportMotion||(typeof module==='object'&&typeof require==='function'?require('./sport-motion.js'):null);
 const sportOf=a=>sports[aliases[a?.sport]||a?.sport]||null;
 const positionOf=a=>sportOf(a)?.positions?.[athletes[a?.id]?.position]||Object.values(sportOf(a)?.positions||{}).find(p=>p.roles.includes(a.role))||null;
 // Broadest first: a tight end is a wide receiver, then a tight end.
 function positionsOf(a){const all=sportOf(a)?.positions||{},chain=[];for(let p=positionOf(a);p;p=all[p.of])chain.unshift(p);return chain;}
 const names=list=>[...new Set(list.filter(Boolean))];
 function own(a){const m=motion(),more=(m?.allCelebrations(a)||[]).slice(1);return {...athletes[a?.id]?.own,intro:m?.playerIntro(a)?.name,win:m?.win(a)?.name,lead:more.find(c=>!m.celebrationsFor(a,'win').includes(c))?.name,secondWin:more.find(c=>m.celebrationsFor(a,'win').includes(c))?.name};}
 // The fighter's groups, from shared to personal: everyone, sport, position (none in tennis, two for a tight end), athlete.
 function layers(a){
  const sport=sportOf(a),mine=athletes[a?.id],m=motion(),out=[{level:'everyone',label:'Everyone',clips:everyone}];
  if(sport)out.push({level:'sport',label:sport.label,moves:sport.moves,clips:names([...sport.clips,...(m?.library(a.sport)||[]).filter(c=>a.role!=='Bowler'||c.category==='Rally').map(c=>c.name),m?.sportIntro(a)?.name])});
  for(const pos of positionsOf(a))out.push({level:'position',label:pos.label,moves:pos.moves,clips:pos.clips});
  out.push({level:'athlete',label:a?.name||'Athlete',moves:mine?.moves,clips:names([...Object.values(own(a)),...(m?.allCelebrations(a)||[]).flatMap(c=>[c.name,m.shortOf(c).name]),...(mine?.clips||[])])});
  return out;
 }
 const groupOf=(a,clip)=>layers(a).reverse().find(l=>l.clips.includes(clip))||null;
 // Sort the clips a fighter's model really has. `other` is what came along from another sport and is never played.
 function sorted(a,available){
  const all=layers(a),groups=all.map(l=>({level:l.level,label:l.label,clips:[]})),other=[];
  for(const c of available){const i=all.findLastIndex(l=>l.clips.includes(c));(i<0?other:groups[i].clips).push(c);}
  return {groups,other};
 }
 const moveClip=(a,move)=>layers(a).reverse().find(l=>l.moves?.[move])?.moves[move]||null;
 const isTop=a=>!!athletes[a?.id]?.top;
 const missing=a=>{const has=own(a);return (isTop(a)?full:basic).filter(s=>!has[s]);};
 return {everyone,sports,athletes,slots,sportOf,positionOf,positionsOf,own,layers,groupOf,sorted,moveClip,isTop,missing};
})();
if(typeof window!=='undefined')window.JAYOAnimationGroups=JAYOAnimationGroups;
if(typeof module==='object'&&module.exports)module.exports=JAYOAnimationGroups;

