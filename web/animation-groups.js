'use strict';
// Every animation in the game, grouped: everyone, then sport, then position, then athlete.
// A fighter gets all four. When the same name is in two groups, the more specific one is that fighter's own version.
// Intros, wins and windups are listed in sport-motion.js and join their group from there, so never enter them twice.
// moves: which clip plays for a move name. The most specific group wins.
const JAYOAnimationGroups=(()=>{
 const everyone=['Idle','Forward_Run','Backpedal','Pivot_Plant','Brake_Stop',
  'Sidestep_Dodge','Duck_Dodge','Jump_Dodge','Backward_Dodge',
  'Head_Clutch','Arm_Grab','Limp','Body_Recoil','Knockdown','Light_Fatigue','Recover_Energy',
  'Capture_Ready','Capture_Control','Rally_Return','Glancing_Deflect','Failed_Rally',
  'Deflect_Head','Deflect_Arm','Deflect_Leg','Deflect_Body','Failed_Rally_Head','Failed_Rally_Arm','Failed_Rally_Leg','Failed_Rally_Body',
  'Ultimate_Attack','Arena_Entrance','Switch_Out','Switch_In','Victory','Defeat'];
 // roles: the values of `role` in data.js that belong to the position.
 // of: the position this one is a type of. It gets all of that position's animations, then its own.
 const position=(label,roles,clips=[],moves={},of=null)=>({label,roles,clips,moves,of});
 const sports={
  soccer:{label:'Soccer',clips:['Cannon_Shot','Curve_Shot','Rocket_Header','Power_Kick','Body_Shield'],positions:{
   goalkeeper:position('Goalkeeper',['Goalkeeper'],
    ['Capture_Ready','Capture_Control','Power_Punt','Drop_Kick','Quick_Throw','Derby_Stretch','Derby_Stretch_L','Wembley_Save','Wembley_Save_R'],
    {'Power Punt':'Power_Punt','Drop Kick':'Drop_Kick','Quick Throw':'Quick_Throw'}),
   defender:position('Defender',['Defender'],
    ['Capture_Ready','Slide_Tackle','Shoulder_Charge','Clearance_Blast','Slide_Block','Slide_Block_L','Slide_Volley','Slide_Volley_L','Iron_Wall','Header_Clear'],
    {'Tackle Strike':'Slide_Tackle','Clearance Blast':'Clearance_Blast','Shoulder Charge':'Shoulder_Charge'}),
   midfielder:position('Midfielder',['Midfielder']),
   forward:position('Forward',['Forward'])}},
  cricket:{label:'Cricket',clips:['Six_Smash','Cover_Drive','Sweep_Strike','Bat_Swing','Forward_Block'],positions:{
   batter:position('Batter',['Batter']),bowler:position('Bowler',['Bowler']),allRounder:position('All-rounder',['All-rounder']),wicketkeeper:position('Wicketkeeper',['Wicketkeeper'])}},
  // Tennis has no positions.
  tennis:{label:'Tennis',clips:['Capture_Ready','Capture_Control','Forehand_Drive','Topspin_Lob','Overhead_Smash','Forehand_Return','Backhand_Return','High_Volley','Reflex_Volley','Defensive_Slice','Swing_Miss'],
   moves:{'Forehand Drive':'Forehand_Drive','Topspin Lob':'Topspin_Lob','Overhead Smash':'Overhead_Smash'},positions:{}},
  basketball:{label:'Basketball',clips:['Capture_Ready','Capture_Control','Swat_Aside','Swat_Aside_L'],positions:{
   guard:position('Guard (PG/SG)',['Guard','PG','SG']),wing:position('Wing',['Wing','SF'],['Power_Dunk','Step_Back_Three','Bullet_Pass'],{'Power Dunk':'Power_Dunk','Step-Back Three':'Step_Back_Three','Bullet Pass':'Bullet_Pass'}),big:position('Big man',['Big Man','Big man','Big','PF','C'],['Drop_Step','Turnaround_Jumper','Outlet_Pass'],{'Drop Step':'Drop_Step','Turnaround':'Turnaround_Jumper','Outlet Pass':'Outlet_Pass'})}},
  football:{label:'NFL',clips:[],positions:{
   quarterback:position('Quarterback',['Quarterback','QB']),runningBack:position('Running back',['Running Back','Running back','RB'],
    ['Spin_Typhoon','Halfback_Pass','Shoulder_Truck','Goal_Line_Smash','Goal_Line_Smash_L','Stiff_Arm','Stiff_Arm_L'],
    {'Spin Typhoon':'Spin_Typhoon','Halfback Pass':'Halfback_Pass','Shoulder Truck':'Shoulder_Truck'}),receiver:position('Wide receiver',['Wide Receiver','Wide receiver','WR']),
   // Bigger than the other receivers and better at blocking.
   tightEnd:position('Tight end',['Tight End','Tight end','TE'],[],{},'receiver'),
   offensiveLine:position('Offensive line',['Offensive Line','Offensive line','OL']),
   defensiveLine:position('Defensive line',['Defensive Line','Defensive line','DL']),linebacker:position('Linebacker',['Linebacker','LB']),defensiveBack:position('Defensive back',['Defensive Back','Defensive back','DB']),kicker:position('Kicker',['Kicker','K'])}}
 };
 const aliases={nfl:'football','american-football':'football',american_football:'football',nba:'basketball',wnba:'basketball'};
 // What a fighter should have that nobody else does. Top athletes get all eight, everyone else the first three.
 const slots={intro:'Intro',win:'Win celebration',signature:'Signature attack',lead:'Lead-in to the signature attack',volley:'Own volley or block',attack:'Own regular attack',secondWin:'Second win celebration',loss:'Own reaction to losing'};
 const basic=['intro','win','signature'],full=Object.keys(slots);
 // own: the clip for each slot (intro, win and lead come from sport-motion.js). clips: anything else only they have.
 const athletes={
  'men-soccer-erling-haaland':{top:true,own:{volley:'Header_Volley'}},
  'men-soccer-cristiano-ronaldo':{top:true,own:{signature:'Sky_Bicycle',volley:'Header_Volley'},clips:['Arena_Entrance','Victory','Siu'],moves:{'Sky Bicycle':'Sky_Bicycle'}},
  'men-soccer-gianluigi-donnarumma':{own:{},clips:['Arena_Entrance','Victory','Golden_Glove','Wingspan'],moves:{'Golden Glove':'Golden_Glove','Meteor Punt':'Power_Punt'}},
  'men-soccer-virgil-van-dijk':{own:{signature:'Super_Slide'},clips:['Arena_Entrance','Victory','Tower_Header'],moves:{'Super Slide':'Super_Slide','Tower Header':'Tower_Header'}},
  'men-cricket-virat-kohli':{top:true,own:{}},
  'men-basketball-lebron-james':{top:true,own:{signature:'Royal_Tomahawk',volley:'Chasedown_Block'},clips:['Powder_Toss','Victory'],moves:{'Royal Tomahawk':'Royal_Tomahawk'}},
  'men-tennis-carlos-alcaraz':{top:true,own:{signature:'Nice_Slice'},clips:['Arena_Entrance','Victory','Racket_Spin'],moves:{'Slice, Nice':'Nice_Slice'}},
  'women-tennis-coco-gauff':{own:{signature:'Backhand_Blast'},clips:['Arena_Entrance','Victory','Racket_Spin'],moves:{'Backhand Blast':'Backhand_Blast'}},
  'men-gridiron-saquon-barkley':{own:{signature:'Reverse_Hurdle'},clips:['Arena_Entrance','Victory','Hurdle_Dodge','Hurdle_Dodge_R'],moves:{'Reverse Hurdle':'Reverse_Hurdle'}},
  'men-tennis-rafael-nadal':{top:true,own:{signature:'Lasso_Whip'},clips:['Arena_Entrance','Victory'],moves:{'Lasso Whip':'Lasso_Whip'}},
  'women-basketball-aja-wilson':{top:true,own:{signature:'Ace_High',volley:'Rim_Swat'},clips:['Sleeve_Pull','Tambourine','Victory'],moves:{'Ace High':'Ace_High'}}
 };
 const motion=()=>typeof window!=='undefined'&&window.JAYOSportMotion||(typeof module==='object'&&typeof require==='function'?require('./sport-motion.js'):null);
 const sportOf=a=>sports[aliases[a?.sport]||a?.sport]||null;
 const positionOf=a=>Object.values(sportOf(a)?.positions||{}).find(p=>p.roles.includes(a.role))||null;
 // Broadest first: a tight end is a wide receiver, then a tight end.
 function positionsOf(a){const all=sportOf(a)?.positions||{},chain=[];for(let p=positionOf(a);p;p=all[p.of])chain.unshift(p);return chain;}
 const names=list=>[...new Set(list.filter(Boolean))];
 function own(a){const m=motion();return {...athletes[a?.id]?.own,intro:m?.playerIntro(a)?.name,win:m?.win(a)?.name,lead:m?.signatureIntro(a)?.name};}
 // The fighter's groups, from shared to personal: everyone, sport, position (none in tennis, two for a tight end), athlete.
 function layers(a){
  const sport=sportOf(a),mine=athletes[a?.id],m=motion(),out=[{level:'everyone',label:'Everyone',clips:everyone}];
  if(sport)out.push({level:'sport',label:sport.label,moves:sport.moves,clips:names([...sport.clips,...(m?.library(a.sport)||[]).map(c=>c.name),m?.sportIntro(a)?.name])});
  for(const pos of positionsOf(a))out.push({level:'position',label:pos.label,moves:pos.moves,clips:pos.clips});
  out.push({level:'athlete',label:a?.name||'Athlete',moves:mine?.moves,clips:names([...Object.values(own(a)),...(mine?.clips||[])])});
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
