'use strict';
// The how-to-play guide, the practice round and the first-time tips.
// Loaded after app.js. Practice runs the real controls, clock and engine, but never applies a result,
// so HP, energy, momentum and XP are untouched. Nothing here changes a combat number.
const JAYOGuide=(()=>{
 const el=id=>document.getElementById(id),dialog=el('defenseIntro'),coach=el('practiceCoach'),tipBox=el('battleTip'),control=el('evadeControl');
 const TRIES=3,CLEAR='jayo-practice-done',TIPS='jayo-tips-seen';
 // One line per opponent. Each was checked against the engine: moving before the shot leaves only lets it follow you.
 const rivalTips={
  'men-cricket-virat-kohli':['Virat Kohli','His shots aim ahead of you. Run, then cut back as the red ring stands up.'],
  'men-soccer-gianluigi-donnarumma':['Donnarumma','His bomb punt hangs. Wait a beat after the kick, then run.'],
  'men-soccer-virgil-van-dijk':['Van Dijk','He slides at low, straight shots. Mix in high ones.'],
  'men-tennis-carlos-alcaraz':['Alcaraz','His slice follows you the longest. Run, then cut back as the red ring stands up.'],
  'men-soccer-cristiano-ronaldo':['Ronaldo','He heads high balls down at your feet. Keep your shots low.'],
  'men-soccer-lionel-messi':['Messi','His free kick swings wide, then bends back in. Run late, and cut back.'],
  'men-basketball-lebron-james':['LeBron James','His dunk is fast, his step-back three hangs. Read the jump, then run.'],
  'women-tennis-coco-gauff':['Coco Gauff','Her Backhand Blast gets to you fastest. Run, then cut back as the red ring stands up.'],
  'men-gridiron-saquon-barkley':['Saquon Barkley','Spin Typhoon hides the ball. Wait for the spin to stop, then run.'],
  'men-gridiron-tom-brady':['Tom Brady','His passes lead you as you run. Cut back the moment the red ring stands up.'],
  'men-tennis-rafael-nadal':['Nadal','Lasso Whip is his quickest shot. Run, then cut back the moment the red ring stands up.'],
  'men-basketball-stephen-curry':['Stephen Curry','His Quick Release aims ahead of you. Run, then cut back as the red ring stands up.'],
  'women-basketball-aja-wilson':['A’ja Wilson','High balls get swatted straight back. Mix in low ones.'],
  'men-basketball-shaquille-oneal':['Shaquille O’Neal','His Earthshaker comes down from above. Watch the red ring, not him, and run once it locks.'],
  'men-baseball-shohei-ohtani':['Shohei Ohtani','He pitches with one hand and hits with the other. Watch which arm winds up.']
 };
 const store={
  get(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}},
  set(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{/* private browsing: the guide still works, it just forgets */}}
 };

 // ---- Guide card ----
 function prepare(){
  const rival=rivalTips[e()?.athlete.id],line=el('guideRival');
  line.hidden=!rival;if(rival){line.querySelector('b').textContent='vs '+rival[0];line.querySelector('span').textContent=rival[1];}
  // Someone who has finished practice gets the battle as the main button.
  const done=!!store.get(CLEAR);
  el('defenseIntroPractice').className=done?'outline':'primary';el('defenseIntroGo').className=done?'primary':'outline';
  el('defenseIntroPractice').textContent=done?'Practice again':'Practice first · 20 sec';el('defenseIntroGo').textContent=done?'Start battle':'Skip to battle';
  dialog.returnValue='';
 }
 function opened(){dialog.scrollTop=0;(store.get(CLEAR)?el('defenseIntroGo'):el('defenseIntroPractice')).focus({preventScroll:true});}
 el('defenseIntroPractice').onclick=()=>dialog.close('practice');

 // ---- Practice round ----
 let session=null;
 const lessons=[['attack','ATTACK'],['dodge','DODGE'],['return','HIT IT BACK']];
 function say(text,tone=''){if(coach.dataset.tone!==tone)coach.dataset.tone=tone;const t=el('practiceText');if(t.textContent!==text)t.textContent=text;}
 function showLesson(i){
  coach.dataset.lesson=lessons[i][0];el('practiceStep').textContent=lessons[i][1];
  [...el('practiceDots').children].forEach((dot,n)=>dot.dataset.state=n<i?'done':n===i?'now':'next');
  el('stage').parentElement.dataset.practice=lessons[i][0];
 }
 // An accurate shot aimed at the player, so standing still always gets hit.
 function onTarget(){const q=[Math.random(),0,.2];return ()=>q.length?q.shift():Math.random();}
 const still={input:()=>({x:0,y:0}),timing:()=>null};
 const live=s=>session===s&&s.token===turnToken;
 async function pause(s,ms){await wait(ms);return live(s);}
 // Repeats while the lesson runs, so the words always match what the stick is doing.
 function follow(s,update){const id=setInterval(()=>{if(!live(s))clearInterval(id);else update();},40);update();return ()=>clearInterval(id);}

 async function attackLesson(s){
  for(let n=0;n<TRIES;n++){
   busy=false;state.turn='p';render();
   const stop=follow(s,()=>{
    const aiming=control.dataset.defensePhase==='aim',phase=control.dataset.attackPhase;
    if(!aiming)say(JAYOKeys.say('Pick a move below.','Press 1, 2 or 3 to pick a move.'));
    else if(!phase)say(JAYOKeys.say('Drag to aim, and hold.','Hold an arrow key to aim.'));
    else if(phase==='perfect')say('Let go!','go');
    else say(phase==='poor'&&control.style.getPropertyValue('--attack-progress')==='100%'?'Too long. Let go and try again.':'Hold for green…');
   });
   const shot=await new Promise(resolve=>{s.attack=resolve;});
   s.attack=null;stop();if(!live(s))return false;
   busy=true;render();$('#turnStatus').textContent='PRACTICE';
   const actor=p(),target=e(),release=TurnEngine.attackTiming(shot.error,0,actor),good=release.quality==='perfect';
   say(good?'Perfect release!':(release.errorMs<0?'Too early.':'Too late.')+' Let go on green.',good?'good':'miss');
   const exchange=TurnEngine.trackingExchangeStart(actor,target,shot.move,release);
   trackingClear();
   await animateTrackingContact(TurnEngine.trackingExchangeShot(exchange,actor,target,onTarget(),shot.lane),'p','e',s.token,still);
   if(!live(s))return false;
   trackingClear();if(!await pause(s,500))return false;
   if(good)return true;
  }
  return true;
 }

 // Kohli and friends serve their slowest ordinary shot.
 function practiceShot(){
  const flight=m=>TurnEngine.trackingProfile(m,p()).flightMs;
  return e().moves.filter(m=>m.type==='Attack'&&!m.ultimate&&!m.bomb).sort((a,b)=>flight(b)-flight(a))[0];
 }
 async function incoming(s,wantReturn){
  busy=true;state.turn='e';render();$('#turnStatus').textContent='PRACTICE';
  const exchange=TurnEngine.trackingExchangeStart(e(),p(),practiceShot());
  trackingClear();
  const shot=TurnEngine.trackingExchangeShot(exchange,e(),p(),onTarget(),TurnEngine.attackPlacement());
  let early=false;
  const stop=follow(s,()=>{
   const v=window.JAYOEvade.trackingVector();
   if(shot.t<shot.profile.windupMs){if(Math.hypot(v.x,v.y)>.2)early=true;say('Wait…');}
   // The shot aims ahead of the run. Said just before it locks, so a normal reaction cuts back in time.
   else if(!wantReturn)say(shot.t<shot.profile.lockMs-150?'Run!':'Cut back!','go');
   else if(window.JAYOCounter.canFlick())say(JAYOKeys.say('Flick!','Space!'),'go');
   else say(shot.t<shot.profile.lockMs?'Wait…':shot.contact?.canVolley?'Wait for green…':'Step!',shot.t>=shot.profile.lockMs&&!shot.contact?'go':'');
  });
  const contact=await animateTrackingContact(shot,'e','p',s.token,null);
  stop();if(!contact||!live(s))return null;
  if(contact.returned){
   say('Great return!','good');
   let lane=contact.returnLane;
   if(!lane){say('Now swipe to send it back.','go');lane=await window.JAYOEvade.aimReturn(2400,TurnEngine.attackPlacement());if(!lane||!live(s))return null;say('Great return!','good');}
   TurnEngine.trackingExchangeAdvance(exchange,contact);showRally(1);
   await wait(100);if(!live(s))return null;trackingClear();
   await animateTrackingContact(TurnEngine.trackingExchangeShot(exchange,e(),p(),onTarget(),lane),'p','e',s.token,still);
   if(!live(s))return null;
  }
  trackingClear();
  return {...contact,early,dodged:!contact.returned&&contact.zone==='miss'&&contact.moved};
 }
 async function defenseLesson(s,wantReturn){
  const intro=wantReturn?JAYOKeys.say('Now send it back. Take one late step, then flick.','Now send it back. Take one late step, then press Space.'):'Your turn to defend. Run, then cut back as the red ring stands up.';
  say(intro);if(!await pause(s,1500))return false;
  for(let n=0;n<TRIES;n++){
   const r=await incoming(s,wantReturn);if(!r)return false;
   if(wantReturn?r.returned:r.dodged){say(wantReturn?'Great return!':'Clean dodge!','good');return pause(s,900);}
   if(!wantReturn&&r.returned){say('Nice, that’s a return! Now try a dodge.','good');}
   else if(wantReturn)say(r.dodged?JAYOKeys.say('Clean dodge. Step less, then flick.','Clean dodge. Step less, then press Space.'):r.deflected?JAYOKeys.say('Blocked. Flick on green to send it back.','Blocked. Press Space on green to send it back.'):r.zone==='direct'?JAYOKeys.say('Take one step first, then flick.','Take one step first, then press Space.'):JAYOKeys.say('Close! Flick when the stick turns green.','Close! Press Space when the stick turns green.'),'miss');
   else say(r.early?'Too early. Run after the hit, then cut back.':r.moved?'Close! Run, then cut back as the red ring stands up.':JAYOKeys.say('Drag the stick to run.','Hold an arrow key to run.'),'miss');
   if(!await pause(s,1500))return false;
  }
  return true;
 }

 function close(){
  session=null;coach.hidden=true;delete el('stage').parentElement.dataset.practice;
 }
 // Resolves when the battle should start. A restart from elsewhere also ends it, without starting a second battle.
 function practice(){
  newBattle(true);
  const s=session={token:turnToken,attack:null,done:null};
  coach.hidden=false;el('practiceStart').hidden=true;el('practiceSkip').hidden=false;
  const finished=new Promise(resolve=>{s.done=resolve;});
  el('practiceSkip').onclick=()=>end(s);el('practiceStart').onclick=()=>end(s);
  (async()=>{
   for(let i=0;i<lessons.length;i++){
    showLesson(i);
    if(!await (i===0?attackLesson(s):defenseLesson(s,i===2)))return;
   }
   store.set(CLEAR,true);
   [...el('practiceDots').children].forEach(dot=>dot.dataset.state='done');
   coach.dataset.lesson='ready';el('practiceStep').textContent='READY';say('You’re ready. Green means go.','good');
   el('practiceSkip').hidden=true;el('practiceStart').hidden=false;el('practiceStart').focus({preventScroll:true});
  })();
  return finished;
 }
 function end(s){if(session!==s)return;close();s.done();}
 // app.js hands a released practice attack here instead of taking a real turn.
 function takeAttack(i,lane,error){
  const move=p().moves[i];
  if(!session?.attack)return;
  if(move.type!=='Attack'||!lane){say('Pick one of the attacks.');return;}
  session.attack({move,lane,error});
 }
 // A restart button press replaces the battle, so practice must let go of the screen.
 function battleReset(){if(session&&session.token!==turnToken)close();}

 // ---- First-time tips: one at a time, once per player, only while nothing is moving ----
 let seen=new Set(store.get(TIPS)||[]),tipTimer=0;
 function tipFor(side,result){
  const me=p(),t=result?.tracking;if(!t||!me||me.hp<=0)return null;
  const mine=t.history.filter(h=>(h.receiver==='actor'?side:side==='p'?'e':'p')==='p'),release=side==='p'?t.release:null;
  const cheapest=Math.min(...me.moves.filter(m=>m.type==='Attack'&&!m.ultimate).map(m=>m.cost));
  const options=[
   ['energy',me.energy<=cheapest,'Low on energy. Recover gives you up to '+TurnEngine.tuning.recoverEnergy+'.'],
   ['amber',mine.some(h=>h.deflected),JAYOKeys.say('Amber only blocks. Flick on green to send it back.','Amber only blocks. Press Space on green to send it back.')],
   ['streak',release?.streak>=2,'Two greens in a row! Each one adds 5% power, up to 15%.'],
   ['release',release&&release.quality!=='perfect','That shot had '+Math.round((release?.strength||0)*100)+'% power. Green gives 100%, and a higher ATK makes green wider.'],
   ['cost',mine.some(h=>h.movementCost+h.counterCost>0),'Running costs 1 energy. So does a volley, but each one in a row costs 1 more, up to 3. Dodge a ball to reset it.']
  ];
  return options.find(([key,on])=>on&&!seen.has(key))||null;
 }
 function hideTip(){clearTimeout(tipTimer);tipBox.hidden=true;}
 function observe(side,result){
  const tip=tipFor(side,result);if(!tip)return;
  const token=turnToken,began=performance.now();
  (function whenQuiet(){
   if(token!==turnToken||state.done||performance.now()-began>20000)return;
   if(busy||state.turn!=='p'){setTimeout(whenQuiet,120);return;}
   if(seen.has(tip[0]))return;
   seen.add(tip[0]);store.set(TIPS,[...seen]);
   tipBox.textContent=tip[2];tipBox.hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(hideTip,6000);
  })();
 }
 return {prepare,opened,practice,takeAttack,battleReset,observe,tipFor,hideTip,get practicing(){return !!session;}};
})();
window.JAYOGuide=JAYOGuide;
