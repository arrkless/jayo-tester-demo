'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), wait=ms=>new Promise(r=>setTimeout(r,ms)), pick=a=>a[Math.floor(Math.random()*a.length)];
const find=id=>ROSTER.find(x=>x.id===id), asset=a=>'assets/fighters/'+a.id+'.png?v=meshy26-1', arenaAsset=a=>'assets/arenas/'+a.id+'.webp?v=5';
// Reuse the existing lightweight selector art for the battle HUD.
const faceAsset=a=>'assets/faces/'+a.id+'.webp?v='+(['men-baseball-aaron-judge','men-baseball-mookie-betts','men-cricket-jasprit-bumrah','men-gridiron-odell-beckham-jr','men-gridiron-travis-kelce','men-basketball-yao-ming'].includes(a.id)?'meshy26-face-1':a.id==='men-golf-tiger-woods'?'meshy26-tiger-1':'master18-1');
const STARTER='men-soccer-erling-haaland',defaultIds=[STARTER,'men-basketball-stephen-curry','men-tennis-rafael-nadal'], rivals=['men-cricket-virat-kohli','women-tennis-coco-gauff','men-gridiron-tom-brady'];
// Hosted exhibition: both fighters are picked on the choose screen (select.js), everyone rated 8. defaultIds[0] is the player's.
let selectedEditionId=null;
const editionRatings=[8,8],depth='mid';let mode=1, rules='elimination', selected=[defaultIds[0]], map=ARENAS.find(a=>a.id===JAYO_ACTIVE_ARENA), activeTab='Attack', state, busy=false, turnToken=0,probEvent=null;
const formatDamage=n=>mode===1?Number(n.toFixed(1)):Math.round(n);
function buildMoves(a){return TurnEngine.buildMoves(a,MOVES);}
// The ultimate keeps its engine numbers; only the name changes for these two.
const KEEPER='men-soccer-gianluigi-donnarumma',DEFENDER='men-soccer-virgil-van-dijk',RONALDO='men-soccer-cristiano-ronaldo',MESSI='men-soccer-lionel-messi',LEBRON='men-basketball-lebron-james',BACK='men-gridiron-saquon-barkley',SHAQ='men-basketball-shaquille-oneal',ultimateNames={[KEEPER]:'Meteor Punt',[DEFENDER]:'Super Slide'},ownAttacks={'men-gridiron-tom-brady':{'Quick Pass':'QB Sneak'}}, // an attack of his own in that move's place, with the same numbers
 keeperNames=a=>m=>m.ultimate&&ultimateNames[a.id]?{...m,name:ultimateNames[a.id]}:ownAttacks[a.id]?.[m.name]?{...m,name:ownAttacks[a.id][m.name]}:m;
const fighter=(id,rating,teamSize,player=false)=>{const battleRules=teamSize===3?rules:'rotation', a=TurnEngine.profileAthlete(window.JAYOBoosts.active(find(id),rating,teamSize,battleRules,player&&id===defaultIds[0]?selectedEditionId:null,player));return {athlete:a,hp:100,energy:6,momentum:TurnEngine.startingMomentum(teamSize),withdrawn:false,guard:null,injury:null,moves:buildMoves(a).map(keeperNames(a))};};
const p=()=>state.p[state.pi], e=()=>state.e[state.ei];
// Neutral locomotion updates authoritative coordinates without consuming a turn or energy.
const planned=()=>p();
let lastFreeHud=-Infinity;
function freeStep(dx,dy,pressure,seconds){
 if(busy||!state||state.done||state.turn!=='p'||placementIndex!==null)return null;
 const moved=TurnEngine.paidNeutralMove(p(),e(),dx,dy,pressure,seconds);if(moved&&(moved.cost||performance.now()-lastFreeHud>80)){lastFreeHud=performance.now();refreshMovingDeck();}return moved;
}
function refreshMovingDeck(){
 if(!state||state.done)return;
 // Keep energy and Recover in sync as each block of movement is purchased.
 const energy=$('#pHud .energy');if(energy){const before=hudSnapshot.get($('#pHud'));if(before?.battle===state&&before.id===p().athlete.id){if(p().energy<before.energy)hudPulse(energy,'energy');before.energy=p().energy;}energy.firstElementChild.innerHTML='<span class="hud-word">ENERGY </span><span class="hud-bolt" aria-hidden="true">⚡</span>'+p().energy+'<span class="hud-word">/8</span>';energy.querySelector('.pips').innerHTML=pips(p().energy);}
 const recover=$('#moves .recover-move');if(recover){const gain=TurnEngine.recoverGain(p());recover.disabled=busy||state.turn!=='p'||!TurnEngine.canUse(p(),p().moves[+recover.dataset.move]);recover.classList.toggle('recover-needed',p().energy===0);const n=recover.querySelector('.stats strong');if(n)n.textContent='+'+gain;recover.setAttribute('aria-label','Recover · Restore '+gain+' energy · Uses turn · No guard');}
 if(activeTab!=='Attack')return;
 const help=$('#energyHelp');if(help&&!busy&&state.turn==='p'){help.textContent=p().energy===0?'Out of energy · choose Recover':'+2 energy after attack';help.dataset.mobileStatus=String(p().energy===0);}
 // Never replace the buttons under a second finger: update the live attack stats in place.
 for(const b of $$('#moves [data-move]:not(.recover-move)')){
  const m=TurnEngine.attackContext(p(),e(),p().moves[+b.dataset.move]).m,usable=TurnEngine.canUse(p(),m);
  b.disabled=busy||state.turn!=='p'||!usable;b.dataset.homeRange=m.home;b.dataset.bestRange=String(m.home===m.range);
  const type=b.querySelector('.type');if(type)type.innerHTML=m.ultimate?'◆ '+(p().momentum>=100&&m.home!==undefined?rangeTag(m):'ULTIMATE'):rangeTag(m);
  const stats=b.querySelector('.stats');if(stats)stats.innerHTML='<span><strong>'+formatDamage(m.damage)+'</strong> DMG</span><span>'+Math.round(m.acc)+'% ACC</span><span>⚡ '+m.cost+'</span>';
  if(m.ultimate){b.classList.toggle('charged',usable);const status=p().momentum<100?'CHARGING · '+p().momentum+'%':p().energy<m.cost?'NEEDS '+m.cost+' ENERGY':'ULTIMATE READY';const label=m.name+' · '+status+' · '+formatDamage(m.damage)+' damage · '+Math.round(m.acc)+'% accuracy · '+m.cost+' energy · Requires 100% momentum';b.setAttribute('aria-label',label);b.title=label;}
 }
}
// Calibrated floor points in each 1672 × 941 arena artwork, not the decorative platform fascia.
const arenaFloor={sunstone:[.70,.59],future:[.65,.54],coliseum:[.70,.59],jade:[.66,.55],paradise:[.56,.46]};
function groundArena(){
 const stage=$('#stage'),bg=$('.arena-bg'),w=stage.clientWidth,h=stage.clientHeight;
 if(!w||!h)return;
 const [near,far]=arenaFloor[map.id]||arenaFloor.sunstone,mobile=matchMedia('(max-width:760px)').matches;
 const strip=matchMedia('(max-width:760px),(max-height:500px)').matches?26:0; // room for the message banner on phones
 const hud=(Number.parseFloat(stage.style.getPropertyValue?.('--mobile-hud-clearance'))||(mobile?120:150))+strip;
 const wide=mode===1&&matchMedia('(min-width:1001px) and (min-height:501px)').matches;
 const layout=JAYOArenaLayout.project({width:w,height:h,mobile,hud,near,far,wide});
 stage.dataset.rangeBaseW=layout.bgWidth;stage.dataset.rangeBaseH=layout.bgHeight;stage.dataset.rangeBaseTop=layout.top;bg.style.backgroundSize=layout.bgWidth+'px '+layout.bgHeight+'px';bg.style.backgroundPosition='50% '+layout.top+'px';
 stage.style.setProperty('--p-floor',layout.pFloor+'px');
 stage.style.setProperty('--e-floor',layout.eFloor+'px');
 stage.style.setProperty('--p-size',layout.pSize+'px');
 stage.style.setProperty('--e-size',layout.eSize+'px');
 window.JAYOArena3D?.layout({id:map.id,w,h,iw:layout.bgWidth,ih:layout.bgHeight,top:layout.top});
 window.JAYORanges?.layout();
}
function setMap(choice=map){const id=typeof choice==='string'?choice:choice?.id;const a=ARENAS.find(x=>x.id===id&&x.available)||ARENAS.find(x=>x.id===JAYO_ACTIVE_ARENA&&x.available);map=a;$('#arenaName').textContent=a.name;$('#stage').dataset.arena=a.id;groundArena();return a;}
function newBattle(preview=false){window.JAYORanges?.stopMotion();endCelebration();window.JAYOAnimeCues?.clear($('#fx'));window.JAYOTimingHUD?.clear(null,true);clearTimeout(attackCalloutTimer);$('#attackCallout')?.classList.remove('show');clearTimeout(rallyCalloutTimer);$('#rallyCallout')?.classList.remove('show');showRecover(false);mode=1;selected=[defaultIds[0]];rules='elimination';placementIndex=null;window.JAYOCounter?.reset();window.JAYOEvade?.reset();window.JAYOSignature?.cancel();window.JAYOSuperSlide?.cancel();window.JAYOOverhead?.stop();turnToken++;window.JAYORanges?.lockOrbit(null,false);busy=false;window.JAYOGuide?.battleReset();window.JAYOGuide?.hideTip();window.JAYORigs.reset();camera('p','idle');selected=selected.slice(0,mode);for(let id of defaultIds.concat(ROSTER.map(x=>x.id))){if(selected.length>=mode)break;if(!selected.includes(id))selected.push(id);}let enemy=(mode===1&&selected[0]===rivals[0]?[defaultIds[0]]:rivals).filter(id=>!selected.includes(id));for(let a of ROSTER.filter(a=>a.sport==='cricket')){if(enemy.length>=mode)break;if(!selected.includes(a.id)&&!enemy.includes(a.id))enemy.push(a.id);}window.JAYOMomentum?.reset(mode);probEvent=null;state={freeMovement:true,p:selected.map(id=>fighter(id,editionRatings[0],mode,true)),e:enemy.slice(0,mode).map(id=>fighter(id,editionRatings[1],mode)),pi:0,ei:0,rules:mode===3?rules:'rotation',round:1,turn:'p',done:false,history:[],order:[],step:0,lastSwitch:{p:-Infinity,e:-Infinity},rewardTracker:window.JAYORewards?.tracker()};TurnEngine.startMovement([p(),e()]);window.JAYORanges?.resetCamera?.();window.JAYORanges?.sync(p(),e(),'p',true);$('#result').classList.add('hidden');$('#fx').replaceChildren();$('#log').replaceChildren();activeTab='Attack';log(mode===1?'1v1 endurance: 40% damage · 40-round limit. Both athletes begin with '+TurnEngine.startingMomentum(1)+'% ultimate charge.':rules==='elimination'?'3v3 Elimination: withdrawing an athlete removes them for this match. Switching consumes your action. Dodge and counter are the only defensive responses.':'3v3 Rotation: healthy athletes can return after a two-round cooldown. Switching consumes your action.');if(preview===true){state.order=['p','e'];render();window.JAYOMomentum?.initial(state,mode);}else{startRound();entrance(turnToken);}}
function log(s){let l=document.createElement('p');l.textContent=s;$('#log').prepend(l);}
function pips(n){return Array.from({length:8},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')}
function injuryStat(f,key){const v=Math.round(f.athlete[key]),p=Math.round(TurnEngine.injuryPenalties(f)[key]||0);return p>0?'<span class="injured-stat" title="'+(key==='agility'?'Leg injury: ':'Arm injury: ')+'−'+p+' points">'+v+'<small>↓'+p+'</small></span>':String(v);}
// Names too long for a phone's slim panel show the first name as an initial there (fit.css).
function hudName(n){const i=n.indexOf(' ');return n.length>15&&i>1?'<span class="first-full">'+n.slice(0,i)+'</span><span class="first-short" aria-hidden="true">'+n[0]+'.</span>'+n.slice(i):n;}
function hud(f,label,opponent){let a=f.athlete,signature=TurnEngine.signatureFor(a),active=TurnEngine.activeSignature(f,opponent),momentum=f.momentum||0,streak=f.attackStreak||0;return '<img class="hud-portrait" src="'+faceAsset(a)+'" alt="" decoding="async" width="176" height="176"><div class="tag">'+(streak>0?'<span class="attack-streak-badge">PERFECT ×'+streak+(streak>1?' · +'+(streak-1)*5+'%':'')+'</span>':'')+'<span class="hud-side-label">'+label+'</span><span class="hud-meta"><span class="hud-role">'+a.sport.toUpperCase()+' · '+a.role+' · '+(window.JAYOSportMotion?.label(a)||'')+'</span><span class="hud-statline"><span class="mobile-suppress"> · </span>R '+(a.baseRating??a.rating).toFixed(1)+' · ATK '+Math.round(a.attack)+' / AGI '+injuryStat(f,'agility')+' / BLK '+Math.round(a.block)+' / VOL '+injuryStat(f,'volley')+'</span></span></div><h3 title="'+a.name+'">'+hudName(a.name)+'</h3>'+(window.JAYOBoosts.label(a)?'<div class="boost-chip" aria-label="Collectible and daily boosts">'+window.JAYOBoosts.label(a)+'</div>':'')+'<div class="hp-row"><div class="hp-track"><div class="hp-fill" style="width:'+clamp(f.hp,0,100)+'%"></div></div><span>'+Math.max(0,Math.ceil(f.hp))+'/100</span></div><div class="energy"><span><span class="hud-word">ENERGY </span><span class="hud-bolt" aria-hidden="true">⚡</span>'+f.energy+'<span class="hud-word">/8</span></span><span class="pips">'+pips(f.energy)+'</span><span class="'+(f.guard||f.hp<=60||TurnEngine.injuryPenalties(f).accuracy>0?'hud-condition':'hud-rating')+'" title="'+(TurnEngine.injuryPenalties(f).accuracy>0?'Head injury: attack and return accuracy reduced by '+Number(TurnEngine.injuryPenalties(f).accuracy.toFixed(1))+'%'+(f.hp<=60?' · Mobility ×'+Math.round((.78+.22*TurnEngine.passiveDodgeFactor(f.hp))*100)+'%':''):'')+'">'+ (f.guard?(f.guard.kind==='dodge'?'EVADE READY':'BLOCK READY'):(TurnEngine.injuryPenalties(f).accuracy>0?'ACC −'+Number(TurnEngine.injuryPenalties(f).accuracy.toFixed(1))+'%':f.hp<=60?'MOBILITY ×'+Math.round((.78+.22*TurnEngine.passiveDodgeFactor(f.hp))*100)+'%':a.rating.toFixed(1))) +'</span></div><div class="momentum-row '+(momentum===100?'charged':'')+'"><span>ULT<span class="hud-word"> '+momentum+'%</span></span><div class="momentum-track"><i style="width:'+momentum+'%"></i></div></div>'+(signature?'<div title="'+signature.description+'" class="signature-passive '+(active?'triggered':'')+'">'+signature.name+(active?' · ACTIVE':'')+'</div>':TurnEngine.isKeeper(a)?'<div class="signature-passive" title="Timed glove catch: zero damage; ends the exchange">CATCH '+(a.catching??95)+'</div>':'');}
// Comparing snapshots is visual only. Never flash on a fighter swap or new match.
const hudSnapshot=new WeakMap();
function hudPulse(el,kind){
 if(!el||typeof el.animate!=='function'||reduced())return;
 const frames=kind==='hit'?[{filter:'brightness(1.65) sepia(1) saturate(5) hue-rotate(320deg)'},{filter:'none'}]:[{color:'#ffd463',filter:'brightness(1.55)'},{filter:'none'}];
 el.animate(frames,{duration:kind==='hit'?280:320,easing:'ease-out'});
}
function paintBattleHud(el,f,label,opponent){
 const previous=hudSnapshot.get(el),same=previous?.battle===state&&previous.id===f.athlete.id;
 el.innerHTML=hud(f,label,opponent);
 hudSnapshot.set(el,{battle:state,id:f.athlete.id,hp:f.hp,energy:f.energy});
 el.dataset.ultimateReady=String((f.momentum||0)>=100);
 if(same&&f.hp<previous.hp)hudPulse(el.querySelector?.('.hud-portrait'),'hit');
 if(same&&f.energy<previous.energy)hudPulse(el.querySelector?.('.energy'),'energy');
}
function teamHtml(team,idx,side){return team.map((f,i)=>{
 let label=f.athlete.name+' · '+(f.withdrawn?'WITHDRAWN':Math.ceil(f.hp)+' HP')+' · '+f.energy+' energy · '+f.momentum+'% ultimate'+(i===idx?' · Active athlete':'');
 let eligible=side==='p'&&mode===3&&!busy&&!state.done&&state.turn==='p'&&TurnEngine.canSwitch(team,idx,i,state.round,state.lastSwitch.p,state.rules);
 return '<button class="mini '+(i===idx?'active':'')+' '+(!TurnEngine.available(f)?'out':'')+'" title="'+label+(eligible?' · Switch (uses turn)':'')+'" aria-label="'+label+(eligible?' · Switch':'')+'" '+(eligible?'data-switch="'+i+'"':'disabled')+'><img src="'+asset(f.athlete)+'" alt=""><span>'+(f.withdrawn?'OUT':Math.ceil(f.hp))+'</span></button>';
 }).join('');}
// Which circle an attack hits hardest from. The dot has that circle's color.
function rangeTag(m){if(m.home===undefined)return trajectory(m);return '<i class="range-dot" style="--c:'+window.JAYORanges.COLORS[m.home]+'"></i>'+TurnEngine.rangeTuning.names[m.home]+(m.home===m.range?' · BEST':'');}
function rangeAttrs(m){return Number.isInteger(m.home)?' data-home-range="'+m.home+'" data-best-range="'+String(m.home===m.range)+'"':'';}
function arrangeAttackDeck(){
 const grid=$('#moves'),foot=$('#attackDeckInfo');
 const single=activeTab==='Attack'&&mode===1;
 foot.hidden=true;
 if(!single)return;
 const cards=[...grid.querySelectorAll('.move:not(.recover-move)')],recover=grid.querySelector('.recover-move');
 const rail=document.createElement('div');rail.className='attack-scroll';rail.setAttribute('role','group');rail.setAttribute('aria-label','All four attack moves');
 rail.append(...cards);if(recover)grid.prepend(recover);grid.append(rail);
 $('#availableAttackCount').textContent=cards.filter(card=>!card.disabled).length+' AVAILABLE';
 $('#attackSwipeHint').textContent='';
}
// Ultimate uses the same action path as a standard attack, and is the fourth attack slot.
function ultimateCard(f,m,i){
 const charge=f.momentum||0,usable=TurnEngine.canUse(f,m),disabled=busy||state.done||state.turn!=='p'||!usable;
 const status=charge<100?'CHARGING · '+charge+'%':f.energy<m.cost?'NEEDS '+m.cost+' ENERGY':'ULTIMATE READY';
 const label=m.name+' · '+status+' · '+formatDamage(m.damage)+' damage · '+Math.round(m.acc)+'% accuracy · '+m.cost+' energy · Requires 100% momentum';
 return '<button class="move ultimate-move '+(usable?'charged':'')+'" data-move="'+i+'"'+rangeAttrs(m)+' aria-label="'+label+'" title="'+label+'" '+(disabled?'disabled':'')+'><span class="type">◆ '+(charge>=100&&m.home!==undefined?rangeTag(m):'ULTIMATE')+'</span><b>'+m.name+'</b><span class="stats"><span><strong>'+formatDamage(m.damage)+'</strong> DMG</span><span>'+Math.round(m.acc)+'% ACC</span><span>⚡ '+m.cost+'</span></span><span class="ult-charge"><span>'+status+'</span><span class="ult-meter" aria-hidden="true"><i style="width:'+charge+'%"></i></span></span></button>';
}
function recoverCard(f,m,i){const usable=!busy&&!state.done&&state.turn==='p'&&TurnEngine.canUse(f,m),gain=TurnEngine.recoverGain(f);return '<button class="move recover-move '+(f.energy===0?'recover-needed':'')+'" data-move="'+i+'" '+(usable?'':'disabled')+' aria-label="Recover · '+(gain>0?'Restore '+gain+' energy':'Energy full')+' · Costs 0 energy · Uses turn · No guard" title="Restore up to '+TurnEngine.tuning.recoverEnergy+' energy. Uses your turn; no guard or healing."><span class="type">RECHARGE · NO GUARD</span><b>Recover</b><span class="stats"><span><strong>+'+gain+'</strong> ENERGY</span><span>⚡ 0</span></span><span class="recover-mobile-caption" aria-hidden="true">USES TURN · NO GUARD</span></button>';}
function syncFighterVisuals(pf,ef){for(let [id,f] of [['#pFighter',pf],['#eFighter',ef]]){let im=$(id+' img');if(im.getAttribute('src')!==asset(f.athlete))im.src=asset(f.athlete);im.alt=f.athlete.name;const side=id==='#pFighter'?'p':'e';window.JAYORigs.set(side,f.athlete.id);const pose=window.JAYOCombatAssist.poseFor(f,TurnEngine.injuryPenalties(f));window.JAYORigs.health?.(side,f.hp,pose.region,pose.severity);$(id).dataset.injury=pose.region;$(id).dataset.impairment=pose.severity>0?'true':'false';$(id).dataset.fatigue=f.hp<=0?'out':f.hp<=25?'critical':f.hp<=60?'hurt':'fresh';}}
function render(){let pf=planned()||state.p.at(-1),ef=e()||state.e.at(-1);const needsRecover=!busy&&!state.done&&state.turn==='p'&&pf.energy===0;window.JAYOCounter.setKeeper(TurnEngine.isKeeper(pf.athlete));$('.defense-cost').textContent='MOVE 1 · VOLLEY '+TurnEngine.volleyCostNext(pf)+' ⚡';$('.defense-cost').classList.toggle('tired',!!pf.volleyFatigue);paintBattleHud($('#pHud'),pf,'YOU',ef);paintBattleHud($('#eHud'),ef,'OPPONENT',pf);syncFighterVisuals(pf,ef);
$('#pTeam').innerHTML=teamHtml(state.p,state.pi,'p');$('#eTeam').innerHTML=teamHtml(state.e,state.ei,'e');$$('[data-switch]').forEach(b=>b.onclick=()=>playSwitch(+b.dataset.switch));$('#initiativeInfo').textContent=state.done?'': (state.order[0]==='p'?'YOU':'OPPONENT')+' FIRST · YOUR NEXT OPENER '+Math.round(TurnEngine.initiativeChance(pf.athlete,ef.athlete))+'%';$('#switchHelp').textContent=mode===3?(state.rules==='elimination'?'Withdrawal is permanent · uses your action':state.round-state.lastSwitch.p<2?'Switch available next round':'Switch tab or highlighted reserve · consumes your action'):'';$('#round').textContent='ROUND '+String(Math.min(state.round,TurnEngine.roundLimit(mode))).padStart(2,'0');$('#turnStatus').textContent=state.done?'MATCH COMPLETE':state.turn==='e'?'OPPONENT TURN':busy?'RESOLVING YOUR ACTION':'YOUR TURN';$('#stage').dataset.turn=state.done?'end':state.turn;$('#stage').dataset.teamSize=String(mode);$('.arena-shell').classList.toggle('team-battle',mode===3);$('#energyHelp').textContent=state.done?'Match complete':state.turn==='e'?'Opponent is acting':busy?'Resolving your action':needsRecover?'Out of energy · choose Recover':activeTab==='Switch'?(state.rules==='elimination'?'Withdraw permanently · uses turn':state.round-state.lastSwitch.p<2?'Switch available next round':'Switch consumes your turn'):'+2 energy after attack';$('#energyHelp').dataset.mobileStatus=String(state.done||state.turn==='e'||busy||needsRecover||activeTab==='Switch');$('#pHud').classList.toggle('active-turn',!state.done&&state.turn==='p');$('#eHud').classList.toggle('active-turn',!state.done&&state.turn==='e');
$$('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===activeTab);if(b.dataset.tab==='Switch')b.hidden=mode!==3;});$$('[data-mode]').forEach(b=>{const on=+b.dataset.mode===mode&&(mode===1||b.dataset.rules===rules);b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on));});$('#modeRule').textContent=mode===3?(rules==='elimination'?'ELIMINATION · No return after withdrawal':'ROTATION · Healthy athletes can return'):'EXHIBITION · VS AI';
$('#moves').classList.toggle('attack-grid',activeTab==='Attack');$('#moves').classList.toggle('switch-grid',activeTab==='Switch');$('.arena-shell').classList.toggle('four-attacks',activeTab==='Attack');
$('#moves').innerHTML=activeTab==='Switch'?state.p.map((f,i)=>({f,i})).filter(({i})=>i!==state.pi).map(({f,i})=>'<button class="move reserve-move" data-switch="'+i+'" '+(busy||state.done||state.turn!=='p'||!TurnEngine.canSwitch(state.p,state.pi,i,state.round,state.lastSwitch.p,state.rules)?'disabled':'')+'><span class="type">'+(f.withdrawn?'WITHDRAWN · NO RETURN':f.hp<=0?'KNOCKED OUT':state.rules==='elimination'?'WITHDRAW & SWITCH':'SWITCH · USES ACTION')+'</span><b>'+f.athlete.name+'</b><span class="stats"><span>'+Math.ceil(f.hp)+' HP</span><span>'+f.energy+'/8 ENERGY</span><span>'+f.momentum+'% ULT</span></span></button>').join(''):pf.moves.map((m,i)=>({m:m.type==='Attack'?TurnEngine.attackContext(pf,ef,m).m:m,i})).filter(x=>x.m.type==='Attack'||x.m.kind==='recover').map(({m,i})=>m.kind==='recover'?recoverCard(p()||pf,m,i):m.ultimate?ultimateCard(pf,m,i):'<button class="move" data-move="'+i+'"'+rangeAttrs(m)+' '+(m.type==='Defense'?'title="Active success: +1 energy, denies attack charge and drains 10% momentum. Guard cooldown: two attacks." ':'')+(busy||state.done||state.turn!=='p'||!TurnEngine.canUse(pf,m)?'disabled':'')+'><span class="type">'+(m.type==='Attack'?rangeTag(m):(m.kind==='dodge'?'EVADE NEXT ATTACK · ':'BLOCK NEXT ATTACK · ')+m.strong.join(' / '))+'</span><b>'+m.name+'</b><span class="stats">'+(m.type==='Attack'?'<span><strong>'+formatDamage(m.damage)+'</strong> DMG</span>':(m.kind==='dodge'?'<span><strong>0</strong> DMG IF EVADED</span>':'<span><strong>'+Math.round(m.mit)+'%</strong> BLOCK</span>'))+'<span>'+Math.round(m.acc)+(m.kind==='dodge'?'% EVADE':'% ACC')+'</span><span>⚡ '+m.cost+'</span></span></button>').join('');
arrangeAttackDeck();
$$('[data-switch]').forEach(b=>b.onclick=()=>playSwitch(+b.dataset.switch));$$('[data-move]').forEach(b=>b.onclick=()=>{if(performance.now()>=moveTap.quiet)choosePlacement(+b.dataset.move);});if(moveTap.early&&!busy)setTimeout(takeEarlyTap,0);$('#rivalBtn').disabled=busy;$('#restart').disabled=busy;$('#pilotBtn').disabled=busy;$('#boxBtn').disabled=busy;$$('[data-mode]').forEach(b=>b.disabled=busy);
const yours=!busy&&!state.done&&state.turn==='p'&&!!p()&&placementIndex===null&&!window.JAYOGuide?.practicing;
 if(p()?.arenaPos&&e()?.arenaPos)window.JAYORanges?.sync(p(),e(),state.turn);
 window.JAYORanges?.open(yours?{actor:p(),target:e(),continuous:true,step:freeStep,stop:refreshMovingDeck}:null);}
// Mobile perspective reserves the actual space used by the larger of the two HUDs.
if(typeof ResizeObserver==='function'){
 const stage=$('#stage'),panels=[$('#pHud'),$('#eHud')];
 const measure=()=>{const bottom=Math.max(...panels.map(h=>h.offsetTop+h.offsetHeight));if(bottom>0)stage.style.setProperty('--mobile-hud-clearance',Math.ceil(bottom+6)+'px');};
 const observer=new ResizeObserver(()=>{measure();groundArena();});panels.forEach(h=>observer.observe(h));observer.observe(stage);
}
const rivalNames={"men-cricket-jasprit-bumrah":"Bumrah","men-baseball-aaron-judge":"Judge","men-baseball-mookie-betts":"Betts","men-gridiron-odell-beckham-jr":"Beckham Jr.",'men-soccer-erling-haaland':'Haaland','women-track-shacarri-richardson':'Richardson','men-track-usain-bolt':'Bolt','men-cricket-virat-kohli':'Kohli',[KEEPER]:'Donnarumma',[DEFENDER]:'Van Dijk','men-tennis-carlos-alcaraz':'Alcaraz',[RONALDO]:'Ronaldo',[MESSI]:'Messi',[LEBRON]:'LeBron','women-tennis-coco-gauff':'Gauff',[BACK]:'Barkley','men-gridiron-tom-brady':'Brady','men-gridiron-travis-kelce':'Kelce','men-tennis-rafael-nadal':'Nadal','women-basketball-aja-wilson':'Wilson',[SHAQ]:'Shaq','men-basketball-stephen-curry':'Curry','men-baseball-shohei-ohtani':'Ohtani'},rivalName=()=>rivalNames[rivals[0]]||find(rivals[0])?.name;
const playerName=()=>defaultIds[0]===STARTER?'Haaland':(rivalNames[defaultIds[0]]||find(defaultIds[0])?.name);
function labelRival(){const r=x=>editionRatings[x].toFixed(1);document.title='JAYO! '+playerName()+' vs '+rivalName();$('#pairing').textContent=playerName()+' '+r(0)+' vs '+rivalName()+' '+r(1);}
// pick: {me,foe} from the choose screen, or just an opponent id.
function setFighters(pick){const {me=defaultIds[0],foe}=typeof pick==='string'?{foe:pick}:pick,known=id=>!!find(id);if(!known(me)||!known(foe)||me===foe)throw Error('Unknown fighters '+me+' and '+foe);defaultIds[0]=me;rivals[0]=foe;selectedEditionId=typeof pick==='object'?pick.editionId??null:null;labelRival();}
// Back to the choose screen. The battle on screen is only replaced once a new one is started.
async function refreshBattleBoosts(){
 if(busy)return;
 busy=true;for(const id of ['restart','rematch','rivalBtn','swapRival']){const b=$('#'+id);if(b)b.disabled=true;}
 const available=await window.JAYOBoosts.refresh(ROSTER);newBattle();
 if(selectedEditionId&&!available)log('Verified boost service unavailable. This is a Standard exhibition.');
}
function switchRival(){window.JAYORanges?.stopMotion();clearPlacement();window.JAYOSelect.open().then(pick=>{if(pick){setFighters(pick);setMap(pick.arena||map);newBattle();}});}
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
const regionalChoreo=(prefix,region)=>prefix+'_'+({head:'Head',arm:'Arm',leg:'Leg',body:'Body'}[region]||'Body');
const rallyClip=(athlete,phase)=>isBowler(athlete)?'Bowling_Rally_'+({ready:'Ready',control:'Control',return:'Return'})[phase]:isReceiver(athlete)?({ready:'Receiver_Ready',control:'Receiver_Control',return:'Receiver_Return'})[phase]:isFour(athlete)&&isBaseball(athlete)?'Baseball_Rally_'+({ready:'Ready',control:'Control',return:'Return'})[phase]:athlete?.sport==='cricket'&&athlete.role==='Batter'?({ready:'Batter_Ready',control:'Batter_Control',return:'Batter_Return'})[phase]:athlete?.sport==='golf'?({ready:'Golf_Capture_Ready',control:'Golf_Capture_Control',return:'Golf_Rally_Return'})[phase]:window.JAYOSportMotion?.rally(athlete?.sport,phase)||({ready:'Capture_Ready',control:'Capture_Control',return:'Rally_Return'})[phase];
function playCosmetic(side,name,hold=false,timing=null,screenSide=0){if(reduced())return false;return window.JAYORigs.play(side,name,hold,timing,screenSide);}
// If the rival opens, their first attack waits for the intros to finish.
const introMs=()=>reduced()?0:2550;
function entrance(token){
 for(const side of ['p','e']){
  if(reduced())pulse($(side==='p'?'#pFighter':'#eFighter'),'arena-enter',460);
  // No delay or queued callback may steal a subsequent attack/turn.
  if(token===turnToken)playCosmetic(side,(side==='p'?p():e()).athlete.sport==='track'?'Track_Match_Start':'Arena_Entrance');
 }
}
const reactionClip=(region,damage)=>window.JAYOInjury.clipForRegion(region);
const reactionTiming=region=>region==='head'?[[0,0],[.078,.28],[.145,.29],[.35,.47],[.77,.69],[1.12,1]]:region==='leg'?[[0,0],[.09,.22],[.16,.23],[.42,.49],[.82,.76],[1.12,1]]:[[0,0],[.075,.28],[.14,.29],[.34,.50],[.73,.73],[1.05,1]];
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Randomized KO presentation only. Use an independent random draw; the combat RNG,
 // HP, damage, momentum, ratings and replacement selection do not depend on it.
const KO_VARIANTS=Object.freeze(['Knockdown','Knockout_Flyout','Knockout_Rollout']);
function chooseKO(random=Math.random){
 if(random===Math.random&&globalThis.crypto?.getRandomValues){
  const a=new Uint32Array(1);do{crypto.getRandomValues(a);}while(a[0]===0xffffffff);return KO_VARIANTS[a[0]%3];
 }
 return KO_VARIANTS[Math.min(2,Math.max(0,Math.floor(random()*3)))];
}
function playKO(side,choice){
 const r=window.JAYORigs,host=$(side==='p'?'#pFighter':'#eFighter'),stage=$('#stage');
 // Accessibility / unavailable WebGL: hold the normal KO rather than fling a sprite.
 const wanted=reduced()?'Knockdown':choice,available=r.status(side).clips.includes(wanted);
 const name=available?wanted:'Knockdown',started=r.play(side,name,true);
 const duration=started?Math.max(1250,Math.ceil(r.presentationDuration(side,name)*1000)):1250;
 const origin=pos(side,'body'),ground=pos(side,'leg');
 effect('ko-burst-v108',origin,1100,'K.O.!');
 if(started&&!reduced()&&name!=='Knockdown'){
  // Stage-relative dust / speed lines follow the direction of the actual exiting fighter.
  const sign=side==='p'?-1:1,travel=sign<0?ground.x+host.clientWidth:stage.clientWidth-ground.x+host.clientWidth;
  const token=turnToken,n=name==='Knockout_Rollout'?8:3;
  for(let i=0;i<n;i++){const u=i/n,delay=name==='Knockout_Rollout'?265+u*1450:70+u*650;
   setTimeout(()=>{if(token!==turnToken||r.status(side).clip!==name)return;
    const t=name==='Knockout_Rollout'?u:u*u*(2-u),x=ground.x+sign*travel*t;
    if(x<0||x>stage.clientWidth)return;
    const dust=effect(name==='Knockout_Rollout'?'ko-roll-dust':'evade-streak',{x,y:name==='Knockout_Rollout'?ground.y:origin.y},520);
    dust.style.setProperty('--evade-dir',sign);
   },delay);
  }
 }
 return {name,duration};
}

function camera(side,phase){if($('#stage').dataset.win&&!phase.startsWith('victory'))return; // the last turn can end after the win has begun
 $('#stage').dataset.cine=phase==='idle'?'':phase;$('#stage').dataset.focus=side;window.JAYORigs.camera(side,phase);}
async function cinematicIntro(side,move,athlete,profile){
 if(reduced()||!window.JAYORigs.status(side).ready)return;
 const cut=$('#cineTitle');cut.querySelector('small').textContent=athlete.name;cut.querySelector('strong').textContent=move.name;
 cut.style.setProperty('--signature',profile.color);$('#stage').style.setProperty('--signature',profile.color);
 camera(side,'portrait');
 // A celebration, as after perfect timing, fitted to the time this close-up already takes.
 const lead=move.ultimate&&window.JAYOSportMotion?.celebration(athlete,'before'),ms=profile.intro||520;if(lead){const part=window.JAYOSportMotion.shortOf(lead);window.JAYORigs.play(side,part.name,true,[[0,0],[ms/1000,part.seconds]]);}
 await wait(ms);camera(side,'idle');
}
function effect(cls,pt,duration=550,txt){let n=fxElement(cls,pt.x,pt.y,txt);setTimeout(()=>n.remove(),duration);return n;}
// Keyframe 16 at 24 fps is the authored contact pose. Distinct timing
// profiles preserve the same underlying clips and change only playback pacing.
const CONTACT=15/24,CLIP_END=35/24;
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
function burst(pt,cricket=false,blocked=false,profile=null){
 if(reduced())return;
 const colors=blocked?'#7deeff':profile?.color||(cricket?'#ffad48':'#96faff');
 let n=effect(blocked?'guard-ripple':'anime-ring',pt,570);n.style.setProperty('--fxcolor',colors);n.style.setProperty('--power',String(profile?.power||1));
 n=effect(blocked?'guard-spark':'impact-star',pt,400);n.style.setProperty('--fxcolor',colors);n.style.setProperty('--power',String(profile?.power||1));
 for(let i=0;i<14;i++){
  const n=effect('anime-spark',pt,600),ang=i*360/14+Math.random()*12;
  n.style.setProperty('--angle',ang+'deg');n.style.setProperty('--fxcolor',colors);n.style.setProperty('--spread',(55+Math.random()*85)+'px');
 }
 pulse($('#stage'),'impact-frame',250);
}
const golfImpact=(point,profile)=>burst(point,false,false,profile);
function approvedHitWord(point,move,a,profile){
 if(reduced())return;
 const word=a.sport==='golf'&&move.name==='Power Drive'?'FOURRRR':a.sport==='baseball'&&profile.anchor==='racket'?'FOURRRR':a.sport==='cricket'&&a.role!=='Bowler'?({'Six Smash':'BOOM!','Cover Drive':'POW!','Sweep Strike':'POW!','Counter Return':'HIT!'})[move.name]:a.sport==='nfl'&&move.name==='Crack Block'?'BANG!':null;
 if(word){const fx=effect('float-damage evade-text',{x:point.x,y:point.y-30},750,word);fx.style.color=profile.color;}
}
// Approved contact effects are cosmetic and called only at the release event.
const cinematicKind=(a,m)=>window.JAYOApprovedCinematics?.kind(a,m);
function approvedRelease(side,a,m,point){
 if(reduced())return;const kind=cinematicKind(a,m);
 if(kind==='crown'){const head=window.JAYORigs.anchor(side,'head')||pos(side,'head'),n=effect('approved-crown',{x:head.x,y:Math.max(48,head.y-46)},830);n.innerHTML='<i></i><b>KING’S CROWN</b>';}
 if(kind==='rim')effect('approved-rim',{x:point.x,y:point.y+9},660);
}
function cinematicBall(ball,kind,source,target,t,h,own){
 const q=window.JAYOApprovedCinematics?.flight(kind,source,target,t,h,reduced());if(!q)return null;
 ball.style.left=q.x+'px';ball.style.top=q.y+'px';ball.style.opacity=q.hidden?'0':'1';
 if(kind==='meteor'){ball.classList.add('approved-meteor');ball.style.width=ball.style.height=own*q.scale+'px';}
 return q;
}
function attachRibbon(ball,kind){if(kind!=='ribbon'||reduced())return null;const n=fxElement('approved-ribbon',0,0);n.innerHTML='<b>FINISH</b>';return n;}
// A volley leaves from the body part that met the ball: either boot, or the forehead.
const volleyFrom={p:null,e:null};
// A left-handed shooter lets go of the ball from the left hand.
const shootingHand=a=>window.JAYOSportMotion?.preferredSide(a)==='left'?'gloveL':'glove';
function launchOrigin(side,m,a,contact=false){
 if(a.sport==='track')return pos(side,'body');
 const base=combatProfile(m,a),profile=volleyFrom[side]?{...base,anchor:volleyFrom[side].anchor}:isHooper(a)&&base.anchor==='glove'?{...base,anchor:shootingHand(a)}:base;
 return window.JAYORigs.anchor?.(side,profile.anchor,contact?CONTACT:null)||pos(side,profile.anchor==='head'?'head':profile.anchor==='foot'?'leg':'arm');
}
function charge(side,m,a,profile){
 const origin=launchOrigin(side,m,a);
 if(!reduced()){
  const n=effect('anime-charge',origin,profile.release);n.style.setProperty('--fxcolor',profile.color);n.style.animationDuration=profile.release+'ms';
  // The charge follows the animated contact point during anticipation.
  let start=performance.now();function follow(now){if(!n.isConnected)return;const q=launchOrigin(side,m,a);n.style.left=q.x+'px';n.style.top=q.y+'px';if(now-start<profile.release)requestAnimationFrame(follow);}requestAnimationFrame(follow);
 }
}
async function animateAttack(side,move,athlete,result,region,visualOnly=false,counterPreview=false,placement=null){
 const other=side==='p'?'e':'p',profile={...combatProfile(move,athlete)};
 if(!visualOnly)profile.flight=Math.round(profile.flight*(move.flightFactor||1));
 const manual=side==='e'&&!visualOnly&&!p().guard&&p().energy>=TurnEngine.activeEvadeCost,evadeToken=turnToken;
 if(manual)profile.release=Math.max(profile.release,1400);
 const special=move.name==='Thunder Volley'?'thunder':TurnEngine.sixVolley(move)&&move.ultimate?'king':null;
 const slash=!reduced()&&window.JAYOSuperSlide?.is(move);if(slash){await superSlideCoil(side,turnToken,450);profile.release=450;}
 const signature=slash?window.JAYOSuperSlide.current():!reduced()&&special?window.JAYOSignature?.begin($('#stage'),special,side):null;
 let batDeflection=!!result.blocked&&athlete.sport==='soccer'&&TurnEngine.isBatCounter((other==='p'?p():e()).athlete);
 if(!slash)await cinematicIntro(side,move,athlete,profile);
 const duration=profile.release/1000;
 const timing=reduced()?null:window.JAYOAnimeCues?window.JAYOAnimeCues.attackTiming(profile.release):[[0,0],[profile.windup/1000,.33],[duration-.075,.43],[duration,CONTACT],[duration+.095,.70],[duration+.27,1.02],[duration+.71,CLIP_END]];
 camera(side,'windup');
 window.JAYORigs.play(side,moveClip(move,athlete),false,slash?window.JAYOSuperSlide.timing(profile.release):!reduced()&&window.JAYOApprovedCinematics?.timing(cinematicKind(athlete,move),profile.release)||timing);if(!slash)charge(side,move,athlete,profile);
 if(TurnEngine.isKeeper(athlete)||isHooper(athlete))carryBall(side,move,athlete,profile.release);if(isGridiron(athlete))runBall(side,move,athlete,profile.release);if(isBaseball(athlete))pitchBall(side,move,athlete,profile.release);
 signature?.charge(()=>launchOrigin(side,move,athlete),()=>pos(side,'body'),profile.release);
 pulse($(side==='p'?'#pFighter':'#eFighter'),'attacking',profile.release+300);
 let manualOffset=null;
 if(manual){
  manualOffset=await window.JAYOEvade.begin(p(),move,profile.release);
  if(evadeToken!==turnToken)return;
  Object.assign(result,TurnEngine.activeEvadeResult(move,p(),result,manualOffset,placement));
  batDeflection=!!result.blocked&&athlete.sport==='soccer'&&TurnEngine.isBatCounter(p().athlete);
 }else {await wait(reduced()?625:profile.release);if(!visualOnly&&side==='p'){Object.assign(result,TurnEngine.modeledEvade(move,e(),result,placement));batDeflection=!!result.blocked&&athlete.sport==='soccer'&&TurnEngine.isBatCounter(e().athlete);}}
 const setupShift=!visualOnly&&side==='p'&&TurnEngine.batSetupAllowed(e(),result);
 if(setupShift){
  const host=$('#eFighter'),bounds=$('#stage').getBoundingClientRect(),span=Math.min(88,bounds.width*.20,bounds.height*.23)*1.22;
  host.classList.add('evade-recover');host.style.setProperty('--evade-x',result.evadeNX*span+'px');host.style.setProperty('--evade-y',result.evadeNY*span*.75+'px');
 }
 camera(side,'release');
 window.JAYORigs.contact?.(side);const source=launchOrigin(side,move,athlete,true);if(athlete.sport==='golf')burst(source,false,false,profile);approvedHitWord(source,move,athlete,profile);approvedRelease(side,athlete,move,source);
 if(slash)signature?.strike(source,pos(other,region));else if(window.JAYOAnimeCues)animeRelease(side,source,profile,pos(other,region));
 if(!reduced()&&!window.JAYOAnimeCues){
  let lines=fxElement('speed-lines',0,0);setTimeout(()=>lines.remove(),460);
  let slash=effect('release-cut '+(athlete.sport==='cricket'?'bat-slash':'kick-slash'),source,460);slash.style.setProperty('--fxcolor',profile.color);slash.style.setProperty('--dir',side==='p'?'1':'-1');
 }
 if(!reduced()&&!window.JAYOAnimeCues){
   let ring=effect('launch-ring',source,490);ring.style.setProperty('--fxcolor',profile.color);
   ring.style.setProperty('--tilt',trajectory(move)==='HIGH ARC'?'-55deg':trajectory(move)==='LOW SKIM'?'65deg':'15deg');
 }
 const originalTarget=pos(other,region);
 const liveCounterTarget=other==='p'?p():e(),counterTarget=counterPreview?{...liveCounterTarget,hp:100,energy:8,guard:null}:liveCounterTarget;
 const counterContext=(!visualOnly||counterPreview)&&TurnEngine.canCounter(counterTarget,move,result)?{target:counterTarget,result,manual:other==='p'&&!counterPreview,preview:counterPreview}:null;
 if(!visualOnly||counterPreview){const timing=TurnEngine.counterProfile(move,counterTarget,result);profile.flight=timing.baseFlightMs;if(counterContext)counterContext.timing=timing;}
 const aim=result.activeEvade&&manualOffset&&!result.partialDodge?{x:originalTarget.x-manualOffset.x,y:originalTarget.y-manualOffset.y}:null;
 const arrival=await animateBall(side,other,move,athlete,result.hit,region,source,profile,result.dodged,result.hitBalls,signature,batDeflection,aim,counterContext,placement);
 if(setupShift){const host=$('#eFighter');host.style.setProperty('--evade-x','0px');host.style.setProperty('--evade-y','0px');setTimeout(()=>host.classList.remove('evade-recover'),280);}
 if(manual&&evadeToken===turnToken)window.JAYOEvade.recover();
 if(manual&&evadeToken!==turnToken)return;
 if(result.catchOutcome){
  const perfect=result.catchOutcome==='perfect',label=perfect?'PERFECT CATCH':result.catchOutcome==='partial'?'PARTIAL CATCH':'GLOVE DEFLECTION';
  signature?.fade(arrival);camera(other,'impact');banner(label);window.JAYOAnimeCues?.contact($('#fx'),arrival,source,{caught:perfect,deflected:!perfect,damage:result.damage},profile,reduced());
  const glove=effect('keeper-glove',arrival,800,'🧤');glove.dataset.outcome=result.catchOutcome;
  effect('float-damage evade-text',{x:arrival.x,y:arrival.y-44},1050,label);
  pulse($(other==='p'?'#pFighter':'#eFighter'),'keeper-save',650);
  let spark=effect('guard-spark',arrival,500);spark.style.setProperty('--fxcolor',perfect?'#b8fa35':'#ffc56b');
  const held=fxElement('projectile keeper-held'+(athlete.sport==='cricket'?' cricket':''),arrival.x,arrival.y);
  held.style.color=perfect?'#b8fa35':'#ffc56b';
  window.JAYOBall?.draw(held,'STRAIGHT',0,side);
  if(!perfect){const dx=other==='p'?-65:65;held.animate([{transform:'translate(-50%,-50%)'},{transform:'translate('+dx+'px,-70px)',opacity:0}],{duration:450,fill:'forwards'});effect('float-damage',{x:arrival.x,y:arrival.y+30},900,'-'+formatDamage(result.damage));}
  await wait(reduced()?200:600);window.JAYOBall?.detach(held);held.remove();return;
 }
 if(result.countered){
  signature?.fade(arrival);camera(other,'release');banner('PERFECT COUNTER');window.JAYOAnimeCues?.contact($('#fx'),arrival,source,{returned:true},profile,reduced());
  effect('float-damage evade-text',arrival,1200,'PERFECT COUNTER');
  let spark=effect('guard-spark',arrival,470);spark.style.setProperty('--fxcolor','#c7ff57');
  const returned=await animateBall(other,side,{name:'Counter Return',tag:'power'},athlete,true,'body',arrival,{...profile,flight:650,color:'#b8fa35'},false,null,null,false);
  camera(side,'impact');burst(returned,athlete.sport==='cricket',false,{...profile,color:'#b8fa35'});
  react(side,'arm',result.counterDamage,false,true,returned);return;
 }
 if(result.partialDodge){
  signature?.impact(originalTarget,false,result.hitBalls/6);
  effect('float-damage evade-text',originalTarget,1100,'PARTIAL DODGE · '+result.hitBalls+'/6 HIT');
  if(!reduced()){let n=effect('guard-spark',originalTarget,330);n.style.setProperty('--fxcolor',profile.color);}
  window.JAYORigs.play(other,region==='leg'?'Limp':'Body_Recoil',false,reduced()?null:[[0,0],[.10,.36],[.30,.60],[.64,1.10]]);if(!visualOnly){effect('float-damage', {x:originalTarget.x,y:originalTarget.y+25},900,'-'+formatDamage(result.damage));}
  return;
 }
 if(result.dodged){signature?.fade(arrival);const label=effect('float-damage evade-text',originalTarget,950,result.activeEvade?'ACTIVE EVADE':'DODGED'); if(!reduced()){let n=effect('evade-ring',originalTarget,520);n.style.setProperty('--fxcolor','#b8fa35');}return;}
 if(result.hit){
  camera(other,'impact');signature?.impact(arrival,result.blocked,result.blocked?.65:1);if(window.JAYOAnimeCues)window.JAYOAnimeCues.contact($('#fx'),arrival,source,{zone:'direct',damage:result.damage,deflected:result.blocked},profile,reduced());else burst(arrival,athlete.sport==='cricket',result.blocked,profile);
  if(!reduced()&&!window.JAYOAnimeCues){
   window.JAYORigs.hitStop(side,75);
   let mark=effect(result.blocked?'guard-ripple':'impact-ink',arrival,420);
   mark.style.setProperty('--fxcolor',result.blocked?'#73edff':profile.color);
  }
  if(visualOnly){if(result.blocked){if(!batDeflection||reduced())window.JAYORigs.play(other,guardClip((other==='p'?p():e()).athlete));effect('shield',arrival,600);}else{window.JAYORigs.play(other,reactionClip(region,result.damage),false,reduced()?null:reactionTiming(region));effect('impact',arrival,500);}}
  else react(other,region,result.damage,result.blocked,true,arrival,batDeflection&&!reduced());
  if(batDeflection)await deflectSoccerBall(other,arrival,profile);
  if(result.partialVolley)effect('float-damage evade-text',{x:arrival.x,y:arrival.y+34},950,result.hitBalls+'/6 HIT');
 }else{
  signature?.fade(arrival);
  // A miss travels past the opponent; it never produces a hit reaction or impact on them.
  if(!reduced()){let n=effect('miss-dust',arrival,480);n.style.setProperty('--fxcolor',profile.color);}
  react(other,region,0,false,false,arrival);
 }
}
function trajectory(m){return m.header?'DRIVEN':m.ultimate&&m.path?m.path:m.bomb?(m.ultimate?'METEOR':'BOMB'):m.tag==='aerial'?'HIGH ARC':m.tag==='ground'?'LOW SKIM':m.tag==='precision'||m.tag==='deceptive'?'CURVE':'STRAIGHT';}
function pos(side,region){const tracked=window.JAYORigs.anchor?.(side,region);if(tracked)return tracked;let f=$(side==='p'?'#pFighter':'#eFighter'),s=$('#stage').getBoundingClientRect(),r=f.getBoundingClientRect();return {x:r.left-s.left+r.width*.5-(window.JAYORanges?.dodgePan||0),y:r.top-s.top+r.height*(region==='head'?.22:region==='leg'?.78:.48)};}
function fxElement(cls,x,y,txt){let d=document.createElement('div');d.className=cls;d.style.left=x+'px';d.style.top=y+'px';if(txt)d.textContent=txt;$('#fx').append(d);return d;}
function pulse(el,cls,ms=700){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),ms);}
// A ball that arrives at the neck or higher, against where the athlete now stands, is ducked, whichever attack it is.
// Same arena units as the engine's header rule: .10 is the shoulders, .56 the forehead. Bombs land at the feet.
const DUCK_HEIGHT=.20;
function headHigh(shot){return !shot.move.bomb&&(shot.y-shot.aimY)*.75>=DUCK_HEIGHT;}
// The dodge leans away from the ball, and the ball carries on past instead of stopping beside the athlete.
const foundationDodge=(a,duck,back,move)=>duck?'Duck_Dodge':a?.sport==='track'?(a.id==='men-track-usain-bolt'?'JAYO_Sprint_Recovery':back?'JAYO_Afterimage_Evasion':'JAYO_Flash_Dodge'):back?(a?.sport==='golf'?'Golf_Backward_Dodge':a?.sport==='cricket'&&a.role==='Batter'?'Backfoot_Dodge':'Backward_Dodge'):a?.sport==='cricket'&&a.role==='Bowler'?'Misdirection':a?.sport==='nfl'&&a.role==='Wide Receiver'?'Route_Dodge':evadeClip(move);
function dodgePast(receiver,shot,from,aim,path,profile,sport){
 const duck=headHigh(shot),back=!duck&&Math.abs(shot.y)>Math.abs(shot.x)&&Math.sign(shot.y)===(receiver==='p'?1:-1),host=$(receiver==='p'?'#pFighter':'#eFighter');
 // Near the edge of a narrow screen the lean is smaller, so it doesn't carry the athlete out of view.
 // Lean to the side of the ball the athlete is on. If the ball is dead in line, follow their run, or with no sideways run lean away from its travel.
 const lateral=shot.x-shot.aimX,side=Math.abs(lateral)>.12?Math.sign(lateral):Math.abs(shot.x)>.08?Math.sign(shot.x):aim.x<from?.x?1:-1,x=pos(receiver,'body').x,room=(side<0?x:$('#stage').clientWidth-x)-40;
 playCosmetic(receiver,foundationDodge(shot.receiver?.athlete,duck,back,shot.move),false,[[0,0],[.14,.48],[.50,.70],[.92,1]],side*clamp(room/70,.35,1)); // full lean by the time the ball passes
 // Hold the ground just gained until the ball has gone, then ease back to the mark.
 pulse(host,'evade-recover',900);host.style.transitionDelay='.16s';setTimeout(()=>{host.style.transitionDelay='';},900);
 if(reduced()||shot.move.bomb||path==='QUAKE'||!from)return;
 const height=$('#stage').clientHeight,near=window.JAYOTrajectory.point(from,aim,.9,path,height),speed={x:(aim.x-near.x)/(shot.profile.flightMs*.1),y:(aim.y-near.y)/(shot.profile.flightMs*.1)};
 // The ball stays on its own side of the athlete. If it was heading across the body it glances away and drops.
 const gap=(aim.x-x)*-side,away=Math.max(-speed.x*side,(62-gap)/170,.2);
 // Over a duck it simply carries on.
 if(duck)speed.y=Math.min(speed.y,0);
 else{if(speed.x*side>0)speed.y=Math.max(speed.y,height*.24/420);speed.x=-side*away;}
 const ball=fxElement('projectile'+(sport==='cricket'?' cricket':''),aim.x,aim.y),start=performance.now(),life=420;
 ball.style.color=profile.color;ball.dataset.path=path;ball.style.setProperty('--accuracy-scale',window.JAYOCombatAssist.ballScale(shot.move.acc));
 (function fly(now){
  const ms=Math.max(0,now-start);
  if(!ball.isConnected||ms>=life){window.JAYOBall?.detach(ball);ball.remove();return;}
  ball.style.left=aim.x+speed.x*ms+'px';ball.style.top=aim.y+speed.y*ms+'px';ball.style.opacity=String(Math.min(1,(life-ms)/160));
  window.JAYOBall?.draw(ball,path,1+ms/shot.profile.flightMs,receiver==='p'?'e':'p');
  requestAnimationFrame(fly);
 })(start);
}
function evadeClip(m){let path=trajectory(m);return path==='HIGH ARC'?'Duck_Dodge':path==='LOW SKIM'?'Jump_Dodge':'Sidestep_Dodge';}
function animateBall(from,to,m,athlete,hit,region,source,profile,dodged=false,hitBalls=null,signature=null,batDeflection=false,aim=null,counterContext=null,placement=null){return new Promise(resolve=>{
 source=source||launchOrigin(from,m,athlete,true);let target=aim|| (batDeflection?(window.JAYORigs.anchor?.(to,'bat')||pos(to,'arm')):pos(to,region)),stage=$('#stage').getBoundingClientRect();
 const dir=from==='p'?1:-1;
 const six=TurnEngine.sixVolley(m)&&profile.projectiles===6;
 let partial=six&&hitBalls>0&&hitBalls<6,bypass=dodged||partial;
 if(!hit&&!dodged){target={x:clamp(target.x+dir*stage.width*.12,10,stage.width-10),y:clamp(target.y-stage.height*.14,10,stage.height-12)};}
 let path=trajectory(m),c=athlete.sport==='cricket'?' cricket':'',ball=fxElement('projectile'+c,source.x,source.y),start=performance.now(),duration=counterContext?counterContext.timing.flightMs:reduced()?180:profile.flight*(dodged?1.25:1);
 ball.style.color=profile.color;ball.dataset.path=path;ball.style.setProperty('--accuracy-scale',window.JAYOCombatAssist.ballScale(m.acc));if(signature)ball.classList.add('signature-projectile',m.name==='Thunder Volley'?'thunder-projectile':'king-projectile');let prev=0,evadeStarted=false,batStarted=false,counterDecided=false,counterContact=false;
 if(counterContext?.manual)window.JAYOCounter.begin(start,duration,counterContext.timing.windowMs,TurnEngine.isKeeper(counterContext.target.athlete));
 const kind=cinematicKind(athlete,m),ribbon=attachRibbon(ball,kind),own=ball.offsetWidth||29;
 const balls=[{node:ball,last:{...source}}],splitAt=.16;
 const dx=target.x-source.x,dy=target.y-source.y,length=Math.hypot(dx,dy)||1;
 const axis={x:dx/length,y:dy/length},normal={x:-axis.y,y:axis.x};
 const spread=Math.min(42,Math.max(21,stage.width*.065),stage.height*.105)*(m.ultimate?1.12:1);
 function split(x,y){
  ball.classList.add('six-projectile');
  for(let i=1;i<6;i++){const n=fxElement('projectile cricket six-projectile',x,y);n.style.color=profile.color;n.dataset.path=path;n.style.setProperty('--accuracy-scale',window.JAYOCombatAssist.ballScale(m.acc));if(signature)n.classList.add('signature-projectile','king-projectile');balls.push({node:n,last:{x,y}});}
  if(!reduced()){let n=effect('six-split-ring',{x,y},340);n.style.setProperty('--fxcolor',profile.color);}
 }

 function frame(now){let t=clamp((now-start)/duration,0,1);
  if(counterContext&&!counterDecided){
   if(counterContext.manual)window.JAYOCounter.update(now);
   if(t>= (TurnEngine.isKeeper(counterContext.target.athlete)?Math.min(.88,Math.max(.74,.58+.85*counterContext.timing.windowMs/duration+.015)):Math.min(.88,Math.max(.74,.58+.50*counterContext.timing.windowMs/duration+.015)))){counterDecided=true;
    const error=counterContext.preview?0:counterContext.manual?window.JAYOCounter.end():TurnEngine.counterTiming(Math.random,counterContext.timing);
    Object.assign(counterContext.result,TurnEngine.resolveCounter(m,counterContext.target,counterContext.result,error));
    if(counterContext.result.catchOutcome){
     counterContact=true;batDeflection=false;partial=false;bypass=false;hit=true;dodged=false;target=pos(to,'body');
    }else if(counterContext.result.countered){
     counterContact=true;batDeflection=false;partial=false;bypass=false;hit=true;dodged=false;
     const cricket=counterContext.target.athlete.sport==='cricket',lead=Math.max(.10,duration*(1-t)/1000);
     if(!reduced())window.JAYORigs.play(to,isBowler(counterContext.target.athlete)?'Bowling_Rally_Return':isReceiver(counterContext.target.athlete)?'Receiver_Return':isTennis(counterContext.target.athlete)?'Forehand_Return':isHooper(counterContext.target.athlete)||isBaseball(counterContext.target.athlete)?'Rally_Return':cricket?'Cover_Drive':'Cannon_Shot',false,[[0,0],[lead*.50,.32],[lead,CONTACT],[lead+.28,.93],[lead+.62,CLIP_END]]);
    }else if(counterContext.result.counterAttempt&&TurnEngine.isBatCounter(counterContext.target.athlete)&&!reduced()){
     const lead=Math.max(.10,duration*(1-t)/1000);
     window.JAYORigs.play(to,'Cover_Drive',false,[[0,0],[lead*.50,.32],[lead,CONTACT],[lead+.28,.93],[lead+.62,CLIP_END]]);
    }
   }
  }
  if(counterContact&&!counterContext.result.catchOutcome){const cricket=counterContext.target.athlete.sport==='cricket';const contact=window.JAYORigs.anchor?.(to,isBowler(counterContext.target.athlete)||isReceiver(counterContext.target.athlete)?'glove':isTennis(counterContext.target.athlete)||isBaseball(counterContext.target.athlete)?'racket':isHooper(counterContext.target.athlete)?'mitts':cricket?'bat':'foot');if(contact)target=contact;}
  let route=bypass?Math.min(1,t/.80):t,u=route;
  if(batDeflection&&(!counterContext||counterDecided)&&!reduced()){
   if(!batStarted&&t>=.38){batStarted=true;const lead=Math.max(.10,duration*(1-t)/1000);window.JAYORigs.play(to,'Forward_Block',false,[[0,0],[lead*.55,.32],[lead,CONTACT],[lead+.28,.93],[lead+.62,CLIP_END]]);}
   if(batStarted){const live=window.JAYORigs.anchor?.(to,'bat');if(live)target={x:live.x,y:live.y};}
  }
  if(dodged&&!counterContact&&!aim&&!evadeStarted&&t>=.42&&(!counterContext||counterDecided)){evadeStarted=true;const name=evadeClip(m),lead=Math.max(.10,duration*(.80-t)/1000);if(!reduced()){const played=window.JAYORigs.play(to,name,false,[[0,0],[lead,.48],[lead+.30,.70],[lead+.56,1]]);if(!played)pulse($(to==='p'?'#pFighter':'#eFighter'),'fallback-'+name,800);let n=effect('evade-streak',pos(to,region),500);n.style.setProperty('--evade-dir',to==='p'?-1:1);}}

  // The launch starts decisively; curved and lobbed shots hold longer at the apex.
  if(path==='STRAIGHT'||path==='LOW SKIM')u=1-Math.pow(1-route,1.16);
  let x=source.x+(target.x-source.x)*u,y=source.y+(target.y-source.y)*u;
  if(path==='HIGH ARC')y-=Math.sin(route*Math.PI)*Math.min(145,stage.height*.23);
  if(path==='CURVE'){y-=Math.sin(route*Math.PI)*Math.min(85,stage.height*.16);x+=dir*Math.sin(route*Math.PI*2)*Math.min(30,stage.width*.04);}
  if(path==='LOW SKIM')y+=Math.sin(route*Math.PI)*Math.min(62,stage.height*.13);if(path==='BOUNCE')y+=Math.sin(Math.PI*Math.min(1,route/.80))*Math.min(55,stage.height*.14)+(route>.80?Math.sin((route-.80)/.20*Math.PI)*(-12):0);
  // Readable left/right bend during flight, while a hit still lands on the rig.
  if(placement){const bend=Math.sin(route*Math.PI);if(placement==='left'||placement==='right')x+=(placement==='left'?-1:1)*bend*Math.min(36,stage.width*.05);else y+=(placement==='forward'?-1:1)*bend*Math.min(36,stage.height*.08);}
  if(bypass&&t>.80){let extra=(t-.80)/.20;x=target.x+dir*stage.width*.20*extra;y=target.y+(target.y-source.y)*.20*extra;}
  const cinematic=(!bypass||t<=.80)?cinematicBall(ball,kind,source,target,route,stage.height,own):null;if(cinematic&&!bypass){x=cinematic.x;y=cinematic.y;}
  if(ribbon){ribbon.style.left=x+'px';ribbon.style.top=y+'px';ball.style.opacity='0';}
  if(six&&t>=splitAt&&balls.length===1)split(x,y);
  // One bat contact, six distinct balls in two staggered ranks of three.
  // Spread quickly, hold a readable six-ball formation, then converge at impact.
  const q=clamp((t-splitAt)/(1-splitAt),0,1);
  const fan=six?Math.min(1,q/.22,(1-q)/.24):0;
  const trailDue=!reduced()&&t-prev>(six?.072:.035);if(trailDue)prev=t;
  const p=window.JAYOBall?.profiles[path],turns=(p?.turns||3)*(path==='HIGH ARC'?-1:1)*(from==='e'?-1:1);
  for(let i=0;i<balls.length;i++){
   const item=balls[i],n=item.node,row=i%3-1,rank=i<3?-.5:.5;
   if(partial&&i<hitBalls&&t>=.80){if(!item.arrived){item.arrived=true;window.JAYOBall?.detach(n);n.remove();if(!reduced()){let spark=effect('guard-spark',target,240);spark.style.setProperty('--fxcolor',profile.color);}}continue;}
   const laneFan=partial&&i<hitBalls?fan*clamp((.80-t)/.15,0,1):fan;
   const along=laneFan*spread*(rank*1.18+Math.abs(row)*.22),across=laneFan*spread*row;
   const bx=x+axis.x*along+normal.x*across,by=y+axis.y*along+normal.y*across;
   n.style.left=bx+'px';n.style.top=by+'px';
   n.style.setProperty('--spin',(t*360*turns+(i*53*fan))+'deg');window.JAYOBall?.draw(n,path,t,from,m.ultimate?1:0);n.style.setProperty('--depth',String(.87+.23*t));
   if(trailDue&&!cinematic?.hidden&&!ribbon){let tr=fxElement('trail'+c+' trail-'+path.toLowerCase().replace(' ','-')+(six?' six-trail':''),bx,by);tr.style.color=profile.color;tr.style.setProperty('--trail-angle',Math.atan2(by-item.last.y,bx-item.last.x)+'rad');tr.style.setProperty('--trail-dir',dir===1?'1':'-1');tr.animate([{opacity:.88},{opacity:0}],{duration:190,fill:'forwards'});setTimeout(()=>tr.remove(),215);}
   item.last={x:bx,y:by};
  }
  signature?.flight(balls.map(item=>item.arrived?null:item.last));
  if(t<1)requestAnimationFrame(frame);else{ribbon?.remove();if(kind==='meteor'&&!reduced()&&!dodged)bombLanding(x,y,own*1.9);for(const item of balls){window.JAYOBall?.detach(item.node);item.node.remove();}resolve(partial?target:{x,y});}
 }requestAnimationFrame(frame);
 });}
let deflectionSequence=0;
function deflectSoccerBall(side,contact,profile){
 if(reduced())return Promise.resolve();
 const stage=$('#stage').getBoundingClientRect(),dir=side==='e'?1:-1,kind=deflectionSequence++%3;
 const route=['HIGH POP-UP','SIDE GLANCE','LOW SKIM'][kind],path=['HIGH ARC','CURVE','LOW SKIM'][kind];
 const floor=Math.max(18,stage.height*.91),x=contact.x,y=contact.y;
 const end=kind===1?{x:clamp(x+dir*stage.width*.28,8,stage.width-8),y:clamp(y+stage.height*.08,8,floor)}:{x:clamp(x-dir*stage.width*(kind===0?.20:.28),10,stage.width-10),y:kind===0?clamp(y+stage.height*.05,10,floor):floor};
 const arc=kind===0?Math.min(100,stage.height*.19):kind===1?Math.min(30,stage.height*.08):Math.min(11,stage.height*.03);
 const ball=fxElement('projectile deflected-ball',x,y);ball.style.color='#ffe18a';ball.dataset.path=path;
 const marker=effect('float-damage bat-deflect-label', {x:clamp(x,65,stage.width-65),y:y+25},900,route);
 const impact=effect('guard-spark',contact,280);impact.style.setProperty('--fxcolor','#ffe18a');
 let start=performance.now(),last={x,y},trailAt=-1;
 return new Promise(resolve=>{function frame(now){const t=clamp((now-start)/560,0,1),u=1-Math.pow(1-t,1.45);
  let bx=x+(end.x-x)*u,by=y+(end.y-y)*u-Math.sin(t*Math.PI)*arc;
  if(kind===2)by-=Math.abs(Math.sin(t*Math.PI*3))*arc*(1-t);
  ball.style.left=bx+'px';ball.style.top=by+'px';ball.style.setProperty('--spin',(t*1800*dir)+'deg');ball.style.setProperty('--depth',String(1-.30*t));
  window.JAYOBall?.draw(ball,path,t,side);
  if(t-trailAt>.08){trailAt=t;let tr=effect('trail deflection-trail',{x:bx,y:by},180);tr.style.color='#ffc76f';tr.style.setProperty('--trail-angle',Math.atan2(by-last.y,bx-last.x)+'rad');}
  last={x:bx,y:by};if(t<1)requestAnimationFrame(frame);else{window.JAYOBall?.detach(ball);ball.remove();resolve();}
 }requestAnimationFrame(frame);});}
function attackRegion(m){return trajectory(m)==='HIGH ARC'?'head':trajectory(m)==='LOW SKIM'?'leg':m.tag==='power'?'arm':pick(['head','arm','leg']);}
function react(side,region,damage,guarded,hit,contactPoint=null,guardAlreadyPlaying=false,clipOverride=null,localImpact=false){const target=contactPoint||pos(side,region), f=$(side==='p'?'#pFighter':'#eFighter');if(guarded){if(!guardAlreadyPlaying)window.JAYORigs.play(side,guardClip((side==='p'?p():e()).athlete));let s=fxElement('shield',target.x,target.y);setTimeout(()=>s.remove(),600);}else if(hit){let s=fxElement('impact',target.x,target.y);setTimeout(()=>s.remove(),600);const clip=clipOverride||reactionClip(region,damage);window.JAYORigs.play(side,clip,false,reduced()?null:reactionTiming(region));pulse(f,'hit-'+region,900);if(!reduced()&&!localImpact)pulse($('#stage'),'shake',350);}let text=hit?(damage>0?'-'+formatDamage(damage):'BLOCK'):'MISS';let n=fxElement('float-damage'+(guarded?' blocked':''),target.x,target.y-30,text);setTimeout(()=>n.remove(),1000);}
function showInjury(side,region,damage,point,playReaction=true){if(!(damage>0))return;const f=$(side==='p'?'#pFighter':'#eFighter');const labels={leg:'LEG HIT · AGI ↓',arm:'ARM HIT · VOL ↓',head:'HEAD HIT · ACC ↓',body:'BODY HIT'};const n=effect('injury-callout', {x:point.x,y:point.y-52},1250,labels[region]||labels.body);n.dataset.region=region;f.dataset.lastImpact=region;pulse(f,'injury-visible',1000);if(playReaction){window.JAYORigs.play(side,reactionClip(region,damage),false,reduced()?null:reactionTiming(region));pulse(f,'hit-'+region,900);}}
function bannerText(s){for(const b of $$('#moveBanner,#headBanner'))if(b.textContent!==s)b.textContent=s;}
function banner(s){for(const b of $$('#moveBanner,#headBanner')){b.textContent=s;pulse(b,'show',1400);}} // phones show it above the arena, wide screens inside it
let rallyCalloutTimer=null;
function showRally(count,header=false){
 const el=$('#rallyCallout');if(!el||count<1)return;
 clearTimeout(rallyCalloutTimer);
 el.classList.remove('show');void el.offsetWidth;
 el.querySelector('.rally-callout-text').textContent=header?'HEADER!':count===1?'RALLY!':'RALLY X'+count+'!';
 el.dataset.header=String(header);
 el.dataset.count=String(count);
 el.classList.add('show');
 rallyCalloutTimer=setTimeout(()=>el.classList.remove('show'),680);
}
// Stays up for as long as the fighter is recovering.
function showRecover(on){const el=$('#recoverCallout');if(!el)return;el.classList.remove('show');if(on){void el.offsetWidth;el.classList.add('show');}}
let attackCalloutTimer=null;
function showAttackStreak(release){
 const el=$('#attackCallout');if(!el)return;
 clearTimeout(attackCalloutTimer);el.textContent=TurnEngine.attackReleaseLabel(release);el.dataset.streak=String(release.streak);
 el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
 attackCalloutTimer=setTimeout(()=>el.classList.remove('show'),850);
}
function trackingRadius(){const b=$('#stage').getBoundingClientRect();return Math.min(88,b.width*.20,b.height*.23)*1.22;}
// Pure presentation feedback from the engine's existing tracked position.
const animeMotion={p:{x:0,y:0,last:-Infinity},e:{x:0,y:0,last:-Infinity}};
function trackingOffset(side,x,y,visualBase=null,shot=null){
 const el=$(side==='p'?'#pFighter':'#eFighter'),r=trackingRadius();
 const at=shot?.position&&window.JAYORanges?.project(shot.position),origin=shot?.origin&&window.JAYORanges?.project(shot.origin);
 const px=at&&origin?at.x-origin.x:x*r,py=at&&origin?at.y-origin.y:y*r*.75;
 if(shot?.position)window.JAYORanges?.track(side,shot.position);else if(!visualBase)window.JAYORanges?.track(side,null);
 el.style.setProperty('--evade-x',px+'px');el.style.setProperty('--evade-y',py+'px');
 const sx=px/Math.max(1,r),sy=py/Math.max(1,r*.75),state=animeMotion[side],dx=sx-state.x,dy=sy-state.y;state.x=sx;state.y=sy;
 if(!visualBase||reduced()){window.JAYORigs.clearMotion?.(side);el.style.setProperty('--anime-lean','0deg');el.style.setProperty('--anime-squash','1');state.last=-Infinity;return;}
 window.JAYORigs.move?.(side,sx,sy);
 const len=Math.hypot(dx,dy),now=performance.now();
 if(len>.0001){
  el.style.setProperty('--anime-lean',clamp(dx*220,-22,22)+'deg');
  el.style.setProperty('--anime-squash',String(1-Math.min(.10,len*.8)));
  if(len>.009&&now-state.last>94){
   state.last=now;const ax=visualBase.x+px,ay=visualBase.y+py;
   const trail=effect('anime-dash-trail',{x:ax-dx*r*1.5,y:ay-dy*r*.75*1.5},285);
   trail.style.setProperty('--dash-angle',Math.atan2(dy*.75,dx)*180/Math.PI+'deg');
   trail.style.setProperty('--dash-color',side==='p'?'#caff55':'#ffcf88');
  }
 }else if(now-state.last>135){el.style.setProperty('--anime-lean','0deg');el.style.setProperty('--anime-squash','1');}
}
function animeRelease(side,point,profile,target,depth=0){
 if(reduced())return;
 if(window.JAYOAnimeCues){window.JAYOAnimeCues.release($('#fx'),point,target,profile,false,depth);return;}
 const angle=Math.atan2(target.y-point.y,target.x-point.x)*180/Math.PI;
 const v=effect('anime-release-slash',point,420);v.style.setProperty('--dash-angle',angle+'deg');v.style.setProperty('--dash-color',profile.color);v.style.setProperty('--anime-force',String(Math.min(1.6,profile.power||1)));
}
// The hoop on the body, for volleying: it sits exactly where the ball will arrive, closes in as the ball comes and flashes green when it is time.
function trackingPoint(shot,base,x,y,radius){
 const origin=shot.origin&&window.JAYORanges?.project(shot.origin),at=shot.origin&&window.JAYORanges?.project({x:shot.origin.x+x*TurnEngine.movement.DODGE,z:shot.origin.z+y*TurnEngine.movement.DODGE});
 return origin&&at?{x:base.x+at.x-origin.x,y:base.y+at.y-origin.y}:{x:base.x+x*radius,y:base.y+y*radius*.75};
 }
function trackingCue(shot,base,radius,enabled,{progress=0,green=false,ready=false,clear=false,from=null}={}){
 const aim=$('#trackingAim');if(!aim)return;
 aim.hidden=!enabled||!shot||clear&&!green;
 if(!enabled||!shot){window.JAYOTrajectory?.clear($('#trackingTrajectory'));return;}
 aim.dataset.green=String(green);aim.dataset.ready=String(ready);if(aim.hidden)return;
 const still=reduced(),close=still?1:clamp(progress,0,1),end=clamp($('#stage').clientHeight*.046,15,24),{x,y}=trackingPoint(shot,base,shot.aimX,shot.aimY,radius);
 window.JAYORings.hoop(aim,{x,y,r:end*(1+1.4*(1-close)),dir:from?{x:from.x-x,y:from.y-y}:{x:1,y:-.3},close,ready,green,still});
}
// Goalkeeper saves. The engine has already decided the result; this only picks and times the dive.
const SAVE_CONTACT=.50;let keeperBusyUntil=0;
function saveFor(side,shot,contact){
 const dx=(shot.aimX-shot.x)*(side==='e'?1:-1),low=shot.move.header||shot.aimY-shot.y>.20,right=dx<0;
 if(contact.caught)return low?{clip:right?'Wembley_Save_R':'Wembley_Save',label:'WEMBLEY SAVE',anchor:'mitts',from:.12}:{clip:'Capture_Control',label:'BIG MITT!',anchor:'mitts',from:.06};
 return {clip:right?'Derby_Stretch':'Derby_Stretch_L',label:'DERBY STRETCH',anchor:right?'glove':'gloveL',from:.16};
}
// Van Dijk slides at low and straight balls. High ones he meets standing or in the air.
function blockFor(side,shot,contact){
 const dx=(shot.aimX-shot.x)*(side==='e'?1:-1),right=dx<0,foot=right?'foot':'footL',L=right?'':'_L';
 if(contact.returned)return shot.profile.slide?{clip:'Slide_Volley'+L,label:'SLIDE VOLLEY',anchor:foot,from:.10,at:CONTACT}:{clip:'Header_Clear',label:'HEADED BACK',anchor:'head',from:.20,at:CONTACT};
 if(contact.deflected)return shot.profile.slide?{clip:'Slide_Block'+L,label:'SLIDE BLOCK',anchor:foot,from:.10}:{clip:'Iron_Wall',label:'IRON WALL',anchor:'body',from:.10};
 return shot.profile.slide&&contact.attempted?{clip:'Slide_Block'+L,label:'SLIDE MISSED',anchor:null,from:.10,down:.4}:null;
}
// Tennis: every volley is a real stroke, on the side the ball comes to. High balls are taken on the jump.
const centredReceive=(shot,contact)=>contact.returned&&!shot.profile.depth&&Math.abs(shot.aimX-shot.x)<.09&&Math.abs(shot.aimY-shot.y)<.09;
function strokeFor(side,shot,contact){
 // `right` is his forehand side: a left-hander's is the other one.
 const right=(shot.aimX-shot.x)*(side==='e'?1:-1)*(shot.receiver?.athlete.playingHand==='left'?-1:1)<0,high=shot.move.tag==='aerial'&&!shot.profile.depth;
 if(centredReceive(shot,contact))return {clip:'Capture_Control',label:'CONTROL',anchor:'racket',from:.06,at:.46,returnClip:right?'Forehand_Return':'Backhand_Return'};
 if(contact.returned)return high?{clip:'High_Volley',label:'HIGH VOLLEY',anchor:'racket',from:.20,at:CONTACT}:right?{clip:'Forehand_Return',label:'FOREHAND RETURN',anchor:'racket',from:.30,at:CONTACT}:{clip:'Backhand_Return',label:'BACKHAND RETURN',anchor:'racket',from:.30,at:CONTACT};
 if(contact.deflected)return right||high?{clip:'Reflex_Volley',label:'REFLEX VOLLEY',anchor:'racket',from:.10}:{clip:'Defensive_Slice',label:'DEFENSIVE SLICE',anchor:'racket',from:.30,at:CONTACT};
 return contact.attempted&&contact.zone==='miss'?{clip:'Swing_Miss',label:'SWING AND A MISS',anchor:null,from:.08,at:.40,down:.02}:null;
}
// Baseball: every volley is a swing, on the side the ball comes to. High balls are met on the jump, near misses are bunted down.
function swingFor(side,shot,contact){
 // Baseball clean returns do not have the keeper's terminal catch outcome.
 // A high, aligned clean return can instead be a catch-and-throw presentation.
 if(shot.receiver.athlete.id==='men-baseball-mookie-betts'&&(contact.caught||contact.returned&&shot.aimY-shot.y<-.12&&Math.abs(shot.aimX-shot.x)<.22))
  return {clip:'Betts_High_Catch',label:'HIGH CATCH',anchor:'gloveL',from:.06,at:CONTACT,returnClip:'Betts_Quick_Throw',returnAnchor:'glove'};
 const right=(shot.aimX-shot.x)*(side==='e'?1:-1)*(shot.receiver.athlete.battingHand==='left'?-1:1)<0,high=shot.move.tag==='aerial'&&!shot.profile.depth;
 if(centredReceive(shot,contact))return {clip:'Capture_Control',label:'CONTROL',anchor:'racket',from:.06,at:.46,returnClip:'Rally_Return'};
 if(contact.returned)return high?{clip:'High_Heat',label:'HIGH HEAT',anchor:'racket',from:.20,at:CONTACT}:right?{clip:'Line_Drive',label:'LINE DRIVE',anchor:'racket',from:.30,at:CONTACT}:{clip:'Pull_Shot',label:'PULLED BACK',anchor:'racket',from:.30,at:CONTACT};
 if(contact.deflected)return {clip:shot.receiver.athlete.id==='men-baseball-shohei-ohtani'?'Bunt':'Glancing_Deflect',label:'BUNTED',anchor:'racket',from:.10};
 return contact.attempted&&contact.zone==='miss'?{clip:'Swing_Miss',label:'SWING AND A MISS',anchor:null,from:.08,at:.40,down:.02}:null;
}
// A running back spikes the ball back over the goal line, or shoves it away with a stiff arm, on the side it comes to.
function receiverFor(side,shot,contact){if(contact.caught||contact.returned&&shot.aimY-shot.y<-.08){const high=shot.aimY-shot.y<-.22;return {clip:high?'High_Catch':'One_Hand_Catch',label:high?'HIGH CATCH':'ONE-HAND CATCH',anchor:'glove',from:.06,at:CONTACT,returnClip:'Receiver_Return',returnAnchor:'glove'};}if(centredReceive(shot,contact))return {clip:'Receiver_Control',label:'RECEIVER CONTROL',anchor:'mitts',from:.06,at:.50,returnClip:'Receiver_Return',returnAnchor:'glove'};if(contact.returned)return {clip:'Receiver_Return',label:'RECEIVER RETURN',anchor:'glove',from:.12,at:CONTACT};if(contact.deflected)return {clip:'Hand_Block',label:'HAND BLOCK',anchor:'glove',from:.10,at:CONTACT};return null;}
function bowlerFor(side,shot,contact){if(centredReceive(shot,contact))return {clip:'Bowling_Rally_Control',label:'BOWLER CONTROL',anchor:'glove',from:.10,at:.46,returnClip:'Bowling_Rally_Return'};return contact.returned?{clip:'Bowling_Rally_Return',label:'BOWLER RETURN',anchor:'glove',from:.12,at:CONTACT}:contact.deflected?{clip:shot.aimY-shot.y<-.12?'Reflex_Catch':'Glancing_Deflect',label:'HAND DEFLECT',anchor:'glove',from:.10,at:CONTACT}:null;}
function runFor(side,shot,contact){
 const right=(shot.aimX-shot.x)*(side==='e'?1:-1)<0,L=right?'':'_L',anchor=right?'glove':'gloveL';
 if(contact.returned)return {clip:'Catch_And_Dash',label:'CATCH AND DASH',anchor:'glove',from:.16,at:CONTACT};
 return contact.deflected?{clip:'Stiff_Arm'+L,label:'STIFF ARM',anchor,from:.12}:null;
}
// A quarterback throws it back: overhand from his right, a left-handed shovel pass from his left. What he can't hold he bats down.
function passFor(side,shot,contact){
 const right=(shot.aimX-shot.x)*(side==='e'?1:-1)<0,anchor=right?'glove':'gloveL';
 if(contact.returned)return right?{clip:shot.aimY-shot.y>.12?'Quick_Pass':'Quick_Release',label:shot.aimY-shot.y>.12?'QUICK PASS':'QUICK RELEASE',anchor,from:.18,at:CONTACT}:{clip:'Shovel_Pass',label:'SHOVEL PASS',anchor,from:.18,at:CONTACT};
 return contact.deflected?{clip:right?'Bat_Down':'Bat_Down_L',label:'BATTED DOWN',anchor,from:.12}:null;
}
// Tight ends receive catchable first-flight passes; other shots are played or blocked.
function tightEndFor(side,shot,contact){
 const right=(shot.aimX-shot.x)*(side==='e'?1:-1)<0,anchor=right?'glove':'gloveL';
 if(contact.caught)return shot.aimY-shot.y<-.12?{clip:'TE_High_Catch',label:'HIGH CATCH',anchor:'glove',from:.06,at:.50}:{clip:'TE_Perfect_Catch',label:'PERFECT CATCH',anchor:'mitts',from:.06,at:.50};
 if(contact.returned)return {clip:'TE_Block_Return',label:'BLOCK RETURN',anchor:'mitts',from:.12,at:CONTACT};
 if(contact.deflected)return {clip:'TE_Hand_Block',label:'HAND BLOCK',anchor:'mitts',from:.10,at:.50};
 return null;
}
// These fighters answer the ball with clips of their own, not only when they catch or block it.
const ownVolley=a=>isBowler(a)||a.sport==='golf'||a.sport==='track'||isDefender(a)||isTennis(a)||isGridiron(a)||isBaseball(a);
function batterFor(side,shot,contact){return contact.deflected&&shot.aimY-shot.y>.12?{clip:'Forward_Block',label:'BAT BLOCK',anchor:'racket',from:.10,at:CONTACT}:null;}
function golfFor(side,shot,contact){if(centredReceive(shot,contact))return {clip:'Golf_Capture_Control',label:'CLUB CONTROL',anchor:'golf',from:.06,at:.46,returnClip:'Golf_Rally_Return'};if(contact.deflected&&shot.aimY-shot.y>.12)return {clip:'Golf_Club_Guard',label:'CLUB GUARD',anchor:'golf',from:.08,at:.46};return contact.returned?{clip:'Golf_Rally_Return',label:'GOLF RETURN',anchor:'golf',from:.12,at:CONTACT}:null;}
function trackFor(side,shot,contact){return contact.returned?{clip:'Track_Rally_Return',label:'KINETIC RETURN',anchor:'body',from:.12,at:CONTACT}:contact.deflected?{clip:'Track_Rally_Control',label:'SPRINT DEFLECT',anchor:'body',from:.08,at:.32}:null;}
// Basketball: high balls are swatted straight back at the top of a jump by anyone with a block of their own, and near misses are knocked aside.
// Low ones are caught and passed back.
function swatFor(side,shot,contact){
 const dx=(shot.aimX-shot.x)*(side==='e'?1:-1),low=shot.move.header||shot.aimY-shot.y>.20,right=dx<0,a=shot.receiver.athlete,own=window.JAYOAnimationGroups?.own(a).volley;
 if(contact.returned)return low||!own?null:{clip:own,label:own.replace(/_/g,' ').toUpperCase(),anchor:shootingHand(a),from:.20,at:CONTACT};
 return contact.deflected?{clip:right?'Swat_Aside':'Swat_Aside_L',label:'SWATTED',anchor:right?'glove':'gloveL',from:.16}:null;
}
const isDefender=a=>a.id===DEFENDER,isHooper=a=>a.sport==='basketball';
function playSave(side,shot,contact,leadMs){
 const plan=(isBowler(shot.receiver.athlete)?bowlerFor:shot.receiver.athlete.sport==='cricket'&&shot.receiver.athlete.role==='Batter'?batterFor:isReceiver(shot.receiver.athlete)?receiverFor:shot.receiver.athlete.sport==='golf'?golfFor:shot.receiver.athlete.sport==='track'?trackFor:isTennis(shot.receiver.athlete)?strokeFor:isBaseball(shot.receiver.athlete)?swingFor:isGridiron(shot.receiver.athlete)?shot.receiver.athlete.role==='Quarterback'?passFor:TurnEngine.isTightEnd(shot.receiver.athlete)?tightEndFor:runFor:isDefender(shot.receiver.athlete)?blockFor:isHooper(shot.receiver.athlete)?swatFor:saveFor)(side,shot,contact),lead=Math.max(.05,leadMs/1000);
 if(!plan)return null;
 const hit=plan.at||SAVE_CONTACT,down=plan.down||0,at=lead<.1?hit-.06:plan.from;
 if(!window.JAYORigs.play(side,plan.clip))return null;
 const tail=window.JAYORigs.status(side).duration-hit;
 // A volley holds at the ball; the next shot of the rally finishes the swing.
 if(contact.returned)window.JAYORigs.play(side,plan.clip,false,[[0,at],[lead,hit],[lead+3,hit+.02]]);
 else window.JAYORigs.play(side,plan.clip,false,[[0,at],[lead,hit],...(down?[[lead+down,hit+.02]]:[]),[lead+down+tail,hit+tail]]);
 keeperBusyUntil=performance.now()+(lead+down+tail)*1000;
 plan.point=plan.anchor?window.JAYORigs.anchor(side,plan.anchor,hit):null;plan.missed=!!down;
 return plan;
}
// Beaten on the ground: he takes the hit lying down, then climbs up slower than after a clean block.
function stayDown(side,plan){
 const tail=window.JAYORigs.play(side,plan.clip)?window.JAYORigs.status(side).duration-SAVE_CONTACT:0;
 window.JAYORigs.play(side,plan.clip,false,[[0,SAVE_CONTACT],[.4,SAVE_CONTACT+.02],[.4+tail,SAVE_CONTACT+tail]]);
}
// He fights up close: the slide tackle and shoulder charge carry him toward Haaland and he jogs back.
function bodyCharge(side,move,athlete,windupMs){
 if(!isDefender(athlete)&&!isGridiron(athlete)||!['Tackle Strike','Shoulder Charge','Shoulder Truck'].includes(move.name))return;
 const el=$(side==='p'?'#pFighter':'#eFighter'),a=pos(side,'body'),b=pos(side==='p'?'e':'p','body');
 el.classList.remove('keeper-settle');el.style.setProperty('--charge-x',(b.x-a.x)*.24+'px');el.style.setProperty('--charge-y',(b.y-a.y)*.24+'px');el.style.setProperty('--charge-ms',windupMs+'ms');
 el.classList.add('body-charge');setTimeout(()=>el.classList.remove('body-charge'),windupMs+620);
}
// Haaland or Ronaldo heads it: he arches back with the ball on his forehead, and the next shot of the rally is the snap through it.
const HEADER={clip:'Header_Volley',label:'HEADER VOLLEY',anchor:'head',hold:.50};
function loadHeader(side,color,plan=HEADER){
 if(!playCosmetic(side,plan.clip,false,[[0,.20],[.09,plan.hold],[3.1,plan.hold+.02]]))return null;
 const ball=fxElement('projectile',0,0);ball.style.color=color;ball.style.visibility='hidden';window.JAYOBall?.draw(ball,'DRIVEN',0,side);
 let held=false;const from=performance.now(); // the first frames can still report the time of the move before
 (function follow(){
  if(!ball.isConnected)return;
  const s=window.JAYORigs.status(side),pt=window.JAYORigs.anchor(side,'brow');
  const over=s.clip!==plan.clip||s.time>plan.hold+.03;if(!over)held=true;
  if(over&&(held||performance.now()-from>200)){window.JAYOBall?.detach(ball);ball.remove();return;}
  if(pt&&held){ball.style.visibility='visible';ball.style.left=pt.x+'px';ball.style.top=pt.y+'px';}
  requestAnimationFrame(follow);
 })();
 return plan;
}
// The ball stays in the mitts until he has hugged it in and climbed back up.
function holdSavedBall(side,plan,color,sport){
 const ball=fxElement('projectile keeper-held'+(sport==='cricket'?' cricket':''),plan.point.x,plan.point.y),start=performance.now();ball.style.color=color;ball.style.setProperty('--depth','.74');
 window.JAYOBall?.draw(ball,'STRAIGHT',0,side);
 (function follow(now){
  if(!ball.isConnected)return;
  const pt=window.JAYORigs.anchor(side,plan.anchor||'mitts');
  if(now-start>1150||window.JAYORigs.status(side).clip!==plan.clip){window.JAYOBall?.detach(ball);ball.remove();return;}
  if(pt){ball.style.left=pt.x+'px';ball.style.top=pt.y+'px';}
  requestAnimationFrame(follow);
 })(start);
}
// Before a punt, throw or Golden Glove he visibly has the ball in his hands.
function carryBall(side,move,athlete,windupMs){
 if(reduced())return;
 const ball=fxElement('projectile keeper-carry',0,0),start=performance.now(),clip=moveClip(move,athlete),hands=move.name==='Quick Throw'?.20:move.ultimate&&!move.bomb?.22:.40;
 let from=null;ball.style.color=combatProfile(move,athlete).color;ball.style.visibility='hidden';
 (function follow(now){
  const s=window.JAYORigs.status(side),t=s.time;
  if(!ball.isConnected||s.clip!==clip||now-start>=windupMs){window.JAYOBall?.detach(ball);ball.remove();return;}
  let pt=window.JAYORigs.anchor(side,'mitts');
  if(isHooper(athlete)){
   // Two hands gather it, then the shooting hand takes it up. A pass stays in both.
   const one=window.JAYORigs.anchor(side,shootingHand(athlete)),k=clamp((t-.30)/.14,0,1);if(pt&&one&&combatProfile(move,athlete).anchor!=='mitts')pt={x:pt.x+(one.x-pt.x)*k,y:pt.y+(one.y-pt.y)*k};
   if(move.name==='Insane Handles'){
    const r=window.JAYORigs.anchor(side,'glove'),l=window.JAYORigs.anchor(side,'gloveL'),rf=window.JAYORigs.anchor(side,'foot'),lf=window.JAYORigs.anchor(side,'footL'),u=clamp(t/CONTACT,0,1)*1.25;
    if(r&&l&&rf&&lf){const floor=Math.max(rf.y,lf.y)-12;const cross=(a,b,q)=>{q=clamp(q,0,1);const x=a.x+(b.x-a.x)*q,y=a.y+(b.y-a.y)*q;return {x,y:y+(floor-y)*Math.sin(Math.PI*q)};};pt=u<.18?r:u<.43?cross(r,l,(u-.18)/.25):u<.53?l:u<.81?cross(l,r,(u-.53)/.28):r;}
   }

  }else if(t>hands){
   const k=(t-hands)/(CONTACT-hands);from=from||pt;
   const to=move.name==='Quick Throw'?window.JAYORigs.anchor(side,'glove'):launchOrigin(side,move,athlete,true);
   if(from&&to){const f=move.name==='Quick Throw'?Math.min(1,k*4):k;pt={x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f-(move.ultimate&&!move.bomb?Math.sin(k*Math.PI)*46:0)};}
  }
  if(pt){ball.style.visibility='visible';ball.style.left=pt.x+'px';ball.style.top=pt.y+'px';}
  window.JAYOBall?.draw(ball,'STRAIGHT',t,side);
  requestAnimationFrame(follow);
 })(start);
}
// A pitch: the ball is in the throwing hand until it leaves. Two-Way Blast: that hand tosses it up and the bat meets it.
const TOSS=.27;
function pitchBall(side,move,athlete,windupMs){
 const pitch=combatProfile(move,athlete).anchor==='glove';if(reduced()||!pitch&&!move.ultimate)return;
 const ball=fxElement('projectile keeper-carry',0,0),start=performance.now(),clip=moveClip(move,athlete);let from=null;
 ball.style.color=combatProfile(move,athlete).color;ball.style.visibility='hidden';
 (function follow(now){
  const s=window.JAYORigs.status(side),t=s.time;
  if(!ball.isConnected||s.clip!==clip||now-start>=windupMs){window.JAYOBall?.detach(ball);ball.remove();return;}
  let pt=window.JAYORigs.anchor(side,'glove');
  if(!pitch&&t>TOSS){
   const k=clamp((t-TOSS)/(CONTACT-TOSS),0,1),to=launchOrigin(side,move,athlete,true);from=from||pt;
   if(from&&to)pt={x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k-Math.sin(k*Math.PI)*52};
  }
  if(pt){ball.style.visibility='visible';ball.style.left=pt.x+'px';ball.style.top=pt.y+'px';}
  window.JAYOBall?.draw(ball,'STRAIGHT',t,side);
  requestAnimationFrame(follow);
 })(start);
}
// The bomb punt always hits the ground hard, whether or not Haaland got clear.
// A runner carries the ball in his right hand until it leaves. In Spin Typhoon it is buried in his chest and a whirlwind
// covers him, so the first you see of it is the throw. The whirlwind stops at the release, never after it.
function runBall(side,move,athlete,windupMs){
 if(reduced()||move.name==='Crack Block')return;
 const ball=fxElement('projectile keeper-carry',0,0),start=performance.now(),clip=moveClip(move,athlete),spin=clip==='Spin_Typhoon',wind=spin?fxElement('typhoon',0,0):null;
 ball.style.color=combatProfile(move,athlete).color;ball.style.visibility='hidden';if(wind)wind.innerHTML='<i></i><i></i><i></i><i></i><i></i>';
 (function follow(now){
  const s=window.JAYORigs.status(side),t=s.time;
  if(!ball.isConnected||s.clip!==clip||now-start>=windupMs){window.JAYOBall?.detach(ball);ball.remove();if(wind){wind.classList.add('out');setTimeout(()=>wind.remove(),220);}return;}
  const pt=window.JAYORigs.anchor(side,'glove'),show=!spin||t<.14;
  ball.style.visibility=pt&&show?'visible':'hidden';
  if(pt&&show){ball.style.left=pt.x+'px';ball.style.top=pt.y+'px';window.JAYOBall?.draw(ball,'STRAIGHT',t*.3,side);}
  if(wind){
   const head=window.JAYORigs.anchor(side,'head'),leg=window.JAYORigs.anchor(side,'leg');
   if(head&&leg){const mid=window.JAYORigs.anchor(side,'body')||head,tall=Math.max(40,leg.y-head.y)*1.42,feet=['foot','footL'].map(k=>window.JAYORigs.anchor(side,k)?.x??mid.x);wind.style.left=mid.x*.5+(feet[0]+feet[1])*.25+'px';wind.style.top=head.y-tall*.12+'px';wind.style.setProperty('--tall',tall+'px');}
   wind.style.opacity=String(clamp((t-.10)/.12,0,1));
  }
  requestAnimationFrame(follow);
 })(start);
}
function bombLanding(x,y,r,mega=false){
 const blast=effect('bomb-blast'+(mega?' mega':''),{x,y},reduced()?500:mega?1300:900);blast.style.setProperty('--blast',2*r+'px');
 if(!reduced())pulse($('#stage'),'shake',mega?700:350);
}
function trackingClear(){$('#stage').dataset.captureSlow='false';window.JAYOFloorTarget?.clear($('#floorTarget'));window.JAYORigs.cue?.('p',false);window.JAYORigs.cue?.('e',false);trackingCue(null,null,0,false);window.JAYOCounter.reset();window.JAYOEvade.reset();trackingOffset('p',0,0);trackingOffset('e',0,0);}
// The camera swings overhead before the engine's clock starts, so it only adds warning. It is back before the landing mark locks.
async function meteorCamera(side,receiver,token){
 const stage=$('#stage'),at=s=>{const r=$((s==='p'?'#pFighter':'#eFighter')+' .floor-shadow').getBoundingClientRect(),b=stage.getBoundingClientRect();return {x:r.left-b.left+r.width/2,y:r.top-b.top+r.height/2};};
 if(!window.JAYOOverhead?.begin({base:pos(receiver,'body'),floorY:at(receiver).y,receiver:at(receiver),sender:at(side)}))return;
 const title=effect('ultimate-title-v108',{x:stage.clientWidth/2,y:stage.clientHeight*.27},window.JAYOOverhead.UP+350,'METEOR PUNT');title.style.setProperty('--ult-color','#ff9a2e');
 await wait(window.JAYOOverhead.UP);if(token!==turnToken)window.JAYOOverhead.stop();
}
// Celebrations around a signature attack (sport-motion.js). They only happen while no clock runs, so they never change a dodge or volley.
const lastCelebration={p:null,e:null};let celebratedBefore=null; // what this signature began with; the one after it must differ
async function celebrateShort(side,moment){
 const M=window.JAYOSportMotion,c=!reduced()&&M?.celebration((side==='p'?p():e()).athlete,moment,{not:celebratedBefore,last:lastCelebration[side]});
 if(!c)return null;const part=M.shortOf(c);if(!playCosmetic(side,part.name))return null;
 lastCelebration[side]=c.name;await wait(part.seconds*1000);return c.name;
}
// Before it: only when the attacker's timing was perfect. Any other timing goes straight into the move.
async function celebrateBefore(side,move,release,token){
 celebratedBefore=null;if(!move.ultimate||release?.quality!=='perfect')return true;
 const name=await celebrateShort(side,'before');if(token!==turnToken)return false;celebratedBefore=name;return true;
}
// After it: only when that first shot got through. Not dodged, volleyed, caught or deflected.
const signatureLanded=(move,result)=>{const hit=move.ultimate&&result?.tracking?.history?.[0];return !!hit&&hit.damage>0&&!hit.returned&&!hit.caught&&!hit.deflected;};
async function celebrateAfter(side,move,result,token){
 if(!signatureLanded(move,result))return true;
 await wait(320);if(token!==turnToken)return false; // let the hit be seen first
 await celebrateShort(side,'after');return token===turnToken;
}
// He coils and the blade glints before the engine's clock starts, so the slide is announced and never costs reaction time.
async function superSlideCoil(side,token,windupMs){
 const S=window.JAYOSuperSlide,fx=S.begin($('#stage'),side);if(!fx)return;
 S.move($(side==='p'?'#pFighter':'#eFighter'),pos(side,'body'),pos(side==='p'?'e':'p','body'),$('#stage'),S.COIL,windupMs);
 camera(side,'windup');window.JAYORigs.play(side,'Super_Slide',false,S.coilTiming);fx.coil(()=>window.JAYORigs.anchor(side,'foot')||pos(side,'leg'),S.COIL);
 const title=effect('ultimate-title-v108',{x:$('#stage').clientWidth/2,y:$('#stage').clientHeight*.47},S.COIL+300,'SUPER SLIDE');title.style.setProperty('--ult-color','#ff3b52');
 await wait(S.COIL);if(token!==turnToken)fx.cancel();
}
// Haaland's kicks, and Messi's free kick, come out at the viewer and curl back to the opponent. Not his headers. Looks only: contact time and place are the engine's.
function lensKick(a,move,path,depth,own,calm,dir=1){
 if(a.id!=='men-soccer-erling-haaland'&&!(a.id===MESSI&&move.ultimate)||move.header||!depth&&path==='HIGH ARC')return null;
 const s=$('#stage'),W=s.clientWidth,H=s.clientHeight,big=Math.min(H*.36,W*.31)*(depth?.7:move.ultimate?1.2:1);
 // Reduce Motion keeps the forward curve, but the ball barely grows.
 // Curve Shot is about the bend, so it stays further from the camera and the hook does the work.
 if(path==='CURVE')return {bend:{out:dir*Math.min(W*.30,H*.65),front:H*.17},most:calm?1.3:Math.max(1.3,1+(big/own-1)*.33)};
 return {lens:{x:W*.53,y:H*(calm?.80:.82)},most:calm?1.3:Math.max(1.3,big/own)};
}
// Earthshaker Dunk: the same windup as every signature attack, then he hangs on the rim, lets go and lands before the ball comes back down.
function hangTiming(ms){const w=ms/1000;return [[0,0],[w*.20,.17],[w*.63,.35],[w*.82,.42],[w*.94,.52],[w,CONTACT],[w+.10,.74],[w+.60,1.16],[w+.80,1.40],[w+.88,1.50],[w+1.40,2]];}
function animateTrackingContact(shot,sender,receiver,token,policy){
 const tp=shot.profile,a=(sender==='p'?p():e()).athlete,above=!tp.depth&&window.JAYOOverhead?.ground?.()||null,base=above?.base||pos(receiver,'body');let from=pos(sender,'body');
 const cp={...combatProfile(shot.move,a),flight:tp.flightMs,release:tp.windupMs||40,projectiles:1};
 const hostRect=$(receiver==='p'?'#pFighter':'#eFighter').getBoundingClientRect(),stageRect=$('#stage').getBoundingClientRect();
 const shadowRect=$(receiver==='p'?'#pFighter .floor-shadow':'#eFighter .floor-shadow')?.getBoundingClientRect();
 const floorY=above?above.floorY:shadowRect?shadowRect.top-stageRect.top+shadowRect.height*.5:hostRect.bottom-stageRect.top-hostRect.height*.06;
 const keeper=TurnEngine.isKeeper(shot.receiver.athlete)||ownVolley(shot.receiver.athlete)||isHooper(shot.receiver.athlete)||shot.receiver.athlete.sport==='cricket'&&shot.receiver.athlete.role==='Batter',saves=c=>c.caught||c.deflected||ownVolley(shot.receiver.athlete)&&(c.returned||c.attempted)||isHooper(shot.receiver.athlete)&&c.returned;let save=null;$(receiver==='p'?'#pFighter':'#eFighter').classList.remove('keeper-settle');
 const manual=receiver==='p',radius=shot.origin&&window.JAYORanges?.project(shot.origin)?Math.max(16,Math.abs(window.JAYORanges.project({x:shot.origin.x+TurnEngine.movement.DODGE,z:shot.origin.z}).x-window.JAYORanges.project(shot.origin).x)):trackingRadius(),path=trajectory(shot.move);
 shot.screenPoint=(x,y)=>trackingPoint(shot,base,x,y,radius);
 // A headed volley is aimed at the feet, so the ball, its path and the body ring all sit at boot height.
 if(shot.move.header)base.y+=(floorY-base.y)*.8;
 if(manual) {const cost=$('.defense-cost'),price=TurnEngine.trackingVolleyCost(shot);const movePrice=TurnEngine.trackingMovementPrice(shot);cost.textContent='MOVE '+(movePrice>1?'1–'+movePrice:movePrice||'—')+' · VOLLEY '+price+' ⚡';cost.title='Defensive movement charges energy per '+(TurnEngine.reactionUnits(shot.receiver)*TurnEngine.movement.DODGE).toFixed(2)+' arena units traveled (up to '+movePrice+'); volley costs '+price+' energy.';cost.classList.toggle('tired',price>1);}
 const kind=cinematicKind(a,shot.move);let ribbon=null,prevVisual=null,followThroughPlayed=false;
 const bomb=!!shot.move.bomb&&!tp.depth,quake=path==='QUAKE'&&!tp.depth;let slammed=false;
 for(const v of ['--bomb-shadow','--bomb-dark'])$('#floorTarget')?.style.setProperty(v,'0');
 let nearDown=false,nearLens=false,ball=null,kick=null,own=0,start=performance.now(),step=0,lateStep=0,contactShown=false,timingStarted=false,volleyOffered=false,lastTrail=-1,aiTiming=null,dodged=false,burst=null;
 // Six Smash and every cricketer's signature arrive as six balls; a volley sends back only the ones that were still coming.
 const six=TurnEngine.sixVolley(shot.move),ballCount=window.JAYOBurst?(six?6:shot.move.balls||1):1;
 const stillComing=()=>{const gap=Math.hypot(shot.aimX-shot.x,shot.aimY-shot.y);return six?(shot.t>=tp.lockMs?TurnEngine.burstHits(tp,gap):6):gap>=tp.outerRadius&&shot.t>=tp.lockMs?0:ballCount;};
 const assisted=window.JAYOCombatAssist.enabled;
 // Slow motion normally helps from target lock. A bomb must fall at full speed, so it only helps the volley.
 const clock=window.JAYOCombatAssist.clock(start,bomb?{...tp,lockMs:tp.contactMs}:tp,assisted&&manual&&shot.receiver.energy>=TurnEngine.trackingVolleyCost(shot));const stageEl=$('#stage');
 // The closed circle's edge exactly as it is drawn. From above there is no wall to run into.
 if(shot.wall)shot.wall=above?null:window.JAYORanges?.wall(receiver)||null;
 if(manual&&shot.receiver.energy>0)window.JAYOEvade.trackingBegin();
 if(manual)window.JAYOTimingHUD?.incoming(start,tp,start,shot.receiver.energy>0);
 const slash=!reduced()&&window.JAYOSuperSlide?.is(shot.move)?window.JAYOSuperSlide.current()||window.JAYOSuperSlide.begin(stageEl,sender):null;
 const signature=slash||(!reduced()&&shot.move.ultimate)?slash||window.JAYOSignature?.begin(stageEl,(a.sport==='cricket'&&!isBowler(a))||a.id===RONALDO?'king':bomb||quake?'punt':shot.move.path==='TOPSPIN'?'lasso':a.sport==='track'?(a.id==='men-track-usain-bolt'?'thunder':'blast'):isTennis(a)?a.signatureShot?.tag==='speed'?'blast':'slice':isGridiron(a)?a.id===BACK?'hurdle':'spiral':isHooper(a)&&six?'splash':'thunder',sender):null;
 const volley=tp.windupMs?null:volleyFrom[sender];if(!volley)volleyFrom[sender]=null;volleyFrom[receiver]=null;
 if(tp.windupMs&&!slash&&!reduced())bodyCharge(sender,shot.move,a,tp.windupMs);
 if(tp.windupMs){camera(sender,'windup');window.JAYORigs.play(sender,moveClip(shot.move,a),false,slash?window.JAYOSuperSlide.timing(tp.windupMs):quake?hangTiming(tp.windupMs):(!reduced()&&window.JAYOApprovedCinematics?.timing(cinematicKind(a,shot.move),tp.windupMs))||(!reduced()&&window.JAYOAnimeCues?window.JAYOAnimeCues.attackTiming(tp.windupMs):[[0,0],[tp.windupMs/1000,CONTACT],[(tp.windupMs+200)/1000,.9],[(tp.windupMs+550)/1000,CLIP_END]]));if(!slash)charge(sender,shot.move,a,cp);if(TurnEngine.isKeeper(a)||isHooper(a))carryBall(sender,shot.move,a,tp.windupMs);if(isGridiron(a))runBall(sender,shot.move,a,tp.windupMs);if(isBaseball(a))pitchBall(sender,shot.move,a,tp.windupMs);
  if(signature){signature.charge(()=>launchOrigin(sender,shot.move,a),()=>pos(sender,'body'),tp.windupMs);if(!slash&&!above){const title=effect('ultimate-title-v108',{x:stageEl.clientWidth/2,y:stageEl.clientHeight*.27},tp.windupMs+250,shot.move.name.toUpperCase());title.style.setProperty('--ult-color',cp.color);}}
 }else if(tp.depth){window.JAYORigs.play(sender,volley?.clip||rallyClip(a,'return'),false,!reduced()&&window.JAYOAnimeCues?window.JAYOAnimeCues.returnTiming():[[0,CONTACT],[.20,.98],[.48,CLIP_END]]);}
 return new Promise(resolve=>{
  function finish(cancelled=false){ribbon?.remove();stageEl.dataset.captureSlow='false';window.JAYOFloorTarget?.clear($('#floorTarget'));window.JAYORigs.cue?.(receiver,false);trackingCue(null,null,0,false);if(burst&&cancelled)burst.cancel();if(ball&&!burst){window.JAYOBall?.detach(ball);ball.remove();}if(cancelled){signature?.cancel();trackingClear();resolve(null);return;}
   const flickLane=manual&&timingStarted?window.JAYOCounter.returnLane():null;
   const error=manual?(timingStarted?window.JAYOCounter.end():null):aiTiming;
   const contact=TurnEngine.trackingResolve(shot,error);
   burst?.end(contact.returned?Math.max(1,stillComing()):stillComing(),reduced());const said=window.JAYOBurst?.text(contact);
   if(contact.returned&&flickLane)contact.returnLane=flickLane;
   if(manual){window.JAYOEvade.trackingEnd();if(!timingStarted)window.JAYOTimingHUD?.clear('rally');}
   let hitPoint=shot.screenPoint?.(shot.aimX,shot.aimY)||{x:base.x+shot.aimX*radius,y:base.y+shot.aimY*radius*.75};
   if(keeper&&!save&&!reduced()&&saves(contact))save=playSave(receiver,shot,contact,60);
   if(save){if(save.anchor)hitPoint=save.point=save.point||hitPoint;$(receiver==='p'?'#pFighter':'#eFighter').classList.add('keeper-settle');}
   // Exactly one bounded cosmetic outcome based on the resolved contact.
   window.JAYOAnimeCues?.contact($('#fx'),contact.zone==='miss'&&contact.moved?pos(receiver,'body'):hitPoint,from,contact,cp,reduced());
   if(kind==='meteor'&&!reduced()&&!contact.returned&&!contact.caught&&!dodged)bombLanding(hitPoint.x,hitPoint.y,Math.max(24,radius*.6));
   if((bomb||quake)&&!dodged&&!contact.returned&&!contact.caught)bombLanding(base.x+shot.aimX*radius,floorY+shot.aimY*radius*window.JAYOFloorTarget.FLOOR,radius*tp.outerRadius,shot.move.ultimate);
   if(signature){if(contact.returned||contact.caught||contact.zone==='miss')signature.fade(hitPoint,contact.zone==='miss');else signature.impact(hitPoint,!!contact.deflected,1);}
   if(contact.returned){banner(save?save.label:contact.header?HEADER.label:said?.banner||'PERFECT VOLLEY');if(save)volleyFrom[receiver]=save.returnClip?{...save,clip:save.returnClip,anchor:save.returnAnchor||save.anchor}:save;if(!contact.header||reduced())effect('float-damage evade-text',hitPoint,750,contact.header?'HEADER':said?.label||'VOLLEY');if(contact.header)volleyFrom[receiver]=loadHeader(receiver,cp.color);else if(!save&&shot.receiver.athlete.id===MESSI&&shot.aimY-shot.y<-.12&&Math.abs(shot.aimX-shot.x)<.22)volleyFrom[receiver]=loadHeader(receiver,cp.color,{...HEADER,clip:'Rocket_Header',hold:CONTACT});if(!save&&!volleyFrom[receiver])playCosmetic(receiver,rallyClip(shot.receiver.athlete,'control'),true,[[0,0],[.08,.46]]);}
   else if(contact.caught){banner(save?save.label:'PERFECT CATCH');effect('float-damage evade-text',{x:hitPoint.x,y:hitPoint.y-46},900,'CAUGHT');if(save){holdSavedBall(receiver,save,cp.color,a.sport);}else playCosmetic(receiver,'Capture_Control');}
   else if(contact.deflected){banner(save?save.label:said?.banner||'POWER DEFLECTED');effect('float-damage evade-text',hitPoint,850,said?.label||'DEFLECTED');if(contact.damage>0)effect('float-damage',{x:hitPoint.x,y:hitPoint.y+30},950,'-'+formatDamage(contact.damage));if(!reduced()){if(!(contact.damage>0)&&!save)window.JAYORigs.play(receiver,'Glancing_Deflect');if(!window.JAYOAnimeCues){let spark=effect('guard-spark',hitPoint,400);spark.style.setProperty('--fxcolor','#ffc56b');}if(a.sport==='soccer')deflectSoccerBall(receiver,hitPoint,cp).catch(()=>{});}if(contact.damage>0){const region=contact.injuryRegion||'body';showInjury(receiver,region,contact.damage,hitPoint,false);if(!save)window.JAYORigs.play(receiver,regionalChoreo('Deflect',region),false,reduced()?null:reactionTiming(region));pulse($(receiver==='p'?'#pFighter':'#eFighter'),'hit-'+region,900);}}
   else if(contact.zone==='miss'){banner(said?.banner||(contact.moved?'DODGED':'MISSED'));effect('float-damage evade-text',base,700,contact.moved?'DODGED':'MISS');
    if(save?.missed){banner(save.label);}
    else if(contact.attempted)playCosmetic(receiver,'Failed_Rally');
    else if(contact.moved&&!dodged)dodgePast(receiver,shot,burst?null:from,hitPoint,path,cp,a.sport);
   }
   else {camera(receiver,'impact');if(!window.JAYOAnimeCues)burst(hitPoint,a.sport==='cricket',false,cp);react(receiver,contact.injuryRegion||'body',contact.damage,false,true,hitPoint,false,contact.attempted?regionalChoreo('Failed_Rally',contact.injuryRegion||'body'):null,!!window.JAYOAnimeCues);if(save?.missed)stayDown(receiver,save);if(contact.damage>0)showInjury(receiver,contact.injuryRegion||'body',contact.damage,hitPoint,false);
    if(contact.attempted){effect('missed-rally-v108',hitPoint,600,'MISSED RETURN');}
    if(said){banner(said.banner);effect('float-damage evade-text',{x:hitPoint.x,y:hitPoint.y+34},950,said.label);}else if(contact.zone==='glancing')banner('GLANCING HIT');else if(shot.move.name==='Slice, Nice')banner('NICE SLICE, BRO!');else if(shot.move.name==='Lasso Whip')banner('¡VAMOS!');}
   resolve(contact);
  }
  function offerVolley(late){
   if(volleyOffered||!shot.contact?.canVolley)return;
   volleyOffered=true;window.JAYORigs.cue?.(receiver,true);
   if(manual){
    banner(six&&ballCount===6&&!TurnEngine.isKeeper(shot.receiver.athlete)?shot.contact.hitBalls?'VOLLEY '+shot.contact.hitBalls+' OF 6':'REACH FOR 1 BALL':(TurnEngine.tightEndCatch(shot.move,shot.receiver,tp.depth)?'DODGE OR CATCH':TurnEngine.isTightEnd(shot.receiver.athlete)?'DODGE OR BLOCK':TurnEngine.headerArrival(shot)?'DODGE OR HEAD IT':shot.contact.intercept?'REACH OR DODGE':'DODGE OR VOLLEY')+(TurnEngine.trackingVolleyCost(shot)>1?' · '+TurnEngine.trackingVolleyCost(shot)+' ⚡':''));
    window.JAYOCounter.beginVolley(start,tp.centerMs,tp.windowMs,TurnEngine.isKeeper(shot.receiver.athlete),shot.contact.cleanWindowMs,()=>{
     const committed=TurnEngine.trackingCommit(shot);if(committed)window.JAYOEvade.trackingEnd();return committed;
    },clock.at,assisted);
    timingStarted=true;
   }else{
    const attempt=policy.timing();
    if(Number.isFinite(attempt)&&(!late||tp.centerMs+attempt>=shot.t)){aiTiming=attempt;
     if(TurnEngine.trackingCommit(shot)&&keeper&&!reduced()){const c=TurnEngine.trackingResolve(shot,aiTiming);if(saves(c))save=playSave(receiver,shot,c,tp.centerMs-(performance.now()-start));if(save)save.t0=clamp((performance.now()-start-tp.windupMs)/tp.flightMs,0,.95);}}
   }
  }
  const defenseVector=()=>{const v=window.JAYOEvade.trackingVector();return window.JAYORanges?.screenVector(v)||v;};
  function frame(realNow){
   if(token!==turnToken){finish(true);return;}
   const now=clock.at(realNow),elapsed=now-start;stageEl.dataset.captureSlow=String(clock.slowed(realNow)&&!shot.committed);
    // Do not strand a captured ball in the incoming animation: hand control
    // directly to the return phase on the very next frame.
    if(assisted&&manual&&shot.committed){finish();return;}
   // Exactly the same fixed steps as trackingSimulate. Human input replaces the policy vector.
   const n=TurnEngine.trackingTuning.ticks,interval=tp.contactMs/n;
   while(step<n&&elapsed>=(step+1)*interval){
    const input=manual?defenseVector():policy.input(step*interval);
    TurnEngine.trackingStep(shot,input,(++step)*interval);
   }
   trackingOffset(receiver,shot.x,shot.y,base,shot);
   if(manual&&!contactShown&&shot.receiver.energy>0)window.JAYOEvade.trackingStatus(shot.t>=tp.lockMs,assisted&&shot.t>=tp.lockMs?window.JAYOCombatAssist.rallyGuide(shot,TurnEngine).message:null);
   if(above&&!nearDown){nearDown=true;const kick=start+tp.windupMs;window.JAYOOverhead.down(kick+tp.flightMs*(window.JAYOOverhead.PEAK+.012),Math.max(120,start+tp.lockMs-40-kick-tp.flightMs*(window.JAYOOverhead.PEAK+.012)));}
   if(elapsed>=tp.windupMs&&!ball){camera(sender,'release');window.JAYORigs.contact?.(sender);from=launchOrigin(sender,shot.move,a,true);if(a.sport==='golf')golfImpact(from,cp);approvedHitWord(from,shot.move,a,volley?{...cp,anchor:volley.anchor}:cp);approvedRelease(sender,a,shot.move,from);if(slash)slash.strike(from,base);else animeRelease(sender,from,cp,base,tp.depth||0);if(bomb||quake)banner((shot.move.ultimate?shot.move.name.toUpperCase():'BOMB PUNT')+(manual?' · RUN!':''));ball=fxElement('projectile'+(a.sport==='cricket'?' cricket':''),from.x,from.y);ball.style.color=cp.color;ball.dataset.path=path;ball.style.setProperty('--accuracy-scale',window.JAYOCombatAssist.ballScale(shot.move.acc));ribbon=attachRibbon(ball,kind);
    if(ballCount<2){own=ball.offsetWidth||29;kick=lensKick(a,shot.move,path,tp.depth,own,reduced(),base.x>=from.x?1:-1);}
    if(ballCount>1){
     ball.classList.add('burst-ball');
     burst=window.JAYOBurst.begin({layer:$('#fx'),first:ball,from,count:ballCount,path,flightMs:tp.flightMs,sender,stage:stageEl,charge:shot.move.ultimate?1:0,trail:reduced()?null:(p,_,past)=>{if(signature&&!past)return;const tr=effect('trail',p,160);tr.style.color=past?'#7dff3c':cp.color;}});
     if(six&&!reduced())effect('six-split-ring',from,340).style.setProperty('--fxcolor',cp.color);
    }}
   if(ball&&!followThroughPlayed&&tp.windupMs&&isBowler(a)&&!shot.move.ultimate&&!reduced()&&elapsed>=tp.windupMs+160){followThroughPlayed=true;playCosmetic(sender,'Follow_Through');}
   if(burst){
    const t=Math.max(0,(elapsed-tp.windupMs)/tp.flightMs),aim=shot.screenPoint(shot.aimX,shot.aimY);
    if(save?.point){const k=clamp((t-save.t0)/(1-save.t0),0,1),f=k*k*(3-2*k);aim.x+=(save.point.x-aim.x)*f;aim.y+=(save.point.y-aim.y)*f;}
    const points=burst.frame({aim,body:shot.screenPoint(shot.x,shot.y),t,now,incoming:stillComing(),locked:shot.t>=tp.lockMs});
    signature?.flight(points);
   }else if(ball){
    const t=clamp((elapsed-tp.windupMs)/tp.flightMs,0,1),aim=shot.screenPoint(shot.aimX,shot.aimY);
    if(save?.point){const k=clamp((t-save.t0)/(1-save.t0),0,1),f=k*k*(3-2*k);aim.x+=(save.point.x-aim.x)*f;aim.y+=(save.point.y-aim.y)*f;}
    let {x,y,grow,phase}=kick?window.JAYOTrajectory.lensPoint(from,aim,t,kick):window.JAYOTrajectory.point(from,aim,t,path,$('#stage').clientHeight);
    ball.style.left=x+'px';ball.style.top=y+'px';ball.style.setProperty('--spin',(t*1080)+'deg');
    let size=0;
    if(kick){size=own*grow;ball.style.width=ball.style.height=size+'px';}
    if(quake){
     // An ordinary ball on the way down to the court and back up, a giant one when it falls out of the sky.
     const own=Math.max(18,$(receiver==='p'?'#pFighter':'#eFighter').clientHeight*.105);
     size=own*(reduced()?1:phase==='fall'?4.8:phase==='slam'?1.15:1.9);
     ball.style.width=ball.style.height=size+'px';ball.style.setProperty('--accuracy-scale',1);ball.style.opacity=phase==='gone'?'0':'1';ball.dataset.bomb=phase==='fall'?'meteor':'true';
     if(phase!=='slam'&&!slammed){slammed=true;bombLanding(x,y,own*2.4);}
     $('#floorTarget')?.style.setProperty('--bomb-shadow',(.14+.7*t*t).toFixed(3));$('#floorTarget')?.style.setProperty('--bomb-dark',(.35+.55*t).toFixed(3));
    }
    if(bomb){
     // Real size next to the fighters at both ends, huge at the top of its flight. The ultimate is about twice as big up there.
     const own=Math.max(18,$(receiver==='p'?'#pFighter':'#eFighter').clientHeight*.105),most=shot.move.ultimate?Math.min(stageEl.clientHeight*.76,stageEl.clientWidth*.52):Math.min(stageEl.clientHeight*.42,stageEl.clientWidth*.28),k=reduced()?0:window.JAYOTrajectory.swell(t);
     size=own+(most-own)*k;
     if(above){const q=window.JAYOOverhead.flight({fromFloor:above.sender,toFloor:{x:aim.x,y:floorY+shot.aimY*radius*.43},to:aim,own,big:Math.min(stageEl.clientHeight*1.04,stageEl.clientWidth*.86),t});x=q.x;y=q.y;size=q.size;ball.style.left=x+'px';ball.style.top=y+'px';ball.style.opacity=q.hidden?'0':'1';
      if(t>=window.JAYOOverhead.PEAK*.86&&!nearLens){nearLens=true;pulse(stageEl,'shake',300);}}
     ball.style.width=ball.style.height=size+'px';ball.style.setProperty('--accuracy-scale',1);ball.dataset.bomb=shot.move.ultimate?'meteor':'true';
     $('#floorTarget').style.setProperty('--bomb-shadow',(.14+.7*t*t).toFixed(3));$('#floorTarget').style.setProperty('--bomb-dark',(.35+.55*t).toFixed(3));
    }
    const cinematic=cinematicBall(ball,kind,from,aim,t,stageEl.clientHeight,own||29);if(cinematic){x=cinematic.x;y=cinematic.y;phase=cinematic.hidden?'gone':phase;}
    if(ribbon){ribbon.style.left=x+'px';ribbon.style.top=y+'px';ball.style.opacity='0';}
    window.JAYOBall?.draw(ball,path,t,sender,shot.move.ultimate?1:Math.min(1,(tp.depth||0)*.28),quake?512:bomb?(shot.move.ultimate?512:384):kick?384:128);if(phase!=='gone')signature?.flight([{x,y,r:size/2}],t);
    if(!reduced()&&phase!=='gone'&&!ribbon&&t-lastTrail>(isBowler(a)?.028:.06)){lastTrail=t;const tr=effect(isBowler(a)?'trail bowler-speed-trail':'trail', {x,y},isBowler(a)?110:180);tr.style.color=cp.color;if(prevVisual)tr.style.setProperty('--trail-angle',Math.atan2(y-prevVisual.y,x-prevVisual.x)+'rad');prevVisual={x,y};}
   }
   if(shot.contact&&!contactShown){
    contactShown=true;
    offerVolley(false);
   }
   if(contactShown&&!shot.committed){
    const lateInterval=(tp.centerMs-tp.contactMs)/5;
    while(!shot.committed&&lateStep<5&&elapsed>=tp.contactMs+(lateStep+1)*lateInterval){
     const t=tp.contactMs+(++lateStep)*lateInterval;
     TurnEngine.trackingLateStep(shot,manual?defenseVector():policy.input(t),t);
     if(TurnEngine.trackingTuning.lateCaptureEnabled)offerVolley(true);
    }
    trackingOffset(receiver,shot.x,shot.y,base,shot);
    // Late movement stops at center in the engine, but the same stick must accept timing taps through the response window.
   }
   if(manual&&timingStarted&&!shot.committed)window.JAYOCounter.setOpportunity(shot.contact?.canVolley,shot.contact?.cleanWindowMs);
   const locked=shot.t>=tp.lockMs,seen=shot.contact||TurnEngine.trackingGeometry(tp,Math.hypot(shot.aimX-shot.x,shot.aimY-shot.y));
   // Keep moving and the count of balls left changes with you.
   if(manual&&volleyOffered&&six&&ballCount===6&&!shot.committed&&!TurnEngine.isKeeper(shot.receiver.athlete)){const n=stillComing();bannerText(n?'VOLLEY '+n+' OF 6':'REACH FOR 1 BALL');}
   const guide=manual&&assisted&&locked&&!shot.committed?window.JAYOCombatAssist.rallyGuide(shot,TurnEngine):null;
   const canVolley=!!shot.contact?.canVolley,green=canVolley&&!shot.committed&&locked&&Math.abs(elapsed-tp.centerMs)<=Math.max(0,shot.contact?.cleanWindowMs??tp.volleyWindowMs)/2;
   trackingCue(shot,base,radius,true,{progress:(elapsed-tp.windupMs)/Math.max(1,tp.centerMs-tp.windupMs),green,ready:guide?guide.eligible:canVolley,clear:locked&&seen.zone==='miss'&&!seen.intercept,from:from||pos(sender,'body')});
   // The feet ring is for the player's own dodge; on an opponent it would only say how our shot is doing.
   if(manual){
    $('#floorTarget').dataset.bomb=String(bomb||quake);
    window.JAYOFloorTarget?.draw($('#floorTarget'),{baseX:base.x,floorY,radius,aimX:(shot.screenPoint(shot.aimX,shot.aimY).x-base.x)/radius,aimY:(shot.screenPoint(shot.aimX,shot.aimY).y-base.y)/(radius*window.JAYOFloorTarget.FLOOR),shotY:(shot.screenPoint(shot.x,shot.y).y-base.y)/(radius*window.JAYOFloorTarget.FLOOR),outerRadius:tp.outerRadius,locked,zone:seen.zone,sixLeft:six&&ballCount===6?stillComing():null,lift:above?window.JAYOOverhead.lift():0,area:bomb||quake?.17:0,follow:clamp((elapsed-tp.windupMs)/Math.max(1,tp.lockMs-tp.windupMs),0,1)});
   }
   const stage=$('#stage'),projectedAim=shot.screenPoint(shot.aimX,shot.aimY);
   if(above)window.JAYOTrajectory.clear($('#trackingTrajectory'));else window.JAYOTrajectory.draw($('#trackingTrajectory'),{from,to:projectedAim,progress:clamp((elapsed-tp.windupMs)/tp.flightMs,0,1),path,width:stage.clientWidth,height:stage.clientHeight,locked,manual,dpr:window.devicePixelRatio,curve:kick});
   // Clear of the ball with no volley left to try: step aside as it arrives, not after it has stopped.
   if(!dodged&&ball&&elapsed>=tp.centerMs&&!shot.committed&&shot.contact?.zone==='miss'&&shot.contact.movementCost>0&&!shot.contact.canVolley){
    dodged=true;if(!burst)ball.style.visibility='hidden';slash?.fade({x:base.x+shot.aimX*radius,y:base.y+shot.aimY*radius*.75},true);if(bomb||quake)bombLanding(base.x+shot.aimX*radius,floorY+shot.aimY*radius*window.JAYOFloorTarget.FLOOR,radius*tp.outerRadius,shot.move.ultimate);dodgePast(receiver,shot,burst?null:from,{x:base.x+shot.aimX*radius,y:base.y+shot.aimY*radius*.75},path,cp,a.sport);
   }
   if(timingStarted)window.JAYOCounter.update(now);
   else if(manual)window.JAYOTimingHUD?.incoming(start,tp,now,shot.receiver.energy>0,contactShown,guide);
   if(elapsed>=(save?tp.centerMs:tp.totalMs)){finish();return;}requestAnimationFrame(frame);
  }requestAnimationFrame(frame);
 });
}
async function animateTrackingExchange(side,move,actor,target,token,placement,release){
 window.JAYORanges?.lockOrbit(token);try{
 const e=TurnEngine.trackingExchangeStart(actor,target,move,release),other=side==='p'?'e':'p';let nextPlacement=placement;
 while(!e.terminal){
  const receiver=e.receiver==='actor'?side:other,sender=receiver==='p'?'e':'p';
  // Clear transient effects only. The exchange owns and retains both world positions.
  trackingClear();
  const shot=TurnEngine.trackingExchangeShot(e,actor,target,Math.random,nextPlacement||TurnEngine.attackPlacement());nextPlacement=null;
  if(!e.depth&&!await celebrateBefore(sender,shot.move,release,token)){trackingClear();return null;}
  if(!e.depth&&!reduced()&&shot.move.bomb&&shot.move.ultimate){await meteorCamera(sender,receiver,token);if(token!==turnToken){trackingClear();return null;}}
  if(!e.depth&&!reduced()&&window.JAYOSuperSlide?.is(shot.move)){await superSlideCoil(sender,token,shot.profile.windupMs);if(token!==turnToken){trackingClear();return null;}}
  const policy=receiver==='e'?TurnEngine.trackingPolicy(shot,Math.random):null;
  if(e.depth)banner('RALLY · RETURN '+e.depth);
  const contact=await animateTrackingContact(shot,sender,receiver,token,policy);
  if(!contact||token!==turnToken){trackingClear();return null;}
  TurnEngine.trackingExchangeAdvance(e,contact);
  if(e.positions){
   const positions=side==='p'?{p:e.positions.actor,e:e.positions.target}:{p:e.positions.target,e:e.positions.actor};
   // Transfer the rendered offset directly into the persistent floor anchor.
   window.JAYORanges?.sync({...p(),arenaPos:positions.p},{...state.e[state.ei],arenaPos:positions.e},state.turn,true,{settled:true});
   trackingOffset(receiver,0,0);
  }
  if(contact.returned){
   if(receiver==='p'){
    if(contact.returnLane){nextPlacement=contact.returnLane;banner((contact.header?'HEADER · ':'VOLLEY · ')+nextPlacement.toUpperCase());}
    else {banner(JAYOKeys.say('CAPTURED · SWIPE TO RETURN','CAPTURED · ARROW TO RETURN'));
     nextPlacement=await window.JAYOEvade.aimReturn(window.JAYOCombatAssist.enabled?2400:900,TurnEngine.attackPlacement());}
    if(token!==turnToken||!nextPlacement){trackingClear();return null;}
    // V108 contact is synchronized to the next Rally_Return shot, not an early duplicate attack.
   }
   showRally(e.depth,!!contact.header);
  }
  await wait(e.terminal?180:100);
 }
 trackingClear();return TurnEngine.trackingExchangeResult(e);
 }finally{window.JAYORanges?.lockOrbit(token,false);}
}
// Pauses between turns, in ms. They set how long a battle lasts without touching the rules: nothing here shortens a
// windup, a flight or any time a player has to react. An even battle is about 28 rounds, so 100 ms a turn is about 5 s.
const PACE={afterTurn:600,beforeRival:150,rivalOpens:300,rivalAgain:500}; // rivalAgain leaves time to read OPPONENT AGAIN
async function takeTurn(side,move,token,placement=null,releaseError=null){
 const actor=side==='p'?p():e(),target=side==='p'?e():p(),other=side==='p'?'e':'p';
 if(!actor||!target||!move||actor.hp<=0||target.hp<=0||!TurnEngine.canUse(actor,move))return false;
 state.turn=side;render();if(move.kind!=='recover')banner(move.name.toUpperCase());
 let result;
 if(move.type==='Attack'){
  placement=placement||TurnEngine.attackPlacement();
  const release=side==='p'?TurnEngine.attackTiming(releaseError,actor.attackStreak,actor):TurnEngine.modeledAttackTiming(actor);
  banner(TurnEngine.attackReleaseLabel(release));
  if(release.quality==='perfect')showAttackStreak(release);
  if(move.ultimate&&!reduced())pulse($('#stage'),'ultimate-flash',1000);
  result=await animateTrackingExchange(side,move,actor,target,token,placement,release);
  if(!result||token!==turnToken)return false;
 }else{
  result={damage:0,recovered:true};
  const started=playCosmetic(side,'Recover_Energy'),presentationMs=started?Math.max(500,1000*(window.JAYORigs.recoveryDuration?.(side)||0)):500;
  $('#turnStatus').textContent=side==='p'?'YOU ARE RECOVERING':'OPPONENT RECOVERING';showRecover(true);effect('recover-aura-v108',pos(side,'body'),500);effect('float-damage evade-text',pos(side,'body'),900,'+'+TurnEngine.recoverGain(actor)+' ENERGY');await wait(Math.max(presentationMs,1600));if(token!==turnToken)return false;showRecover(false);
 }
 const actorEnergyBefore=actor.energy;
 TurnEngine.apply(actor,target,move,result);window.JAYORewards?.observe(state.rewardTracker,state);window.JAYOGuide?.observe(side,result);
 probEvent={label:actor.athlete.name+' · '+move.name,mark:move.kind==='recover'?'Recover':target.hp<=0||actor.hp<=0?'Knockout':result.tracking?.depth?'Rally':result.catchOutcome?'Catch':result.blocked?'Deflection':result.activeEvade?'Active evade':result.partialDodge?'Glancing hit':move.ultimate?'Ultimate':''};
 if(move.kind==='recover')log(actor.athlete.name+' recovered '+(actor.energy-actorEnergyBefore)+' energy.');
 else{
  log(actor.athlete.name+' used '+move.name+' · '+TurnEngine.attackReleaseLabel(result.attackRelease)+' · '+result.tracking.depth+' return(s) · '+formatDamage(result.damage)+' damage to '+target.athlete.name+' / '+formatDamage(result.counterDamage)+' to '+actor.athlete.name+'.');
  for(const h of result.tracking.history){const f=h.receiver==='actor'?actor:target;log(f.athlete.name+' · '+(h.burst&&!h.caught?window.JAYOBurst?.text(h).banner:h.returned?(h.header?'HEADER VOLLEY':'PERFECT VOLLEY'):h.caught?'PERFECT CATCH':h.deflected?'POWER DEFLECTED':h.zone==='miss'?(h.moved?'DODGED':'MISS'):h.zone==='glancing'?'GLANCING HIT':'DIRECT HIT')+' · '+(h.movementCost+h.counterCost)+' energy'+(h.damage?' · '+formatDamage(h.damage)+' damage':''));}
 }

 render();
 const settled=performance.now()+Math.max(PACE.afterTurn,Math.min(1700,keeperBusyUntil-performance.now()));
 if(target.hp>0&&actor.hp>0&&!await celebrateAfter(side,move,result,token))return false;
 await wait(Math.max(0,settled-performance.now()));if(token!==turnToken)return false;camera(side,'idle');
 if(target.hp<=0||actor.hp<=0){
   const fallen=target.hp<=0?other:side;
   const ko=playKO(fallen,chooseKO());
   log((fallen===other?target:actor).athlete.name+' is knocked out.');
   await wait(ko.duration);if(token!==turnToken)return false;
   const idxKey=fallen+'i',old=state[fallen][state[idxKey]];state[idxKey]=TurnEngine.replacement(state[fallen],state[idxKey]);if(state[idxKey]>=0&&old.arenaPos)TurnEngine.placeFighter(state[fallen][state[idxKey]],old,fallen==='p'?e():p());
   if(state.pi<0||state.ei<0){finish(state.ei<0?'VICTORY!':'DEFEAT');return false;}
   render();
   return false; // A defeated athlete cannot act back; replacement begins the next round.
 }
 return true;
}
// A round contains at most one action per side. Initiative is resampled from the
// current active athletes; switching never grants a free attack or resets HP.
function startRound(){
 if(state.done)return;
 state.order=TurnEngine.initiative(p().athlete,e().athlete)===0?['p','e']:['e','p'];state.step=0;state.turn=state.order[0];busy=state.turn==='e';render();window.JAYOMomentum?.initial(state,mode);
 // The draw can give one side the last action of a round and the first of the next. Say so, or the turn before looks free.
 const again=state.round>1&&state.lastActor===state.turn;
 if(again)banner('ROUND '+state.round+' · '+(state.turn==='p'?'YOUR TURN AGAIN':'OPPONENT AGAIN'));
 if(busy){const token=turnToken;setTimeout(()=>{if(token===turnToken&&!state.done&&state.turn==='e')cpuAction(token);},again?PACE.rivalAgain:state.round===1?Math.max(PACE.rivalOpens,introMs()):PACE.rivalOpens);}
}
function endRound(){
 if(state.done)return;
 if(state.round>=TurnEngine.roundLimit(mode)){let total=TurnEngine.remainingHP,pd=total(state.p),ed=total(state.e);finish(pd>ed?'VICTORY!':pd<ed?'DEFEAT':'DRAW');return;}
 state.round++;camera('p','idle');startRound();
}
async function switchAction(side,to,token){
 const key=side+'i',team=state[side],old=team[state[key]];
 if(!TurnEngine.canSwitch(team,state[key],to,state.round,state.lastSwitch[side],state.rules))return false;
 banner(state.rules==='elimination'?'WITHDRAW & SWITCH':'TACTICAL SWITCH');const outPlayed=playCosmetic(side,'Switch_Out',true),outMs=outPlayed?Math.max(350,1000*window.JAYORigs.presentationDuration(side,'Switch_Out')):350;if(outMs<=350)pulse($(side==='p'?'#pFighter':'#eFighter'),'switch-out',350);await wait(outMs);
 if(token!==turnToken)return false;
 state[key]=TurnEngine.switchFighter(team,state[key],to,state.round,state.lastSwitch[side],state.rules);state.lastSwitch[side]=state.round;if(side==='p')activeTab='Attack';if(old.arenaPos)TurnEngine.placeFighter(team[to],old,side==='p'?e():p());
 probEvent={label:old.athlete.name+' switched to '+team[to].athlete.name,mark:'Switch'};log(old.athlete.name+(state.rules==='elimination'?' withdrew permanently for ':' switched out for ')+team[to].athlete.name+' · turn consumed.');render();for(let loading=0;!window.JAYORigs.status(side).ready&&loading<600&&token===turnToken;loading+=30)await wait(30);if(token!==turnToken)return false;const inPlayed=playCosmetic(side,'Switch_In'),incoming=team[to],protectedIn=incoming.hp<65||Object.values(TurnEngine.injuryPenalties(incoming)).some(x=>x>0),inMs=reduced()||protectedIn?450:1550;if(inMs<=450)pulse($(side==='p'?'#pFighter':'#eFighter'),'switch-in',450);await wait(inPlayed?Math.max(450,1000*window.JAYORigs.presentationDuration(side,'Switch_In')):inMs);
 return token===turnToken;
}
async function advance(cont,token){
 if(token!==turnToken||state.done)return;
 window.JAYOOverhead?.stop(); // cinematic overhead never leaks into the next playable turn
 if(probEvent){window.JAYOMomentum?.record(state,mode,probEvent.label,probEvent.mark,cont);probEvent=null;}
 state.step++;state.lastActor=state.turn;
 if(!cont||state.step>=2){endRound();return;}
 state.turn=state.order[state.step];busy=state.turn==='e';render();
 if(busy){await wait(PACE.beforeRival);if(token===turnToken&&!state.done)await cpuAction(token);}
}
async function cpuAction(token){
 if(token!==turnToken||state.done||state.turn!=='e')return;
 const action=TurnEngine.chooseAction(state.e,state.ei,p(),state.round,state.lastSwitch.e,Math.random,state.rules,true);
 if(action.plan){
  const traveled=TurnEngine.commitFreePlan(e(),p(),action.plan);if(traveled)window.JAYORanges?.sync(p(),e(),state.turn,false,{side:"e",plan:action.plan});render();
  await wait(window.JAYORanges?.duration()||0);if(token!==turnToken)return;
 }
 const cont=action.kind==='switch'?await switchAction('e',action.to,token):await takeTurn('e',action.index!==undefined?e().moves[action.index]:action.move,token);
 await advance(cont,token);
}
let placementIndex=null;
// One tap is enough on the move buttons. A phone makes no click for a second finger while a thumb still rests on the stick, and
// drops a tap that lands just before the buttons come on or while they are redrawn. So touches are read here, by where they
// land, and one that comes a moment early waits for the turn. Mouse and keyboard still use the click.
const moveTap={down:null,early:null,quiet:0,EARLY:700};
function moveAt(x,y){return $$('#moves [data-move]').find(b=>{const r=b.getBoundingClientRect(),rail=b.closest?.('.attack-scroll'),clip=rail&&getComputedStyle(rail).display!=='contents'?rail.getBoundingClientRect():r;return x>=Math.max(r.left,clip.left)&&x<=Math.min(r.right,clip.right)&&y>=Math.max(r.top,clip.top)&&y<=Math.min(r.bottom,clip.bottom);});}
function takeEarlyTap(){const t=moveTap.early;if(!t||busy)return;moveTap.early=null;if(performance.now()-t.at<=moveTap.EARLY&&t.token===turnToken)choosePlacement(t.i);}
$('#moves').addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse')return;moveTap.down=null;
 const b=moveAt(e.clientX,e.clientY);if(!b||!b.disabled&&!b.contains(e.target))return;
 moveTap.down={id:e.pointerId,i:+b.dataset.move,x:e.clientX,y:e.clientY};
 try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}// so the lift still arrives if the buttons are redrawn
});
window.addEventListener('pointercancel',e=>{if(moveTap.down?.id===e.pointerId)moveTap.down=null;});
window.addEventListener('pointerup',e=>{
 const d=moveTap.down;if(!d||d.id!==e.pointerId)return;moveTap.down=null;
 const b=moveAt(e.clientX,e.clientY);if(!b||+b.dataset.move!==d.i||Math.hypot(e.clientX-d.x,e.clientY-d.y)>24)return;
 const now=performance.now();moveTap.quiet=now+450;
 if(!b.disabled)choosePlacement(d.i);
 else if(busy&&state&&!state.done&&!window.JAYOGuide?.practicing)moveTap.early={i:d.i,at:now,token:turnToken};
});
function clearPlacement(){
 if(placementIndex===null)return;
 placementIndex=null;window.JAYOEvade?.reset();
 $$('#moves [data-move]').forEach(b=>{b.classList.remove('aim-selected');b.removeAttribute?.('aria-pressed');});
 if(state&&!busy)render();
}
function choosePlacement(i){
 if(busy||!state||state.done||state.turn!=='p')return;
 const m=planned().moves[i];if(!TurnEngine.canUse(m?.kind==='recover'?p():planned(),m))return;
 if(m.type!=='Attack'){clearPlacement();return play(i);}
 if(placementIndex===i){clearPlacement();return;}
 clearPlacement();window.JAYORanges?.stopMotion();placementIndex=i;window.JAYOGuide?.hideTip();
 $$('#moves [data-move]').forEach(b=>{const selected=+b.dataset.move===i;b.classList.toggle('aim-selected',selected);if(selected)b.setAttribute('aria-pressed','true');});
 $('#energyHelp').dataset.mobileStatus='true';
 $('#energyHelp').textContent=m.name+JAYOKeys.say(' · Hold for green · tap again to cancel',' · Hold an arrow, let go on green · Esc cancels');
 $('#turnStatus').textContent='AIM YOUR ATTACK';
 window.JAYOEvade.aim((lane,error)=>commitPlacement(lane,error),clearPlacement,p().athlete);
 const stick=$('#evadeStick'),r=stick.getBoundingClientRect?.();
 if(r&&(r.top<0||r.bottom>window.innerHeight))stick.scrollIntoView?.({block:'center',behavior:'instant'});
}
function commitPlacement(lane,errorMs){
 const i=placementIndex;if(i===null)return;
 placementIndex=null;play(i,lane,errorMs);
}
async function play(i,placement=null,releaseError=null){
 clearPlacement();
 if(window.JAYOGuide?.practicing){window.JAYOGuide.takeAttack(i,placement,releaseError);return;}
 if(busy||state.done||state.turn!=='p')return;
 const a=p().moves[i];
 if(!TurnEngine.canUse(p(),a))return;
 // Preserve the pre-movement state for the win-probability decision review.
 window.JAYORanges?.stopMotion();window.JAYOMomentum?.remember(state,mode,{kind:'move',index:i,plan:null,name:a.name});const token=turnToken;
 busy=true;render();
 await advance(await takeTurn('p',p().moves[i],token,placement,releaseError),token);
}
async function playSwitch(i){
 if(mode!==3)return;
 clearPlacement();
 if(busy||state.done||state.turn!=='p'||!TurnEngine.canSwitch(state.p,state.pi,i,state.round,state.lastSwitch.p,state.rules))return;
 if(state.rules==='elimination'&&!confirm('Withdraw '+p().athlete.name+' permanently for this match and switch to '+state.p[i].athlete.name+'? This uses your turn.'))return;
 window.JAYOMomentum?.remember(state,mode,{kind:'switch',to:i,name:(state.rules==='elimination'?'Withdraw & switch · ':'Switch · ')+state.p[i].athlete.name});const token=turnToken;busy=true;render();await advance(await switchAction('p',i,token),token);
}
// The winner celebrates up close first; the XP slides in beside them after WIN_MS, or on a tap.
const WIN_MS=3200;let winTimer=0;
function showXP(){clearTimeout(winTimer);const stage=$('#stage');if(!stage.dataset.win)return;stage.dataset.win='xp';window.JAYORigs.camera(stage.dataset.focus,'victory-xp');}
function endCelebration(){clearTimeout(winTimer);const stage=$('#stage');if(!stage.dataset.win)return;delete stage.dataset.win;camera('e','idle');camera('p','idle');}
function celebrate(side){
 const fighter=side==='p'?p():e(),still=reduced();
 // The athlete-specific win is used for healthy and injured winners alike; keep
 // the shared Victory as a safety fallback for an unavailable named clip.
 const clip=window.JAYOSportMotion?.celebration(fighter.athlete,'win',{last:lastCelebration[side]})||{name:'Victory'};
 if(!clip||!window.JAYORigs.status(side).ready||!window.JAYORigs.play(side,clip.name,true,still?[[0,1.5],[1e6,1.5]]:null))return false;
 lastCelebration[side]=clip.name; $('#stage').dataset.win=still?'xp':'show';camera(side,'victory');if(still)window.JAYORigs.camera(side,'victory-xp');else winTimer=setTimeout(showXP,WIN_MS);return true;
}
const confetti=()=>'<div class="win-confetti" aria-hidden="true">'+Array.from({length:26},(_,i)=>'<i style="--x:'+(i*37%100)+'%;--d:'+(-(i*.47%2.6)).toFixed(2)+'s;--s:'+(5+i*3%5)+'px;--c:'+['#b8fa35','#ffd463','#7fd4ff','#fff'][i%4]+'"></i>').join('')+'</div>';
function finish(title){if(state.done)return;window.JAYOOverhead?.stop();const odds=title==='VICTORY!'?window.JAYOMomentum?.openingOdds?.():null;const reward=window.JAYORewards?.settle(state,state.rewardTracker,title,odds);window.JAYOMomentum?.end(state,title);probEvent=null;state.done=true;state.turn='end';busy=false;render();
 const winner=title==='VICTORY!'?'p':title==='DEFEAT'?'e':null;
 if(winner){const loser=winner==='p'?'e':'p';if((loser==='p'?p():e())?.hp>0)playCosmetic(loser,'Defeat',true);if(!celebrate(winner))playCosmetic(winner,'Victory',true);}
 const shownAt=performance.now();$('#result').onpointerdown=()=>{if($('#stage').dataset.win==='show'&&performance.now()-shownAt>500)showXP();};
 $('#result').innerHTML=(winner==='p'&&!reduced()?confetti():'')+'<h2>'+title+'</h2><p>Battle complete · '+state.round+(state.round===1?' round':' rounds')+'</p>'+(window.JAYORewards?.html(reward)||'')+'<div class="result-actions"><button class="primary" id="rematch">Play again ↻</button> <button class="outline" id="swapRival">Change fighters</button></div>';$('#result').classList.remove('hidden');$('#rematch').onclick=refreshBattleBoosts;$('#swapRival').onclick=switchRival;if(reward?.win)log('Victory XP: +'+reward.total+' · margin +'+reward.marginXP+' · comeback +'+reward.comebackXP+' · upset +'+reward.upsetXP);}
labelRival();$('#rivalBtn').onclick=switchRival;$$('[data-close]').forEach(b=>b.onclick=()=>$('#'+b.dataset.close).close());$$('[data-tab]').forEach(b=>b.onclick=()=>{if(!['Attack','Switch'].includes(b.dataset.tab))return;clearPlacement();activeTab=b.dataset.tab;render()});$('#restart').onclick=refreshBattleBoosts;
// Opponent-specific previews; the rest of the list is shared.
const TENNIS_PILOT=[['e','Slice, Nice','Nice_Slice','Ultimate'],['e','Forehand Drive','Forehand_Drive','Attack'],['e','Topspin Lob','Topspin_Lob','Attack'],['e','Overhead Smash','Overhead_Smash','Attack'],['e','Backhand return','Backhand_Return','Saves'],['e','Forehand return','Forehand_Return','Saves'],['e','High volley','High_Volley','Saves'],['e','Reflex volley','Reflex_Volley','Saves'],['e','Defensive slice','Defensive_Slice','Saves'],['e','Walk-out','Arena_Entrance','Saves'],['e','Celebration','Victory','Saves']];
const BACK_PILOT=[['e','Reverse Hurdle','Reverse_Hurdle','Ultimate'],['e','Spin Typhoon','Spin_Typhoon','Attack'],['e','Breakout Run','Breakout_Run','Attack'],['e','Shoulder Truck','Shoulder_Truck','Attack'],['e','Catch and Dash','Catch_And_Dash','Saves'],['e','Stiff arm · right','Stiff_Arm','Saves'],['e','Stiff arm · left','Stiff_Arm_L','Saves'],['e','Backward hurdle dodge · one way','Hurdle_Dodge','Saves'],['e','Backward hurdle dodge · other way','Hurdle_Dodge_R','Saves'],['e','Walk-out','Arena_Entrance','Saves'],['e','Celebration','Victory','Saves']];
const BRADY_PILOT=[['e','Piss Missile','Perfect_Spiral','Ultimate'],['e','Deep Bomb','Deep_Bomb','Attack'],['e','Precision Pass','Precision_Pass','Attack'],['e','QB Sneak','Quarterback_Sneak','Attack'],['e','Quick Pass','Quick_Pass','Attack'],['e','Quick release','Quick_Release','Saves'],['e','Shovel pass','Shovel_Pass','Saves'],['e','Bat down · right','Bat_Down','Saves'],['e','Bat down · left','Bat_Down_L','Saves'],['e','Walk-out','Arena_Entrance','Saves'],['e','Spike','Victory','Saves'],['e','Fist pump and roar','Fist_Pump','Saves'],['e','Triple headbutt','Triple_Headbutt','Saves']];
const WILSON_PILOT=[['e','Ace High','Ace_High','Ultimate'],['e','Drop Step','Drop_Step','Attack'],['e','Turnaround','Turnaround_Jumper','Attack'],['e','Outlet Pass','Outlet_Pass','Attack'],['e','Rim swat','Rim_Swat','Saves'],['e','Swat aside · right hand','Swat_Aside','Saves'],['e','Swat aside · left hand','Swat_Aside_L','Saves'],['e','Catch','Capture_Control','Saves'],['e','Pass back','Rally_Return','Saves'],['e','Sleeve pull','Sleeve_Pull','Saves'],['e','Tambourine','Tambourine','Saves']];
const CURRY_PILOT=[['e','Chef Special','Splash_Barrage','Ultimate'],['e','Deep Three','Deep_Three','Attack'],['e','Three-Point Shot','Three_Point_Shot','Attack'],['e','Insane Handles','Insane_Handles','Attack'],['e','Touch pass','Touch_Pass','Saves'],['e','Swat aside · right hand','Swat_Aside','Saves'],['e','Swat aside · left hand','Swat_Aside_L','Saves'],['e','Catch','Capture_Control','Saves'],['e','Pass back','Rally_Return','Saves'],['e','Two-ball dribble','Two_Ball_Dribble','Saves'],['e','Asleep','Victory','Saves'],['e','Shimmy','Shimmy','Saves'],['e','Look away','Look_Away','Saves'],['e','Golf swing','Golf_Swing','Saves']];
const OHTANI_PILOT=[['e','Two-Way Blast','Two_Way_Blast','Ultimate'],['e','Home Run','Home_Run','Attack'],['e','Sweeper','Sweeper','Attack'],['e','Fastball','Fastball','Attack'],['e','Line drive','Line_Drive','Saves'],['e','Pull shot','Pull_Shot','Saves'],['e','High heat','High_Heat','Saves'],['e','Bunt','Bunt','Saves'],['e','Swing and a miss','Swing_Miss','Saves'],['e','Catch','Capture_Control','Saves'],['e','Called shot','Called_Shot','Saves'],['e','Walk-out','Arena_Entrance','Saves'],['e','Eye-line salute','Victory','Saves'],['e','Bat toss, arms up','Bat_Toss','Saves'],['e','Whisking tea','Tea_Whisk','Saves']];
const SHAQ_PILOT=[['e','Earthshaker Dunk','Earthshaker_Dunk','Ultimate'],['e','Drop Step','Drop_Step','Attack'],['e','Shaq Pass','Shaq_Pass','Attack'],['e','Outlet Pass','Outlet_Pass','Attack'],['e','Paint wall','Paint_Wall','Saves'],['e','Swat aside · right hand','Swat_Aside','Saves'],['e','Swat aside · left hand','Swat_Aside_L','Saves'],['e','Catch','Capture_Control','Saves'],['e','Pass back','Rally_Return','Saves'],['e','Giant stomp','Giant_Stomp','Saves'],['e','Crowd wave','Crowd_Wave','Saves']];
const rivalPilots={[MESSI]:[['e','Dios Messi','Maestro_Strike','Ultimate'],['e','Cannon Shot','Cannon_Shot','Attack'],['e','Curve Shot','Curve_Shot','Attack'],['e','Dribble Shot','Dribble_Shot','Attack'],['e','Free kick walk','Free_Kick_Walk','Saves'],['e','Boot tie','Boot_Tie','Saves'],['e','Arms wide','Arms_Wide','Saves'],['e','Points to the sky','Sky_Point','Saves'],['e','Shirt held up','Shirt_Held','Saves']],'men-basketball-stephen-curry':CURRY_PILOT,'men-baseball-shohei-ohtani':OHTANI_PILOT,[SHAQ]:SHAQ_PILOT,'women-basketball-aja-wilson':WILSON_PILOT,'men-tennis-carlos-alcaraz':TENNIS_PILOT,'men-tennis-rafael-nadal':[['e','Lasso Whip','Lasso_Whip','Ultimate'],...TENNIS_PILOT.slice(1)],'women-tennis-coco-gauff':[['e','Backhand Blast','Backhand_Blast','Ultimate'],...TENNIS_PILOT.slice(1)],[BACK]:BACK_PILOT,'men-gridiron-tom-brady':BRADY_PILOT,[RONALDO]:[['e','Sky Bicycle','Sky_Bicycle','Ultimate'],['e','Cannon Shot','Cannon_Shot','Attack'],['e','Curve Shot','Curve_Shot','Attack'],['e','Rocket Header','Rocket_Header','Attack'],['e','Header volley','Header_Volley','Saves']],
 [KEEPER]:[['e','Golden Glove','Golden_Glove','Ultimate'],['e','Power Punt','Power_Punt','Attack'],['e','Drop Kick','Drop_Kick','Attack'],['e','Quick Throw','Quick_Throw','Attack'],['e','Big Mitt','Capture_Control','Saves'],['e','Derby Stretch · right hand','Derby_Stretch','Saves'],['e','Derby Stretch · left hand','Derby_Stretch_L','Saves'],['e','Wembley Save · left','Wembley_Save','Saves'],['e','Wembley Save · right','Wembley_Save_R','Saves'],['e','Wingspan walk-out','Arena_Entrance','Saves'],['e','Ice cold celebration','Victory','Saves']],
 [DEFENDER]:[['e','Super Slide','Super_Slide','Ultimate'],['e','Tower Header','Tower_Header','Saves'],['e','Tackle Strike','Slide_Tackle','Attack'],['e','Clearance Blast','Clearance_Blast','Attack'],['e','Shoulder Charge','Shoulder_Charge','Attack'],['e','Slide block · right','Slide_Block','Saves'],['e','Slide block · left','Slide_Block_L','Saves'],['e','Slide volley · right','Slide_Volley','Saves'],['e','Slide volley · left','Slide_Volley_L','Saves'],['e','Iron Wall','Iron_Wall','Saves'],['e','Headed clearance','Header_Clear','Saves'],['e','Walk-out','Arena_Entrance','Saves'],['e','Celebration','Victory','Saves']]};
const pilotList=[['p','Perfect foot counter','Cannon_Shot','Counter'],['p','Thunder Volley','Cannon_Shot','Ultimate'],['p','Cannon Shot','Cannon_Shot','Attack'],['p','Curve Shot','Curve_Shot','Attack'],['p','Rocket Header','Rocket_Header','Attack'],['p','Body Shield','Body_Shield','Defense'],['p','Sidestep dodge','Sidestep_Dodge','Dodge'],['p','Duck dodge','Duck_Dodge','Dodge'],['p','Jump dodge','Jump_Dodge','Dodge'],['e','Body Shield','Body_Shield','Defense'],['p','Head clutch','Head_Clutch','Reaction'],['e','Head recoil','Head_Clutch','Reaction'],['e','Arm grab','Arm_Grab','Reaction'],['p','Limp','Limp','Reaction'],['e','Body recoil','Body_Recoil','Reaction'],['p','Critical one-leg hop','Limp','Fatigue'],['e','Critical one-leg hop','Limp','Fatigue'],['p','Critical arm hold','Arm_Grab','Fatigue'],['e','Critical arm hold','Arm_Grab','Fatigue'],['p','Critical head clutch','Head_Clutch','Fatigue'],['e','Critical head clutch','Head_Clutch','Fatigue'],['p','Critical body fatigue','Body_Recoil','Fatigue'],['e','Critical body fatigue','Body_Recoil','Fatigue']];
// The animation pilot exposes each sport as a separate production family.
const trackPilots=(side,a)=>a?.sport==='track'?[...buildMoves(a).filter(m=>m.type==='Attack').map(m=>[side,m.name,moveClip(m,a),m.ultimate?'Ultimate':'Attack']),[side,'Sprint return','Track_Rally_Return','Saves'],[side,'Sprinter ready','Track_Rally_Ready','Saves'],[side,'Plant and redirect','Track_Rally_Control','Saves']]:[];
const koPilots=()=>['p','e'].flatMap(side=>[[side,'Standard KO · V3/V4','Knockdown','Knockout'],[side,'Flying KO · V1','Knockout_Flyout','Knockout'],[side,'Rolling KO · V2','Knockout_Rollout','Knockout']]);
const pilots=()=>[...koPilots(),...(e().athlete.sport==='track'?trackPilots('e',e().athlete):rivalPilots[rivals[0]]||[]),...(p().athlete.sport==='track'?trackPilots('p',p().athlete):pilotList)];
const sportPilotCategories=['Soccer · Windup','Soccer · Rally'];
for(const [side,sport,label] of [['p','soccer','Soccer']]){
 for(const spec of window.JAYOSportMotion?.library(sport)||[])pilotList.push([side,spec.label,spec.name,label+' · '+spec.category]);
}
// Public play hides QA tools by default. Explicit URL flags retain the developer workflow.
const devParams=new URLSearchParams(location.search);
const devMode=devParams.get('dev')==='1'||devParams.has('qa');
$('#pilotBtn').hidden=!devMode;
$('#boxBtn').hidden=!devMode;
$('.top-actions').hidden=!devMode;
$('.top-actions').classList.toggle('dev-mode',devMode);
$('#pilotBtn').onclick=()=>{
 if(!devMode||busy)return;
 $('#pilotGrid').innerHTML=[...sportPilotCategories,'Saves','Attack','Defense','Counter','Dodge','Reaction','Ultimate','Fatigue','Knockout'].map(type=>'<section><h3>'+type+'</h3><div class="pilot-buttons">'+pilots().map((row,i)=>row[3]===type?'<button class="move" data-preview="'+i+'"><span class="type">'+(type==='Reaction'?(row[1]==='Head recoil'?rivalName():row[1]==='Head clutch'?'Haaland':'Shared'):row[0]==='p'?'Haaland':rivalName())+'</span><b>'+row[1]+'</b></button>':'').join('')+'</div></section>').join('');
 $$('[data-preview]').forEach(b=>b.onclick=()=>previewPilot(+b.dataset.preview));
 $('#pilotDialog').showModal();refreshQA();
};
async function previewPilot(i){
 if(busy)return;$('#pilotDialog').close();
 if(mode!==1||p()?.athlete.id!==defaultIds[0]||e()?.athlete.id!==rivals[0]||state.done){mode=1;selected=[defaultIds[0]];newBattle(true);await wait(500);}
 let [side,name,clip,type]=pilots()[i],f=side==='p'?p():e();if((sportPilotCategories.includes(type)||type==='Knockout')&&!await ensureQARigs()){log('Animation unavailable: check 3D loading.');return;}busy=true;state.turn=side;render();$('#turnStatus').textContent='ANIMATION PREVIEW';banner(name.toUpperCase());
 if(type==='Knockout'){camera(side,'idle');const ko=playKO(side,clip);await wait(ko.duration);}
 else if(sportPilotCategories.includes(type)){
  camera(side,type.endsWith('Windup')?'windup':'idle');
  window.JAYORigs.play(side,clip,true);
  await wait(type.endsWith('Windup')||clip.endsWith('_Return')?1500:650);
 }else if(type==='Attack'||type==='Ultimate'){let m=f.moves.find(m=>m.name===name);await animateAttack(side,m,f.athlete,{hit:true,damage:30,blocked:false},attackRegion(m),true);}
 else if(type==='Counter'){const other=side==='p'?'e':'p',a=other==='p'?p():e(),m=a.moves.find(m=>m.name===(other==='p'?'Cannon Shot':'Cover Drive'))||a.moves[0];await animateAttack(other,m,a.athlete,{accurate:true,hit:true,blocked:false,dodged:false,damage:m.damage},'arm',true,true);}
 else if(name==='Bat Deflection'){const a=p(),m=a.moves.find(m=>m.name==='Cannon Shot');await animateAttack('p',m,a.athlete,{hit:true,blocked:true,damage:m.damage*.5},'arm',true);}
 else if(type==='Fatigue'){if(name.startsWith('Partial Six')){const m=f.moves.find(m=>m.name==='Six Smash');await animateAttack(side,m,f.athlete,{hit:true,dodged:true,partialDodge:true,hitBalls:2,damage:m.damage/3,blocked:false},'body',true);}else {window.JAYORigs.reset();const injury=clip==='Arm_Grab'?'arm':clip==='Head_Clutch'?'head':clip==='Body_Recoil'?'body':'leg';window.JAYORigs.health?.(side,20,injury);const host=$(side==='p'?'#pFighter':'#eFighter');host.dataset.fatigue='critical';host.dataset.injury=injury;camera(side,'impact');await wait(4400);window.JAYORigs.health?.(side,f.hp,f.injury);camera(side,'idle');await wait(650);}}
 else if(type==='Dodge'){const other=side==='p'?'e':'p',attacker=other==='p'?p():e();const base=attacker.moves.find(m=>m.type==='Attack'&&(clip==='Jump_Dodge'?m.tag==='ground':m.tag==='power'))||attacker.moves[0];const m={...base,tag:clip==='Duck_Dodge'?'aerial':clip==='Jump_Dodge'?'ground':'power'};await animateAttack(other,m,attacker.athlete,{hit:false,dodged:true,damage:0,blocked:false},clip==='Duck_Dodge'?'head':clip==='Jump_Dodge'?'leg':'body',true);}
 else if(type==='Saves'){const d=window.JAYORigs.play(side,clip)?window.JAYORigs.status(side).duration:0;await wait(Math.max(0,d*1000-1100));}
 else {camera(side,type==='Defense'?'windup':'impact');window.JAYORigs.play(side,clip);if(type==='Defense')effect('shield',pos(side,'arm'),650);else burst(pos(side,'arm'),f.athlete.sport==='cricket');await wait(400);}
 await wait(1200);camera(side,'idle');window.JAYORigs.reset();state.turn=state.order[state.step]||'p';busy=false;render();log('Previewed '+name+' · no damage or energy changes.');
}

// The animation list, grouped as in animation-groups.js: everyone, sport, position, athlete.
const qaAthlete=side=>ROSTER.find(a=>a.id===(side==='p'?defaultIds[0]:rivals[0]));
function qaGroups(side){return window.JAYOAnimationGroups.sorted(qaAthlete(side),window.JAYORigs.status(side).clips);}
function qaClips(side){return qaGroups(side).groups.flatMap(g=>g.clips);}
function refreshQA(){
 const side=$('#qaSide').value,old=$('#qaClip').value,{groups}=qaGroups(side);
 $('#qaClip').innerHTML=groups.reverse().filter(g=>g.clips.length).map(g=>'<optgroup label="'+g.label+' · '+g.clips.length+'">'+g.clips.map(c=>'<option value="'+c+'">'+c.replaceAll('_',' ')+'</option>').join('')+'</optgroup>').join('');
 if(qaClips(side).includes(old))$('#qaClip').value=old;
}
$('#qaSide').onchange=refreshQA;
async function ensureQARigs(){
 if(mode!==1||p()?.athlete.id!==defaultIds[0]||e()?.athlete.id!==rivals[0]||state.done){mode=1;selected=[defaultIds[0]];newBattle(true);}
 for(let i=0;i<80;i++){if(['p','e'].every(side=>window.JAYORigs.status(side).ready))return true;await wait(250);}
 return false;
}
$('#qaPlay').onclick=async()=>{if(busy)return;let side=$('#qaSide').value,clip=$('#qaClip').value;$('#pilotDialog').close();if(!await ensureQARigs()){log('Animation unavailable: check 3D loading.');return;}busy=true;render();$('#turnStatus').textContent='ANIMATION PREVIEW';banner(clip.replaceAll('_',' ').toUpperCase());const isKO=KO_VARIANTS.includes(clip);if(isKO){const ko=playKO(side,clip);await wait(ko.duration+600);}else{window.JAYORigs.play(side,clip,true);await wait(2200);}window.JAYORigs.reset();busy=false;render();log('Previewed '+clip.replaceAll('_',' ')+' · no stats changed.');};
async function reviewInjuries(regions){
 const buttons=[$('#injuryRun'),$('#fatigueRun')],out=$('#injuryResult'),grid=$('#injuryFrames'),total=regions.length*2;buttons.forEach(b=>b.disabled=true);grid.replaceChildren();out.textContent='Loading both 3D rigs…';
 try{if(!await ensureQARigs())throw Error('Both 3D rigs must finish loading');
 const rows=[];for(const side of ['p','e'])for(const region of regions){
  const r=window.JAYORigs.verifyInjury(side,region);rows.push(r);
  const group=document.createElement('section');group.className='injury-review-row';const title=document.createElement('h4');title.textContent=(side==='p'?playerName():rivalName())+' · '+({leg:'One-leg hop',arm:'Arm hold',head:'Head clutch',body:'Body fatigue'}[region])+(r.ok?' · PASS':' · '+r.error);group.append(title);
  const strip=document.createElement('div');strip.className='injury-review-strip';for(const item of r.images||[]){const frame=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');img.src=item.src;img.alt=title.textContent+' '+item.label;caption.textContent=item.label;frame.append(img,caption);strip.append(frame);}group.append(strip);grid.append(group);
  out.textContent=rows.length+'/'+total+' injury sequences tested · '+rows.filter(x=>x.ok).length+' passed';await wait(80);
 }
 out.textContent=rows.filter(x=>x.ok).length+'/'+total+' passed · '+rows.reduce((n,x)=>n+(x.samples||0),0)+' transition samples · '+rows.reduce((n,x)=>n+(x.draws||0),0)+' WebGL frames. Review the poses below.';out.dataset.passed=String(rows.filter(x=>x.ok).length);
 }catch(e){out.textContent='Test incomplete: '+e.message;}finally{buttons.forEach(b=>b.disabled=false);}
}
$('#injuryRun').onclick=()=>reviewInjuries(['leg','arm','head','body']);
$('#fatigueRun').onclick=()=>reviewInjuries(['arm','leg']);
$('#qaRun').onclick=async()=>{let btn=$('#qaRun'),out=$('#qaResult');btn.disabled=true;$('#qaPlay').disabled=true;out.textContent='Loading both character rigs…';try{
 if(!await ensureQARigs())throw Error('Both 3D rigs must finish loading.');
 const rows=[],total=qaClips('p').length+qaClips('e').length;for(const side of ['p','e'])for(const clip of qaClips(side)){const r=window.JAYORigs.verifyOne(side,clip);rows.push({...r,side});out.textContent=rows.length+'/'+total+' tested · '+rows.filter(x=>x.ok).length+' passed';await wait(35);}
 const passed=rows.filter(r=>r.ok).length;out.textContent=passed+'/'+total+' clips passed · '+(passed*13)+' pose samples · '+passed+' WebGL draw calls'+(passed===total?'':'. Failed: '+rows.filter(r=>!r.ok).map(r=>r.side+' '+r.name+' '+r.error).join('; '));out.dataset.passed=String(passed);
 }catch(e){out.textContent='Test incomplete: '+e.message;}finally{btn.disabled=false;$('#qaPlay').disabled=false;window.JAYORigs.reset();}};

// The battle is not initialized until the player claims the starter box and enters.
let starterFightStarted=false;
window.startJayoFight=pick=>{
 if(starterFightStarted)return;
 if(!window.JAYOCollection?.has(STARTER))throw Error('Claim Haaland before entering the fight');
 starterFightStarted=true;if(pick)setFighters(pick);mode=1;selected=[defaultIds[0]];setMap(pick?.arena||map);newBattle(true);
 const tutorial=$('#defenseIntro'),stage=$('#stage');
 // Use the native modal for focus/input isolation, but anchor its visible card
 // to the playfield and dim only that area.
 function placeTutorial(){
  const r=stage.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
  const left=Math.max(0,r.left),right=Math.min(vw,r.right),top=Math.max(0,r.top),bottom=Math.min(vh,r.bottom);
  const visibleHeight=bottom-top;
  tutorial.style.setProperty('--intro-x',((left+Math.max(left,right))/2)+'px');
  tutorial.style.setProperty('--intro-y',(visibleHeight>=190?(top+bottom)/2:Math.min(vh/2,Math.max(95,r.top+r.height/2)))+'px');
  tutorial.style.setProperty('--intro-width',Math.max(0,Math.min(390,right-left-14))+'px');
  tutorial.style.setProperty('--intro-height',Math.max(180,visibleHeight-12)+'px');
 }
 stage.classList.add('intro-active');
 window.addEventListener('resize',placeTutorial);window.addEventListener('scroll',placeTutorial,{passive:true});
 tutorial.addEventListener('close',async()=>{window.removeEventListener('resize',placeTutorial);window.removeEventListener('scroll',placeTutorial);stage.classList.remove('intro-active');if(tutorial.returnValue==='practice')await window.JAYOGuide.practice();await refreshBattleBoosts();newBattle();log('Erling Haaland joined your demo collection. Green means go.');if(devMode&&devParams.has('qa'))$('#pilotBtn').click();},{once:true});
 window.JAYOGuide?.prepare();
 requestAnimationFrame(()=>{placeTutorial();tutorial.showModal();placeTutorial();window.JAYOGuide?.opened();});
};

$('#defenseIntroGo').onclick=()=>$('#defenseIntro').close('battle');

$("#qaBall").onclick=async()=>{let b=$("#qaBall"),r=$("#ballResult");b.disabled=true;r.textContent="Testing real 3D ball frames…";try{const q=await window.JAYOBall.verify();r.textContent=q.passes+"/4 spin profiles passed · "+q.frames+" rendered frames";}catch(e){r.textContent="Ball test incomplete: "+e.message;}finally{b.disabled=false;}};






