'use strict';
// Test the released joystick handlers against the real movement/energy engine,
// with a deliberately minimal DOM so this can run in the existing Pages CI.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const candidate=path.resolve(process.argv[2]||'site');
const root=fs.existsSync(path.join(candidate,'distance','ranges.js'))?path.join(candidate,'distance'):candidate;
const {T,R,M}=Function(['data.js','turn.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+';return {T:TurnEngine,R:ROSTER,M:MOVES}')();
class El {
 constructor(){this.dataset={};this.style={setProperty(){}};this.attrs={};this.handlers={};this.children=[];this.classList={toggle(){}};this.clientWidth=100;this.clientHeight=400;}
 append(el){this.children.push(el);el.parentNode=this;}
 prepend(el){this.children.unshift(el);el.parentNode=this;}
 after(el){this.parentNode.append(el);}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 dispatch(k,v={}){let stopped=false;const e={type:k,pointerId:1,button:0,clientX:50,clientY:50,key:'',target:{tagName:'BUTTON'},preventDefault(){this.defaultPrevented=true;},stopImmediatePropagation(){stopped=true;},...v};for(const f of this.handlers[k]||[]){f(e);if(stopped)break;}return stopped;}
 setPointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
 querySelectorAll(q){if(q==='[data-pace]')return paces;if(q==='[data-sector]')return sectors;return [];}
}
const control=new El(),stick=new El(),status=new El(),stage=new El(),vignette=new El(),current=new El(),next=new El(),bg=new El(),window=new El();
control.dataset.defensePhase='idle';stage.append(vignette);stage.append(control);control.append(stick);control.append(status);
const paces=[1,2].map(pace=>Object.assign(new El(),{dataset:{pace:String(pace)}})),sectors=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]].map(([x,y])=>Object.assign(new El(),{dataset:{sector:x+','+y}}));
const map={'#stage':stage,'#evadeControl':control,'#evadeStick':stick,'#evadeStatus':status,'.vignette':vignette,'.arena-bg':bg,'#rangeCurrent':current,'#rangePreview':next};
const doc={createElement:()=>new El(),querySelector:s=>map[s]||null};
vm.runInNewContext(fs.readFileSync(path.join(root,'ranges.js'),'utf8'),{document:doc,window,TurnEngine:T,requestAnimationFrame:()=>1,Math,Number});
const fighter=id=>{const a=T.profileAthlete({...R.find(a=>a.id===id),rating:8,battleSize:1,battleRules:'rotation',depth:'mid'});return {athlete:a,hp:100,energy:6,momentum:T.startingMomentum(1),moves:T.buildMoves(a,M)};};
const a=fighter('men-basketball-stephen-curry'),b=fighter('men-basketball-shaquille-oneal');T.startMovement([a,b]);
const bar=control.children.find(e=>e.id==='rangeBar'),move=control.children.find(e=>e.id==='rangeMoveOnly');assert(bar&&move,'One shared joystick must own tactical controls');
let plan=null,pace=1,picks=0,commits=0;
const refresh=()=>window.JAYORanges.open({actor:a,target:b,plan,pace,pick(x,y){picks++;plan=T.moveCandidate(a,b,x,y,pace);refresh();},setPace(n){pace=n;plan=plan?T.moveCandidate(a,b,plan.dx,plan.dy,n):null;refresh();},commit(){commits++;T.commitMovement(a,b,plan);plan=null;refresh();}});
const changePace=n=>bar.dispatch('click',{target:{closest:()=>paces[n-1]}});
const touch=(x,y,kind='pointermove')=>stick.dispatch(kind,{clientX:50+x,clientY:50+y});
const gesture=(x,y,cancel=false)=>{assert(touch(0,0,'pointerdown'));touch(x,y);touch(x,y,cancel?'pointercancel':'pointerup');};
refresh();assert.equal(move.disabled,true);assert.equal(control.dataset.positioning,'true');
for(const [x,y] of [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]){gesture(x*34,y*34);assert.equal(plan.dx,x);assert.equal(plan.dy,y);}
// Direct tap on the compass rim also selects that direction.
touch(0,43,'pointerdown');touch(0,43,'pointerup');assert.equal(plan.dy,1);
changePace(2);gesture(0,34);assert(plan.gap>7.5);assert.equal(plan.cost,2);assert.equal(a.energy,6);assert.equal(T.previewMovement(a,plan).energy,4);
assert.match(next.textContent,/FAR/);assert(!move.disabled);
gesture(0,-33,true);assert.equal(plan.dy,1);
gesture(34,-34);assert.equal(plan.dx,1);assert.equal(plan.dy,-1);
gesture(0,0);assert.equal(plan,null);assert(move.disabled);
gesture(0,-34);assert(plan.gap<4);const saved=plan;
for(const phase of ['aim','return-aim','evade','counter']){
 control.dataset.defensePhase=phase;
 assert.equal(touch(0,0,'pointerdown'),false);window.dispatch('keydown',{key:'ArrowDown'});changePace(1);move.dispatch('click');assert.equal(plan,saved);assert.equal(pace,2);assert.equal(commits,0);
}
control.dataset.defensePhase='idle';window.dispatch('keydown',{key:'Escape',defaultPrevented:true});assert.equal(plan,saved);window.dispatch('keydown',{key:'Escape'});assert.equal(plan,null);
window.dispatch('keydown',{key:'ArrowDown'});assert.equal(plan.dy,1);changePace(1);assert.equal(plan.cost,1);
const prior=picks;touch(0,0,'pointerdown');touch(0,-35);touch(0,-36);assert.equal(picks,prior+1,'Repeated events in same sector should not rebuild attack UI');touch(0,-36,'pointerup');
window.dispatch('keydown',{key:'ArrowDown'});const dest=plan.pos;move.dispatch('click');assert.equal(commits,1);assert.equal(a.energy,5);assert.deepEqual(a.arenaPos,dest);assert.equal(move.disabled,true);
window.JAYORanges.open(null);assert.equal(control.dataset.positioning,'false');assert.equal(stick.attrs['aria-disabled'],'true');
console.log('Joystick: preview and pace, 8-way steering, center hold, cancellation, keyboard, no premature energy spend, commit and exclusive combat phase ownership passed.');
