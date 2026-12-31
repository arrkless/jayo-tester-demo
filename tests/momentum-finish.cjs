'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main'));
const nodes=new Map(),ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:20})},{get:(o,k)=>o[k]??(()=>{})});
const make=()=>{const classes=new Set(),attrs=new Map();return {textContent:'',hidden:false,value:'',children:[],classList:{toggle(k,on){if(on)classes.add(k);else classes.delete(k);},contains:k=>classes.has(k)},setAttribute(k,v){attrs.set(k,v);},getAttribute:k=>attrs.get(k),replaceChildren(){this.children=[];},append(...els){this.children.push(...els);},getBoundingClientRect:()=>({width:250,height:120}),getContext:()=>ctx};};
const get=s=>{if(!nodes.has(s))nodes.set(s,make());return nodes.get(s);};
let worker;
class Worker{constructor(){worker=this;}terminate(){}postMessage(m){this.last=m;}}
const context=vm.createContext({console,window:{devicePixelRatio:1,addEventListener(){}},document:{querySelector:get,createElement:make},Worker,TurnEngine:{remainingHP:()=>0}});
vm.runInContext(fs.readFileSync(path.join(root,'probability.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'momentum-ui.js'),'utf8'),context);
const M=context.window.JAYOMomentum,panel=get('#momentumPanel'),button=get('#probExpand'),shell=get('.arena-shell');
const state=round=>({round,p:[],e:[],order:['p','e'],lastSwitch:{}});
const action=(index,name)=>({kind:'move',index,name,plan:null});
const fixture=[{action:action(0,'Cover Drive'),percent:99.8},{action:action(1,'King’s Six'),percent:99.7},{action:action(2,'Power Shot'),percent:96},{action:action(3,'Recover'),percent:91},{action:action(4,'Move left'),percent:84}];
for(const mode of [1,3])for(const [title,p,e] of [['VICTORY!','100%','0%'],['DEFEAT','0%','100%'],['DRAW','50%','50%']]){
 M.reset(mode);assert(!shell.classList.contains('match-complete'));assert(!panel.classList.contains('expanded'));assert(get('#probDetails').hidden);
 M.initial(state(1),mode);const id=worker.last.id;worker.onmessage({data:{type:'estimate',id,percent:47,trials:256}});
 M.record(state(3),mode,'Rally','Rally');const lowId=worker.last.id;worker.onmessage({data:{type:'estimate',id:lowId,percent:38,trials:256}});
 M.record(state(8),mode);const lateId=worker.last.id;
 M.remember(state(10),mode,fixture[1].action);M.remember(state(19),mode,fixture[0].action);
 M.end(state(19),title);assert(shell.classList.contains('match-complete'));assert(panel.classList.contains('expanded'));
 assert.equal(button.textContent,'Collapse');assert.equal(button.getAttribute('aria-expanded'),'true');assert(!get('#probDetails').hidden);assert(!get('#probReview').hidden);
 assert.equal(get('#probPlayer').textContent,p);assert.equal(get('#probOpponent').textContent,e);assert.equal(get('#probFinal').textContent,p);assert.equal(get('#probLow').textContent,'38%');assert.equal(get('#probDecision').children[1].textContent,'Round 19 · Cover Drive');
 assert.equal(worker.last.type,'review');assert.equal(worker.last.state.round,19);assert(get('#probAnalyze').disabled);
 const rid=worker.last.id;worker.onmessage({data:{type:'review',id:rid,rows:fixture,trials:256}});
 assert(!get('#probReviewSummary').hidden);assert.equal(get('#probReviewSummary').children[1].textContent,'Your move tied for best.');assert.equal(get('#probCompare').children.length,4);assert.equal(get('#probCompare').children[0].children[0].textContent,'1');assert.equal(get('#probCompare').children[1].children[0].textContent,'1');assert.equal(get('#probCompare').children[2].children[0].textContent,'3');assert.equal(get('#probCompare').children[0].children[1].children[1].textContent,'YOUR MOVE · TIED BEST');
 get('#probMore').onclick();assert.equal(get('#probCompare').children.length,5);get('#probMore').onclick();assert.equal(get('#probCompare').children.length,4);
 worker.onmessage({data:{type:'estimate',id:lateId,percent:22,trials:256}});assert.equal(get('#probLow').textContent,'22%');assert.equal(get('#probPlayer').textContent,p);assert(panel.classList.contains('expanded'));
 button.onclick();assert(!panel.classList.contains('expanded'));M.end(state(19),title);assert(!panel.classList.contains('expanded'),'Duplicate final callback should not reopen a manually collapsed chart');button.onclick();
 get('#probDecision').value=0;get('#probDecision').onchange();assert(get('#probReviewSummary').hidden);get('#probAnalyze').onclick();assert.equal(worker.last.state.round,10);
 const next=worker.last.id;worker.onmessage({data:{type:'review',id:rid,rows:fixture,trials:256}});assert(get('#probReviewSummary').hidden,'Stale review ignored');
 worker.onmessage({data:{type:'review',id:next,rows:fixture,trials:256}});assert.equal(get('#probCompare').children[0].children[1].children[0].textContent,'King’s Six','Displayed rounded tie favors chosen move');
}
M.reset(1);assert(!shell.classList.contains('match-complete'));assert(!panel.classList.contains('expanded'));assert(get('#probReview').hidden);assert.equal(button.textContent,'Expand');
M.end(state(1),'DEFEAT');assert(get('#probReview').hidden);assert.equal(get('#probLow').textContent,'—','No fake historical estimate');assert.equal(get('#probFinal').textContent,'0%');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(html.indexOf('id="probReview"')<html.indexOf('id="momentumPanel"'));assert.match(html,/momentum-ui\.js\?v=post-match-review-2/);
assert.match(fs.readFileSync(path.join(root,'battle-hud.css'),'utf8'),/\.arena-shell\.match-complete #timingPanel,\.arena-shell\.match-complete \.battle-panel\{display:none!important\}/);
console.log('Post-match review: 1v1 and 3v3 victory, defeat, draw, actual rounded tie ranks, automatic review, late estimate, stale review, expand/collapse, show all, rematch reset passed.');
