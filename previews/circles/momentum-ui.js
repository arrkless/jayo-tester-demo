'use strict';
window.JAYOMomentum=(()=>{
 const $=s=>document.querySelector(s),canvas=$('#momentumGraph'),ctx=canvas.getContext('2d');
 const P='#a8fa55',E='#ff6d65',M='#8896a5';let worker,points=[],decisions=[],id=0,mode=1,expanded=false,finished=false,reviewID=0,openingSnapshot=null,openingValue=null,reviewRows=null,showAll=false,reviewPending=false;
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
  const valid=points.filter(p=>p.value!==null),tiny=h<70;
  if(!valid.length)return;
  const left=tiny?5:36,right=w-13,top=tiny?5:17,bottom=h-(tiny?5:22),mid=(top+bottom)/2;
  const y=v=>bottom-(bottom-top)*v/100;
  const lastRound=Math.max(1,...valid.map(p=>p.round));
  const x=(p,i)=>left+(right-left)*(lastRound===1?i/Math.max(1,valid.length-1):(p.round-1)/(lastRound-1));
  ctx.font='600 10px Inter,Arial,sans-serif';ctx.textBaseline='middle';
  ctx.strokeStyle='#8594a480';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left,bottom);ctx.lineTo(right,bottom);ctx.stroke();
  ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(left,mid);ctx.lineTo(right,mid);ctx.stroke();ctx.setLineDash([]);
  if(!tiny){
   ctx.textAlign='right';for(const [value,color] of [[100,P],[50,'#9eabb8'],[0,E]]){ctx.fillStyle=color;ctx.fillText(value+'%',left-5,y(value));}
   ctx.textAlign='center';ctx.fillStyle='#a6b2bf';const ticks=Math.min(5,lastRound);
   for(let i=0;i<ticks;i++){const r=ticks===1?1:Math.round(1+(lastRound-1)*i/(ticks-1));const xx=ticks===1?left:left+(right-left)*(r-1)/(lastRound-1);ctx.fillText('R'+r,xx,bottom+11);}
   ctx.textAlign='left';
  }
  function segment(x1,v1,x2,v2){
   const color=(v1+v2)/2>=50?P:E;
   const g=ctx.createLinearGradient(0,top,0,bottom);g.addColorStop(0,color+'44');g.addColorStop(1,color+'04');
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x1,bottom);ctx.lineTo(x1,y(v1));ctx.lineTo(x2,y(v2));ctx.lineTo(x2,bottom);ctx.closePath();ctx.fill();
   ctx.strokeStyle=color;ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y(v1));ctx.lineTo(x2,y(v2));ctx.stroke();
  }
  for(let i=1;i<valid.length;i++){const a=valid[i-1],b=valid[i],xa=x(a,i-1),xb=x(b,i);if((a.value-50)*(b.value-50)<0){const z=xa+(xb-xa)*(50-a.value)/(b.value-a.value);segment(xa,a.value,z,50);segment(z,50,xb,b.value);}else segment(xa,a.value,xb,b.value);}
  function marker(p,i,label,color,preferBelow=false){
   const xx=x(p,i),yy=y(p.value);ctx.fillStyle=color;ctx.beginPath();ctx.arc(xx,yy,4,0,Math.PI*2);ctx.fill();
   if(tiny||!label)return;
   ctx.font='700 10px Inter,Arial,sans-serif';
   const width=ctx.measureText(label).width+12,bh=18,tx=Math.max(left,Math.min(w-width-3,xx-width/2));
   let ty=preferBelow?yy+7:yy-bh-7;if(ty<1)ty=yy+7;if(ty+bh>bottom-1)ty=Math.max(1,yy-bh-7);
   ctx.fillStyle='#14202b';ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(tx,ty,width,bh,4);ctx.fill();ctx.stroke();
   ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(label,tx+width/2,ty+bh/2);ctx.textAlign='left';
  }
  if(finished){const low=lowest();if(low&&valid.indexOf(low)!==valid.length-1)marker(low,valid.indexOf(low),Math.round(low.value)+'% · R'+low.round,low.value<50?E:P,true);}
  const latest=valid.at(-1);marker(latest,valid.length-1,Math.round(latest.value)+'%',latest.value>=50?P:E);

 }
 function lowest(){return points.filter(p=>p.value!==null&&p.mark!=='Final').reduce((min,p)=>!min||p.value<min.value?p:min,null);}
 function roundOf(s){return Math.max(1,Math.floor(Number(s?.round)||points.at(-1)?.round||1));}
 function render(){
  let latest=points.filter(p=>p.value!==null).at(-1),waiting=points.at(-1)?.value===null;
  const val=latest===undefined?null:Math.round(latest.value);
  put($('#probPlayer'),val===null?'—':val+'%');put($('#probOpponent'),val===null?'—':100-val+'%');
  put($('#probStatus'),finished?'FINAL RESULT':!worker?'ESTIMATE UNAVAILABLE':waiting?'CALCULATING…':latest?'SIMULATED ESTIMATE':'CALCULATING…');
  canvas.setAttribute('aria-label',val===null?'Win probability calculating':'Your estimated win probability '+val+' percent, opponent '+(100-val)+' percent; '+points.length+' battle snapshots');
  $('.arena-shell').classList.toggle('match-complete',finished);$('#momentumPanel').classList.toggle('expanded',expanded);$('#momentumPanel').classList.toggle('match-complete',finished);$('#momentumPanel').classList.toggle('team-prob',mode===3);
  $('#probExpand').setAttribute('aria-expanded',String(expanded));put($('#probExpand'),expanded?'Collapse':'Expand');
  $('#probDetails').hidden=!expanded;$('#probFinishSummary').hidden=!finished;
  const low=lowest();put($('#probLow'),low?Math.round(low.value)+'%':'—');put($('#probFinal'),val===null?'—':val+'%');$('#probLow').classList.toggle('positive',!!low&&low.value>=50);$('#probFinal').classList.toggle('negative',val!==null&&val<50);
  const latestMark=points.filter(p=>p.mark&&p.mark!=='Start').at(-1);put($('#probEvent'),latestMark?'Latest turning point: '+latestMark.label:'Estimates use the battle rules and simulated strategies.');
  chart();
 }
 function initWorker(){try{worker=new Worker('momentum-worker.js?v=mobility-88-5-v1');}catch(err){worker=null;return;}worker.onmessage=e=>{
  const q=e.data;if(q.type==='estimate'){const p=points.find(p=>p.id===q.id);if(!p)return;if(p.mark==='Start')openingValue=q.percent;p.value=Math.max(1,Math.min(99,q.percent));p.trials=q.trials;
   const prev=points.slice(0,points.indexOf(p)).filter(x=>x.value!==null).at(-1);if(!p.mark&&prev&&Math.abs(p.value-prev.value)>=15)p.mark='Swing';render();
  }else if(q.type==='review'&&q.id===reviewID){
   const chosen=decisions[Number($('#probDecision').value)];if(!chosen)return;
   try{renderReview(JAYOProbability.summarizeReview(q.rows,chosen.action),q.trials);}
   catch(err){clearReview();stopReview();put($('#probReviewStatus'),'Comparison unavailable.');}
  }else if(q.type==='error'){const p=points.find(p=>p.id===q.id);if(p){p.failed=true;if(!finished)put($('#probStatus'),'ESTIMATE UNAVAILABLE');}if(q.id===reviewID){clearReview();stopReview();put($('#probReviewStatus'),'Comparison unavailable.');}}
 };worker.onerror=()=>{if(finished){clearReview();stopReview();put($('#probReviewStatus'),'Comparison unavailable.');}else put($('#probStatus'),'ESTIMATE UNAVAILABLE');};}
 function clearReview(){
  reviewRows=null;showAll=false;$('#probCompare').replaceChildren();$('#probReviewSummary').replaceChildren();$('#probReviewSummary').hidden=true;
  $('#probMore').hidden=true;$('#probMore').setAttribute('aria-expanded','false');
 }
 function stopReview(){reviewPending=false;$('#probAnalyze').disabled=false;}
 function make(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
 function drawRanked(){
  if(!reviewRows)return;const {rows,played,topCount}=reviewRows,table=$('#probCompare');table.replaceChildren();
  const ranked=rows.map((row,i)=>({row,rank:rows.findIndex(r=>r.display===row.display)+1,i}));
  let display=ranked;
  if(!showAll&&ranked.length>4){display=ranked.slice(0,4);const selected=ranked.find(r=>r.row.played);if(selected&&!display.includes(selected))display=[...ranked.slice(0,3),selected];}
  for(const {row,rank} of display){
   const line=make('div','prob-ranked-row'+(row.best?' is-best':'')+(row.played?' is-played':''));
   const rankEl=make('span','prob-ranked-rank',String(rank));
   const name=make('div','prob-ranked-name');name.append(make('b','',row.action.name));
   const labels=[];if(row.played)labels.push('YOUR MOVE');if(row.best)labels.push(topCount>1?'TIED BEST':'BEST');
   if(labels.length)name.append(make('span','prob-ranked-tags',labels.join(' · ')));
   const value=make('div','prob-ranked-value');value.append(make('strong','',row.display+'%'));
   if(row.delta!==0)value.append(make('span','prob-ranked-delta '+(row.delta>0?'positive':'negative'),(row.delta>0?'+':'−')+Math.abs(row.delta)+' pts'));
   line.append(rankEl,name,value);table.append(line);
  }
  const more=$('#probMore');more.hidden=ranked.length<=4;more.setAttribute('aria-expanded',String(showAll));put(more,showAll?'Show fewer moves':'Show all '+ranked.length+' moves');
 }
 function renderReview(review,trials){
  const {rows,played,best,gap,topCount}=review;
  clearReview();reviewRows={rows,played,topCount};stopReview();
  const summary=$('#probReviewSummary');
  summary.append(make('h4','prob-ranked-title','BEST MOVES'),make('p','prob-review-verdict',gap>0?best.action.name+' was '+gap+' pt'+(gap===1?'':'s')+' higher than your move.':topCount>1?'Your move tied for best.':'Your move was best.'));
  summary.hidden=false;drawRanked();put($('#probReviewStatus'),'');
 }
 function analyze(){
  const decision=decisions[Number($('#probDecision').value)];if(!decision||reviewPending)return;
  reviewID=++id;clearReview();if(!worker){put($('#probReviewStatus'),'Comparison unavailable.');return;}
  reviewPending=true;$('#probAnalyze').disabled=true;put($('#probReviewStatus'),'Analyzing legal moves…');
  worker.postMessage({type:'review',id:reviewID,state:decision.state,trials:reviewTrials,seed:71237+decision.round*7919});
 }
 function reset(m){worker?.terminate();openingSnapshot=null;openingValue=null;points=[];decisions=[];mode=m;expanded=false;finished=false;reviewID=0;$('#probReview').hidden=true;clearReview();stopReview();put($('#probReviewStatus'),'Compare all legal choices from the same pre-move state.');initWorker();render();}
 function record(s,m,label='Start',mark='',after=null){if(finished)return;const entry={id:++id,value:null,label,mark,round:roundOf(s)},snap=JAYOProbability.snapshot(s,m);if(mark==='Start')openingSnapshot=snap;points.push(entry);worker?.postMessage({type:'estimate',id:entry.id,state:snap,after,trials:liveTrials,seed:mark==='Start'?openingSeed:12345+entry.id*7919});render();}
 function initial(s,m){if(!points.length)record(s,m,'Start','Start');}
 function remember(s,m,action){if(!finished)decisions.push({state:JAYOProbability.snapshot(s,m),action,round:s.round});}
 function end(s,title){if(finished)return;finished=true;expanded=true;const value=title==='VICTORY!'?100:title==='DEFEAT'?0:50;points.push({id:++id,value,label:title,mark:'Final',round:roundOf(s)});render();if(decisions.length){$('#probReview').hidden=false;$('#probDecision').replaceChildren();decisions.forEach((d,i)=>{const o=document.createElement('option');o.value=i;o.textContent='Round '+d.round+' · '+d.action.name;$('#probDecision').append(o);});$('#probDecision').value=decisions.length-1;analyze();}}
 $('#probExpand').onclick=()=>{expanded=!expanded;render();};
 $('#probAnalyze').onclick=analyze;
 $('#probDecision').onchange=()=>{reviewID=0;clearReview();stopReview();put($('#probReviewStatus'),'Select Compare to analyze this turn.');};
 $('#probMore').onclick=()=>{showAll=!showAll;drawRanked();};
 if(typeof ResizeObserver==='function')new ResizeObserver(chart).observe(canvas);window.addEventListener('resize',chart);
 function openingOdds(){if(openingValue!==null)return openingValue;if(!openingSnapshot)return null;try{return openingValue=JAYOProbability.estimate(openingSnapshot,liveTrials,openingSeed).percent;}catch{return null;}}
 return {reset,initial,record,remember,end,openingOdds};
})();


