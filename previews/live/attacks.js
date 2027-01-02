'use strict';
// Made by build.mjs from the game's app.js.
window.JAYOAttacks=(()=>{
const KEEPER='men-soccer-gianluigi-donnarumma',DEFENDER='men-soccer-virgil-van-dijk',RONALDO='men-soccer-cristiano-ronaldo',MESSI='men-soccer-lionel-messi',LEBRON='men-basketball-lebron-james',BACK='men-gridiron-saquon-barkley',SHAQ='men-basketball-shaquille-oneal',ultimateNames={[KEEPER]:'Meteor Punt',[DEFENDER]:'Super Slide'},ownAttacks={'men-gridiron-tom-brady':{'Quick Pass':'QB Sneak'}}, // an attack of his own in that move's place, with the same numbers
 keeperNames=a=>m=>m.ultimate&&ultimateNames[a.id]?{...m,name:ultimateNames[a.id]}:ownAttacks[a.id]?.[m.name]?{...m,name:ownAttacks[a.id][m.name]}:m;
const pilotMoves={'Cannon Shot':'Cannon_Shot','Curve Shot':'Curve_Shot','Rocket Header':'Rocket_Header','Six Smash':'Six_Smash','Cover Drive':'Cover_Drive','Sweep Strike':'Sweep_Strike','Thunder Volley':'Cannon_Shot','King’s Six':'Six_Smash','Power Finish':'Cannon_Shot','Power Drive':'Six_Smash'};
const isBowler=a=>a?.sport==='cricket'&&a?.role==='Bowler',isReceiver=a=>a?.sport==='nfl'&&a?.role==='Wide Receiver',isFour=a=>["men-cricket-jasprit-bumrah", "men-baseball-aaron-judge", "men-baseball-mookie-betts", "men-gridiron-odell-beckham-jr"].includes(a?.id);
const guardClip=a=>isBowler(a)?'Glancing_Deflect':isReceiver(a)?'Hand_Block':TurnEngine.isTightEnd(a)?'TE_Hand_Block':a.sport==='cricket'?'Forward_Block':'Body_Shield';
const baseMoveClip=(m,a)=>m.type==='Defense'?guardClip(a):window.JAYOAnimationGroups?.moveClip(a,m.name)||(m.ultimate?'Ultimate_Attack':m.name==='Counter Return'?'Rally_Return':pilotMoves[m.name]||(a.sport==='cricket'?'Cover_Drive':'Cannon_Shot'));
const keeperClips={'Power Punt':'Power_Punt','Drop Kick':'Drop_Kick','Quick Throw':'Quick_Throw','Golden Glove':'Golden_Glove','Meteor Punt':'Power_Punt'};
const defenderClips={'Tackle Strike':'Slide_Tackle','Clearance Blast':'Clearance_Blast','Shoulder Charge':'Shoulder_Charge','Super Slide':'Super_Slide','Tower Header':'Tower_Header'};
const isTennis=a=>a.sport==='tennis';
const isGridiron=a=>a.sport==='nfl';
const isBaseball=a=>a.sport==='baseball';
const moveClip=(m,a)=>{if(isFour(a)){if(m.type==='Defense')return guardClip(a);if(m.name==='Counter Return')return isBowler(a)?'Bowling_Rally_Return':isReceiver(a)?'Receiver_Return':'Line_Drive';return baseMoveClip(m,a);}if(TurnEngine.isTightEnd(a)&&m.name==='Counter Return')return 'TE_Block_Return';if(a.sport==="golf"&&m.type==="Attack")return baseMoveClip(m,a);const own=(a.id===KEEPER?keeperClips:a.id===DEFENDER?defenderClips:{})[m.name];if(own)return own;const base=baseMoveClip(m,a);if(a.sport==='cricket'&&a.role==='Batter'&&!m.ultimate)return base;return m.type==='Defense'?base:window.JAYOSportMotion?.attack(a.sport,m,base)||base;};
const combatProfiles={
 "Queen's Ace":{intro:900,windup:620,release:920,flight:880,color:'#b873ff',power:1.7,anchor:'racket'},
 'Great Wall Hook':{intro:850,windup:600,release:900,flight:1650,color:'#f7c06b',power:1.7,anchor:'glove'},
 'Seam Buster':{intro:540,windup:450,release:625,flight:640,color:'#ffbc55',power:1.15,anchor:'glove'},
 'Kelce Lateral':{intro:490,windup:405,release:625,flight:520,color:'#f7dc93',power:.9,anchor:'glove'},
 'Crack Block':{intro:510,windup:420,release:625,flight:560,color:'#ff775c',power:1.1,anchor:'mitts'},
 '87 Special':{intro:950,windup:780,release:1110,flight:720,color:'#ffba44',power:2,anchor:'glove'},
 'Power Punt':{intro:640,windup:440,release:655,flight:760,color:'#b8fa35',power:1.2,anchor:'foot'},
 'Drop Kick':{intro:520,windup:440,release:655,flight:560,color:'#7dffc4',power:1.0,anchor:'foot'},
 'Quick Throw':{intro:490,windup:405,release:645,flight:480,color:'#f4fbff',power:.8,anchor:'glove'},
 'Golden Glove':{intro:950,windup:780,release:1110,flight:520,color:'#ffd36b',power:2.0,anchor:'glove'},
 'Meteor Punt':{intro:950,windup:780,release:1110,flight:900,color:'#ff9a2e',power:2.4,anchor:'foot'},
 'Power Dunk':{intro:640,windup:440,release:655,flight:470,color:'#ffb35c',power:1.2,anchor:'glove'},
 'Step-Back Three':{intro:490,windup:510,release:745,flight:880,color:'#7db8ff',power:.85,anchor:'glove'},
 'Bullet Pass':{intro:490,windup:430,release:650,flight:440,color:'#ff6b7f',power:.8,anchor:'mitts'},
 'Royal Tomahawk':{intro:950,windup:780,release:1110,flight:520,color:'#ffd36b',power:2.0,anchor:'glove'},
 'Tackle Strike':{intro:520,windup:430,release:650,flight:470,color:'#ff8a5c',power:1.0,anchor:'foot'},
 'Shoulder Charge':{intro:520,windup:430,release:650,flight:480,color:'#ff5a4a',power:1.1,anchor:'arm'},
 'Clearance Blast':{intro:640,windup:440,release:655,flight:700,color:'#ffd07a',power:1.2,anchor:'foot'},
 'Super Slide':{intro:950,windup:780,release:1110,flight:520,color:'#ff3b52',power:2.0,anchor:'foot'},
 'Tower Header':{intro:950,windup:780,release:1110,flight:520,color:'#ff4338',power:2.0,anchor:'head'},
 'Forehand Drive':{intro:490,windup:405,release:645,flight:480,color:'#d6ff3d',power:.9,anchor:'racket'},
 'Topspin Lob':{intro:520,windup:455,release:710,flight:920,color:'#8dffb0',power:.9,anchor:'racket'},
 'Overhead Smash':{intro:640,windup:440,release:655,flight:460,color:'#fff27a',power:1.2,anchor:'racket'},
 'Lasso Whip':{intro:950,windup:780,release:1110,flight:760,color:'#ff9a3c',power:2.0,anchor:'racket'},
 'Drop Step':{intro:640,windup:440,release:655,flight:480,color:'#ffb35c',power:1.2,anchor:'glove'},
 'Turnaround':{intro:490,windup:510,release:745,flight:860,color:'#ffd9ec',power:.85,anchor:'glove'},
 'Shaq Pass':{intro:490,windup:510,release:745,flight:860,color:'#ffd9ec',power:.85,anchor:'glove'},
 'Outlet Pass':{intro:490,windup:430,release:650,flight:440,color:'#ff6b7f',power:.8,anchor:'mitts'},
 'Deep Three':{intro:640,windup:440,release:655,flight:900,color:'#ffc93c',power:1.2,anchor:'glove'},
 'Three-Point Shot':{intro:490,windup:510,release:745,flight:880,color:'#6fb6ff',power:.85,anchor:'glove'},
 'Quick Release':{intro:490,windup:405,release:645,flight:460,color:'#f4fbff',power:.8,anchor:'glove'},
 'Insane Handles':{intro:490,windup:405,release:645,flight:460,color:'#f4fbff',power:.8,anchor:'glove'},
 'Chef Special':{intro:950,windup:780,release:1110,flight:900,color:'#4fc3ff',power:2.0,anchor:'glove'},
 'Earthshaker Dunk':{intro:950,windup:780,release:1110,flight:900,color:'#ffb02e',power:2.4,anchor:'mitts'},
 'Ace High':{intro:950,windup:780,release:1110,flight:820,color:'#ff6fb5',power:2.0,anchor:'glove'},
 'Slice, Nice':{intro:950,windup:780,release:1110,flight:900,color:'#c9ff2e',power:2.0,anchor:'racket'},
 'Sky Bicycle':{intro:950,windup:780,release:1110,flight:520,color:'#ffc93c',power:2.0,anchor:'foot'},
 'Dios Messi':{intro:950,windup:780,release:1110,flight:820,color:'#7cc8ff',power:2.0,anchor:'foot'},
 'Dribble Shot':{intro:520,windup:455,release:710,flight:470,color:'#a9dcff',power:1.0,anchor:'foot'},
 'Backhand Blast':{intro:950,windup:780,release:1110,flight:440,color:'#ff9a3d',power:2.1,anchor:'racket'},
 'Home Run':{intro:640,windup:440,release:655,flight:760,color:'#ffd36b',power:1.25,anchor:'racket'},
 'Sweeper':{intro:490,windup:510,release:745,flight:620,color:'#8fd0ff',power:.85,anchor:'glove'},
 'Fastball':{intro:490,windup:430,release:650,flight:420,color:'#ff6b5c',power:.8,anchor:'glove'},
 'Two-Way Blast':{intro:950,windup:780,release:1110,flight:640,color:'#5fa8ff',power:2.1,anchor:'racket'},
 'Spin Typhoon':{intro:640,windup:440,release:655,flight:500,color:'#9dffd0',power:1.25,anchor:'glove'},
 'Halfback Pass':{intro:520,windup:455,release:710,flight:900,color:'#d9ffe9',power:.9,anchor:'glove'},
 'Breakout Run':{intro:520,windup:455,release:710,flight:900,color:'#d9ffe9',power:.9,anchor:'glove'},
 'Shoulder Truck':{intro:520,windup:430,release:650,flight:480,color:'#5dffa0',power:1.0,anchor:'glove'},
 'Deep Bomb':{intro:640,windup:440,release:655,flight:920,color:'#8fc4ff',power:1.2,anchor:'glove'},
 'Precision Pass':{intro:520,windup:455,release:710,flight:700,color:'#dbe8ff',power:.9,anchor:'glove'},
 'Quick Pass':{intro:490,windup:405,release:645,flight:440,color:'#ff6b7f',power:.8,anchor:'glove'},
 'QB Sneak':{intro:490,windup:430,release:650,flight:440,color:'#ff6b7f',power:.8,anchor:'glove'},
 'Piss Missile':{intro:950,windup:780,release:1110,flight:520,color:'#8fc4ff',power:2.0,anchor:'glove'},
 'Reverse Hurdle':{intro:950,windup:780,release:1110,flight:520,color:'#5dffa0',power:2.0,anchor:'glove'},
 'Cannon Shot':{intro:640,windup:440,release:655,flight:460,color:'#93f8ff',power:1.2,anchor:'foot'},
 'Curve Shot':{intro:490,windup:510,release:745,flight:860,color:'#73b9ff',power:.8,anchor:'foot'},
 'Rocket Header':{intro:520,windup:455,release:710,flight:920,color:'#d0aaff',power:1.0,anchor:'head'},
 'Six Smash':{intro:690,windup:585,release:825,flight:950,color:'#ffb447',power:1.25,anchor:'bat',projectiles:6},
 'Cover Drive':{intro:500,windup:405,release:645,flight:580,color:'#ffdf8c',power:.85,anchor:'bat'},
 'Sweep Strike':{intro:490,windup:465,release:700,flight:520,color:'#ff9065',power:.95,anchor:'bat'},
 'Thunder Volley':{intro:1150,windup:1030,release:1400,flight:650,color:'#65deff',power:2.0,anchor:'foot'},
 'King’s Six':{intro:1150,windup:1120,release:1470,flight:1230,color:'#ffd36b',power:2.0,anchor:'bat',projectiles:6}
};
function combatProfile(move,a){if(isFour(a)){const power=move.ultimate?2:move.tag==='power'?1.5:1.0;return {intro:move.ultimate?850:450,windup:450,release:625,flight:move.ultimate?900:650,color:isBowler(a)?'#ffb447':isReceiver(a)?'#6fbaff':'#ffd36b',power,anchor:isBowler(a)||isReceiver(a)?'glove':'racket'};}if(TurnEngine.isTightEnd(a)&&move.name==='Counter Return')return {...combatProfiles['Crack Block'],anchor:'mitts'};if(a.sport==='golf'){const power=move.ultimate?2:move.name==='Power Drive'?1.65:move.name==='Iron Strike'?1.15:.8;return {intro:move.ultimate?900:480,windup:480,release:625,flight:move.ultimate?875:move.name==='Power Drive'?800:move.name==='Iron Strike'?650:450,color:'#d8ff55',power,anchor:'golf'};}if(a.sport==='track'){
 const ultimate=!!move.ultimate,rich=a.id==='women-track-shacarri-richardson',close=['Velocity Strike','Speed Mirage'].includes(move.name);
 return {intro:ultimate?900:500,windup:450,release:625,flight:ultimate?870:close?480:730,color:rich?'#ed79ff':'#ffe05c',power:ultimate?2:close?.9:1.25,anchor:'body'};
 }return combatProfiles[move.name]||(move.ultimate?(a.sport==='cricket'?{...combatProfiles['King’s Six'],intro:950,windup:880,release:1200,flight:860}:{...combatProfiles['Thunder Volley'],intro:950,windup:780,release:1110,flight:520,color:'#c3a4ff'}):null)||{windup:420,release:650,flight:650,color:a.sport==='cricket'?'#ffb447':isTennis(a)?'#d6ff3d':'#92f6ff',power:1,anchor:a.sport==='cricket'?'bat':isTennis(a)||isBaseball(a)?'racket':'foot'};}

return {names:keeperNames,clip:moveClip,profile:combatProfile};
})();
