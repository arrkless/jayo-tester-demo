'use strict';
window.JAYOMomentum=(()=>{
 const $=s=>document.querySelector(s),canvas=$('#momentumGraph'),ctx=canvas.getContext('2d');
 const P='#a8fa55',E='#ff6d65',M='#8896a5';let worker,points=[],decisions=[],id=0,mode=1,expanded=false,finished=false,reviewID=0,openingSnapshot=null,openingValue=null;
 const liveTrials=256,reviewTrials=256,openingSeed=20261224;
 const put=(node,text)=>node.textContent=text;
 function chart(){
  const rect=canvas.getBoundingClientRect(),w=Math.max(1,rect.width),h=Math.max(1,rect.height),d=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  // Collapsed view: a truthful proportional tug-of-war using the latest
  // reported estimate, not an additional probability calculation.
  if(!expanded){
   const latest=points.filter(p=>p.value!==null).at(-1),val=latest?Math.round(latest.value):null;
   const barH=Math.min(h,12),top=(h-barH)/2;
   ctx.fillStyle='#344252';ctx.fillRect(0,top,w,barH);
   if(val===null)return;
   const split=w*val/100;
   ctx.fillStyle=P;ctx.fillRect(0,top,split,barH);
   ctx.fillStyle=E;ctx.fillRect(split,top,w-split,barH);
   if(val>0&&val<100){ctx.fillStyle='#f4f7fa';ctx.fillRect(Math.max(0,split-1),top,2,barH);}
   return;
  }
  const compact=h<50,pad=7,top=compact?5:16,bottom=h-(compact?5:10),mid=(top+bottom)/2,y=v=>bottom-(bottom-top)*v/100;
  ctx.strokeStyle='#71808d88';ctx.setLineDash([6,5]);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(pad,mid);ctx.lineTo(w-pad,mid);ctx.stroke();ctx.setLineDash([]);
  const valid=points.filter(p=>p.value!==null);if(!valid.length)return;
  const range=Math.max(1,valid.length-1);const x=i=>pad+(w-2*pad)*i/range;
  function segment(x1,v1,x2,v2){
   const color=(v1+v2)/2>=50?P:E;let g=ctx.createLinearGradient(0,top,0,bottom);g.addColorStop(0,'#a8fa552c');g.addColorStop(.5,'#a8fa5500');g.addColorStop(1,'#ff6d652c');
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x1,mid);ctx.lineTo(x1,y(v1));ctx.lineTo(x2,y(v2));ctx.lineTo(x2,mid);ctx.closePath();ctx.fill();
   ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y(v1));ctx.lineTo(x2,y(v2));ctx.stroke();
  }
  for(let i=1;i<valid.length;i++){const a=valid[i-1],b=valid[i],xa=x(i-1),xb=x(i);if((a.value-50)*(b.value-50)<0){const z=xa+(xb-xa)*(50-a.value)/(b.value-a.value);segment(xa,a.value,z,50);segment(z,50,xb,b.value);}else segment(xa,a.value,xb,b.value);}
  const latest=valid.at(-1);ctx.fillStyle=latest.value>=50?P:E;ctx.beginPath();ctx.arc(x(valid.length-1),y(latest.value),4.2,0,Math.PI*2);ctx.fill();
  if(compact)return;
  let lastLabel=-100;const key=valid.map((p,i)=>({...p,i})).filter(p=>p.mark&&p.i!==0).slice(-3);for(const p of key){
   const xx=x(p.i),yy=y(p.value);if(xx-lastLabel<62)continue;lastLabel=xx;ctx.font='600 10px Inter,Arial,sans-serif';
   const text=p.mark,width=ctx.measureText(text).width,tx=Math.min(w-width-4,Math.max(4,xx-width/2)),ty=yy<mid?Math.max(10,yy-10):Math.min(h-2,yy+16);
   ctx.fillStyle='#eaf1f7';ctx.beginPath();ctx.arc(xx,yy,2.6,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#b3bbc6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(tx+width/2,ty+(yy<mid?2:-9));ctx.stroke();ctx.fillText(text,tx,ty);
  }
 }
 function render(){
  let latest=points.filter(p=>p.value!==null).at(-1),waiting=points.at(-1)?.value===null;
  const val=latest===undefined?null:Math.round(latest.value);
  put($('#probPlayer'),val===null?'—':val+'%');put($('#probOpponent'),val===null?'—':100-val+'%');
  put($('#probStatus'),finished?'FINAL RESULT':!worker?'ESTIMATE UNAVAILABLE':waiting?'CALCULATING…':latest?'SIMULATED ESTIMATE':'CALCULATING…');
  canvas.setAttribute('aria-label',val===null?'Win probability calculating':'Your estimated win probability '+val+' percent, opponent '+(100-val)+' percent; '+points.length+' battle snapshots');
  $('#momentumPanel').classList.toggle('expanded',expanded);$('#momentumPanel').classList.toggle('team-prob',mode===3);
  $('#probExpand').setAttribute('aria-expanded',String(expanded));put($('#probExpand'),expanded?'Collapse':'Expand');
  $('#probDetails').hidden=!expanded;
  const latestMark=points.filter(p=>p.mark&&p.mark!=='Start').at(-1);put($('#probEvent'),latestMark?'Latest turning point: '+latestMark.label:'Estimates use the battle rules and simulated strategies.');
  chart();
 }
 function initWorker(){try{worker=new Worker('momentum-worker.js?v=competitive-v9c-2');}catch(err){worker=null;return;}worker.onmessage=e=>{
  const q=e.data;if(q.type==='estimate'){const p=points.find(p=>p.id===q.id);if(!p)return;if(p.mark==='Start')openingValue=q.percent;p.value=Math.max(1,Math.min(99,q.percent));p.trials=q.trials;
   const prev=points.slice(0,points.indexOf(p)).filter(x=>x.value!==null).at(-1);if(!p.mark&&prev&&Math.abs(p.value-prev.value)>=15)p.mark='Swing';render();
  }else if(q.type==='review'&&q.id===reviewID){
   const chosen=decisions[Number($('#probDecision').value)];if(!chosen)return;
   try{renderReview(JAYOProbability.summarizeReview(q.rows,chosen.action),q.trials);}
   catch(err){clearReview();put($('#probReviewStatus'),'Comparison unavailable.');}
  }else if(q.type==='error'){const p=points.find(p=>p.id===q.id);if(p){p.failed=true;if(!finished)put($('#probStatus'),'ESTIMATE UNAVAILABLE');}if(q.id===reviewID){clearReview();put($('#probReviewStatus'),'Comparison unavailable.');}}
 };worker.onerror=()=>{if(finished){clearReview();put($('#probReviewStatus'),'Comparison unavailable.');}else put($('#probStatus'),'ESTIMATE UNAVAILABLE');};}
 function clearReview(){$('#probCompare').replaceChildren();$('#probReviewSummary').replaceChildren();$('#probReviewSummary').hidden=true;}
 function make(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
 function renderReview(review,trials){
  const {rows,played,best,gap,topCount}=review;
  clearReview();
  const summary=$('#probReviewSummary');
  const pair=make('div','prob-review-pair');
  function card(row,cls,label){
   const box=make('div','prob-review-card '+cls);
   box.append(make('span','prob-card-label',label),make('b','prob-card-name',row.action.name),make('strong','prob-card-percent',row.display+'%'));return box;
  }
  pair.append(card(played,'played','YOUR MOVE'),card(best,'best',topCount>1?'JOINT BEST':'BEST AVAILABLE'));
  const verdict=make('p','prob-review-verdict',gap>0?'+'+gap+' percentage point'+(gap===1?'':'s')+' with '+best.action.name+'.':topCount>1?'Your move tied for the highest estimate.':'You chose the highest-rated move.');
  summary.append(pair,verdict);summary.hidden=false;
  const table=$('#probCompare');
  const heading=make('div','prob-review-row prob-review-labels');heading.append(make('span','','Move'),make('span','','Win %'),make('span','','vs played'));table.append(heading);
  for(const row of rows){
   const line=make('div','prob-review-row'+(row.best?' is-best':'')+(row.played?' is-played':''));
   const name=make('div','prob-review-name',row.action.name);
   const tags=make('div','prob-review-tags');
   if(row.best)tags.append(make('span','prob-review-tag best',topCount>1?'JOINT BEST':'BEST'));
   if(row.played)tags.append(make('span','prob-review-tag played','PLAYED'));
   if(tags.childElementCount)name.append(tags);
   const percent=make('strong','',row.display+'%');
   const delta=make('span','prob-review-delta '+(row.delta>0?'positive':row.delta<0?'negative':'even'),(row.delta>0?'+':row.delta<0?'−':'')+Math.abs(row.delta)+' pts');
   line.append(name,percent,delta);table.append(line);
  }
  put($('#probReviewStatus'),trials+' rollouts per legal option · estimated win probability, not a guarantee. Differences use displayed whole percentages.');
 }
 function reset(m){worker?.terminate();openingSnapshot=null;openingValue=null;points=[];decisions=[];mode=m;expanded=false;finished=false;reviewID=0;$('#probReview').hidden=true;clearReview();put($('#probReviewStatus'),'Compare all legal choices from the same pre-move state.');initWorker();render();}
 function record(s,m,label='Start',mark='',after=null){if(finished)return;const entry={id:++id,value:null,label,mark},snap=JAYOProbability.snapshot(s,m);if(mark==='Start')openingSnapshot=snap;points.push(entry);worker?.postMessage({type:'estimate',id:entry.id,state:snap,after,trials:liveTrials,seed:mark==='Start'?openingSeed:12345+entry.id*7919});render();}
 function initial(s,m){if(!points.length)record(s,m,'Start','Start');}
 function remember(s,m,action){if(!finished)decisions.push({state:JAYOProbability.snapshot(s,m),action,round:s.round});}
 function end(s,title){if(finished)return;finished=true;const value=title==='VICTORY!'?100:title==='DEFEAT'?0:50;points.push({id:++id,value,label:title,mark:'Final'});render();if(decisions.length){$('#probReview').hidden=false;$('#probDecision').replaceChildren();decisions.forEach((d,i)=>{const o=document.createElement('option');o.value=i;o.textContent='Round '+d.round+' · '+d.action.name;$('#probDecision').append(o);});$('#probDecision').value=decisions.length-1;}}
 $('#probExpand').onclick=()=>{expanded=!expanded;render();};
 $('#probAnalyze').onclick=()=>{const d=decisions[Number($('#probDecision').value)];if(!d)return;reviewID=++id;clearReview();if(!worker){put($('#probReviewStatus'),'Comparison unavailable.');return;}put($('#probReviewStatus'),'Simulating every legal option…');worker.postMessage({type:'review',id:reviewID,state:d.state,trials:reviewTrials,seed:71237+d.round*7919});};
 $('#probDecision').onchange=()=>{reviewID=0;clearReview();put($('#probReviewStatus'),'Select Compare moves to analyze this turn.');};
 if(typeof ResizeObserver==='function')new ResizeObserver(chart).observe(canvas);window.addEventListener('resize',chart);
 function openingOdds(){if(openingValue!==null)return openingValue;if(!openingSnapshot)return null;try{return openingValue=JAYOProbability.estimate(openingSnapshot,liveTrials,openingSeed).percent;}catch{return null;}}
 return {reset,initial,record,remember,end,openingOdds};
})();


