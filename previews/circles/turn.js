'use strict';
// Tracking rally candidate: continuous 360° movement; geometric contact; timed glancing volleys.
const TurnEngine=(()=>{
 const BoostRuntime=typeof JAYOBoosts!=='undefined'?JAYOBoosts:{tax:(_f,m)=>m,bonus:(_f,_m,r)=>r,defense:(_s,d)=>d};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Project the previous passive aptitude stats into a third, tunable attribute.
 // This is a provisional stat prior, not a passive probability roll.
 const volleyPrior=a=>clamp(.2*a.agility+.8*a.block,0,100);
 const sportPrototypes=Object.freeze({golf:Object.freeze({agility:55,block:60,volley:64,attack:82}),tennis:Object.freeze({agility:82,block:80,volley:80.4,attack:80}),basketball:Object.freeze({agility:80,block:80,volley:80,attack:80}),baseball:Object.freeze({agility:80,block:80,volley:80,attack:80}),nfl:Object.freeze({agility:80,block:80,volley:80,attack:80}),soccer:Object.freeze({agility:82,block:72,volley:74,attack:80}),cricket:Object.freeze({agility:76,block:85,volley:83.2,attack:80})});
 const positionOffsets=Object.freeze({
  Baseliner:{agility:0,block:0,attack:3},
  Forward:{agility:6,block:-7,attack:3},Midfielder:{agility:1,block:3,attack:1},Defender:{agility:-10,block:14,attack:-3},Goalkeeper:{agility:-8,block:23,attack:-2},
  Guard:{agility:8,block:-8,attack:3},Wing:{agility:0,block:0,attack:3},Big:{agility:-10,block:8,attack:3},
  'Two-way':{agility:0,block:2,attack:3},Pitcher:{agility:-6,block:6,attack:3},Hitter:{agility:0,block:-2,attack:3},
  'Offensive Line':{agility:-9,block:16,attack:3},'Wide Receiver':{agility:8,block:-15,attack:3},'Tight End':{agility:-5,block:9,attack:3},Quarterback:{agility:-1,block:-10,attack:3},'Running Back':{agility:4,block:2,attack:3},'Defensive Line':{agility:-6,block:12,attack:3},Linebacker:{agility:1,block:7,attack:3},'Defensive Back':{agility:7,block:-4,attack:3},Kicker:{agility:-2,block:-14,attack:3},
  Batter:{agility:-1,block:7,attack:3},Bowler:{agility:-1,block:-1,attack:1},'All-rounder':{agility:1,block:-2,attack:2},Wicketkeeper:{agility:2,block:9,attack:-2}
 });
 function athleteArchetype(a){
  const sportBase=sportPrototypes[a.sport]||{agility:78,block:78,volley:78,attack:80},offset=positionOffsets[a.role]||{agility:0,block:0,attack:0};
  const positionBase={agility:clamp(sportBase.agility+offset.agility,0,100),block:clamp(sportBase.block+offset.block,0,100)};
  positionBase.volley=volleyPrior(positionBase);positionBase.attack=clamp(sportBase.attack+(offset.attack??0)+4*(clamp(Number.isFinite(+a.rating)?+a.rating:8,6,10)-8),0,100);
  const individualDelta=Object.fromEntries(['agility','block'].map(k=>[k,Number.isFinite(a[k])?a[k]-positionBase[k]:Number.isFinite(a[k+'Delta'])?a[k+'Delta']:0]));
  const effective={agility:clamp(positionBase.agility+individualDelta.agility,0,100),block:clamp(positionBase.block+individualDelta.block,0,100)};
  effective.volley=clamp(Number.isFinite(a.volley)?a.volley:volleyPrior(effective)+(Number.isFinite(a.volleyDelta)?a.volleyDelta:0),0,100);
  individualDelta.volley=effective.volley-positionBase.volley;
  // Attack aptitude has a neutral sport baseline and position/edition prior.
  // Explicit attack ratings override the default archetype; attackDelta is additive.
  // Do not count athleteAccuracy twice: it already affects shot tracking accuracy.
  effective.attack=clamp(Number.isFinite(a.attack)?a.attack:positionBase.attack+(Number.isFinite(a.attackDelta)?a.attackDelta:0),0,100);
  individualDelta.attack=effective.attack-positionBase.attack;
  return {sportBase,positionBase,individualDelta,effective};
 }
 function profileAthlete(a){return {...a,...athleteArchetype(a).effective};}
 // Match-local injury effects. Damage accumulates by actual hit location, and
 // never mutates the permanent roster/collectible or other athletes in a snapshot.
 const injuryTuning={legPerHP:.30,armPerHP:.30,maxLeg:12,maxArm:12,headPerHP:.50,maxHead:20};
 const injuryRegions=['body','arm','head','leg'];
 function impactRegion(shot,contact){
  if(!shot||!contact||!(contact.damage>0)||contact.returned||contact.caught||contact.zone==='miss')return null;
  const {aimX,aimY,x,y,profile}=shot;
  if(![aimX,aimY,x,y].every(Number.isFinite)||!profile)return 'body';
  const dx=aimX-x,dy=aimY-y,core=Math.max(profile.directRadius??.12,(profile.outerRadius??.41)*.24);
  if(Math.hypot(dx,dy)<=core)return 'body';
  return Math.abs(dy)*.75>=Math.abs(dx)*.72?(dy<0?'head':'leg'):'arm';
 }
 function injuryPenalties(f){
  const d=f.injuryDamage||{};
  return {agility:Math.min(injuryTuning.maxLeg,(d.leg||0)*injuryTuning.legPerHP),volley:Math.min(injuryTuning.maxArm,(d.arm||0)*injuryTuning.armPerHP),accuracy:Math.min(injuryTuning.maxHead,(d.head||0)*injuryTuning.headPerHP)};
 }
 // Head damage is a relative accuracy loss, not raw accuracy-stat points.
 const injuryAccuracy=(f,accuracy)=>accuracy*(1-injuryPenalties(f).accuracy/100);
 function applyInjury(f,region,damage){
  if(!injuryRegions.includes(region)||!(damage>0))return;
  f.injury=region; // latest impact governs the pose; previous stat penalties persist
  f.injuryDamage={...f.injuryDamage,[region]:(f.injuryDamage?.[region]||0)+damage};
  if(region!=='leg'&&region!=='arm')return;
  const base=f.injuryBase??{agility:f.athlete.agility,volley:f.athlete.volley??volleyPrior(f.athlete)};
  f.injuryBase=base;
  const p=injuryPenalties(f);
  if(p.agility>0||p.volley>0)f.athlete={...f.athlete,agility:clamp(base.agility-p.agility,0,100),volley:clamp(base.volley-p.volley,0,100)};
 }
 const roles=['Forward','Midfielder','Defender','Goalkeeper','Batter','Bowler','All-rounder','Wicketkeeper'];
 const defModes=[[1,0,2],[1,0,2],[1,2,0],[1,0,2],[1,0,2],[2,0,1],[1,0,2],[1,0,2]];
 const evadeMoves=new Set(['Step Over','Pivot','Recovery Run','Backfoot Dodge','Misdirection','Quick Retreat']);
 // A successful block preserves partial damage; a successful dodge avoids it entirely.
 const tuning={recoverEnergy:5,soccerDodge:8,cricketDodge:3,cricketBlock:21,cricketBlockDuel:-4,cricketBlockElimination:1,cricketBlockRotation:-1,soccerBlock:5,cricketBlockMit:47,soccerBlockMit:28,activeDodgeBase:57,activeCricketBlockBonus:8,finisherAcc:8,chaseBlockChance:5,chaseBlockMit:5,ultimateDamage:46,ultimateAcc:84,attackMomentum:15,dodgeMomentum:23,blockMomentum:19,activeDefenseEnergy:1,activeSuccessEnergy:1,activeMomentumDrain:10,defenseRecoveryAttacks:2,lowFootballDodgeComp:1.5,highFootballDodgeComp:1.2,initiativeSlope:.65,initiativeMin:35,initiativeMax:65,switchCooldown:2,eliminationMobilitySlope:.25};
 const ratingAnchors=[[6,.85,-5,-5],[7,.92,-3,-3],[8,1,0,0],[9,1.12,4,4],[9.5,1.20,6,6],[10,1.30,8,8]];
 function ratingProfile(r){r=clamp(Number.isFinite(+r)?+r:8,6,10);const hi=ratingAnchors.findIndex(a=>a[0]>=r),b=ratingAnchors[hi],a=ratingAnchors[Math.max(0,hi-1)],t=a[0]===b[0]?0:(r-a[0])/(b[0]-a[0]);const lerp=i=>a[i]+t*(b[i]-a[i]);return {damage:lerp(1),accuracy:lerp(2),defense:lerp(3)};}
 const footballDodgeComp=a=>a.sport==='soccer'?(tuning.lowFootballDodgeComp*clamp((8-a.rating)/2,0,1)+tuning.highFootballDodgeComp*clamp((a.rating-8)/2,0,1)):0;
 const signatures={
  "men-soccer-erling-haaland":{name:"Clinical Finisher",description:"+8 accuracy points when opponent has 30 HP or less."},
  "men-cricket-virat-kohli":{name:"Chase Master",description:"5% wider timing window when trailing in HP."}
 };
 const signatureFor=a=>signatures[a?.id]||null;
 const activeSignature=(f,opp)=>f?.athlete?.id==='men-soccer-erling-haaland'?opp?.hp<=30:f?.athlete?.id==='men-cricket-virat-kohli'?f.hp<opp?.hp:false;
 // Which rows of the move list a sport uses. A sport not named here plays cricket's.
 const moveSport={golf:'Golf',soccer:'Football',tennis:'Tennis',basketball:'Basketball',baseball:'Baseball',nfl:'Gridiron',track:'Track'};
 // Athletes balanced by the stats pipeline (python -m jayo.athletes) carry strike, how hard they hit against the other sports,
 // and accuracy, points added to every attack. signatureShot names and shapes their ultimate.
 // strikeAt lists strike at ratings 6, 7, 8, 9 and 10, in between is a straight line. A higher rating is worth more to some fighters than to
 // others (a shot already at 99% accuracy gains none), so one number would only be fair at 8. Set by qa/balance/tune.cjs.
 // Format calibration of the existing strike prior, not a player-rating or head-injury change.
 const headBalanceStrike={"women-tennis-serena-williams":{"duel":0.998,"rotation":1.04,"elimination":1.025},"men-basketball-yao-ming":{"duel":0.89,"rotation":0.84,"elimination":0.96},"men-soccer-erling-haaland":{"duel":0.9872,"rotation":1,"elimination":1.0253},"men-soccer-virgil-van-dijk":{"duel":1.0007,"rotation":1.0207,"elimination":1.0354},"men-soccer-gianluigi-donnarumma":{"duel":0.964552,"rotation":1,"elimination":1},"men-cricket-virat-kohli":{"duel":1.0233,"rotation":1.0407,"elimination":1.023},"men-tennis-carlos-alcaraz":{"duel":0.989,"rotation":0.9798,"elimination":1.015648},"men-soccer-cristiano-ronaldo":{"duel":1,"rotation":0.9442,"elimination":1},"women-tennis-coco-gauff":{"duel":0.9803,"rotation":1,"elimination":1.0207},"men-gridiron-saquon-barkley":{"duel":1,"rotation":0.8968,"elimination":1},"men-tennis-rafael-nadal":{"duel":1,"rotation":1,"elimination":0.9683},"men-basketball-lebron-james":{"duel":1,"rotation":0.9153,"elimination":1.037131},"women-basketball-aja-wilson":{"duel":0.9927,"rotation":0.9207,"elimination":0.9753},"men-basketball-shaquille-oneal":{"duel":0.92,"rotation":0.84,"elimination":1.18},"men-baseball-shohei-ohtani":{"duel":1,"rotation":1.1078,"elimination":0.9843},"men-basketball-stephen-curry":{"duel":0.9873,"rotation":1.0619,"elimination":0.9387},"men-soccer-lionel-messi":{"duel":0.9854,"rotation":0.9359,"elimination":0.9494},"men-gridiron-tom-brady":{"duel":1.0156,"rotation":1.0904,"elimination":1},"women-track-shacarri-richardson":{"duel":1,"rotation":1.068,"elimination":0.957891},"men-track-usain-bolt":{"duel":1.0136,"rotation":0.981747,"elimination":0.995},"men-golf-tiger-woods":{"duel":1,"rotation":1.0577,"elimination":0.893157},"men-gridiron-travis-kelce":{"duel":1.0342,"rotation":1.1174,"elimination":1.1221},"men-cricket-jasprit-bumrah":{"duel":0.983908,"rotation":1,"elimination":0.9748},"men-baseball-aaron-judge":{"duel":1.0302,"rotation":1.1295,"elimination":1.018164},"men-baseball-mookie-betts":{"duel":1.0124,"rotation":1.0465,"elimination":1},"men-gridiron-odell-beckham-jr":{"duel":0.9813,"rotation":0.9422,"elimination":1}};
 const boostBaseStrike={"duel|men-baseball-aaron-judge":1.021897,"duel|men-baseball-mookie-betts":0.977888,"duel|men-baseball-shohei-ohtani":1.017486,"duel|men-basketball-lebron-james":1.012297,"duel|men-basketball-shaquille-oneal":1.009395,"duel|men-basketball-stephen-curry":0.976849,"duel|men-cricket-jasprit-bumrah":0.993196,"duel|men-cricket-virat-kohli":1.063488,"duel|men-golf-tiger-woods":0.953291,"duel|men-gridiron-odell-beckham-jr":0.95612,"duel|men-gridiron-saquon-barkley":0.998201,"duel|men-gridiron-tom-brady":1.00096,"duel|men-gridiron-travis-kelce":1.040423,"duel|men-soccer-cristiano-ronaldo":0.947166,"duel|men-soccer-erling-haaland":0.973987,"duel|men-soccer-gianluigi-donnarumma":1.112308,"duel|men-soccer-lionel-messi":0.965094,"duel|men-soccer-virgil-van-dijk":1.029765,"duel|men-tennis-carlos-alcaraz":1.007325,"duel|men-tennis-rafael-nadal":1.026697,"duel|men-track-usain-bolt":0.946017,"duel|women-basketball-aja-wilson":1.023273,"duel|women-tennis-coco-gauff":1.00644,"duel|women-track-shacarri-richardson":0.958142,"rotation|men-soccer-cristiano-ronaldo":0.945471,"rotation|men-gridiron-travis-kelce":1.069167,"rotation|men-baseball-shohei-ohtani":1.000656,"rotation|men-baseball-mookie-betts":1.064343,"rotation|men-soccer-gianluigi-donnarumma":1.020521,"rotation|men-track-usain-bolt":1.024232,"rotation|men-basketball-stephen-curry":1.048575,"rotation|men-gridiron-saquon-barkley":0.954308,"rotation|men-soccer-virgil-van-dijk":1.025619,"rotation|men-basketball-shaquille-oneal":0.964235,"rotation|men-gridiron-tom-brady":1.016262,"rotation|men-tennis-carlos-alcaraz":0.930734,"rotation|women-track-shacarri-richardson":1.046484,"rotation|women-tennis-coco-gauff":0.956906,"rotation|men-gridiron-odell-beckham-jr":0.970701,"rotation|men-baseball-aaron-judge":1.077486,"rotation|men-cricket-jasprit-bumrah":0.975721,"rotation|men-soccer-lionel-messi":0.964269,"rotation|men-golf-tiger-woods":1.055039,"rotation|men-basketball-lebron-james":0.998305,"rotation|men-soccer-erling-haaland":0.936236,"rotation|women-basketball-aja-wilson":0.944463,"rotation|men-cricket-virat-kohli":1.032984,"rotation|men-tennis-rafael-nadal":1.00865,"elimination|men-soccer-cristiano-ronaldo":0.927099,"elimination|men-gridiron-travis-kelce":1.069146,"elimination|men-baseball-shohei-ohtani":1.02674,"elimination|men-baseball-mookie-betts":1.017325,"elimination|men-soccer-gianluigi-donnarumma":1.046135,"elimination|men-track-usain-bolt":1.112248,"elimination|men-basketball-stephen-curry":1.035779,"elimination|men-gridiron-saquon-barkley":0.9184,"elimination|men-soccer-virgil-van-dijk":1.040038,"elimination|men-basketball-shaquille-oneal":0.895834,"elimination|men-gridiron-tom-brady":1.030023,"elimination|men-tennis-carlos-alcaraz":0.895834,"elimination|women-track-shacarri-richardson":1.116278,"elimination|men-gridiron-odell-beckham-jr":0.929707,"elimination|men-soccer-lionel-messi":0.942016,"elimination|women-tennis-coco-gauff":0.939497,"elimination|men-baseball-aaron-judge":1.116278,"elimination|men-golf-tiger-woods":1.216743,"elimination|men-basketball-lebron-james":0.934014,"elimination|men-soccer-erling-haaland":0.969038,"elimination|men-cricket-virat-kohli":0.99858,"elimination|men-tennis-rafael-nadal":0.993541,"elimination|women-basketball-aja-wilson":0.943036,"elimination|men-cricket-jasprit-bumrah":1.009043}; const formatStrikeOriginal=a=>a?.battleSize===1||a?.battleSize===3?(headBalanceStrike[a.id]?.[a.battleSize===1?"duel":a.battleRules==="elimination"?"elimination":"rotation"]??1):1;
 const formatStrike=a=>formatStrikeOriginal(a)*(boostBaseStrike[(a.battleSize===1?"duel":a.battleRules==="elimination"?"elimination":"rotation")+"|"+a.id]??1); const strikeOf=a=>{const at=a?.strikeAt;if(!at)return (a?.strike??1)*formatStrike(a);const r=clamp(Number.isFinite(+a.rating)?+a.rating:8,6,10)-6,i=Math.min(3,Math.floor(r));return (at[i]+(r-i)*(at[i+1]-at[i]))*formatStrike(a);};
 // Tennis: a ball hit back comes off the strings faster than off a boot or a bat, and three-a-side has a tighter green window.
 const tennisTuning={returnFlight:.842,teamGreenScale:.68},isTennis=a=>a?.sport==='tennis';
 // V45: individual, provisional accuracy prior; independent of match-day rating.
 const athleteAccuracy=a=>a?.id==='men-soccer-erling-haaland'?1:a?.accuracy||0;
 const momentum=f=>f?.momentum||0;
 const startingMomentum=teamSize=>teamSize===1?75:0;
 // 1v1 was .4 until shots led a runner and more of them landed: .33 keeps battles as long as they were.
 const damageScale=teamSize=>teamSize===1?.33:1;
 const roundLimit=teamSize=>teamSize===1?40:20*teamSize;
 // Long 1v1 duels give cricket more opportunities to absorb damage.
 // Preserve cricket's bat block; compensate football's passive mobility only in duels.
 const passiveDodgeFactor=hp=>.60+.40*clamp(Number.isFinite(hp)?hp:100,0,100)/100;
 const v58MovementBalance=a=>a?.sport==='soccer'?clamp((a.agility-65)*(a.battleSize===1?.28:a.battleRules==='elimination'?.32:.20),0,10):0;
 const fatigueMobilityBonus=a=>a?.sport==='soccer'?(3.5)+(a.id==='men-soccer-erling-haaland'?4:0):0;
 // Additional football agility reward applies only to permanent-withdrawal team battles.
 const eliminationMobilityBonus=a=>a?.battleSize===3&&a.battleRules==='elimination'&&a.sport==='soccer'?tuning.eliminationMobilitySlope*clamp(a.agility-65,0,30):0;
 // Six balls at once: Six Smash, and every cricketer's signature (ultimateMove marks it). The ball sent back is a copy of the move, but never an ultimate.
 const sixVolley=m=>m?.name==='Six Smash'||!!(m?.sixBalls&&m.ultimate);
 const duelDodgeBonus=a=>a?.battleSize===1&&a.sport==='soccer'?4-1.5*clamp((a.rating-8)/2,0,1):0;
 // V43: independent impact and precision curves at a normalized arena depth.
 // These coefficients are prototype role/move priors, not measured athlete statistics.
 // Each curve is [near, middle, far]; optional explicit curves support new sports
 // (e.g. short-reach punches with zero power/accuracy outside their reach).
 const depths=['near','mid','far'];
 const roleRange={
  Forward:{power:[1.03,1,.87],accuracy:[5,0,-9]},
  Midfielder:{power:[1.02,1,.91],accuracy:[3,0,-5]},
  Defender:{power:[1.02,1,.86],accuracy:[3,0,-12]},
  Goalkeeper:{power:[1,1,.96],accuracy:[4,0,-13]},
  Batter:{power:[.94,1,.89],accuracy:[1,0,-8]},
  Bowler:{power:[.90,1,.94],accuracy:[-6,0,-5]},
  'All-rounder':{power:[.97,1,.88],accuracy:[1,0,-9]},
  Wicketkeeper:{power:[1.02,1,.87],accuracy:[4,0,-11]},
  'Offensive Line':{power:[1.12,1,.60],accuracy:[6,0,-20]},'Defensive Line':{power:[1.12,1,.60],accuracy:[6,0,-20]},Linebacker:{power:[1.10,1,.68],accuracy:[5,0,-16]},
  'Running Back':{power:[1.08,1,.74],accuracy:[5,0,-15]},'Wide Receiver':{power:[1,1,.92],accuracy:[2,0,-7]},'Tight End':{power:[.94,1.18,.80],accuracy:[-2,3,-12]},'Defensive Back':{power:[1.02,1,.86],accuracy:[3,0,-9]},
  Quarterback:{power:[.94,1,.98],accuracy:[-1,0,-4]},Kicker:{power:[.90,1,1],accuracy:[-5,0,-4]}
 };
 const shotRange={
  'Cannon Shot':{power:[1.04,1,.90],accuracy:[5,0,-7]},
  'Rocket Header':{power:[1.12,1,.57],accuracy:[8,0,-24]},
  'Dribble Shot':{power:[1.12,1,.57],accuracy:[8,0,-24]},
  'Curve Shot':{power:[1,1,.88],accuracy:[4,0,-10]},
  'Power Punt':{power:[.95,1,.98],accuracy:[5,0,-13]},
  'Drop Kick':{power:[1.02,1,.90],accuracy:[4,0,-10]},
  'Quick Throw':{power:[1.06,1,.58],accuracy:[3,0,-19]},
  'Clearance Blast':{power:[1.04,1,.94],accuracy:[4,0,-12]},
  'Tackle Strike':{power:[1.12,1,.52],accuracy:[6,0,-24]},
  'Shoulder Charge':{power:[1.12,1,.55],accuracy:[6,0,-22]},
  'Six Smash':{power:[.94,1,.96],accuracy:[2,0,-8]},
  'Cover Drive':{power:[1.01,1,.86],accuracy:[3,0,-9]},
  'Sweep Strike':{power:[1.09,1,.60],accuracy:[5,0,-19]},
  'Glove Strike':{power:[1.12,1,.58],accuracy:[6,0,-20]},
  'Precision Throw':{power:[1,1,.94],accuracy:[2,0,-9]},
  'Quick Flick':{power:[1.08,1,.65],accuracy:[4,0,-18]},
  'Forehand Drive':{power:[1.01,1,.88],accuracy:[2,0,-9]},
  'Topspin Lob':{power:[1.01,1,.88],accuracy:[2,0,-9]},
  'Overhead Smash':{power:[1.01,1,.88],accuracy:[2,0,-9]},
  'Power Dunk':{power:[1.12,1,.70],accuracy:[6,0,-18]},
  'Step-Back Three':{power:[.94,1,1],accuracy:[-2,0,-4]},
  'Bullet Pass':{power:[1.04,1,.86],accuracy:[4,0,-8]},
  'Drop Step':{power:[1.12,1,.70],accuracy:[6,0,-18]},
  'Turnaround':{power:[1.02,1,.94],accuracy:[3,0,-6]},'Shaq Pass':{power:[1.02,1,.94],accuracy:[3,0,-6]},
  'Outlet Pass':{power:[1,1,.92],accuracy:[2,0,-5]},
  'Earthshaker Dunk':{power:[1.12,1,.78],accuracy:[4,0,-10]}
 };
 const athleteRange={
  'men-soccer-erling-haaland':{farPower:1.025,farAccuracy:3},
  'men-soccer-virgil-van-dijk':{farPower:1.025,farAccuracy:1},
  'men-soccer-gianluigi-donnarumma':{farPower:1.02,farAccuracy:0},
  'men-soccer-bruno-fernandes':{farPower:1,farAccuracy:3},
  'men-cricket-virat-kohli':{farPower:1.02,farAccuracy:3},
  'men-cricket-jasprit-bumrah':{farPower:1.02,farAccuracy:3}
 };
 function depthProfile(a,m,depth=a?.depth){
  const index=Math.max(0,depths.indexOf(depth)),i=depths.includes(depth)?index:1;
  const curve=m.rangeCurve||shotRange[m.name]||roleRange[a?.role]||{power:[1,1,.85],accuracy:[4,0,-10]};
  const athlete=athleteRange[a?.id]||{};
  const power=clamp(curve.power[i]*(i===2?(athlete.farPower||1):1),0,1.2);
  const accuracy=curve.accuracy[i]+(i===2&&power>0?(athlete.farAccuracy||0):0);
  return {depth:depths[i],power,accuracy,flightFactor:[.8,1,1.22][i]};
 }
 function rangeMove(a,m){
  if(m.type!=='Attack')return m;
  const profile=depthProfile(a,m);
  return {...m,depth:profile.depth,rangePower:profile.power,rangeAccuracy:profile.accuracy,flightFactor:profile.flightFactor,damage:m.damage*profile.power,acc:profile.power===0?0:clamp(m.acc+profile.accuracy,0,99)};
 }
 const dynamicProfiles={"women-tennis-serena-williams":[[[1.1,1.38,1.23],[2,2,-5]],[[1.1,1.3,1.47],[-3,0,-4]],[[1.2,1.26,1.15],[1,3,-4]],[[0.93,1.26,1.55],[-7,2,4]]],"men-basketball-yao-ming":[[[1.4,1.13,0.72],[4,0,-14]],[[1.03,1.55,1.36],[2,6,-3]],[[1.16,1.20,1.22],[2,2,-4]],[[1.45,1.48,1.14],[4,5,-6]]],"men-cricket-jasprit-bumrah":[[[0.56,1.12,1.18],[-20,3,4]],[[0.55,0.98,1.23],[-18,1,5]],[[0.65,1.2,0.94],[-12,4,-5]],[[0.48,1.17,1.25],[-25,4,5]]],"men-baseball-aaron-judge":[[[0.7,1.08,1.28],[-12,1,4]],[[0.8,1.2,1.14],[-6,3,0]],[[1.15,1.04,0.57],[4,0,-18]],[[0.62,1.1,1.3],[-15,2,6]]],"men-baseball-mookie-betts":[[[0.82,1.19,1.07],[-8,4,1]],[[0.88,1.24,1.06],[-5,4,0]],[[1.18,1.1,0.67],[5,2,-14]],[[0.85,1.25,1.06],[-6,5,0]]],"men-gridiron-odell-beckham-jr":[[[1.15,1.17,0.65],[4,2,-15]],[[0.95,1.21,0.89],[0,4,-7]],[[1.22,1.14,0.65],[5,2,-15]],[[1.14,1.24,0.78],[2,4,-12]]],"men-gridiron-travis-kelce":[[[0.91,1.27,0.92],[-3,4,-8]],[[0.95,1.19,0.94],[-2,3,-7]],[[1.06,1.15,0.69],[3,2,-17]],[[0.87,1.32,0.92],[-4,4,-10]]],"men-golf-tiger-woods":[[[1.24,0.84,0.42],[5,0,-17]],[[0.86,1.06,0.96],[-2,1,-3]],[[0.63,0.94,1.15],[-13,-2,2]],[[0.7,0.96,1.17],[-10,0,2]]],"men-soccer-erling-haaland":[[[1.19476,1.18404,1.2],[8.0,3.0,-1.0]],[[1.1546,1.18404,1.03],[2.4,2.4,-4.6]],[[1.290975,1.152304,0.646259],[0.0,0.0,-21.0]],[[1.187217,1.152315,0.986336],[6.4,3.0,-3.0]]],"men-soccer-bukayo-saka":[[[1.234434,1.160376,1.101868],[5.0,0.0,-7.0]],[[1.186987,1.160336,1.077337],[3.4,0.0,-10.0]],[[1.329359,1.160419,0.69785],[0.0,0.0,-24.0]],[[1.222577,1.160372,1.065101],[5.0,0.0,-9.0]]],"men-soccer-joao-pedro":[[[1.248083,1.204156,1.163944],[5.0,0.0,-7.0]],[[1.200057,1.20419,1.138033],[3.4,0.0,-10.0]],[[1.34408,1.204162,0.737206],[0.0,0.0,-24.0]],[[1.236075,1.204178,1.125143],[5.0,0.0,-9.0]]],"men-soccer-matheus-cunha":[[[1.235282,1.159432,1.13117],[5.0,0.0,-7.0]],[[1.187768,1.159437,1.106063],[3.4,0.0,-10.0]],[[1.330379,1.159502,0.71645],[0.0,0.0,-24.0]],[[1.223442,1.159464,1.093471],[5.0,0.0,-9.0]]],"men-soccer-anthony-gordon":[[[1.235195,1.178057,1.111151],[5.0,0.0,-7.0]],[[1.187707,1.178038,1.086508],[3.4,0.0,-10.0]],[[1.33013,1.178139,0.70373],[0.0,0.0,-24.0]],[[1.223273,1.178081,1.074102],[5.0,0.0,-9.0]]],"men-soccer-bruno-fernandes":[[[1.20334,1.292656,0.956479],[0.0,0.0,-2.0]],[[1.203357,1.292625,0.956431],[3.0,0.0,-2.0]],[[1.203357,1.292578,0.956431],[3.0,0.0,-2.0]],[[1.203322,1.292602,0.956438],[3.0,0.0,-2.0]]],"men-soccer-rodri":[[[1.202258,1.276022,1.027218],[0.0,0.0,-5.0]],[[1.202237,1.276026,1.027205],[3.0,0.0,-5.0]],[[1.202286,1.275975,1.027155],[3.0,0.0,-5.0]],[[1.202268,1.275978,1.027194],[3.0,0.0,-5.0]]],"men-soccer-virgil-van-dijk":[[[1.33874,1.22273,0.828548],[0.0,0.0,-23.0]],[[1.243093,1.222683,1.497742],[4.0,0.0,-11.0]],[[1.33869,1.222665,0.87636],[6.0,0.0,-21.0]],[[1.219223,1.222697,1.370273],[3.0,0.0,-11.0]]],"men-soccer-william-saliba":[[[1.281824,1.120588,0.78055],[0.0,0.0,-24.0]],[[1.190325,1.120569,1.411022],[4.0,0.0,-12.0]],[[1.281829,1.120562,0.825564],[6.0,0.0,-22.0]],[[1.167389,1.120567,1.29094],[3.0,0.0,-12.0]]],"men-soccer-gianluigi-donnarumma":[[[1.240423,1.03883,1.12],[3.2,2.5,0.0]],[[1.318138,1.07828,1.117061],[3.2,1.5,-2.0]],[[1.62815,1.321112,1.28],[-7.2,-9.7,-12.4]],[[1.437805,1.192244,1.29],[-5.8,-6.5,-9.0]]],"women-soccer-khadija-shaw":[[[1.234691,1.165353,1.127949],[5.0,0.0,-7.0]],[[1.187232,1.165359,1.102833],[3.4,0.0,-10.0]],[[1.329645,1.165304,0.714408],[0.0,0.0,-24.0]],[[1.222825,1.165334,1.090317],[5.0,0.0,-9.0]]],"women-soccer-sam-kerr":[[[1.24382,1.196317,1.16007],[5.0,0.0,-7.0]],[[1.195969,1.196276,1.134234],[3.4,0.0,-10.0]],[[1.33954,1.19636,0.734752],[0.0,0.0,-24.0]],[[1.231847,1.196313,1.12139],[5.0,0.0,-9.0]]],"women-soccer-alessia-russo":[[[1.229599,1.204102,1.15295],[5.0,0.0,-7.0]],[[1.182351,1.204102,1.127303],[3.4,0.0,-10.0]],[[1.324183,1.204102,0.730201],[0.0,0.0,-24.0]],[[1.217769,1.204102,1.114521],[5.0,0.0,-9.0]]],"women-soccer-lauren-james":[[[1.254278,1.179528,1.128663],[5.0,0.0,-7.0]],[[1.206004,1.179512,1.10361],[3.4,0.0,-10.0]],[[1.350718,1.179559,0.714778],[0.0,0.0,-24.0]],[[1.242182,1.179532,1.091029],[5.0,0.0,-9.0]]],"women-soccer-yui-hasegawa":[[[1.245692,1.300083,1.068069],[0.0,0.0,-5.0]],[[1.245697,1.30002,1.06809],[3.0,0.0,-5.0]],[[1.245713,1.300036,1.068106],[3.0,0.0,-5.0]],[[1.2457,1.300016,1.068108],[3.0,0.0,-5.0]]],"women-soccer-keira-walsh":[[[1.223733,1.332071,1.079854],[0.0,0.0,-5.0]],[[1.22372,1.33208,1.079828],[3.0,0.0,-5.0]],[[1.223736,1.332113,1.079861],[3.0,0.0,-5.0]],[[1.223711,1.332087,1.079856],[3.0,0.0,-5.0]]],"women-soccer-ella-toone":[[[1.242264,1.312,1.093949],[0.0,0.0,-5.0]],[[1.242198,1.311987,1.093936],[3.0,0.0,-5.0]],[[1.242215,1.311938,1.093953],[3.0,0.0,-5.0]],[[1.242195,1.311976,1.093977],[3.0,0.0,-5.0]]],"women-soccer-lucy-bronze":[[[1.348109,1.21364,0.812179],[0.0,0.0,-24.0]],[[1.251792,1.21362,1.468203],[4.0,0.0,-12.0]],[[1.348083,1.213613,0.859066],[6.0,0.0,-22.0]],[[1.2277,1.213618,1.343255],[3.0,0.0,-12.0]]],"women-soccer-leah-williamson":[[[1.342619,1.203924,0.829666],[0.0,0.0,-24.0]],[[1.246712,1.203914,1.499879],[4.0,0.0,-12.0]],[[1.342619,1.203863,0.877578],[6.0,0.0,-22.0]],[[1.222732,1.203885,1.37222],[3.0,0.0,-12.0]]],"women-soccer-hannah-hampton":[[[1.289796,1.471461,2.028622],[5.0,0.0,-13.0]],[[1.384822,1.471475,1.863072],[4.0,0.0,-10.0]],[[1.439082,1.471461,1.200594],[0.0,0.0,-19.0]],[[1.357667,1.471429,1.987227],[4.0,0.0,-13.0]]],"men-cricket-virat-kohli":[[[1.134113,1.29,1.17925],[2.0,0.0,-3.0]],[[1.218588,1.31,1.056377],[3.0,3.0,-6.0]],[[1.315104,1.28,0.737079],[0.0,0.0,-16.0]],[[1.134125,1.29,1.093274],[1.0,0.0,-3.0]]],"men-cricket-rohit-sharma":[[[1.222768,1.3077,1.550304],[2.0,0.0,-8.0]],[[1.313829,1.30771,1.388831],[3.0,0.0,-9.0]],[[1.417911,1.3077,0.968997],[0.0,0.0,-19.0]],[[1.222765,1.307672,1.437265],[1.0,0.0,-8.0]]],"men-cricket-shubman-gill":[[[1.172626,1.28311,1.298889],[2.0,0.0,-8.0]],[[1.259976,1.28313,1.163636],[3.0,0.0,-9.0]],[[1.359802,1.28311,0.81179],[0.0,0.0,-19.0]],[[1.172634,1.283107,1.204175],[1.0,0.0,-8.0]]],"men-cricket-jos-buttler":[[[1.363489,1.238701,0.760656],[6.0,0.0,-20.0]],[[1.217357,1.238744,1.232778],[2.0,0.0,-9.0]],[[1.314798,1.238754,0.852443],[0.0,0.0,-18.0]],[[1.241739,1.238733,1.140961],[4.0,0.0,-11.0]]],"men-cricket-jasprit-bumrah":[[[1.426939,1.385279,1.317978],[-6.0,0.0,-2.0]],[[1.426915,1.385313,1.317989],[-6.0,0.0,-2.0]],[[1.426969,1.38534,1.317938],[-6.0,0.0,-2.0]],[[1.42694,1.385281,1.317981],[-6.0,0.0,-2.0]]],"men-cricket-mitchell-starc":[[[1.386146,1.377904,1.320145],[-6.0,0.0,-5.0]],[[1.386112,1.377916,1.320122],[-6.0,0.0,-5.0]],[[1.386165,1.377916,1.320071],[-6.0,0.0,-5.0]],[[1.386101,1.377898,1.320116],[-6.0,0.0,-5.0]]],"men-cricket-kagiso-rabada":[[[1.424714,1.386781,1.303646],[-6.0,0.0,-5.0]],[[1.424738,1.386802,1.303689],[-6.0,0.0,-5.0]],[[1.424763,1.386724,1.303612],[-6.0,0.0,-5.0]],[[1.424724,1.386759,1.303662],[-6.0,0.0,-5.0]]],"men-cricket-ravindra-jadeja":[[[1.31363,1.334632,1.189609],[0.0,0.0,-9.0]],[[1.313541,1.334661,1.18967],[1.0,0.0,-9.0]],[[1.313576,1.33465,1.189646],[1.0,0.0,-9.0]],[[1.313582,1.334665,1.189677],[1.0,0.0,-9.0]]],"men-cricket-rashid-khan":[[[1.345935,1.380112,1.178684],[0.0,0.0,-9.0]],[[1.345986,1.380145,1.178646],[1.0,0.0,-9.0]],[[1.345986,1.380191,1.17868],[1.0,0.0,-9.0]],[[1.346005,1.380141,1.178656],[1.0,0.0,-9.0]]],"men-cricket-hh-pandya":[[[1.361401,1.387937,1.237722],[0.0,0.0,-9.0]],[[1.361397,1.387996,1.237744],[1.0,0.0,-9.0]],[[1.361341,1.387972,1.237757],[1.0,0.0,-9.0]],[[1.361353,1.38795,1.237764],[1.0,0.0,-9.0]]],"women-cricket-smriti-mandhana":[[[1.218139,1.342194,1.315926],[2.0,0.0,-8.0]],[[1.308812,1.342198,1.178882],[3.0,0.0,-9.0]],[[1.412559,1.342194,0.822437],[0.0,0.0,-19.0]],[[1.218106,1.342181,1.220013],[1.0,0.0,-8.0]]],"women-cricket-harmanpreet-kaur":[[[1.213025,1.340888,1.328942],[2.0,0.0,-8.0]],[[1.303358,1.34091,1.190499],[3.0,0.0,-9.0]],[[1.406507,1.340951,0.830533],[0.0,0.0,-19.0]],[[1.212995,1.340905,1.232044],[1.0,0.0,-8.0]]],"women-cricket-shafali-verma":[[[1.172273,1.333134,1.350513],[2.0,0.0,-8.0]],[[1.259572,1.333083,1.209821],[3.0,0.0,-9.0]],[[1.359379,1.333134,0.844039],[0.0,0.0,-19.0]],[[1.172275,1.333114,1.252082],[1.0,0.0,-8.0]]],"women-cricket-laura-wolvaardt":[[[1.173756,1.34663,1.374767],[2.0,0.0,-8.0]],[[1.261173,1.346597,1.231597],[3.0,0.0,-9.0]],[[1.360994,1.346567,0.859229],[0.0,0.0,-19.0]],[[1.17372,1.346642,1.27451],[1.0,0.0,-8.0]]],"women-cricket-sophie-ecclestone":[[[1.413169,1.340042,1.298271],[-6.0,0.0,-5.0]],[[1.413203,1.340087,1.298282],[-6.0,0.0,-5.0]],[[1.413229,1.340138,1.298205],[-6.0,0.0,-5.0]],[[1.413172,1.34006,1.298255],[-6.0,0.0,-5.0]]],"women-cricket-renuka-singh":[[[1.39231,1.362318,1.281209],[-6.0,0.0,-5.0]],[[1.392253,1.36234,1.281186],[-6.0,0.0,-5.0]],[[1.392228,1.362288,1.281264],[-6.0,0.0,-5.0]],[[1.392267,1.362368,1.28123],[-6.0,0.0,-5.0]]],"women-cricket-megan-schutt":[[[1.384893,1.333394,1.25724],[-6.0,0.0,-5.0]],[[1.384893,1.333461,1.257197],[-6.0,0.0,-5.0]],[[1.384919,1.333435,1.257197],[-6.0,0.0,-5.0]],[[1.384913,1.333441,1.257213],[-6.0,0.0,-5.0]]],"women-cricket-ellyse-perry":[[[1.34441,1.337542,1.152002],[0.0,0.0,-9.0]],[[1.344339,1.337525,1.152019],[1.0,0.0,-9.0]],[[1.344328,1.33757,1.152041],[1.0,0.0,-9.0]],[[1.344353,1.337552,1.152043],[1.0,0.0,-9.0]]],"women-cricket-deepti-sharma":[[[1.361868,1.361128,1.180318],[0.0,0.0,-9.0]],[[1.361842,1.361128,1.180271],[1.0,0.0,-9.0]],[[1.361842,1.361128,1.180259],[1.0,0.0,-9.0]],[[1.361832,1.361128,1.180295],[1.0,0.0,-9.0]]],"women-cricket-nat-sciver-brunt":[[[1.335213,1.354976,1.185837],[0.0,0.0,-9.0]],[[1.335171,1.35502,1.185863],[1.0,0.0,-9.0]],[[1.335148,1.354973,1.185863],[1.0,0.0,-9.0]],[[1.335137,1.355002,1.185873],[1.0,0.0,-9.0]]],"men-tennis-carlos-alcaraz":[[[1.46,1.53,1.24],[-1.4,-4.4,-10.4]],[[1.03,1.36,1.65],[0.0,0.0,-6.0]],[[1.26,0.94,0.66],[5.7,5.7,-0.3]],[[1.11,0.925,0.762675],[1.0,-1.4,-7.4]]],"men-soccer-cristiano-ronaldo":[[[1.186534,1.247592,1.088672],[6.0,3.0,-3.0]],[[1.289549,1.355893,1.183185],[1.0,-2.0,-8.0]],[[1.369552,1.337187,0.824352],[-0.4,-5.4,-22.4]],[[1.181236,1.242027,1.083827],[2.0,-1.0,-7.0]]],"women-tennis-coco-gauff":[[[1.221066,1.363638,1.0387],[0.0,0.0,-7.0]],[[1.238173,1.36068,1.0528],[0.0,-0.4,-7.4]],[[1.139323,1.22264,0.908035],[6.2,3.2,-3.8]],[[1.110118,1.19799,0.884723],[2.6,0.2,-6.8]]],"men-gridiron-saquon-barkley":[[[1.31208,1.052736,0.834615],[6.0,3.0,-5.0]],[[1.28226,1.2961,1.11],[1.0,-1.0,-6.0]],[[1.33196,1.15652,1.04],[-1.4,-3.4,-8.4]],[[1.30214,1.039352,0.82403],[4.0,1.0,-7.0]]],"men-tennis-rafael-nadal":[[[1.267845,1.330276,1.243031],[0.0,-1.4,-7.4]],[[1.329816,1.395376,1.303805],[0.0,-0.4,-6.4]],[[1.182836,1.241157,1.159763],[2.4,-0.6,-6.6]],[[1.177581,1.235614,1.15455],[-0.4,-3.4,-9.4]]],"men-basketball-lebron-james":[[[1.21401,1.079955,0.839324],[5.9,2.9,-5.1]],[[1.11531,1.2348,1.18],[0.9,-1.1,-6.1]],[[1.22388,1.2348,1.05],[-1.4,-3.4,-8.4]],[[1.20414,1.070574,0.832003],[3.9,0.9,-7.1]]],"women-basketball-aja-wilson":[[[1.21726,0.79948,0.39],[12.1,7.7,-12.3]],[[1.22732,1.3156,0.82],[2.1,2.1,-10.9]],[[1.73032,1.6698,1.48],[-13.4,-7.4,-7.4]],[[1.2072,1.081394,0.679708],[2.7,4.7,-7.3]]],"men-basketball-shaquille-oneal":[[[1.94,1.158297,0.842205],[12.2,-4.3,-14.3]],[[1.10,1.2831,1.2],[0.7,-7.3,-13.3]],[[1.02,1.27323,1.22],[-2.3,-7.4,-13.4]],[[1.98,1.174322,0.853859],[7.7,-7.3,-17.3]]],"men-baseball-shohei-ohtani":[[[1.14356,1.166358,1.18],[12.6,9.6,10.6]],[[1.214179,1.261093,1.075],[3.0,3.0,2.0]],[[1.240171,1.288164,1.04],[0.0,-0.4,-1.4]],[[1.127433,1.171069,1.095],[7.0,5.6,6.6]]],"men-basketball-stephen-curry":[[[1.0244,1.05395,1.13],[7.5,7.5,8]],[[1.272716,1.275575,1.3],[0.0,0.0,0.5]],[[1.255236,1.294485,1.226619],[-0.4,-0.4,-4.4]],[[1.091458,1.125691,1.085],[3.9,3.9,0.9]]],"men-soccer-lionel-messi":[[[1.02,1.12,0.9],[13.4,11.0,5.0]],[[1.215503,1.29,0.942293],[3.4,3.4,-2.6]],[[1.26,1.24,0.94],[0.0,-0.4,-6.4]],[[1.04237,1.1,0.808091],[7.4,7.4,1.4]]],"men-gridiron-tom-brady":[[[1.0758,1.1115,1.2],[1.0,1.0,-1.0]],[[1.285223,1.31625,1.34],[0.0,0.0,-3.0]],[[1.33008,1.31625,1.23],[-0.4,-0.4,-4.4]],[[1.089592,1.131,1.12],[0.0,0.0,-2.0]]],"men-track-usain-bolt":[[[0.74016,0.9635,1.19],[-8,-2,4]],[[0.91492,1.189,0.82],[-3,4,-9]],[[1.25416,0.87125,0.6],[5,-5,-20]],[[0.86352,1.0455,1.18],[-6,0,5]]],"women-track-shacarri-richardson":[[[0.7437,0.92644,1.2],[-7,-3,4]],[[0.95475,1.19833,0.84],[-2,5,-8]],[[1.19595,0.9063,0.62],[4,-4,-18]],[[0.93465,1.19833,0.9],[-2,5,-8]]]};
 // Dynamic global arena coordinates, shared by browser, AI and probability worker.
 // Base move arrays stay immutable; range stats interpolate at 2.5 / 6 / 10u.
 
 const movement=Object.freeze({R:8.2,MIN:2.5,CL:4,MD:7.5,anchors:[2.5,6,10],start:8,DODGE:2.5});
 const rangeTuning={names:['CLOSE','MID','FAR'],start:2,minFlight:850,stepCost:1,maxSteps:2,limpSteps:1,limpAt:6};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const zone=d=>d<=movement.CL+1e-6?0:d<=movement.MD+1e-6?1:2;
 const ranged=f=>!!f?.arenaPos;
 const maxSteps=f=>injuryPenalties(f).agility>=rangeTuning.limpAt?1:2;
 const homeCircle=(a,m)=>m.home??1;
 const circleSizes={"men-soccer-erling-haaland":[4,7.5,9.75],"men-soccer-virgil-van-dijk":[4,7.5,10],"men-soccer-gianluigi-donnarumma":[4.25,7.25,10.25],"men-cricket-virat-kohli":[3.5,7.75,10.25],"men-tennis-carlos-alcaraz":[4,7.5,10],"men-soccer-cristiano-ronaldo":[3.75,7.75,10],"women-tennis-coco-gauff":[3.75,7.75,9.75],"men-gridiron-saquon-barkley":[4.25,7.25,9],"men-tennis-rafael-nadal":[3.75,7.75,10.75],"men-basketball-lebron-james":[4,7.5,9.5],"women-basketball-aja-wilson":[4,7.25,8.25],"men-basketball-shaquille-oneal":[4.75,6.5,7.5],"men-baseball-shohei-ohtani":[3.75,7.5,10.75],"men-basketball-stephen-curry":[3.75,7.5,11.25],"men-soccer-lionel-messi":[3.75,7.75,9.75],"men-gridiron-tom-brady":[3.75,7.5,11.25],"women-track-shacarri-richardson":[3.25,8,11],"men-track-usain-bolt":[3.25,7.5,12],"men-golf-tiger-woods":[3,7.5,12.5],"men-gridiron-travis-kelce":[3,8.5,10.75],"men-cricket-jasprit-bumrah":[3.75,7.5,11],"men-baseball-aaron-judge":[3,8,13.5],"men-baseball-mookie-betts":[3,8.5,11.75],"men-gridiron-odell-beckham-jr":[3.5,7.75,8.75],"men-basketball-yao-ming":[3.75,7.75,9.75],"women-tennis-serena-williams":[3,7.5,12.5]};
 const sizesOf=f=>circleSizes[f?.athlete?.id]||[movement.CL,movement.MD,10];
 const inCircles=(f,d)=>{const [c,m,r]=sizesOf(f),from=[movement.MIN,c,m,r],to=[movement.MIN,movement.CL,movement.MD,10];if(d<=from[0])return d;for(let i=1;i<4;i++)if(d<=from[i])return to[i-1]+(to[i]-to[i-1])*(d-from[i-1])/(from[i]-from[i-1]);return 10;};
 const rangeCache=new WeakMap();
 function moveAnchors(f){
  if(f.byRange)return;
  const p=dynamicProfiles[f.athlete.id],moves=f.moves;
  f.byRange=movement.anchors.map((_,j)=>moves.map((m,i)=>{
   if(m.type!=='Attack')return m;
   const shape=p?.[i]||[[1,1,.85],[4,0,-10]],power=shape[0][j],accuracy=shape[1][j],home=f.athlete.id==='men-soccer-gianluigi-donnarumma'&&(i===0||i===3)?2:shape[0].indexOf(Math.max(...shape[0]));
   return {...m,home,range:j,depth:depths[j],damage:m.damage*power,acc:clamp(m.acc+accuracy,0,99),rangePower:power,rangeAccuracy:accuracy,flightFactor:[.8,1,1.22][j]};
  }));
 }
 const matchupMoveCache=new WeakMap();
 function golfCalibrated(f,moves){const factor=f.golfMatchupFactor||1;if(factor===1)return moves;let factors=matchupMoveCache.get(moves);if(!factors){factors=new Map();matchupMoveCache.set(moves,factors);}if(factors.has(factor))return factors.get(factor);const adjusted=moves.map(m=>m.type==="Attack"?{...m,damage:m.damage*factor}:m);factors.set(factor,adjusted);return adjusted;}
 function movesAtGap(f,d){
  moveAnchors(f);d=inCircles(f,d);
  const sample=Math.round(clamp(d,2.5,16.4)*20),key=sample*3+zone(d),x=sample/20;let cache=rangeCache.get(f.byRange);
  if(!cache){cache=new Map();rangeCache.set(f.byRange,cache);}
  if(cache.has(key))return golfCalibrated(f,cache.get(key));
  const lo=x<=6?0:1,hi=lo+1,t=lo===1&&f.athlete.id==='men-soccer-gianluigi-donnarumma'?clamp((x-7.05)/.70,0,1):clamp((x-movement.anchors[lo])/(movement.anchors[hi]-movement.anchors[lo]),0,1),mix=(a,b)=>a+(b-a)*t;
  const moves=f.byRange[lo].map((a,i)=>{if(a.type!=='Attack')return a;const b=f.byRange[hi][i];return {...a,range:zone(d),depth:depths[zone(d)],damage:mix(a.damage,b.damage),acc:mix(a.acc,b.acc),rangePower:mix(a.rangePower,b.rangePower),rangeAccuracy:mix(a.rangeAccuracy,b.rangeAccuracy),flightFactor:mix(a.flightFactor,b.flightFactor)};});
  cache.set(key,moves);return golfCalibrated(f,moves);
 }
 // Bounded reciprocal duel matchup corrections, fitted across four equal-rating/skill conditions.
 const headBalanceDuelPairs={"men-soccer-erling-haaland|men-soccer-gianluigi-donnarumma":0.99949,"men-gridiron-saquon-barkley|men-soccer-erling-haaland":0.96689,"men-soccer-erling-haaland|men-tennis-rafael-nadal":1.01579,"men-soccer-erling-haaland|women-basketball-aja-wilson":1.01715,"men-basketball-stephen-curry|men-soccer-erling-haaland":1.01715,"men-soccer-erling-haaland|women-track-shacarri-richardson":0.98042,"men-golf-tiger-woods|men-soccer-erling-haaland":0.98314,"men-gridiron-travis-kelce|men-soccer-erling-haaland":0.96689,"men-cricket-jasprit-bumrah|men-soccer-erling-haaland":0.98314,"men-baseball-aaron-judge|men-soccer-erling-haaland":1.05162,"men-cricket-virat-kohli|men-soccer-virgil-van-dijk":1.01715,"men-gridiron-saquon-barkley|men-soccer-virgil-van-dijk":0.98314,"men-basketball-lebron-james|men-soccer-virgil-van-dijk":1.0014,"men-basketball-stephen-curry|men-soccer-virgil-van-dijk":1.01715,"men-baseball-aaron-judge|men-soccer-virgil-van-dijk":1.05455,"men-soccer-gianluigi-donnarumma|women-tennis-coco-gauff":0.95621,"men-soccer-gianluigi-donnarumma|men-soccer-lionel-messi":0.95887,"men-soccer-gianluigi-donnarumma|men-track-usain-bolt":0.98042,"men-cricket-jasprit-bumrah|men-soccer-gianluigi-donnarumma":1.05455,"men-baseball-aaron-judge|men-soccer-gianluigi-donnarumma":1.02851,"men-cricket-virat-kohli|men-tennis-carlos-alcaraz":0.96154,"men-basketball-shaquille-oneal|men-cricket-virat-kohli":1.01997,"men-baseball-shohei-ohtani|men-cricket-virat-kohli":1.01715,"men-basketball-stephen-curry|men-cricket-virat-kohli":1.0458,"men-cricket-virat-kohli|men-golf-tiger-woods":1.04,"men-baseball-aaron-judge|men-cricket-virat-kohli":1.07227,"men-baseball-mookie-betts|men-cricket-virat-kohli":1.0693,"men-cricket-virat-kohli|men-gridiron-odell-beckham-jr":1.03137,"men-soccer-cristiano-ronaldo|men-tennis-carlos-alcaraz":1.01997,"men-tennis-carlos-alcaraz|women-basketball-aja-wilson":0.98042,"men-tennis-carlos-alcaraz|women-track-shacarri-richardson":0.9777,"men-golf-tiger-woods|men-tennis-carlos-alcaraz":1.06042,"men-baseball-aaron-judge|men-tennis-carlos-alcaraz":1.0467,"men-baseball-mookie-betts|men-tennis-carlos-alcaraz":0.96958,"men-baseball-aaron-judge|men-soccer-cristiano-ronaldo":0.94564,"men-gridiron-odell-beckham-jr|men-soccer-cristiano-ronaldo":1.04289,"men-tennis-rafael-nadal|women-tennis-coco-gauff":0.98314,"men-basketball-lebron-james|women-tennis-coco-gauff":0.98146,"women-basketball-aja-wilson|women-tennis-coco-gauff":0.98314,"men-baseball-shohei-ohtani|women-tennis-coco-gauff":0.96421,"men-soccer-lionel-messi|women-tennis-coco-gauff":0.98314,"men-gridiron-tom-brady|women-tennis-coco-gauff":0.97772,"men-track-usain-bolt|women-tennis-coco-gauff":0.97498,"men-golf-tiger-woods|women-tennis-coco-gauff":0.97228,"men-cricket-jasprit-bumrah|women-tennis-coco-gauff":1.01997,"men-baseball-aaron-judge|women-tennis-coco-gauff":1.0487,"men-baseball-mookie-betts|women-tennis-coco-gauff":1.06633,"men-basketball-lebron-james|men-gridiron-saquon-barkley":1.01236,"men-gridiron-saquon-barkley|women-basketball-aja-wilson":0.98042,"men-basketball-stephen-curry|men-gridiron-saquon-barkley":1.03424,"men-golf-tiger-woods|men-gridiron-saquon-barkley":1.0458,"men-cricket-jasprit-bumrah|men-gridiron-saquon-barkley":1.03137,"men-baseball-mookie-betts|men-gridiron-saquon-barkley":0.92486,"men-gridiron-odell-beckham-jr|men-gridiron-saquon-barkley":0.98314,"men-basketball-shaquille-oneal|men-tennis-rafael-nadal":1.01997,"men-basketball-stephen-curry|men-tennis-rafael-nadal":1.02566,"men-gridiron-tom-brady|men-tennis-rafael-nadal":0.96958,"men-golf-tiger-woods|men-tennis-rafael-nadal":1.02281,"men-baseball-aaron-judge|men-tennis-rafael-nadal":0.94302,"men-baseball-mookie-betts|men-tennis-rafael-nadal":0.96265,"men-basketball-lebron-james|men-basketball-shaquille-oneal":1.0125,"men-basketball-lebron-james|men-basketball-stephen-curry":0.98042,"men-basketball-lebron-james|men-golf-tiger-woods":0.97228,"men-baseball-aaron-judge|men-basketball-lebron-james":0.92743,"men-baseball-mookie-betts|men-basketball-lebron-james":0.98727,"men-baseball-shohei-ohtani|women-basketball-aja-wilson":0.99191,"men-basketball-stephen-curry|women-basketball-aja-wilson":0.98314,"men-gridiron-travis-kelce|women-basketball-aja-wilson":0.97498,"men-baseball-mookie-betts|women-basketball-aja-wilson":0.9777,"men-basketball-shaquille-oneal|men-golf-tiger-woods":0.9378,"men-basketball-shaquille-oneal|men-cricket-jasprit-bumrah":0.96421,"men-baseball-aaron-judge|men-basketball-shaquille-oneal":0.96958,"men-baseball-mookie-betts|men-basketball-shaquille-oneal":1.02566,"men-baseball-shohei-ohtani|women-track-shacarri-richardson":0.98042,"men-baseball-shohei-ohtani|men-golf-tiger-woods":1.04289,"men-baseball-aaron-judge|men-baseball-shohei-ohtani":0.91974,"men-baseball-shohei-ohtani|men-gridiron-odell-beckham-jr":0.95356,"men-basketball-stephen-curry|men-gridiron-tom-brady":0.9777,"men-basketball-stephen-curry|men-cricket-jasprit-bumrah":0.96358,"men-baseball-aaron-judge|men-basketball-stephen-curry":0.91851,"men-baseball-mookie-betts|men-basketball-stephen-curry":1.01997,"men-basketball-stephen-curry|men-gridiron-odell-beckham-jr":0.95356,"men-soccer-lionel-messi|women-track-shacarri-richardson":1.01715,"men-baseball-aaron-judge|men-soccer-lionel-messi":1.02577,"men-baseball-mookie-betts|men-soccer-lionel-messi":0.94564,"men-gridiron-odell-beckham-jr|men-soccer-lionel-messi":1.01997,"men-gridiron-tom-brady|women-track-shacarri-richardson":1.02851,"men-gridiron-tom-brady|men-gridiron-travis-kelce":0.98314,"men-cricket-jasprit-bumrah|men-gridiron-tom-brady":0.93001,"men-baseball-aaron-judge|men-gridiron-tom-brady":0.95887,"men-baseball-mookie-betts|men-gridiron-tom-brady":1.04,"men-track-usain-bolt|women-track-shacarri-richardson":1.02851,"men-gridiron-travis-kelce|women-track-shacarri-richardson":1.01997,"men-cricket-jasprit-bumrah|women-track-shacarri-richardson":0.95887,"men-baseball-aaron-judge|women-track-shacarri-richardson":1.01715,"men-golf-tiger-woods|men-track-usain-bolt":1.05748,"men-cricket-jasprit-bumrah|men-track-usain-bolt":0.98042,"men-golf-tiger-woods|men-gridiron-odell-beckham-jr":0.95887,"men-baseball-aaron-judge|men-gridiron-travis-kelce":1.01715,"men-gridiron-odell-beckham-jr|men-gridiron-travis-kelce":0.97228,"men-baseball-aaron-judge|men-cricket-jasprit-bumrah":0.97498,"men-baseball-mookie-betts|men-cricket-jasprit-bumrah":0.96958,"men-baseball-aaron-judge|men-baseball-mookie-betts":1.02851,"men-soccer-erling-haaland|men-tennis-carlos-alcaraz":1.02641,"men-baseball-shohei-ohtani|men-soccer-virgil-van-dijk":0.96828,"men-gridiron-odell-beckham-jr|men-soccer-gianluigi-donnarumma":0.94766,"men-gridiron-odell-beckham-jr|men-tennis-rafael-nadal":1.02725,"men-gridiron-odell-beckham-jr|women-basketball-aja-wilson":1.03954,"men-baseball-aaron-judge|men-track-usain-bolt":1.06244,"men-baseball-mookie-betts|men-golf-tiger-woods":1.01226};
 const boostBasePair={"men-soccer-erling-haaland|women-tennis-serena-williams":0.9727404985176479,"men-soccer-virgil-van-dijk|women-tennis-serena-williams":0.991071957115395,"men-soccer-gianluigi-donnarumma|women-tennis-serena-williams":1.1253006334649547,"men-cricket-virat-kohli|women-tennis-serena-williams":1.0335055025383966,"men-tennis-carlos-alcaraz|women-tennis-serena-williams":0.9605483242489099,"men-soccer-cristiano-ronaldo|women-tennis-serena-williams":1.0101622219582642,"women-tennis-coco-gauff|women-tennis-serena-williams":0.981330156132006,"men-gridiron-saquon-barkley|women-tennis-serena-williams":0.9655144731357459,"men-tennis-rafael-nadal|women-tennis-serena-williams":1.0516136095923718,"men-basketball-lebron-james|women-tennis-serena-williams":0.9399359995098283,"women-basketball-aja-wilson|women-tennis-serena-williams":0.9611153849803811,"men-basketball-shaquille-oneal|women-tennis-serena-williams":0.9358765781574665,"men-baseball-shohei-ohtani|women-tennis-serena-williams":1.2152011099566078,"men-basketball-stephen-curry|women-tennis-serena-williams":1.204247359997538,"men-soccer-lionel-messi|women-tennis-serena-williams":0.9731007212691215,"men-gridiron-tom-brady|women-tennis-serena-williams":1.153763820799096,"women-tennis-serena-williams|women-track-shacarri-richardson":0.9340104665601962,"men-track-usain-bolt|women-tennis-serena-williams":1.0324192630880404,"men-golf-tiger-woods|women-tennis-serena-williams":1.0527320292190636,"men-gridiron-travis-kelce|women-tennis-serena-williams":1.0355656907139428,"men-cricket-jasprit-bumrah|women-tennis-serena-williams":0.9772964123445973,"men-baseball-aaron-judge|women-tennis-serena-williams":1.0653485003549439,"men-baseball-mookie-betts|women-tennis-serena-williams":1.0891277777044264,"men-gridiron-odell-beckham-jr|women-tennis-serena-williams":1.0093792748574266,"men-basketball-yao-ming|women-tennis-serena-williams":0.9818557291347243,"men-basketball-yao-ming|men-soccer-erling-haaland":1.011593092164247,"men-basketball-yao-ming|men-soccer-virgil-van-dijk":1.0169317474588087,"men-basketball-yao-ming|men-soccer-gianluigi-donnarumma":0.9554435594485464,"men-basketball-yao-ming|men-cricket-virat-kohli":1.0415052729557726,"men-basketball-yao-ming|men-tennis-carlos-alcaraz":0.9985280464934025,"men-basketball-yao-ming|men-soccer-cristiano-ronaldo":1.0313567275179634,"men-basketball-yao-ming|women-tennis-coco-gauff":0.9842937557214789,"men-basketball-yao-ming|men-gridiron-saquon-barkley":1.0436645817786028,"men-basketball-yao-ming|men-tennis-rafael-nadal":1.0020136069579249,"men-basketball-lebron-james|men-basketball-yao-ming":0.97600301172879,"men-basketball-yao-ming|women-basketball-aja-wilson":1.019652250070738,"men-basketball-shaquille-oneal|men-basketball-yao-ming":0.935,"men-baseball-shohei-ohtani|men-basketball-yao-ming":1.055493798148666,"men-basketball-stephen-curry|men-basketball-yao-ming":1.0831250914137844,"men-basketball-yao-ming|men-soccer-lionel-messi":0.9999123314156535,"men-basketball-yao-ming|men-gridiron-tom-brady":0.9754049502253876,"men-basketball-yao-ming|women-track-shacarri-richardson":0.9578146545586206,"men-basketball-yao-ming|men-track-usain-bolt":0.9714010700942746,"men-basketball-yao-ming|men-golf-tiger-woods":0.9826428173928397,"men-basketball-yao-ming|men-gridiron-travis-kelce":0.9660452289371021,"men-basketball-yao-ming|men-cricket-jasprit-bumrah":1.0055774991904611,"men-baseball-aaron-judge|men-basketball-yao-ming":1.0603825810354528,"men-baseball-mookie-betts|men-basketball-yao-ming":1.0906247917114091,"men-basketball-yao-ming|men-gridiron-odell-beckham-jr":0.9525069153058794,"men-baseball-aaron-judge|men-tennis-rafael-nadal":0.982161,"men-baseball-mookie-betts|men-soccer-cristiano-ronaldo":0.971719,"men-gridiron-tom-brady|men-gridiron-travis-kelce":0.997687,"men-baseball-shohei-ohtani|men-tennis-carlos-alcaraz":0.994772,"men-baseball-shohei-ohtani|men-golf-tiger-woods":0.98185,"men-golf-tiger-woods|men-soccer-erling-haaland":1.00306,"men-soccer-gianluigi-donnarumma|men-tennis-carlos-alcaraz":1.00221,"men-gridiron-odell-beckham-jr|women-tennis-coco-gauff":1.024303,"men-golf-tiger-woods|men-gridiron-travis-kelce":1.009435,"men-basketball-shaquille-oneal|men-soccer-cristiano-ronaldo":0.965152,"men-soccer-lionel-messi|women-track-shacarri-richardson":0.999021,"men-baseball-mookie-betts|men-soccer-gianluigi-donnarumma":1.002016,"men-soccer-lionel-messi|men-soccer-virgil-van-dijk":0.985593,"men-tennis-rafael-nadal|women-basketball-aja-wilson":1.009537,"men-cricket-jasprit-bumrah|men-cricket-virat-kohli":0.988954,"men-baseball-shohei-ohtani|women-basketball-aja-wilson":0.997333,"men-basketball-shaquille-oneal|men-golf-tiger-woods":0.961322,"men-baseball-shohei-ohtani|women-tennis-coco-gauff":1.019951,"men-gridiron-saquon-barkley|men-soccer-erling-haaland":1.030228,"men-basketball-shaquille-oneal|men-soccer-gianluigi-donnarumma":1.005184,"men-gridiron-travis-kelce|women-track-shacarri-richardson":0.965856,"men-basketball-lebron-james|men-soccer-lionel-messi":1.007189,"men-golf-tiger-woods|men-tennis-carlos-alcaraz":0.993409,"men-cricket-virat-kohli|men-soccer-virgil-van-dijk":0.976784,"men-gridiron-saquon-barkley|men-soccer-lionel-messi":0.996734,"men-basketball-stephen-curry|men-soccer-lionel-messi":0.991596,"men-baseball-mookie-betts|men-gridiron-travis-kelce":1.000538,"men-golf-tiger-woods|men-soccer-cristiano-ronaldo":1.014011,"men-gridiron-odell-beckham-jr|men-soccer-lionel-messi":1.003766,"men-basketball-lebron-james|men-cricket-virat-kohli":1.010572,"men-tennis-rafael-nadal|men-track-usain-bolt":0.977398,"men-baseball-aaron-judge|men-soccer-virgil-van-dijk":1.001652,"men-gridiron-travis-kelce|women-basketball-aja-wilson":1.006275,"men-baseball-shohei-ohtani|men-basketball-stephen-curry":1.002318,"men-soccer-erling-haaland|men-soccer-lionel-messi":1.026353,"men-gridiron-travis-kelce|women-tennis-coco-gauff":0.994943,"men-cricket-jasprit-bumrah|men-track-usain-bolt":0.957925,"men-gridiron-saquon-barkley|men-tennis-carlos-alcaraz":0.992018,"men-gridiron-saquon-barkley|men-soccer-cristiano-ronaldo":0.982297,"men-golf-tiger-woods|men-soccer-gianluigi-donnarumma":0.98289,"men-baseball-aaron-judge|men-basketball-lebron-james":1.020456,"men-baseball-aaron-judge|men-basketball-stephen-curry":1.033591,"men-soccer-virgil-van-dijk|women-basketball-aja-wilson":0.987112,"men-baseball-aaron-judge|men-gridiron-saquon-barkley":0.945063,"men-cricket-virat-kohli|men-gridiron-tom-brady":0.990581,"men-basketball-shaquille-oneal|men-basketball-stephen-curry":1.017907,"men-baseball-mookie-betts|men-gridiron-odell-beckham-jr":1.028093,"men-cricket-virat-kohli|men-soccer-erling-haaland":0.995956,"men-tennis-rafael-nadal|women-tennis-coco-gauff":0.992569,"men-baseball-mookie-betts|men-gridiron-tom-brady":1.011355,"men-basketball-lebron-james|women-basketball-aja-wilson":0.993762,"men-gridiron-saquon-barkley|men-soccer-gianluigi-donnarumma":1.042012,"men-soccer-lionel-messi|men-tennis-carlos-alcaraz":0.995269,"men-baseball-shohei-ohtani|men-cricket-jasprit-bumrah":0.991498,"men-baseball-aaron-judge|men-soccer-erling-haaland":0.998589,"men-cricket-virat-kohli|men-tennis-carlos-alcaraz":1.023105,"men-gridiron-saquon-barkley|women-basketball-aja-wilson":0.997374,"men-soccer-lionel-messi|women-basketball-aja-wilson":0.997831,"men-baseball-mookie-betts|men-golf-tiger-woods":0.999585,"men-gridiron-travis-kelce|men-soccer-lionel-messi":1.017007,"men-soccer-cristiano-ronaldo|men-soccer-lionel-messi":0.99828,"men-soccer-virgil-van-dijk|men-track-usain-bolt":0.999675,"men-basketball-shaquille-oneal|men-cricket-jasprit-bumrah":1.012598,"men-baseball-mookie-betts|men-cricket-virat-kohli":0.992657,"men-basketball-stephen-curry|men-tennis-rafael-nadal":1.02521,"men-gridiron-tom-brady|women-tennis-coco-gauff":0.978781,"men-soccer-erling-haaland|women-basketball-aja-wilson":1.001342,"men-basketball-stephen-curry|men-soccer-gianluigi-donnarumma":1.007135,"men-baseball-mookie-betts|women-track-shacarri-richardson":0.982822,"men-basketball-lebron-james|women-track-shacarri-richardson":0.997749,"men-basketball-stephen-curry|men-track-usain-bolt":0.982503,"men-baseball-aaron-judge|men-tennis-carlos-alcaraz":1.014905,"men-gridiron-saquon-barkley|men-track-usain-bolt":0.990376,"men-soccer-virgil-van-dijk|women-tennis-coco-gauff":1.006663,"men-basketball-shaquille-oneal|men-cricket-virat-kohli":1.018455,"men-baseball-aaron-judge|women-basketball-aja-wilson":0.929419,"men-golf-tiger-woods|men-gridiron-tom-brady":1.0061,"men-baseball-mookie-betts|men-cricket-jasprit-bumrah":0.984177,"men-gridiron-odell-beckham-jr|men-soccer-virgil-van-dijk":0.986526,"men-baseball-aaron-judge|men-soccer-cristiano-ronaldo":0.992599,"men-gridiron-travis-kelce|men-tennis-rafael-nadal":1.005215,"men-tennis-carlos-alcaraz|women-basketball-aja-wilson":1.022509,"men-soccer-erling-haaland|men-track-usain-bolt":0.994316,"men-baseball-shohei-ohtani|women-track-shacarri-richardson":1.02412,"men-baseball-mookie-betts|women-tennis-coco-gauff":1.006741,"men-basketball-lebron-james|men-gridiron-odell-beckham-jr":0.956563,"men-gridiron-odell-beckham-jr|men-track-usain-bolt":0.988983,"men-cricket-jasprit-bumrah|men-soccer-gianluigi-donnarumma":1.006736,"men-soccer-cristiano-ronaldo|women-basketball-aja-wilson":0.990528,"men-baseball-shohei-ohtani|men-soccer-virgil-van-dijk":1.0132,"men-gridiron-tom-brady|men-soccer-lionel-messi":0.989294,"men-basketball-shaquille-oneal|women-track-shacarri-richardson":1.008365,"men-gridiron-odell-beckham-jr|men-gridiron-saquon-barkley":0.995789,"men-cricket-virat-kohli|men-golf-tiger-woods":0.992917,"men-basketball-lebron-james|men-soccer-gianluigi-donnarumma":1.00303,"men-basketball-shaquille-oneal|women-tennis-coco-gauff":0.981915,"men-golf-tiger-woods|women-track-shacarri-richardson":1.034288,"men-soccer-erling-haaland|women-tennis-coco-gauff":0.992853,"men-baseball-shohei-ohtani|men-basketball-lebron-james":0.978509,"men-baseball-shohei-ohtani|men-gridiron-odell-beckham-jr":0.984611,"men-gridiron-odell-beckham-jr|men-soccer-erling-haaland":1.014413,"men-baseball-shohei-ohtani|men-gridiron-saquon-barkley":1.008432,"men-tennis-carlos-alcaraz|men-track-usain-bolt":0.987176,"men-cricket-jasprit-bumrah|men-gridiron-travis-kelce":0.980125,"men-cricket-virat-kohli|men-gridiron-saquon-barkley":1.011231,"men-track-usain-bolt|women-basketball-aja-wilson":0.9958,"men-gridiron-travis-kelce|men-soccer-virgil-van-dijk":0.958248,"men-gridiron-tom-brady|men-tennis-rafael-nadal":1.014236,"men-soccer-cristiano-ronaldo|men-track-usain-bolt":0.991912,"men-tennis-carlos-alcaraz|women-tennis-coco-gauff":0.993331,"men-baseball-mookie-betts|men-soccer-lionel-messi":1.000527,"men-basketball-shaquille-oneal|men-gridiron-odell-beckham-jr":1.008397,"men-track-usain-bolt|women-tennis-coco-gauff":1.044489,"men-baseball-shohei-ohtani|men-soccer-erling-haaland":0.99041,"men-golf-tiger-woods|men-track-usain-bolt":1.000168,"men-soccer-gianluigi-donnarumma|women-track-shacarri-richardson":1.003164,"men-basketball-lebron-james|men-gridiron-travis-kelce":1.024341,"men-soccer-virgil-van-dijk|men-tennis-rafael-nadal":1.005678,"men-gridiron-saquon-barkley|men-gridiron-travis-kelce":1.010861,"men-baseball-aaron-judge|men-baseball-mookie-betts":1.018619,"men-soccer-cristiano-ronaldo|women-tennis-coco-gauff":1.010146,"men-basketball-stephen-curry|men-cricket-jasprit-bumrah":1.003214,"men-soccer-erling-haaland|men-soccer-virgil-van-dijk":1.008725,"men-cricket-virat-kohli|men-soccer-lionel-messi":0.985503,"men-baseball-shohei-ohtani|men-basketball-shaquille-oneal":0.99863,"men-gridiron-odell-beckham-jr|men-soccer-cristiano-ronaldo":0.985894,"men-soccer-cristiano-ronaldo|men-soccer-gianluigi-donnarumma":1.039917,"men-cricket-jasprit-bumrah|men-gridiron-tom-brady":0.988495,"men-baseball-shohei-ohtani|men-gridiron-travis-kelce":0.999512,"men-basketball-stephen-curry|men-tennis-carlos-alcaraz":1.012204,"men-baseball-mookie-betts|men-tennis-rafael-nadal":0.986149,"men-gridiron-saquon-barkley|men-tennis-rafael-nadal":1.013279,"men-cricket-jasprit-bumrah|men-golf-tiger-woods":0.927718,"men-gridiron-travis-kelce|men-soccer-erling-haaland":1.030689,"men-baseball-shohei-ohtani|men-soccer-cristiano-ronaldo":0.984469,"men-soccer-lionel-messi|men-track-usain-bolt":0.985272,"men-basketball-stephen-curry|women-basketball-aja-wilson":1.017669,"men-gridiron-tom-brady|men-soccer-virgil-van-dijk":1.002853,"men-gridiron-odell-beckham-jr|men-soccer-gianluigi-donnarumma":0.985663,"men-baseball-aaron-judge|men-cricket-virat-kohli":1.005468,"men-basketball-shaquille-oneal|men-gridiron-travis-kelce":1.04401,"men-basketball-shaquille-oneal|men-tennis-rafael-nadal":0.986488,"men-cricket-jasprit-bumrah|women-track-shacarri-richardson":0.960067,"men-basketball-stephen-curry|women-tennis-coco-gauff":1.000564,"men-soccer-erling-haaland|men-tennis-rafael-nadal":0.983549,"men-gridiron-travis-kelce|men-tennis-carlos-alcaraz":0.992462,"men-basketball-lebron-james|men-gridiron-tom-brady":1.003872,"men-baseball-shohei-ohtani|men-soccer-gianluigi-donnarumma":0.992578,"men-basketball-stephen-curry|men-gridiron-tom-brady":1.030917,"men-soccer-virgil-van-dijk|men-tennis-carlos-alcaraz":1.029895,"men-gridiron-saquon-barkley|men-gridiron-tom-brady":0.990662,"men-gridiron-travis-kelce|men-soccer-cristiano-ronaldo":0.982184,"men-gridiron-odell-beckham-jr|men-gridiron-travis-kelce":1.023735,"men-cricket-jasprit-bumrah|women-basketball-aja-wilson":0.958923,"men-gridiron-tom-brady|women-track-shacarri-richardson":1.002322,"men-baseball-mookie-betts|men-soccer-virgil-van-dijk":1.000078,"men-golf-tiger-woods|men-tennis-rafael-nadal":0.986558,"men-cricket-virat-kohli|women-basketball-aja-wilson":0.969634,"men-tennis-carlos-alcaraz|men-tennis-rafael-nadal":1.004339,"men-gridiron-tom-brady|men-soccer-erling-haaland":0.988602,"men-baseball-aaron-judge|men-track-usain-bolt":1.018367,"men-baseball-shohei-ohtani|men-soccer-lionel-messi":0.991103,"men-cricket-jasprit-bumrah|women-tennis-coco-gauff":0.953473,"men-baseball-mookie-betts|men-basketball-lebron-james":0.976763,"men-soccer-cristiano-ronaldo|men-tennis-rafael-nadal":0.997868,"men-gridiron-travis-kelce|men-soccer-gianluigi-donnarumma":0.998665,"men-basketball-shaquille-oneal|men-soccer-virgil-van-dijk":1.031856,"men-cricket-virat-kohli|women-track-shacarri-richardson":0.981774,"men-baseball-mookie-betts|men-basketball-stephen-curry":1.020423,"men-basketball-shaquille-oneal|men-soccer-lionel-messi":0.98136,"men-baseball-mookie-betts|men-gridiron-saquon-barkley":1.050008,"men-soccer-erling-haaland|men-tennis-carlos-alcaraz":1.001583,"men-soccer-gianluigi-donnarumma|men-tennis-rafael-nadal":1.009393,"men-basketball-lebron-james|women-tennis-coco-gauff":0.988113,"men-gridiron-odell-beckham-jr|men-gridiron-tom-brady":0.980957,"men-basketball-lebron-james|men-basketball-shaquille-oneal":0.99226,"men-gridiron-tom-brady|men-tennis-carlos-alcaraz":1.001369,"men-baseball-mookie-betts|men-soccer-erling-haaland":0.977583,"men-cricket-virat-kohli|men-soccer-cristiano-ronaldo":0.995566,"men-basketball-shaquille-oneal|men-gridiron-saquon-barkley":0.98181,"men-gridiron-tom-brady|women-basketball-aja-wilson":1.001128,"men-baseball-aaron-judge|men-baseball-shohei-ohtani":0.918374,"men-gridiron-tom-brady|men-soccer-cristiano-ronaldo":0.988215,"men-golf-tiger-woods|men-gridiron-odell-beckham-jr":1.005636,"men-cricket-jasprit-bumrah|men-soccer-lionel-messi":0.996794,"men-golf-tiger-woods|men-soccer-virgil-van-dijk":0.997683,"men-baseball-aaron-judge|men-basketball-shaquille-oneal":0.943807,"men-soccer-lionel-messi|men-tennis-rafael-nadal":1.008057,"men-cricket-virat-kohli|men-gridiron-odell-beckham-jr":1.009811,"men-soccer-gianluigi-donnarumma|men-soccer-lionel-messi":1.021235,"women-tennis-coco-gauff|women-track-shacarri-richardson":0.990067,"men-gridiron-odell-beckham-jr|women-track-shacarri-richardson":0.997159,"men-basketball-lebron-james|men-track-usain-bolt":0.992356,"men-basketball-shaquille-oneal|men-soccer-erling-haaland":0.975173,"men-baseball-mookie-betts|men-tennis-carlos-alcaraz":0.992997,"men-basketball-stephen-curry|men-golf-tiger-woods":1.027553,"men-gridiron-saquon-barkley|men-soccer-virgil-van-dijk":1.013241,"men-baseball-shohei-ohtani|men-cricket-virat-kohli":0.991639,"men-cricket-jasprit-bumrah|men-gridiron-odell-beckham-jr":0.962802,"men-golf-tiger-woods|men-gridiron-saquon-barkley":1.001402,"men-baseball-mookie-betts|women-basketball-aja-wilson":1.006817,"men-cricket-virat-kohli|men-soccer-gianluigi-donnarumma":1.026607,"men-cricket-jasprit-bumrah|men-tennis-rafael-nadal":0.974214,"men-basketball-shaquille-oneal|men-tennis-carlos-alcaraz":0.993338,"men-baseball-shohei-ohtani|men-track-usain-bolt":1.015723,"men-baseball-aaron-judge|men-soccer-gianluigi-donnarumma":1.009255,"men-basketball-shaquille-oneal|women-basketball-aja-wilson":0.99031,"men-basketball-stephen-curry|men-soccer-virgil-van-dijk":0.982822,"men-cricket-virat-kohli|men-gridiron-travis-kelce":0.974489,"men-basketball-lebron-james|men-tennis-rafael-nadal":0.987146,"men-basketball-shaquille-oneal|men-track-usain-bolt":0.988909,"men-soccer-gianluigi-donnarumma|women-basketball-aja-wilson":0.996348,"men-basketball-lebron-james|men-basketball-stephen-curry":1.010028,"men-soccer-gianluigi-donnarumma|men-soccer-virgil-van-dijk":0.989679,"men-basketball-stephen-curry|men-gridiron-saquon-barkley":0.99205,"men-baseball-aaron-judge|men-gridiron-travis-kelce":1.004936,"men-cricket-virat-kohli|men-tennis-rafael-nadal":0.97682,"men-golf-tiger-woods|women-basketball-aja-wilson":0.995967,"men-cricket-jasprit-bumrah|men-soccer-virgil-van-dijk":1.013302,"men-tennis-rafael-nadal|women-track-shacarri-richardson":0.971717,"men-basketball-stephen-curry|men-soccer-erling-haaland":1.013451,"men-golf-tiger-woods|women-tennis-coco-gauff":0.973734,"men-gridiron-travis-kelce|men-track-usain-bolt":0.988036,"men-basketball-lebron-james|men-cricket-jasprit-bumrah":1.00759,"men-soccer-gianluigi-donnarumma|men-track-usain-bolt":1.0262,"men-basketball-lebron-james|men-soccer-virgil-van-dijk":0.995474,"men-cricket-jasprit-bumrah|men-gridiron-saquon-barkley":1.040223,"men-baseball-aaron-judge|men-gridiron-odell-beckham-jr":1.021059,"men-soccer-erling-haaland|men-soccer-gianluigi-donnarumma":1.024994,"men-gridiron-saquon-barkley|women-tennis-coco-gauff":0.994498,"men-baseball-aaron-judge|men-gridiron-tom-brady":1.010102,"men-soccer-gianluigi-donnarumma|women-tennis-coco-gauff":0.999079,"men-cricket-jasprit-bumrah|men-soccer-erling-haaland":0.982188,"men-gridiron-odell-beckham-jr|men-tennis-rafael-nadal":1.029073,"men-basketball-lebron-james|men-gridiron-saquon-barkley":0.976954,"men-baseball-aaron-judge|men-golf-tiger-woods":1.02394,"men-basketball-stephen-curry|men-soccer-cristiano-ronaldo":0.971933,"men-soccer-virgil-van-dijk|women-track-shacarri-richardson":1.022214,"men-golf-tiger-woods|men-soccer-lionel-messi":0.986966,"men-baseball-shohei-ohtani|men-tennis-rafael-nadal":0.97138,"men-basketball-lebron-james|men-soccer-erling-haaland":0.998029,"men-baseball-aaron-judge|women-track-shacarri-richardson":1.003941,"men-soccer-lionel-messi|women-tennis-coco-gauff":1.009044,"men-cricket-jasprit-bumrah|men-tennis-carlos-alcaraz":1.014653,"men-basketball-stephen-curry|women-track-shacarri-richardson":1.03041,"men-gridiron-saquon-barkley|women-track-shacarri-richardson":0.987393,"men-soccer-cristiano-ronaldo|men-soccer-virgil-van-dijk":1.00912,"men-baseball-aaron-judge|men-cricket-jasprit-bumrah":0.994078,"men-cricket-jasprit-bumrah|men-soccer-cristiano-ronaldo":0.979046,"men-gridiron-tom-brady|men-track-usain-bolt":0.988528,"men-basketball-lebron-james|men-tennis-carlos-alcaraz":0.98565,"men-soccer-erling-haaland|women-track-shacarri-richardson":0.994113,"men-baseball-shohei-ohtani|men-gridiron-tom-brady":1.001829,"men-baseball-aaron-judge|women-tennis-coco-gauff":0.980361,"men-basketball-lebron-james|men-soccer-cristiano-ronaldo":0.989256,"men-baseball-mookie-betts|men-track-usain-bolt":1.051668,"men-basketball-stephen-curry|men-gridiron-odell-beckham-jr":0.971345,"men-cricket-virat-kohli|men-track-usain-bolt":0.965543,"men-basketball-shaquille-oneal|men-gridiron-tom-brady":1.011703,"men-soccer-cristiano-ronaldo|men-soccer-erling-haaland":0.997582,"men-track-usain-bolt|women-track-shacarri-richardson":0.958494,"women-basketball-aja-wilson|women-tennis-coco-gauff":0.994316,"men-tennis-carlos-alcaraz|women-track-shacarri-richardson":0.981438,"men-baseball-mookie-betts|men-baseball-shohei-ohtani":1.018063,"men-cricket-virat-kohli|women-tennis-coco-gauff":0.986061,"women-basketball-aja-wilson|women-track-shacarri-richardson":1.00684,"men-soccer-cristiano-ronaldo|women-track-shacarri-richardson":0.983377,"men-baseball-aaron-judge|men-soccer-lionel-messi":1.004925,"men-baseball-mookie-betts|men-basketball-shaquille-oneal":1.054528,"men-soccer-cristiano-ronaldo|men-tennis-carlos-alcaraz":0.999161,"men-gridiron-tom-brady|men-soccer-gianluigi-donnarumma":1.001975,"men-basketball-lebron-james|men-golf-tiger-woods":0.989402,"men-gridiron-odell-beckham-jr|men-tennis-carlos-alcaraz":0.990623,"men-basketball-stephen-curry|men-gridiron-travis-kelce":1.002825,"men-basketball-stephen-curry|men-cricket-virat-kohli":0.994926,"men-gridiron-odell-beckham-jr|women-basketball-aja-wilson":1.03597}; const duelPairStrikeOriginal=(a,b)=>{const key=[a.id,b.id].sort().join("|"),f=headBalanceDuelPairs[key]??1;return a.id<b.id?f:1/f;};
 // The active pair supplies deterministic tariffs; the same table is used by both seats, live and simulated.
 const duelPairStrike=(a,b)=>{const key=[a.id,b.id].sort().join("|"),factor=boostBasePair[key]??1;return duelPairStrikeOriginal(a,b)*(a.id<b.id?factor:1/factor);}; function setMovementTariffs(f,other){
  const a=f.athlete,b=other.athlete,table=typeof JAYO_MOVEMENT_BALANCE==='undefined'?null:JAYO_MOVEMENT_BALANCE;
  const duel=a.battleSize===1&&b.battleSize===1&&table;
  f.neutralUnits=duel?(table.neutral[a.id]||2):2;
  const key=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;
  f.reactionUnits=duel?(table.pairs[key]?.[a.id<b.id?0:1]||1.05):1.05;
 }
 function syncDistance(pair){const gap=distance(pair[0].arenaPos,pair[1].arenaPos);for(const f of pair){const other=pair[0]===f?pair[1]:pair[0];setMovementTariffs(f,other);const a=f.athlete;f.golfMatchupFactor=isTightEnd(a)&&a.battleSize===1?(a.matchupStrike?.[other.athlete.id]||1):a.id==="men-golf-tiger-woods"&&a.battleSize===1&&+(a.baseRating??a.rating)===8&&+(other.athlete.baseRating??other.athlete.rating)===8?(a.matchupStrike?.[other.athlete.id]||1.3)/1.3:1;if(a.battleSize===1&&+(a.baseRating??a.rating)===8&&+(other.athlete.baseRating??other.athlete.rating)===8){const k=[a.id,other.athlete.id].sort().join("|");f.golfMatchupFactor*=JAYO_MOVEMENT_BALANCE.pairStrike?.[k]?.[a.id]??1;}if(a.battleSize===1&&other.athlete.battleSize===1)f.golfMatchupFactor*=duelPairStrike(a,other.athlete);f.gap=gap;f.range=zone(inCircles(f,gap));f.moves=movesAtGap(f,gap);}return gap;}
 function startMovement(pair,gap=movement.start){
  gap=clamp(gap,movement.MIN,2*movement.R);const a=gap/2;pair[0].neutralCredit=pair[1].neutralCredit=0;
  pair[0].arenaPos={x:-Math.sqrt(.75)*a,z:.5*a};pair[1].arenaPos={x:Math.sqrt(.75)*a,z:-.5*a};return syncDistance(pair);
 }
 function placeFighter(next,old,other){next.neutralCredit=old.neutralCredit=0;next.arenaPos={...old.arenaPos};return syncDistance([next,other]);}
 // One swept segment constraint for both tactical turns and live defensive motion.
 function boundedPosition(a,b,vx,vz){
  const aa=vx*vx+vz*vz;if(!aa)return {...a};
  const roots=(x,z,r)=>{const d=x*vx+z*vz,c=x*x+z*z-r*r,disc=d*d-aa*c;if(disc<0)return null;const q=Math.sqrt(Math.max(0,disc));return [(-d-q)/aa,(-d+q)/aa];};
  let t=Math.max(0,Math.min(1,roots(a.x,a.z,movement.R)?.[1]??0));
  if(b){const x=a.x-b.x,z=a.z-b.z,inner=roots(x,z,movement.MIN);
   if(inner&&x*vx+z*vz<0&&inner[1]>0&&inner[0]>=-1e-7)t=Math.min(t,Math.max(0,inner[0]));}
  return {x:a.x+vx*t,z:a.z+vz*t};
 }
 function advanceTrackingPosition(shot,dx,dy){
  const x=shot.x,y=shot.y;
  if(shot.origin&&shot.opponentPos){
   const u=movement.DODGE,here={x:shot.origin.x+x*u,z:shot.origin.z+y*u},next=boundedPosition(here,shot.opponentPos,dx*u,dy*u);
   shot.x=(next.x-shot.origin.x)/u;shot.y=(next.z-shot.origin.z)/u;shot.position=next;
  }else{shot.x+=dx;shot.y+=dy;}
  shot.travel+=Math.hypot(shot.x-x,shot.y-y);
 }
 // Exact first intersection with the fixed arena rim or the opponent exclusion
 // disk. Unlike endpoint clamps this cannot tunnel through the opponent.
 function moveCandidate(actor,target,dx,dy,step){
  if(!ranged(actor)||!ranged(target)||!Number.isInteger(step)||step<1||step>maxSteps(actor)||![dx,dy].every(Number.isFinite))return null;
  const a=actor.arenaPos,b=target.arenaPos,n=Math.hypot(dx,dy),d=distance(a,b);if(!n||d<movement.MIN-1e-6)return null;
  const cost=actor.athlete.id==='men-soccer-gianluigi-donnarumma'&&step===2&&dy/n>.5&&d<=movement.MD?1:step;if(cost>actor.energy)return null;
  const ux=(b.x-a.x)/d,uz=(b.z-a.z)/d,agility=actor.athlete.agility,len=1.6125*step*clamp(1+.008*(agility-75),.8,1.2)*(dy/n>.5?(retreatStride[actor.athlete.id]||1):1);
  const vx=(-uz*dx-ux*dy)/n*len,vz=(ux*dx-uz*dy)/n*len,aa=vx*vx+vz*vz;
  const pos=boundedPosition(a,b,vx,vz),t=distance(a,pos)/len,gap=distance(pos,b);
  if(len*t<.12)return null;
  return {pos,gap,cost,dx,dy,step,travel:len*t,limited:t<.995,mode:Math.abs(dy/n)<.5?'side':dy<0?'advance':'retreat'};
 }
 // Continuous locomotion uses a geometric primitive; live and AI callers pay for actual accepted travel.
 // It uses the same swept arena/exclusion geometry as paid reactive defense.
 const freeMotionTuning=Object.freeze({speed:5.46,maxDt:.08,limpPressure:.55});
 function freeMove(actor,target,dx,dy,pressure,seconds,maxTravel=Infinity){
  if(!ranged(actor)||!ranged(target)||!available(actor)||!available(target)||![dx,dy,pressure,seconds].every(Number.isFinite))return null;
  const a=actor.arenaPos,b=target.arenaPos,n=Math.hypot(dx,dy),d=distance(a,b);if(!n||d<movement.MIN-1e-6||pressure<=0||seconds<=0)return null;
  const p=clamp(pressure,0,maxSteps(actor)===1?freeMotionTuning.limpPressure:1),ux=(b.x-a.x)/d,uz=(b.z-a.z)/d;
  const speed=freeMotionTuning.speed*clamp(1+.008*(actor.athlete.agility-75),.8,1.2)*(dy/n>.5?(retreatStride[actor.athlete.id]||1):1);
  const len=Math.min(maxTravel,speed*p*Math.min(seconds,freeMotionTuning.maxDt));if(len<=0)return null;let vx=(-uz*dx-ux*dy)/n*len,vz=(ux*dx-uz*dy)/n*len;
  // A held pure orbit follows a circular arc, not repeated outward tangents.
  // At the exclusion rim, first take a safe tangent until the swept chord clears it.
  if(Math.abs(dy/n)<1e-6){const angle=-dx/n*len/d,c=Math.cos(angle),s=Math.sin(angle);
   const q={x:b.x+(a.x-b.x)*c-(a.z-b.z)*s,z:b.z+(a.x-b.x)*s+(a.z-b.z)*c};
   if(d*Math.cos(angle/2)>=movement.MIN+1e-7){vx=q.x-a.x;vz=q.z-a.z;}
  }
  let pos=boundedPosition(a,b,vx,vz);
  // Near the outer wall, lateral input follows the FLOOR's tangent instead of
  // the opponent's orbit. This keeps full sideways speed even with an off-center
  // opponent. The arc stays on the current radius and its chord is swept against
  // the opponent, so there is no teleport, wall penetration, or collision bypass.
  const rad=Math.hypot(a.x,a.z),x=a.x+vx,z=a.z+vz,r=Math.hypot(x,z),lateral=dx/n,retreat=dy/n;
  const wallStrafe=(Math.abs(retreat)<1e-6&&rad>=movement.R-.12)||
   (retreat>=0&&rad>=movement.R-1e-5&&r>movement.R&&Math.abs(lateral)>1e-6);
  if(wallStrafe){
   const angle=-lateral*len/rad,c=Math.cos(angle),s=Math.sin(angle);
   pos=boundedPosition(a,b,a.x*c-a.z*s-a.x,a.x*s+a.z*c-a.z);
  }else if(r>movement.R&&rad>movement.R-.20){
   const q={x:x*movement.R/r,z:z*movement.R/r},slide=boundedPosition(a,b,q.x-a.x,q.z-a.z);
   if(distance(a,slide)>distance(a,pos))pos=slide;
  }
  const travel=distance(a,pos);if(travel<1e-7)return null;
  actor.arenaPos=pos;syncDistance([actor,target]);return {pos:{...pos},travel,dx,dy,pressure:p,gap:actor.gap};
 }
 // Movement credit is purchased in 2U blocks, then consumed by actual distance.
 // Unused credit expires when acting/switching; releasing/regrabbing the stick does not reset it.
 const neutralMovementTuning=Object.freeze({unitsPerEnergy:2});
 const neutralUnits=f=>f.neutralUnits||2;
 const neutralCredit=f=>clamp(Number(f.neutralCredit)||0,0,neutralUnits(f));
 const neutralMovementBudget=f=>neutralCredit(f)+Math.max(0,f.energy)*neutralUnits(f);
 const neutralCost=(f,travel)=>Math.max(0,Math.ceil((travel-neutralCredit(f)-1e-7)/neutralUnits(f)));
 function debitNeutral(f,travel){
  const cost=neutralCost(f,travel);if(cost>f.energy)throw Error('Neutral movement exceeds energy');
  f.neutralCredit=clamp(neutralCredit(f)+cost*neutralUnits(f)-travel,0,neutralUnits(f));f.energy-=cost;return cost;
 }
 function paidNeutralMove(actor,target,dx,dy,pressure,seconds){
  const budget=neutralMovementBudget(actor);if(budget<1e-7)return null;
  const moved=freeMove(actor,target,dx,dy,pressure,seconds,budget);if(!moved)return null;
  return {...moved,cost:debitNeutral(actor,moved.travel),credit:neutralCredit(actor)};
 }
 // The AI chooses a legal swept ground segment at the same distance tariff.
 function neutralCandidate(a,b,dx,dy,blocks){
  if(!ranged(a)||!ranged(b)||!Number.isInteger(blocks)||blocks<1||blocks>a.energy)return null;
  const n=Math.hypot(dx,dy);if(!n)return null;
  const d=distance(a.arenaPos,b.arenaPos),ux=(b.arenaPos.x-a.arenaPos.x)/d,uz=(b.arenaPos.z-a.arenaPos.z)/d,len=blocks*neutralUnits(a)+neutralCredit(a);
  const pos=boundedPosition(a.arenaPos,b.arenaPos,(-uz*dx-ux*dy)/n*len,(ux*dx-uz*dy)/n*len),travel=distance(a.arenaPos,pos),cost=neutralCost(a,travel);
  if(travel<.12||cost>a.energy)return null;
  return {pos,gap:distance(pos,b.arenaPos),cost,dx,dy,blocks,step:travel>1.6&&maxSteps(a)>1?2:1,travel,mode:Math.abs(dy/n)<.5?'side':dy<0?'advance':'retreat'};
 }
 function freePositionCandidates(a,b,still=false,dedup=true){
  const list=[{pos:a.arenaPos,gap:a.gap,cost:0,dx:0,dy:0,step:0}];if(still)return list;
  for(let blocks=1;blocks<=Math.max(0,a.energy-1);blocks++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const p=neutralCandidate(a,b,dx,dy,blocks);if(p&&(!dedup||!list.some(v=>distance(v.pos,p.pos)<.05)))list.push(p);
  }return list;
 }
 function previewFreeMovement(f,plan){if(!plan?.travel)return f;const a={...f,arenaPos:{...plan.pos},gap:plan.gap,range:zone(inCircles(f,plan.gap)),moves:movesAtGap(f,plan.gap)};debitNeutral(a,plan.travel);return a;}
 function commitFreePlan(actor,target,plan){if(!plan?.travel)return 0;const legal=neutralCandidate(actor,target,plan.dx,plan.dy,plan.blocks);
  if(!legal||distance(legal.pos,plan.pos)>1e-5||legal.cost!==plan.cost)throw Error('Illegal or stale paid movement');
  debitNeutral(actor,legal.travel);actor.arenaPos={...legal.pos};syncDistance([actor,target]);return legal.travel;
 }
 function positionCandidates(a,b,still=false,dedup=true){
  let list=[{pos:a.arenaPos,gap:a.gap,cost:0,dx:0,dy:0,step:0}];if(still)return list;
  for(let step=1;step<=maxSteps(a);step++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const p=moveCandidate(a,b,dx,dy,step);if(p&&(!dedup||!list.some(v=>distance(v.pos,p.pos)<.05)))list.push(p);
  }return list;
 }
 function previewMovement(f,plan){return !plan?.cost?f:{...f,arenaPos:plan.pos,energy:f.energy-plan.cost,gap:plan.gap,range:zone(inCircles(f,plan.gap)),moves:movesAtGap(f,plan.gap)};}
 function commitMovement(actor,target,plan){
  if(!plan?.cost)return 0;
  const legal=moveCandidate(actor,target,plan.dx,plan.dy,plan.step);
  if(!legal||distance(legal.pos,plan.pos)>1e-5||legal.cost!==plan.cost)throw Error('Illegal or stale movement');
  actor.energy-=legal.cost;actor.arenaPos={...legal.pos};syncDistance([actor,target]);return legal.cost;
 }
 function moveOnly(actor,target,plan){if(!plan?.cost)throw Error('Reposition requires movement');commitMovement(actor,target,plan);actor.guard=null;}
 // Fixed-distance setup remains available for regression and old callers.
 function setRange(pair,range){return startMovement(pair,movement.anchors[range]??6);}
 const travelCost=(f,r)=>Math.abs(r-f.range);
 const canReach=(f,r)=>ranged(f)&&Number.isInteger(r)&&r>=0&&r<3&&Math.abs(r-f.range)<=maxSteps(f);
 const atRange=(f,r)=>({...f,energy:f.energy-travelCost(f,r),range:r,moves:movesAtGap(f,movement.anchors[r])});
 const canUseFrom=(f,r,i)=>canReach(f,r)&&canUse(atRange(f,r),atRange(f,r).moves[i]);
 function travel(actor,target,r){if(r===undefined||r===actor.range)return 0;const plan=positionCandidates(actor,target).filter(p=>zone(p.gap)===r).sort((a,b)=>a.cost-b.cost)[0];return plan?commitMovement(actor,target,plan):0;}

 function ultimateMove(a){const cricket=a.sport==='cricket',h=a.id==='men-soccer-erling-haaland',k=a.id==='men-cricket-virat-kohli';return rangeMove(a,{...(a.signatureShot||{}),name:a.signatureShot?.name||(h?'Thunder Volley':k?"King’s Six":cricket?'Power Drive':isTennis(a)?'Match Point':'Power Finish'),type:'Attack',kind:'attack',ultimate:true,...(cricket&&a.role!=='Bowler'?{sixBalls:true}:{}),damage:tuning.ultimateDamage*strikeOf(a)*ratingProfile(a.rating).damage*damageScale(a.battleSize),acc:clamp(tuning.ultimateAcc+ratingProfile(a.rating).accuracy+athleteAccuracy(a),0,99),cost:3,mit:0,tag:a.signatureShot?.tag||'power',strong:[]});}
 const recoverGain=f=>Math.max(0,Math.min(tuning.recoverEnergy,8-f.energy));
 const recoverMove=()=>({name:'Recover',type:'Utility',kind:'recover',damage:0,acc:100,cost:0,mit:0,tag:'',strong:[]});
 const canUse=(f,m)=>!!f&&f.hp>0&&!f.withdrawn&&!!m&&(m.kind==='recover'?f.energy<8:m.type==='Attack'&&m.rangePower!==0&&m.cost<=f.energy&&(!m.ultimate||momentum(f)>=100));
 // An athlete's own version of a position move: a new name and flight, the same damage, cost and accuracy.
 const ownMoves={'men-gridiron-saquon-barkley':{'Halfback Pass':{move:'Breakout Run'}},'men-basketball-stephen-curry':{'Quick Release':{move:'Insane Handles'}},'men-basketball-shaquille-oneal':{'Turnaround':{move:'Shaq Pass'}},"men-cricket-jasprit-bumrah":{"Spiral Spin":{"move":"Short Bouncer","attack_type":"aerial"},"Thunder Yorker":{"move":"Thunder Yorker","attack_type":"ground"}},"men-baseball-mookie-betts":{"Home Run Blast":{"move":"Precision Homer","damage_or_counter_damage":"33","accuracy_pct":"84"},"Line Drive":{"move":"Gap Shot","damage_or_counter_damage":"28"},"Bunt Shot":{"move":"Safety Squeeze"}},"men-gridiron-odell-beckham-jr":{"Touchdown Spike":{"move":"High Point Spike","attack_type":"aerial"},"Reverse Pass":{"move":"Receiver Return"},"Crossing Route":{"move":"Route Cutter"}},'men-soccer-lionel-messi':{'Rocket Header':{move:'Dribble Shot',attack_type:'ground'}},
  'men-track-usain-bolt':{'Far Burst':{move:'Top-Speed Shockwave'},'Mid Burst':{move:'Sonic Burst'},'Close Burst':{move:'Velocity Strike'}},
  'women-track-shacarri-richardson':{'Far Burst':{move:'Finish-Line Flash'},'Mid Burst':{move:'Lightning Dash'},'Close Burst':{move:'Speed Mirage'}}};
 function buildMoves(a,moves){
  a=profileAthlete(a);if(ownMoves[a.id])moves=moves.map(m=>({...m,...ownMoves[a.id][m.move]}));
  const standard=moves.filter(m=>m.position===a.role&&m.sport===(moveSport[a.sport]||'Cricket')).map((m,i)=>{
   let mode=defModes[roles.indexOf(a.role)]?.[i-3],af=mode===0?1:mode===2?.5:0,bf=mode===1?1:mode===2?.5:0;
   let r=ratingProfile(a.rating);
   let dodge=i>=3&&evadeMoves.has(m.move), cricket=a.sport==='cricket';
   return {name:m.move,type:m.type,damage:+m.damage_or_counter_damage*strikeOf(a)*r.damage*(i>=3&&cricket?1.1:1)*damageScale(a.battleSize),acc:clamp(dodge?tuning.activeDodgeBase+.65*(a.agility-75)+(cricket?0:6)+r.defense+footballDodgeComp(a):+m.accuracy_pct+(i<3?r.accuracy+athleteAccuracy(a):.4*(a.agility-75)*af+(cricket?0:5*af)),0,99),cost:+m.energy_cost,mit:clamp(+m.base_defense_pct+r.defense+.6*(a.block-75)*bf+(cricket&&!isKeeper(a)?tuning.activeCricketBlockBonus*bf:0),0,95),tag:m.attack_type,strong:m.strong_defense_against.split(' / '),kind:dodge?'dodge':i>=3?'block':'attack'};
  });
  return [...standard.filter(m=>m.type==='Attack').map(m=>rangeMove(a,m)).map(m=>a.id===bombTuning.athlete&&m.name===bombTuning.move?{...m,bomb:true,damage:m.damage*bombTuning.damageScale}:m),a.id===bombTuning.athlete?{...ultimateMove(a),bomb:true}:ultimateMove(a),recoverMove()];
 }
 function mitigation(attack,guard){return clamp(guard.mit+(guard.strong.includes(attack.tag)?12:-12),0,95);}
 // Defensive outcomes require a player action, not a passive stat roll.
 function evadeChance(){return 0;}
 function blockChance(){return 0;}
 function blockStrength(attack,guard,defender){if(guard)return mitigation(attack,guard);if(!defender)return 0;if(isKeeper(defender))return clamp(48+.25*(defender.block-75)+(attack.tag==='power'?3:0)+ratingProfile(defender.rating).defense,0,78);return clamp((defender.sport==='cricket'?tuning.cricketBlockMit:tuning.soccerBlockMit)+(defender.sport==='cricket'?.22:.34)*(defender.block-75)+(attack.tag==='power'?3:0)+ratingProfile(defender.rating).defense+(defender.chaseBonus?tuning.chaseBlockMit:0),0,78);}
 function resolve(move,guard,random=Math.random,defender=null){
   if(move.kind==='recover')return {damage:0,hit:false,blocked:false,dodged:false,guard:null,recovered:true};
   if(move.type!=='Attack')throw new Error('Only attacks and Recover are legal');
   const accuracyRoll=random()*100,accurate=accuracyRoll<move.acc,six=sixVolley(move);
   if(!accurate)return {accurate:false,damage:0,hit:false,blocked:false,dodged:false,guard:null,...(six?{hitBalls:0}:{})};
   const dodge=evadeChance(move,guard,defender);
   if(dodge>0){const roll=random()*100;if(roll<dodge){
    // The dodge succeeds, but a Six can graze the evading opponent.
    const margin=roll/dodge,landed=six?(margin<.65?0:margin<.85?1:margin<.95?2:3):0;
    return {accurate:true,damage:move.damage*landed/6,hit:landed>0,blocked:false,dodged:true,guard:null,...(six?{hitBalls:landed,partialDodge:landed>0}:{})};
   }}
   const block=blockChance(move,guard,defender);
   const blocked=block>0&&random()*100<block;
   const landed=six&&!blocked?(accuracyRoll/move.acc>=.95?4:accuracyRoll/move.acc>=.90?5:6):6;
   return {accurate:true,damage:move.damage*(blocked?1-blockStrength(move,guard,defender)/100:1)*(six?landed/6:1),hit:true,blocked,dodged:false,guard:null,...(six?{hitBalls:landed,partialVolley:landed<6}:{})};
 }
 // V58: 360-degree active evasion, optimal distances and travel energy.
 const activeEvadeCost=1;
 const evadeDistances={'Rocket Header':.45,'Sweep Strike':.55,'Cannon Shot':.65,'Cover Drive':.70,'Curve Shot':.75,'Six Smash':.85,'Thunder Volley':.90,'King’s Six':.95};
 const lanes=['left','right','forward','backward'];
 const laneVector=placement=>placement==='left'?[-1,0]:placement==='right'?[1,0]:placement==='forward'?[0,-1]:[0,1];
 function activeMobility(f){return clamp((.78+(f.athlete.agility-65)*.014)*passiveDodgeFactor(f.hp)*(1+ratingProfile(f.athlete.rating).defense/100),.45,1.4);}
 function activeClearance(move){return evadeDistances[move.name]??(move.ultimate?.90:move.tag==='aerial'?.45:move.tag==='ground'?.55:move.tag==='precision'||move.tag==='deceptive'?.70:.65);}
 // Agility expands the distance affordable at each energy tier. Rating and
 // fatigue still affect movement speed via activeMobility independently.
 function evadeEfficiency(f){return clamp(1+((f?.athlete?.agility??75)-75)*.012,.78,1.25);}
 function evadeEnergyLimit(energy,f){const efficiency=evadeEfficiency(f);return energy>=3?1:energy>=2?Math.min(1,.8*efficiency):energy>=1?Math.min(1,.5*efficiency):0;}
 function evadeEnergyCost(distance,f){return distance<.12?0:distance<=evadeEnergyLimit(1,f)+1e-9?1:distance<=evadeEnergyLimit(2,f)+1e-9?2:3;}
 const attackPlacement=(random=Math.random)=>lanes[Math.min(3,Math.floor(random()*4))];
 function evadeDistanceQuality(move,distance){
  const optimal=activeClearance(move);
  return clamp(1-Math.abs(distance-optimal)/optimal,0,1);
 }
 function evadeRead(movement,placement){
  const x=Number(movement?.nx)||0,y=Number(movement?.ny)||0,len=Math.hypot(x,y)||1;
  const [ax,ay]=laneVector(placement);
  return clamp(-(x*ax+y*ay)/len,-1,1);
 }
 function evadeDirection(movement){
  const {nx:x=0,ny:y=0}=movement||{};
  const names=['right','backward-right','backward','backward-left','left','forward-left','forward','forward-right'];
  return names[(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8];
 }
 function activeEvadeChance(move,movement,placement){
  const distance=Number(movement?.distance)||0;
  if(distance<.12)return 0;
  const quality=evadeDistanceQuality(move,distance),read=evadeRead(movement,placement);
  // Opposite shot lane = best read; perpendicular = midpoint; same lane = weakest.
  // Dot product is rotation-invariant, so diagonals have no hidden axis penalty.
  const correct=.08+.77*quality,wrong=.025+.325*quality;
  return wrong+(correct-wrong)*(read+1)/2;
 }
 function activeEvadeResult(move,target,result,movement,placement,random=Math.random){
  const raw=Number(movement?.distance)||0,distance=Math.min(raw,evadeEnergyLimit(target.energy,target));
  if(target.guard||target.energy<activeEvadeCost||distance<.12)return result;
  const adjusted={...movement,distance,nx:(Number(movement.nx)||0)*distance/raw,ny:(Number(movement.ny)||0)*distance/raw};
  const chance=activeEvadeChance(move,adjusted,placement),direction=evadeDirection(adjusted);
  const attempt={...result,activeEvadeAttempt:true,evadeChance:chance,evadeDistance:distance,evadeDirection:direction,evadeCost:evadeEnergyCost(distance,target),evadeNX:adjusted.nx,evadeNY:adjusted.ny,attackPlacement:placement};
  if(!result.hit||result.dodged)return attempt;
  if(random()<chance)return {...attempt,damage:0,hit:false,blocked:false,dodged:true,activeEvade:true,activeDefense:true,...(sixVolley(move)?{hitBalls:0,partialDodge:false,partialVolley:false}:{})};
  // Partial SIX rewards the same optimal distance and directional read.
  if(sixVolley(move)){
   const quality=evadeDistanceQuality(move,distance),read=(evadeRead(adjusted,placement)+1)/2;
   const partialChance=.58*quality*(.45+.55*read);
   if(random()<partialChance){
    const avoid=clamp(1+Math.floor(quality*2+random()*2),1,5),hits=Math.max(1,(result.hitBalls??6)-avoid);
    const damage=move.damage*hits/6;
    if(damage<result.damage)return {...attempt,damage,hit:true,blocked:false,dodged:true,activeEvade:true,activeDefense:true,hitBalls:hits,partialDodge:true,partialVolley:false};
   }
  }
  return attempt;
 }
 // Both simulated sides use the same 25% eligible attempt model and uniform 360
 // direction, with distance jitter around the announced optimal distance.
 function modeledEvade(move,target,result,placement,random=Math.random){
  if(move.type!=='Attack'||target.hp<=0||target.guard||target.energy<activeEvadeCost||random()>=.25)return result;
  const batSetup=isBatCounter(target.athlete)&&target.energy>=1+counterEnergyCost(target)&&random()<.35;
  const desired=batSetup?.15+.15*random():activeClearance(move)*(.65+.70*random()),limit=Math.min(evadeEnergyLimit(target.energy,target),activeMobility(target));
  const distance=Math.min(limit,desired),angle=random()*Math.PI*2;
  return activeEvadeResult(move,target,result,{distance,nx:Math.cos(angle)*distance,ny:Math.sin(angle)*distance},placement,random);
 }
 // V58: sport-specific counter eligibility and block-based energy efficiency.
 const counterCost=2,counterDamageFraction=.40;
 const isTightEnd=a=>a?.sport==='nfl'&&a?.role==='Tight End';
 const tightEndCatch=(move,receiver,depth=0)=>(isTightEnd(receiver.athlete)||receiver.athlete.role==='Wide Receiver'||receiver.athlete.id==='men-baseball-mookie-betts')&&depth===0&&!move.bomb&&!sixVolley(move)&&['aerial','precision'].includes(move.tag);
 const isKeeper=a=>a?.role==='Goalkeeper'||a?.role==='Wicketkeeper';
 const isBatCounter=a=>a?.sport==='cricket'&&a.role!=='Bowler'&&!isKeeper(a);
 const counterEnergyCost=f=>(f?.athlete?.block??0)>=85?1:counterCost;
 const batSetupAllowed=(target,result)=>isBatCounter(target.athlete)&&result.activeEvadeAttempt&&result.evadeDistance>=.12&&result.evadeDistance<=.30+1e-9&&!result.activeEvade&&result.evadeCost===1;
 const canCounter=(target,move,result={})=>move?.type==='Attack'&&target?.hp>0&&(target.athlete.sport==='soccer'||isKeeper(target.athlete)||isBatCounter(target.athlete))&&target.energy>=(result.evadeCost||0)+counterEnergyCost(target)&&!target.guard&&(!result.activeEvadeAttempt||batSetupAllowed(target,result));
 function baseCounterWindow(target){const a=target.athlete;return clamp((140+(a.block-75)*1.15+(a.agility-75)*.8+(a.battleSize===1&&a.sport==='soccer'?28:0))*passiveDodgeFactor(target.hp)*(1+ratingProfile(a.rating).defense/100),60,215);}
 // Nominal attack difficulty is format-neutral. Higher block grants a longer response clock for a catch or return.
 function counterProfile(move,target,result={}){
  const power=clamp((move.damage/damageScale(target.athlete.battleSize)-16)/36,0,1);
  const accuracy=clamp(move.acc+(result.finisher?tuning.finisherAcc:0),0,99);
  const precision=clamp((accuracy-70)/29,0,1);
  const difficulty=.65*power+.35*precision;
  const baseFlightMs=Math.round((1500-650*difficulty)*(move.flightFactor||1));
  const tickerScale=.55+.006*clamp(target.athlete.block??75,0,100);
  return {difficulty,baseFlightMs,tickerScale,flightMs:Math.round(baseFlightMs*tickerScale),windowMs:Math.round(clamp((baseCounterWindow(target)+(isKeeper(target.athlete)?(.9*((target.athlete.catching??95)-75)):0)*passiveDodgeFactor(target.hp))*(1-.30*difficulty)*1.25*(result.chase?1.05:1),55,270))};
 }
 function counterWindow(target,move,result={}){return move?counterProfile(move,target,result).windowMs:Math.round(baseCounterWindow(target));}
 function resolveCounter(move,target,result,errorMs){
  if(!canCounter(target,move,result)||!Number.isFinite(errorMs))return result;
  const width=counterWindow(target,move,result);
  const attempt={...result,counterAttempt:true,counterCostPaid:counterEnergyCost(target),counterError:Math.round(errorMs),counterInWindow:Math.abs(errorMs)<=width/2};
  if(!(result.accurate??result.hit))return attempt;
  if(isKeeper(target.athlete)){
   const error=Math.abs(errorMs)/width;
   if(error<=.5)return {...attempt,catchOutcome:'perfect',damage:0,hit:true,blocked:false,dodged:false,activeDefense:false,partialDodge:false,partialVolley:false};
   if(result.hit&&result.damage>0&&error<=.85)return {...attempt,catchOutcome:error<=.68?'partial':'deflect',damage:result.damage*(error<=.68?.5:.75),dodged:false,blocked:false,partialDodge:false,partialVolley:false,activeDefense:false};
   return attempt;
  }
  if(!attempt.counterInWindow)return attempt;
  const damage=move.damage*counterDamageFraction;
  return {...attempt,countered:true,counterDamage:damage,damage:0,hit:true,blocked:false,dodged:false,activeDefense:false,partialDodge:false,partialVolley:false};
 }
 // Equal model skill: 55% attempt rate; at BLK 75, uniformly distributed +/- 230ms error.
 // A slower ticker narrows timing uncertainty inversely. Measured human taps stay raw.
 const counterAttemptRate=.55,counterBaseErrorMs=230;
 const counterErrorRadius=timing=>counterBaseErrorMs/(timing?.tickerScale??1);
 function counterTiming(random=Math.random,timing){const radius=counterErrorRadius(timing);return random()<counterAttemptRate?((random()*2-1)*radius):null;}
 function modeledCounterOdds(timing){
  const radius=counterErrorRadius(timing),at=f=>counterAttemptRate*clamp(f*timing.windowMs/radius,0,1);
  const perfect=at(.5),partial=at(.68)-perfect,deflect=at(.85)-at(.68);
  return {perfect,partial,deflect,keeperMitigation:perfect+.5*partial+.25*deflect};
 }
 function modeledCounter(move,target,result,random=Math.random){
  if(!canCounter(target,move,result))return result;
  const timing=counterProfile(move,target,result);
  return resolveCounter(move,target,result,counterTiming(random,timing));
 }
 function attackContext(actor,target,move){
  const finisher=move.type==='Attack'&&actor.athlete.id==='men-soccer-erling-haaland'&&activeSignature(actor,target);
  const chase=move.type==='Attack'&&target.athlete.id==='men-cricket-virat-kohli'&&activeSignature(target,actor);
  const base=finisher&&move.rangePower!==0?{...move,acc:clamp(move.acc+tuning.finisherAcc,0,99)}:move;
  const m=move.type==='Attack'&&injuryPenalties(actor).accuracy>0?{...base,acc:injuryAccuracy(actor,base.acc)}:base;
  return {m:BoostRuntime.tax(actor,m),g:null,d:{...target.athlete,hp:target.hp},finisher,chase};
 }
 function resolveTurn(actor,target,move,random=Math.random){
  if(!canUse(actor,move))throw new Error('Move is unavailable');
  const {m,g,d,finisher,chase}=attackContext(actor,target,move);
  const result=resolve(m,g,random,d);return {...result,finisher,chase,activeDefense:!!g&&(result.dodged||result.blocked)};
 }
 // Shared continuous-contact engine. Normalized arena units; fixed ticks are
 // used by both the browser and Monte Carlo tests. No independent passive defense roll.
 const trackingTuning={ownerSkillBlend:.79,ticks:20,lockFraction:.52,contactFraction:.80,directRadius:0.12,outerRadius:0.41,
  baseTrack:2.5,accuracyTrack:4.0,moveSpeed:.90,agilitySpeed:.009,returnFraction:.40,burstBallReturn:.25,returnSpeed:.93,minReturnFlight:750,returnDirectRadius:.065,returnOuterRadius:.55,returnWindowBoost:110,rallyGreenWindowScale:1.05,soccerRallyGreenWindowScale:1.15,soccerInterceptReach:.065,soccerReturnWindowScale:1.15,lateCaptureEnabled:true,firstSoccerGreenScale:1.10,firstCricketGreenScale:1.13,firstSoccerOuterScale:1.08,returnVolleyCost:1,initialVolleyCost:1,returnAccuracyBonus:0,returnLockFraction:.52,powerThreshold:20,powerFull:36,powerVolleyCap:150,deflectResidual:0.28,blockResidualSlope:.003,returnVolleySlope:1.1,powerCapMode:1,powerSixFactor:1,initialCleanBase:235,initialCleanVolleySlope:1.2,initialDeflectBase:300,initialDeflectBlockSlope:4.8,initialGreenModeScale:0.55,firstDeflectCost:-1,lateDodgeSpeed:0.2,duelLateDodgeScale:1.55,eliminationLateDodgeScale:0.15,rotationLateDodgeScale:1.4,commitRisk:0.25,
  firstWindow:185,duelWindowAdjustment:-20,eliminationWindowAdjustment:25,rotationWindowAdjustment:-25,blockWindow:1.5,windowScale:.96,trackingAttempt:.68,travelCostThreshold:.10,returnMinWindow:85,
  duelBlockWindow:2.6,duelMobilityScale:0.38,eliminationMobilityScale:1.80,rotationMobilityScale:0.6,teamReactionBonus:.03,reactionBase:.48,reactionSkill:0,reactionJitter:.12,reactionJitterSkill:.075,directionBlend:.55,dodgeControl:.40,spreadHit:.075,spreadMiss:.62,moveEnergyCost:1};
 // Goalkeepers: a catch cannot be returned for damage like a volley, so it gets a green window in line
 // with field players and pays out energy and ultimate charge instead.
 const keeperTuning={greenWindowScale:2,catchEnergy:2,catchMomentum:10};
 // Donnarumma's Power Punt is a bomb: it hangs, locks its landing spot early, then drops on a wide blast
 // zone. It takes a full, well-timed run to clear and the volley window is much tighter.
 // His ultimate is the same punt, only more so: longer in the air, a wider blast and the ultimate's damage.
 const bombTuning={athlete:'men-soccer-gianluigi-donnarumma',move:'Power Punt',flightMs:1650,lockFraction:.42,directRadius:.20,outerRadius:.70,cleanScale:.55,damageScale:1.03,ultimate:{flightMs:2150,lockFraction:.40,directRadius:.24,outerRadius:.78,cleanScale:.80}};
 const bombOf=move=>move.ultimate?bombTuning.ultimate:bombTuning;
 // Defenders slide. On low and straight shots a slide reaches further, gives a wider green window and
 // hooks the ball straight back like any volley. It cannot reach a high ball, and a mistimed slide
 // leaves him on the ground, so the hit does more damage. High balls hang, so he gets away from them faster instead, except bomb punts.
 const slideTuning={role:'Defender',reach:.10,greenScale:1.15,missRisk:.4,highSpeed:1.05};
 const canSlide=(athlete,move)=>athlete?.role===slideTuning.role&&!!move&&move.tag!=='aerial'&&!move.bomb;
 // Haaland and Ronaldo head a volley when the ball reaches him at head height. Nothing is rolled: it is where the ball arrives
 // against where they stand. `height` is ball centre above his chest, in arena units (.10 is his shoulders, .56
 // his forehead); `side` is how far to either side his head can still meet it. `rise` is the shape of the shot: lobs and punts
 // drop in from above, skimming shots stay down. The return is driven flat at the opponent's feet: it arrives sooner
 // (`flight`) for the same damage. A burst is headed only when a single ball is left.
 const headerTuning={athlete:'men-soccer-erling-haaland',athletes:['men-soccer-erling-haaland','men-soccer-cristiano-ronaldo'],height:.10,side:.34,rise:{aerial:.10,bomb:.12,ground:-.20},flight:.70};
 function headerArrival(shot){
  const t=headerTuning,m=shot.move,balls=sixVolley(m)?shot.contact?.hitBalls??6:m.balls||1;
  if(!t.athletes.includes(shot.receiver.athlete.id)||balls>1)return false;
  const rise=m.bomb?t.rise.bomb:t.rise[m.tag]||0;
  return (shot.y-shot.aimY)*.75+rise>=t.height&&Math.abs(shot.aimX-shot.x)<=t.side;
 }
 // Return fatigue: a volley costs 1 energy, then 2, then 3 for each one tried in a row, hit or miss.
 // A clean dodge clears it and Recover takes one step off. Attacking does not, or it would never build up.
 const fatigueTuning={energyStep:1,maxSteps:2,recoverSteps:1};
 const volleyCostNext=f=>trackingTuning.initialVolleyCost+fatigueTuning.energyStep*(f?.volleyFatigue||0);
 // Tracker: the more accurate the shot, the further it aims ahead of a runner, so running one way from the kick meets the
 // ball. It locks where it is aimed at lockMs; standing until then, or cutting back as it locks, leaves it behind.
 // Seconds of lead at 65% accuracy or less, and at 100%; returned volleys the same. High balls lead less. A bomb locks
 // early and is aimed at a wide area, so it needs more. Checked for every athlete by qa/balance/check.cjs.
 const trackerTuning={leadMin:.36,leadMax:.56,highShot:.7,bomb:1.2,returned:1};
 function trackerLead(move,depth=0){
  const t=trackerTuning;
  return (t.leadMin+(t.leadMax-t.leadMin)*clamp((move.acc-65)/35,0,1))*(depth?t.returned:move.bomb?t.bomb:move.tag==='aerial'?t.highShot:1);
 }
 const trackingLane=(r=Math.random)=>r()*Math.PI*2;
 const rallyCalibrationByMode=Object.freeze({"duel":{"firstSoccerGreenScale":1.475,"firstCricketGreenScale":1.465,"firstSoccerOuterScale":1.22,"rallyGreenWindowScale":0.93,"soccerRallyGreenWindowScale":1.03},"elimination":{"firstSoccerGreenScale":1.42,"firstCricketGreenScale":1.46,"firstSoccerOuterScale":1.15,"rallyGreenWindowScale":0.98,"soccerRallyGreenWindowScale":1.07},"rotation":{"firstSoccerGreenScale":1.42,"firstCricketGreenScale":1.44,"firstSoccerOuterScale":1.18,"rallyGreenWindowScale":0.98,"soccerRallyGreenWindowScale":1.07}});
 function trackingProfile(move,receiver,depth=0,chase=false){
  const a=receiver.athlete,volley=Number.isFinite(a.volley)?a.volley:volleyPrior(a),physical=ratingProfile(a.rating).defense/100;
  const rallyMode=a.battleSize===1?'duel':a.battleRules==='elimination'?'elimination':'rotation';
  const rallyCalibration=rallyCalibrationByMode[rallyMode];
  const difficulty=clamp((move.damage/damageScale(a.battleSize)-16)/36,0,1);
  const flightMs=Math.max(trackingTuning.minReturnFlight,Math.round((move.initialFlightMs??(move.bomb&&depth===0?bombOf(move).flightMs:(1450-380*difficulty)*(move.flightFactor||1)))*Math.pow(trackingTuning.returnSpeed,depth)),depth===0&&move.range!==undefined?rangeTuning.minFlight:0);
  const bomb=!!move.bomb&&depth===0,punt=bombOf(move),slide=canSlide(a,move),high=a.role===slideTuning.role&&!slide;
  const windupMs=depth===0?450:0;
  const modeAdjust=a.battleSize===1?trackingTuning.duelWindowAdjustment:a.battleRules==='elimination'?trackingTuning.eliminationWindowAdjustment:trackingTuning.rotationWindowAdjustment;
  const legacyWindow=(trackingTuning.firstWindow+modeAdjust+(trackingTuning.blockWindow+(a.battleSize===1?trackingTuning.duelBlockWindow:0))*(a.block-75)+(isKeeper(a)?12:0))*(1+physical)*(chase?1.05:1)*Math.pow(trackingTuning.windowScale,depth)+(depth?trackingTuning.returnWindowBoost:0);
  const outer=depth?legacyWindow:(trackingTuning.initialDeflectBase+modeAdjust+trackingTuning.initialDeflectBlockSlope*(a.block-75)+(isKeeper(a)?12:0))*(1+physical)*(chase?1.05:1);
  const fieldSoccer=a.sport==='soccer'&&!isKeeper(a);
  const modeAccess=({duel:2.15,rotation:2.4,elimination:1.3})[rallyMode]; const rawWindowMs=Math.round(clamp(outer*modeAccess*(fieldSoccer?(depth?trackingTuning.soccerReturnWindowScale:rallyCalibration.firstSoccerOuterScale):1),trackingTuning.returnMinWindow,(depth?320:380)*modeAccess));
  // A contact cue must always precede the start of the timing window.
  const windowMs=Math.min(rawWindowMs,Math.floor(2*(flightMs*(1-trackingTuning.contactFraction)-10)));
  // Block controls the generous amber deflection window. Volley determines
  // clean-return timing, compressed by shot power.
  const impactDamage=move.damage/damageScale(a.battleSize)*(sixVolley(move)?trackingTuning.powerSixFactor:1);
  const pressure=depth?0:clamp((impactDamage-trackingTuning.powerThreshold)/Math.max(1,trackingTuning.powerFull-trackingTuning.powerThreshold),0,1);
  const normalClean=(trackingTuning.initialCleanBase+modeAdjust*trackingTuning.initialGreenModeScale+trackingTuning.initialCleanVolleySlope*(volley-75))*(1+physical)*(chase?1.05:1);
  const powerClean=normalClean+(Math.min(normalClean,trackingTuning.powerVolleyCap)-normalClean)*pressure;
  const returnClean=windowMs+trackingTuning.returnVolleySlope*(volley-a.block);
  const volleyWindowMs=Math.max(40,Math.min(windowMs,Math.round(depth?returnClean:powerClean*modeAccess*(bomb?punt.cleanScale:move.cleanScale||1))));
  const totalMs=windupMs+flightMs+Math.ceil(windowMs*.55);
  const lockMs=windupMs+flightMs*(depth?trackingTuning.returnLockFraction:bomb?punt.lockFraction:move.lockFraction||trackingTuning.lockFraction),contactMs=windupMs+flightMs*trackingTuning.contactFraction;
  // Timing cue appears when contact is classified, before the center of the volley window.
  const centerMs=windupMs+flightMs;
  const speed=clamp((trackingTuning.moveSpeed+trackingTuning.agilitySpeed*(a.agility-75)*(a.battleSize===1?trackingTuning.duelMobilityScale:a.battleRules==='elimination'?trackingTuning.eliminationMobilityScale:trackingTuning.rotationMobilityScale))*(1+physical)*(.78+.22*passiveDodgeFactor(receiver.hp))*(high&&!bomb?slideTuning.highSpeed:1),.42,1.55);
  return {depth,windupMs,flightMs,totalMs,windowMs,volleyWindowMs,slide,greenWindowScale:(isTennis(a)&&a.battleSize===3?tennisTuning.teamGreenScale:1)*(isKeeper(a)?(depth?1:keeperTuning.greenWindowScale):tightEndCatch(move,receiver,depth)?(1+clamp((a.catching??85)-75,0,25)*.015):(slide?slideTuning.greenScale:1)*(a.sport==='soccer'?rallyCalibration.soccerRallyGreenWindowScale*(depth?1:rallyCalibration.firstSoccerGreenScale):rallyCalibration.rallyGreenWindowScale*(depth?1:rallyCalibration.firstCricketGreenScale))),pressure,lockMs,contactMs,centerMs,speed,
    lead:trackerLead(move,depth),trackRate:trackingTuning.baseTrack+trackingTuning.accuracyTrack*clamp((move.acc-65)/35,0,1),
    directRadius:depth?trackingTuning.returnDirectRadius:bomb?punt.directRadius:trackingTuning.directRadius,outerRadius:depth?trackingTuning.returnOuterRadius:bomb?punt.outerRadius:trackingTuning.outerRadius,
    interceptRadius:(depth?trackingTuning.returnOuterRadius:bomb?punt.outerRadius:trackingTuning.outerRadius)+(fieldSoccer&&!bomb?trackingTuning.soccerInterceptReach*clamp((a.agility-65)/20,.25,1.25):0)+(slide?slideTuning.reach:0)};
 }
 function trackingStart(move,receiver,{depth=0,placement='left',random=Math.random,chase=false,opponentPos=null}={}){
  const p=trackingProfile(move,receiver,depth,chase),[lx,ly]=laneVector(placement),angle=trackingLane(random);
  // Accuracy is both tracking responsiveness and shot dispersion. Inaccurate attempts
  // are visibly off-target but a moving receiver could still collide with the trajectory.
  const accurate=random()*100<move.acc;
  const spread=accurate?trackingTuning.spreadHit*Math.sqrt(random()):trackingTuning.spreadMiss*(.9+.3*random());
  const biasX=lx*.035+Math.cos(angle)*spread,biasY=ly*.035+Math.sin(angle)*spread;
  return {profile:p,move,receiver,placement,accurate,biasX,biasY,x:0,y:0,aimX:biasX,aimY:biasY,travel:0,t:0,contact:null,origin:receiver.arenaPos?{...receiver.arenaPos}:null,position:receiver.arenaPos?{...receiver.arenaPos}:null,opponentPos:opponentPos?{...opponentPos}:null,wall:!opponentPos&&receiver.arenaPos&&receiver.gap<=movement.MIN+.05?{x:.6,y:-.8}:null};
 }
 function trackingVolleyCost(shot){return ((shot.profile.depth?trackingTuning.returnVolleyCost:trackingTuning.initialVolleyCost)||counterEnergyCost(shot.receiver))+fatigueTuning.energyStep*(shot.receiver.volleyFatigue||0);}
 function trackingGeometry(p,separation){
  const zone=separation<=p.directRadius?'direct':separation>=p.outerRadius?'miss':'glancing';
  const rimQuality=clamp((separation-p.directRadius)/(p.outerRadius-p.directRadius),0,1);
  const intercept=zone==='miss'&&separation<(p.interceptRadius??p.outerRadius);
  const tone=zone==='direct'?'red':intercept?'reach':zone==='miss'?'clear':rimQuality<.5?'amber':'green';
  const cleanWindowMs=Math.max(40,Math.min(p.windowMs,Math.round(p.volleyWindowMs*(.85+.30*rimQuality)*(p.greenWindowScale??1))));
  return {zone,intercept,rimQuality,tone,cleanWindowMs};
 }
 // How many balls of a six-ball burst are still coming at this distance from the aim point.
 function burstHits(p,separation){
  if(separation<=p.directRadius)return 6;if(separation>=p.outerRadius)return 0;
  const fraction=clamp(1-(separation-p.directRadius)/(p.outerRadius-p.directRadius),.15,.85);
  return Math.max(1,Math.min(5,Math.round(fraction*6)));
 }
 // Defensive travel uses the actual swept distance and available energy. 3v3 retains the original 1-energy tariff.
 const reactionUnits=f=>f.reactionUnits||1.05;
 const reactionBudget=f=>f.energy*reactionUnits(f)<trackingTuning.travelCostThreshold?0:Math.min(1.05,.65+.13*f.energy,f.energy*reactionUnits(f));
 const trackingMovementPrice=shot=>Math.min(shot.receiver.energy,Math.ceil((reactionBudget(shot.receiver)-1e-8)/reactionUnits(shot.receiver)));
 function classifyTracking(shot){
  const p=shot.profile,separation=Math.hypot(shot.aimX-shot.x,shot.aimY-shot.y);
  const geometry=trackingGeometry(p,separation),{zone}=geometry;
 const fraction=zone==='direct'?1:zone==='miss'?0:clamp(1-(separation-p.directRadius)/(p.outerRadius-p.directRadius),.15,.85);
  const movementCost=shot.travel>=trackingTuning.travelCostThreshold?Math.min(shot.receiver.energy,Math.ceil((shot.travel-1e-8)/reactionUnits(shot.receiver))):0;
  const hitBalls=sixVolley(shot.move)?burstHits(p,separation):null;
  shot.contact={...geometry,separation,movementCost,fraction:hitBalls===null?fraction:hitBalls/6,hitBalls,canVolley:(zone==='glancing'||geometry.intercept)&&shot.receiver.energy-movementCost>=trackingVolleyCost(shot)};
  if(shot.initialCanVolley===undefined)shot.initialCanVolley=shot.contact.canVolley;
  shot.everCanVolley=!!(shot.everCanVolley||shot.contact.canVolley);
  return shot.contact;
 }
 function trackingCommit(shot){if(!shot.contact?.canVolley||shot.t>shot.profile.centerMs+shot.profile.windowMs/2)return false;shot.committed=true;return true;}
 // At CLOSE a runner can't enter the other fighter's circle: running at the wall slides along it. `wall` points into the circle.
 function alongWall(x,y,w){const into=w?x*w.x+y*w.y:0;if(into<=0)return {x,y};const a=x-into*w.x,b=y-into*w.y,k=Math.min(3,Math.hypot(x,y)/(Math.hypot(a,b)||1));return {x:a*k,y:b*k};}
 function trackingLateStep(shot,input,elapsedMs){
  if(!shot.contact||shot.committed)return shot;
  const p=shot.profile,until=Math.min(p.centerMs,Math.max(shot.t,elapsedMs));if(until<=shot.t)return shot;
  const dt=(until-shot.t)/1000,{x:ix,y:iy}=alongWall(Number(input?.x)||0,Number(input?.y)||0,shot.wall),len=Math.hypot(ix,iy);
  const budget=reactionBudget(shot.receiver);
  const step=Math.min(Math.max(0,budget-shot.travel),p.speed*trackingTuning.lateDodgeSpeed*(shot.receiver.athlete.battleSize===1?trackingTuning.duelLateDodgeScale:shot.receiver.athlete.battleRules==='elimination'?trackingTuning.eliminationLateDodgeScale:trackingTuning.rotationLateDodgeScale)*dt*Math.min(1,len));
  if(step>0&&len>0)advanceTrackingPosition(shot,step*ix/len,step*iy/len);
  shot.t=until;classifyTracking(shot);return shot;
 }
 function trackingStep(shot,input,elapsedMs){
  const p=shot.profile;if(shot.contact)return shot;
  const until=Math.min(p.contactMs,Math.max(shot.t,elapsedMs));if(until<=shot.t)return shot;
  const dt=(until-shot.t)/1000,{x:ix,y:iy}=alongWall(Number(input?.x)||0,Number(input?.y)||0,shot.wall),len=Math.hypot(ix,iy),oldX=shot.x,oldY=shot.y;
  const budget=reactionBudget(shot.receiver);
  const step=Math.min(Math.max(0,budget-shot.travel),p.speed*dt*Math.min(1,len));
  if(step>0&&len>0)advanceTrackingPosition(shot,step*ix/len,step*iy/len);
  // Tracking follows the athlete at a finite rate, then locks before impact.
  const trackingDt=Math.max(0,Math.min(until,p.lockMs)-shot.t)/1000;
  if(trackingDt>0){
   const alpha=1-Math.exp(-p.trackRate*trackingDt);
   const f=clamp(trackingDt/dt,0,1),x=oldX+(shot.x-oldX)*f,y=oldY+(shot.y-oldY)*f;
   // Where the runner will be, not where they are: this step's speed, carried forward by the lead.
   const lead=(p.lead||0)/dt,leadX=(shot.x-oldX)*lead,leadY=(shot.y-oldY)*lead;
   shot.aimX+=(x+leadX+shot.biasX-shot.aimX)*alpha;shot.aimY+=(y+leadY+shot.biasY-shot.aimY)*alpha;
  }
  shot.t=until;
  if(until>=p.contactMs-1e-7){classifyTracking(shot);}
  return shot;
 }
 function trackingResolve(shot,errorMs=null){
  if(!shot.contact)throw Error('Contact not classified');
  const {zone:originalZone,intercept,separation,movementCost,fraction:originalFraction,canVolley,hitBalls:originalHits}=shot.contact;
  const attempted=canVolley&&(shot.committed||Number.isFinite(errorMs)),clean=attempted&&Number.isFinite(errorMs)&&Math.abs(errorMs)<=(shot.contact.cleanWindowMs??shot.profile.volleyWindowMs)/2;
  const deflected=attempted&&!clean&&Number.isFinite(errorMs)&&Math.abs(errorMs)<=shot.profile.windowMs/2;
  const caught=clean&&(isKeeper(shot.receiver.athlete)||tightEndCatch(shot.move,shot.receiver,shot.profile.depth)),returned=clean&&!caught;
  // Reaching beyond the hit radius is voluntary: an uncommitted dodge is still a miss.
  // A failed reach still costs energy but cannot conjure damage beyond the hit radius.
  // Normal glancing contacts retain the existing commitment damage risk.
  const interceptAttempt=intercept&&attempted,zone=interceptAttempt&&(clean||deflected)?'glancing':originalZone;
  const fraction=originalFraction,hitBalls=originalHits;
  const risk=attempted&&!clean&&!deflected?1+trackingTuning.commitRisk*clamp((90-shot.receiver.athlete.block)/35,0,1)+(shot.profile.slide?slideTuning.missRisk:0):1;
  const residual=clamp(trackingTuning.deflectResidual+trackingTuning.blockResidualSlope*(75-shot.receiver.athlete.block),.12,.45);
  const remainingHits=hitBalls===null?null:clean?0:deflected?Math.max(0,Math.round(hitBalls*residual)):hitBalls;
  // The balls already dodged are gone: only the ones still coming can be sent back or land.
  // A reach just outside the burst catches the single nearest ball.
  const burst=hitBalls===null?null:{dodged:6-hitBalls,incoming:hitBalls,returned:returned?Math.max(1,hitBalls):0};
  const rawDamage=clean?0:shot.move.damage*(remainingHits===null?Math.min(1,fraction*(deflected?residual:risk)):Math.min(1,remainingHits/6*risk));
  const damage=BoostRuntime.defense(shot,rawDamage,deflected); return {header:returned&&headerArrival(shot),injuryRegion:shot.move.header&&damage>0?'leg':impactRegion(shot,{damage,zone,returned,caught}),zone,originalZone,intercept,interceptAttempt,initialCanVolley:shot.initialCanVolley,everCanVolley:shot.everCanVolley,separation,rimQuality:shot.contact.rimQuality,tone:shot.contact.tone,cleanWindowMs:shot.contact.cleanWindowMs,movementCost,travel:shot.travel,canVolley,attempted,errorMs:attempted&&Number.isFinite(errorMs)?errorMs:null,committed:attempted,risk,
   counterCost:attempted?(deflected&&trackingTuning.firstDeflectCost>=0?Math.min(trackingVolleyCost(shot),trackingTuning.firstDeflectCost):trackingVolleyCost(shot)):0,returned,caught,deflected,hitBalls:remainingHits,burst,
   damage,moved:movementCost>0,accurate:shot.accurate,position:shot.opponentPos&&shot.position?{...shot.position}:null};
 }
 function trackingPolicy(shot,random=Math.random,skill=null){
  const p=shot.profile,blend=trackingTuning.ownerSkillBlend;
  const skillValue=(key,neutral)=>neutral+((skill?.[key]??neutral)-neutral)*blend;
  const dirError=skillValue('directionError',180),dodgeError=skillValue('dodgeError',.35);
  const attempt=shot.receiver.energy>0&&random()<trackingTuning.trackingAttempt;
  // Human input and contact geometry are unchanged. The revised simulation-only
  // policy compresses owner defensive differences to account for the new attack skill axis.
  const raw=skillValue('counterErrorMs',230),skillRel=clamp((raw-120)/200,0,1);
  // Computer owners aim to go as the shot locks. The less skilled they are, the further off they are, early or late.
  const reaction=p.windupMs+Math.max(0,p.flightMs*(trackingTuning.reactionBase+(trackingTuning.reactionSkill+(shot.receiver.athlete.battleSize===3?trackingTuning.teamReactionBonus:0))*skillRel+(random()-.5)*(trackingTuning.reactionJitter+trackingTuning.reactionJitterSkill*skillRel)));
  const [lx,ly]=laneVector(shot.placement),angle=Math.atan2(-ly,-lx)+(random()*2-1)*(180+(dirError-180)*trackingTuning.directionBlend)*Math.PI/180;
  const strength=clamp(.80+(random()*2-1)*dodgeError*trackingTuning.dodgeControl,.25,1);
  return {input(t){if(!attempt||t<reaction)return {x:0,y:0};return {x:Math.cos(angle)*strength,y:Math.sin(angle)*strength};},
   timing(){return random()<skillValue('counterAttempt',.55)?(random()*2-1)*raw:null;}};
 }
 function trackingSimulate(shot,random=Math.random,skill=null,enabled=true){
  const policy=trackingPolicy(shot,random,skill),p=shot.profile;
  for(let i=1;i<=trackingTuning.ticks;i++)trackingStep(shot,enabled?policy.input(p.contactMs*(i-1)/trackingTuning.ticks):{x:0,y:0},p.contactMs*i/trackingTuning.ticks);
  let offered=shot.contact.canVolley,timing=enabled&&offered?policy.timing():null;
  if(Number.isFinite(timing)){trackingCommit(shot);}
  else if(enabled){for(let i=1;i<=5;i++){const t=p.contactMs+(p.centerMs-p.contactMs)*i/5;trackingLateStep(shot,policy.input(t),t);
    if(trackingTuning.lateCaptureEnabled&&!offered&&shot.contact.canVolley){offered=true;const attempt=policy.timing();if(Number.isFinite(attempt)&&p.centerMs+attempt>=t){timing=attempt;trackingCommit(shot);break;}}
  }}
  return trackingResolve(shot,timing);
 }
 // Timed attack release is separate from volley timing. It is applied once
 // to the initiated attack; a returned volley keeps its own contact mechanics.
 const attackTimingTuning={centerMs:700,perfectRadiusMs:100,goodRadiusMs:180,earlyLateRadiusMs:260,defaultErrorMs:275,skillErrorBlend:.25,attackReference:80,attackWindowSlope:.01,attackWindowMin:.8,attackWindowMax:1.2,streakCap:4,streakStep:.05};
 function attackTimingProfile(fighterOrAthlete=null){
  const t=attackTimingTuning,a=fighterOrAthlete?.athlete??fighterOrAthlete;
  const attack=a?athleteArchetype(a).effective.attack:t.attackReference;
  const scale=clamp(1+(attack-t.attackReference)*t.attackWindowSlope,t.attackWindowMin,t.attackWindowMax);
  return {attack,scale,centerMs:t.centerMs,perfectRadiusMs:Math.round(t.perfectRadiusMs*scale),goodRadiusMs:Math.round(t.goodRadiusMs*scale),earlyLateRadiusMs:Math.round(t.earlyLateRadiusMs*scale)};
 }
 function attackTiming(errorMs,previousStreak=0,fighterOrAthlete=null){
  const e=Number.isFinite(errorMs)?Math.abs(errorMs):Infinity,t=attackTimingTuning,window=attackTimingProfile(fighterOrAthlete);
  const quality=e<=window.perfectRadiusMs?'perfect':e<=window.goodRadiusMs?'good':e<=window.earlyLateRadiusMs?'early-late':'poor';
  const strength={perfect:1,good:.85,'early-late':.65,poor:.45}[quality],accuracyPenalty={perfect:0,good:3,'early-late':7,poor:12}[quality];
  const streak=quality==='perfect'?Math.min(t.streakCap,Math.max(0,Math.floor(previousStreak||0))+1):0;
  const boost=Math.max(0,streak-1)*t.streakStep;
  return {quality,errorMs:Number.isFinite(errorMs)?errorMs:null,attackRating:window.attack,perfectWindowMs:2*window.perfectRadiusMs,strength,accuracyPenalty,streak,boost,damageMultiplier:strength*(1+boost)};
 }
 function modeledAttackTiming(actor,random=Math.random,skill=null){
  const t=attackTimingTuning,spread=skill?.attackErrorMs??Math.max(1,t.defaultErrorMs+((skill?.counterErrorMs??230)-230)*t.skillErrorBlend);
  return attackTiming((random()*2-1)*spread,actor.attackStreak,actor);
 }
 function attackReleaseLabel(release){
  if(!release)return '';
  if(release.quality==='perfect')return release.streak>=4?'STREAK! +15%':release.streak>=2?'PERFECT X'+release.streak+'! +'+Math.round(release.boost*100)+'%':'PERFECT!';
  return release.quality==='good'?'GOOD · 85%':release.quality==='early-late'?(release.errorMs<0?'EARLY':'LATE')+' · 65%':'POOR · 45%';
 }
 function trackingExchangeStart(actor,target,move,release=null){
  const base=attackContext(actor,target,move).m; release=BoostRuntime.bonus(actor,move,release);
  const actual=release?{...base,damage:base.damage*release.damageMultiplier,acc:clamp(base.acc-release.accuracyPenalty,0,99)}:base;
  return {original:actual,baseDamage:base.damage,release,receiver:'target',depth:0,energy:{actor:clamp(actor.energy-move.cost+2,0,8),target:target.energy},
   volleyFatigue:{actor:actor.volleyFatigue||0,target:target.volleyFatigue||0},
   positions:ranged(actor)&&ranged(target)?{actor:{...actor.arenaPos},target:{...target.arenaPos}}:null,spent:{actor:0,target:0},returns:{actor:0,target:0},dodges:{actor:0,target:0},history:[],terminal:null};
 }
 function trackingExchangeShot(exchange,actor,target,random=Math.random,placement=attackPlacement(random)){
  const side=exchange.receiver,f=side==='actor'?actor:target,other=side==='actor'?target:actor;
  const move=exchange.depth?{...exchange.original,bomb:false,name:'Counter Return',header:!!exchange.header,tag:exchange.header?'ground':'power',ultimate:false,damage:(exchange.baseDamage??exchange.original.damage)*trackingTuning.returnFraction*(exchange.balls?exchange.balls*trackingTuning.burstBallReturn:1)*strikeOf(other.athlete),balls:exchange.balls,
   // The returning athlete supplies accuracy, not the original shooter's rating.
   acc:injuryAccuracy(other,clamp((other.moves.filter(m=>m.type==='Attack'&&!m.ultimate).reduce((sum,m)=>sum+m.acc,0)/Math.max(1,other.moves.filter(m=>m.type==='Attack'&&!m.ultimate).length))-3+trackingTuning.returnAccuracyBonus,0,99)),flightFactor:1,initialFlightMs:trackingProfile({...exchange.original,bomb:false},target).flightMs*(exchange.header?headerTuning.flight:1)*(isTennis(other.athlete)?tennisTuning.returnFlight:1)}:exchange.original;
  const origin=exchange.positions?.[side],opponentPos=exchange.positions?.[side==='actor'?'target':'actor'];
  return trackingStart(move,{...f,...(origin?{arenaPos:origin,gap:distance(origin,opponentPos)}:{}),energy:exchange.energy[side],volleyFatigue:exchange.volleyFatigue[side]},{depth:exchange.depth,placement,random,opponentPos,chase:f.athlete.id==='men-cricket-virat-kohli'&&f.hp<other.hp});
 }
 function trackingExchangeAdvance(exchange,contact){
  if(exchange.terminal)throw Error('Exchange ended');
  const side=exchange.receiver,cost=contact.movementCost+contact.counterCost;
  if(cost>exchange.energy[side])throw Error('Unaffordable tracking contact');
  exchange.energy[side]-=cost;exchange.spent[side]+=cost;
  if(exchange.positions&&contact.position){const other=side==='actor'?'target':'actor',next=contact.position;
   if(!Number.isFinite(next.x)||!Number.isFinite(next.z)||Math.hypot(next.x,next.z)>movement.R+1e-6||distance(next,exchange.positions[other])<movement.MIN-1e-6)throw Error('Illegal defensive displacement');
   exchange.positions[side]={...next};
  }
  exchange.history.push({...contact,receiver:side,depth:exchange.depth});
  if(contact.attempted)exchange.volleyFatigue[side]=Math.min(fatigueTuning.maxSteps,exchange.volleyFatigue[side]+1);
  else if(contact.zone==='miss'&&contact.moved)exchange.volleyFatigue[side]=0;
  if(contact.returned){
   exchange.header=contact.header;
   if(contact.burst)exchange.balls=contact.burst.returned;
   exchange.returns[side]++;exchange.depth++;exchange.receiver=side==='actor'?'target':'actor';
   // Every returned shot costs energy. Positive costs plus finite energy cap the chain naturally.
  }else{if(contact.zone==='miss'&&contact.moved)exchange.dodges[side]++;exchange.terminal={side,damage:contact.damage,reason:contact.caught?'catch':contact.deflected?'deflect':contact.zone};}
  return exchange;
 }
 function trackingExchangeResult(exchange){
  if(!exchange.terminal)throw Error('Exchange incomplete');
  const first=exchange.history[0],last=exchange.history.at(-1),terminal=exchange.terminal;
  return {tracking:exchange,attackRelease:exchange.release,damage:terminal.side==='target'?terminal.damage:0,counterDamage:terminal.side==='actor'?terminal.damage:0,
   countered:exchange.depth>0,hit:terminal.damage>0,blocked:terminal.reason==='deflect',dodged:terminal.reason==='miss',activeEvade:terminal.reason==='miss'&&last.moved,
   activeEvadeAttempt:first.moved,activeDefense:first.zone!=='direct'&&(first.moved||first.returned||first.caught||first.deflected),catchOutcome:terminal.reason==='catch'?'perfect':null,
   counterAttempt:first.attempted,counterCostPaid:first.counterCost,counterInWindow:first.returned||first.caught||first.deflected,partialDodge:terminal.reason==='glancing'||terminal.reason==='deflect',
   hitBalls:last.hitBalls,partialVolley:last.hitBalls!==null&&last.hitBalls>0&&last.hitBalls<6,evadeCost:first.movementCost,evadeDistance:first.travel,accurate:first.accurate};
 }
 function modeledExchange(actor,target,move,random=Math.random,getSkill=()=>null,enabled=true){
  if(move.kind==='recover')return {damage:0,recovered:true};
  const release=modeledAttackTiming(actor,random,getSkill(actor));
  const e=trackingExchangeStart(actor,target,move,release);
  while(!e.terminal){
   const shot=trackingExchangeShot(e,actor,target,random),contact=trackingSimulate(shot,random,getSkill(shot.receiver),enabled);
   trackingExchangeAdvance(e,contact);
  }
  return trackingExchangeResult(e);
 }
 function apply(actor,target,move,result){
  actor.neutralCredit=0;
  if(move.kind==='recover'){actor.volleyFatigue=Math.max(0,(actor.volleyFatigue||0)-fatigueTuning.recoverSteps);actor.energy=clamp(actor.energy+recoverGain(actor),0,8);actor.guard=null;return;}
  if(!result.tracking)throw Error('Missing tracking exchange');
  const e=result.tracking,first=e.history[0],last=e.history.at(-1);
  if(e.release)actor.attackStreak=e.release.streak;
  actor.volleyFatigue=e.volleyFatigue.actor;target.volleyFatigue=e.volleyFatigue.target;
  actor.energy=e.energy.actor;target.energy=e.energy.target;actor.guard=null;target.guard=null;
  if(e.positions&&ranged(actor)&&ranged(target)){actor.arenaPos={...e.positions.actor};target.arenaPos={...e.positions.target};syncDistance([actor,target]);}
  if(last?.receiver==='target')applyInjury(target,last.injuryRegion,Math.min(target.hp,result.damage));
  if(last?.receiver==='actor')applyInjury(actor,last.injuryRegion,Math.min(actor.hp,result.counterDamage));
  target.hp=Math.max(0,target.hp-result.damage);actor.hp=Math.max(0,actor.hp-result.counterDamage);
  // A successful full dodge or volley denies offensive charge without passive defense.
  const denied=first.returned||first.caught||(first.zone==='miss'&&first.moved);
  actor.momentum=move.ultimate?0:clamp(momentum(actor)+(denied?-tuning.activeMomentumDrain:tuning.attackMomentum),0,100);
  actor.momentum=clamp(momentum(actor)+10*e.returns.actor+12*e.dodges.actor,0,100);
  target.momentum=clamp(momentum(target)+10*e.returns.target+12*e.dodges.target,0,100);
  // Catch ends the rally without a returned projectile; no new turn is created.
  if(e.terminal.reason==='catch'){const f=e.terminal.side==='actor'?actor:target;f.energy=clamp(f.energy+(isTightEnd(f.athlete)?1:keeperTuning.catchEnergy),0,8);f.momentum=clamp(momentum(f)+keeperTuning.catchMomentum,0,100);}
 }
 function expectedDamage(move,guard,defender){
  let evade=evadeChance(move,guard,defender)/100,block=blockChance(move,guard,defender)/100;
  const mitigated=1-blockStrength(move,guard,defender)/100;
  return move.damage*move.acc/100*(sixVolley(move)?evade*(.20/6+.10*2/6+.05*3/6)+(1-evade)*(block*mitigated+(1-block)*.975):(1-evade)*(1-block*(1-mitigated)));
 }
 function chooseAI(cpu,opponent,random=Math.random){
   const legal=cpu.moves.filter(m=>canUse(cpu,m));
   if(cpu.energy===0){const recovery=legal.find(m=>m.kind==='recover');if(recovery)return recovery;}
   const attacks=opponent.moves.filter(m=>m.type==='Attack'&&canUse(opponent,m));
   const threat=attacks.length?attacks:opponent.moves.filter(m=>m.type==='Attack'&&!m.ultimate);
   const weights=legal.map(m=>{
     let score;
     if(m.kind==='recover'){
       // Recover is an emergency or tactical recharge, not a damage-free guard.
       if(legal.length===1)return 1;
       if(cpu.energy>=5)return 0;
       score=(3-cpu.energy)*2+(momentum(cpu)>=100&&cpu.energy<3?3:0)-3;
     }else if(m.type==='Attack'){
       const c=attackContext(cpu,opponent,m);score=expectedDamage(c.m,c.g,c.d);
       if(m.ultimate)score+=3;
       if(score>=opponent.hp)score+=9;
     }else{
       score=threat.reduce((s,a)=>{const bare=attackContext(opponent,{...cpu,guard:null},a),guarded=attackContext(opponent,{...cpu,guard:m},a);return s+Math.max(0,expectedDamage(bare.m,bare.g,bare.d)-expectedDamage(guarded.m,guarded.g,guarded.d));},0)/Math.max(1,threat.length);
       // Intentional defense also denies charge and recovers energy; value it against visible threats.
       const activeProb=threat.reduce((sum,a)=>{const c=attackContext(opponent,{...cpu,guard:m},a);return sum+c.m.acc/100*(m.kind==='dodge'?evadeChance(c.m,c.g,c.d):blockChance(c.m,c.g,c.d))/100;},0)/Math.max(1,threat.length);
       const charge=momentum(opponent);
       score+=activeProb*(charge>=70&&charge<100?5:charge>=40?3:1.5)+1;
       if(cpu.hp<35)score+=5;
       if(cpu.energy<4)score+=3;
     }
     return Math.exp((score-(m.cost>2?(cpu.energy<5?2:.75)*(m.cost-2):0))/7);
   });
   let t=random()*weights.reduce((a,b)=>a+b,0);
   return legal[weights.findIndex(w=>(t-=w)<0)]||legal[0];
 }

 // Same continuous travel/attack planning for the opponent and Monte Carlo.
 const farSpecialists=Object.freeze({"men-soccer-gianluigi-donnarumma":19,"men-baseball-shohei-ohtani":34,"men-basketball-stephen-curry":30,"men-gridiron-tom-brady":30});
 const retreatStride=Object.freeze({"men-soccer-gianluigi-donnarumma":1.45,"men-baseball-shohei-ohtani":1.15,"men-basketball-stephen-curry":1.12,"men-gridiron-tom-brady":1.12});
 const farIntent=(f,gap)=>(farSpecialists[f?.athlete?.id]||0)*(.40*clamp((gap-4)/3.5,0,1)+.60*clamp((gap-7)/3.5,0,1));
 const counterIntent=(f,foe,gap)=>farSpecialists[foe?.athlete?.id]?(f.athlete.id==='men-soccer-virgil-van-dijk'?8*clamp((8.5-gap)/4.5,0,1):f.athlete.id==='women-track-shacarri-richardson'?4*clamp(1-Math.abs(gap-6)/3,0,1):0):0;
 const planTuning={temperature:7,energyValue:1.15,position:2.7};
 const hitValue=(a,b,m)=>m.damage*injuryAccuracy(a,a.athlete.id==='men-soccer-erling-haaland'&&activeSignature(a,b)?clamp(m.acc+tuning.finisherAcc,0,99):m.acc)/100*(sixVolley(m)?.975:1);
 function circleEdge(me,foe,gap){
  const best=(a,b)=>{let top=0;for(const m of movesAtGap(a,gap))if(m.type==='Attack'&&!m.ultimate)top=Math.max(top,hitValue(a,b,m)-planTuning.energyValue*Math.max(0,m.cost-1));return top;};return best(me,foe)-best(foe,me);
 }
 function planTurn(cpu,opponent,random=Math.random,temperature=planTuning.temperature,still=false,free=false){
  const recover=cpu.moves.find(m=>m.kind==='recover'),options=new Map(),base=circleEdge(cpu,opponent,cpu.gap);
  if(cpu.energy===0)return {kind:'move',move:recover,index:cpu.moves.indexOf(recover),plan:null};
  for(const plan of (free?freePositionCandidates:positionCandidates)(cpu,opponent,still)){
   const f=(free?previewFreeMovement:previewMovement)(cpu,plan),delta=circleEdge(cpu,opponent,plan.gap)-base,intent=(farIntent(cpu,plan.gap)-farIntent(cpu,cpu.gap))*(cpu.athlete.id==='men-soccer-gianluigi-donnarumma'&&f.energy<3?.45:1)+counterIntent(cpu,opponent,plan.gap)-counterIntent(cpu,opponent,cpu.gap),left=f.energy;
   for(let i=0;i<f.moves.length;i++){
    const m=f.moves[i];if(m.type!=='Attack'||!canUse(f,m))continue;
    let score=hitValue(cpu,opponent,m)+(m.ultimate?3:0);if(score>=opponent.hp)score+=9;
    score-=(m.cost>2?(left<5?2:.75)*(m.cost-2):0)+(plan.cost*(cpu.energy<4?3:1.0)+(free?(plan.travel||0)*.15:0))+(plan.cost?.35:0);score+=planTuning.position*delta+intent;
    const old=options.get(i);if(!old||score>old.score)options.set(i,{kind:'move',move:m,index:i,plan:(free?plan.travel:plan.cost)?plan:null,score});
   }
   if(!free&&plan.cost){const score=3.4*delta+intent-plan.cost*(cpu.energy<4?3:1.0)+(cpu.energy>=5?2:-1),old=options.get('position');if(!old||score>old.score)options.set('position',{kind:'position',plan,score});}
  }
  if(canUse(cpu,recover)&&(cpu.energy<5||!options.size))options.set('recover',{kind:'move',move:recover,index:cpu.moves.indexOf(recover),plan:null,score:(3-cpu.energy)*2+(momentum(cpu)>=100&&cpu.energy<3?3:0)-3});
  let list=[...options.values()];const attackTop=Math.max(...list.filter(a=>a.kind==='move').map(a=>a.score));list=list.filter(a=>a.kind==='move'||a.score>=attackTop-4);
  const top=Math.max(...list.map(a=>a.score)),weights=list.map(a=>Math.exp((a.score-top)/Math.max(1,temperature)));let t=random()*weights.reduce((a,b)=>a+b,0);return list[weights.findIndex(w=>(t-=w)<0)]||list[0];
 }

 // Agility is the existing statistical speed proxy, not a measured sprint speed.
 // The faster athlete is more likely to open each round, never guaranteed.
 const speed=a=>clamp(Number.isFinite(+a.agility)?+a.agility:75,0,100);
 const initiativeChance=(a,b)=>clamp(50+tuning.initiativeSlope*(speed(a)-speed(b)),tuning.initiativeMin,tuning.initiativeMax);
 const initiative=(a,b,random=Math.random)=>random()*100<initiativeChance(a,b)?0:1;
 const available=f=>!!f&&f.hp>0&&!f.withdrawn;
 const remainingHP=team=>team.reduce((sum,f)=>sum+(available(f)?f.hp:0),0);
 // The offensive streak belongs to the owner; carry it with the active slot.
 function handoffAttackStreak(team,index,to){if(index!==to&&team[index]&&team[to]){team[to].attackStreak=team[index].attackStreak||0;team[index].attackStreak=0;}}
 const replacement=(team,index)=>{for(let step=1;step<=team.length;step++){const i=(index+step)%team.length;if(available(team[i])){handoffAttackStreak(team,index,i);return i;}}return -1;};
 const canSwitch=(team,index,to,round,lastSwitch=-Infinity,rules='rotation')=>Number.isInteger(to)&&to!==index&&available(team[index])&&available(team[to])&&(rules==='elimination'||round-lastSwitch>=tuning.switchCooldown);
 function switchFighter(team,index,to,round,lastSwitch=-Infinity,rules='rotation'){
  if(!canSwitch(team,index,to,round,lastSwitch,rules))throw Error('Switch unavailable');
  handoffAttackStreak(team,index,to);team[index].guard=null;team[to].guard=null;if(rules==='elimination')team[index].withdrawn=true;return to;
 }
 function bestAttack(f,t){
  let best=0;
  for(const m of f.moves)if(m.type==='Attack'&&canUse(f,m)){const c=attackContext(f,t,m);let damage=expectedDamage(c.m,c.g,c.d);
   // Keepers can absorb the charged shot; the AI evaluates the same equal-skill timing model.
   
   best=Math.max(best,damage);
  }
  return best;
 }
 // Same switching policy for both sports. Preserve a wounded edition, choose a stronger
 // matchup, avoid sacrificing an imminent finishing move, and avoid repeated swaps.
 function chooseAction(team,index,opponent,round,lastSwitch,random=Math.random,rules='rotation',free=false){
  const actor=team[index];
  if(team.length>1&&(rules==='elimination'||round-lastSwitch>=tuning.switchCooldown)){
   const currentAttack=bestAttack(actor,opponent),currentThreat=bestAttack(opponent,actor);
   if(currentAttack<opponent.hp*.85){
    let best=-Infinity,to=-1;
    for(let i=0;i<team.length;i++)if(canSwitch(team,index,i,round,lastSwitch,rules)){
     const candidate=team[i],newAttack=bestAttack(candidate,opponent),newThreat=bestAttack(opponent,candidate);
     const survival=(actor.hp<=Math.max(26,currentThreat*1.5)&&candidate.hp>=actor.hp+25)?13:0;
     const matchup=(newAttack-currentAttack)*1.1+(currentThreat-newThreat)*.9;
     const readiness=(candidate.momentum-actor.momentum)*.035+(candidate.energy-actor.energy)*.9;
     const score=survival+matchup+readiness-(candidate.hp<=newThreat*1.3?12:0)-(rules==='elimination'?actor.hp*.28:0);
     if(score>best){best=score;to=i;}
    }
    if(to>=0&&best>=14&&random()<.78)return {kind:'switch',to};
   }
  }
  return ranged(actor)?planTurn(actor,opponent,random,planTuning.temperature,false,free):{kind:'move',move:chooseAI(actor,opponent,random)};
 }
 return {sizesOf,inCircles,neutralMovementTuning,neutralUnits,reactionUnits,trackingMovementPrice,neutralMovementBudget,paidNeutralMove,freeMotionTuning,freeMove,freePositionCandidates,previewFreeMovement,commitFreePlan,movement,rangeTuning,planTuning,homeCircle,ranged,setRange,syncDistance,startMovement,placeFighter,boundedPosition,moveCandidate,positionCandidates,previewMovement,commitMovement,moveOnly,movesAtGap,maxSteps,travelCost,canReach,canUseFrom,atRange,travel,circleEdge,planTurn,alongWall,tennisTuning,isTennis,trackerTuning,trackerLead,headerTuning,headerArrival,slideTuning,canSlide,keeperTuning,bombTuning,injuryTuning,impactRegion,injuryPenalties,injuryAccuracy,applyInjury,recoverGain,attackTimingTuning,attackTimingProfile,attackTiming,modeledAttackTiming,attackReleaseLabel,sportPrototypes,positionOffsets,volleyPrior,athleteArchetype,profileAthlete,trackingTuning,fatigueTuning,volleyCostNext,trackingVolleyCost,trackingProfile,trackingGeometry,burstHits,trackingStart,trackingStep,trackingLateStep,trackingCommit,trackingResolve,trackingPolicy,trackingSimulate,trackingExchangeStart,trackingExchangeShot,trackingExchangeAdvance,trackingExchangeResult,modeledExchange,depthProfile,rangeMove,eliminationMobilityBonus,isKeeper,isTightEnd,tightEndCatch,isBatCounter,counterEnergyCost,batSetupAllowed,counterCost,counterDamageFraction,canCounter,counterProfile,counterWindow,resolveCounter,counterTiming,counterErrorRadius,modeledCounterOdds,modeledCounter,available,remainingHP,activeEvadeCost,activeMobility,activeClearance,evadeEfficiency,evadeEnergyCost,evadeEnergyLimit,evadeDistanceQuality,evadeDirection,activeEvadeChance,attackPlacement,activeEvadeResult,modeledEvade,startingMomentum,damageScale,roundLimit,passiveDodgeFactor,sixVolley,duelDodgeBonus,speed,initiativeChance,initiative,replacement,canSwitch,switchFighter,chooseAction,ratingProfile,ratingAnchors,buildMoves,resolve,resolveTurn,apply,chooseAI,canUse,signatureFor,activeSignature,attackContext,ultimateMove,mitigation,evadeChance,blockChance,blockStrength,expectedDamage,tuning};
})();





