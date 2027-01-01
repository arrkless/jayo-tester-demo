'use strict';
// Demo XP is a post-match progression reward; it never alters battle energy or stats.
window.JAYORewards=(()=>{
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
 const pct=(team,available)=>100*(team.reduce((sum,f)=>sum+(available&&f.withdrawn?0:clamp(Number(f.hp)||0,0,100)),0)/Math.max(1,100*team.length));
 const tracker=()=>({maxDeficit:0,settled:false});
 function observe(t,s){
  if(!t||t.settled)return;
  // Damage-only deficit: deliberately withdrawing a healthy athlete cannot manufacture a comeback.
  t.maxDeficit=Math.max(t.maxDeficit,pct(s.e,false)-pct(s.p,false),0);
 }
 function calculate(s,t,title,openingOdds){
  const win=title==='VICTORY!';
  const margin=clamp(pct(s.p,true)-pct(s.e,true),0,100);
  const deficit=clamp(t?.maxDeficit||0,0,100);
  const odds=Number.isFinite(openingOdds)?clamp(openingOdds,0,100):null;
  const base=win?100:0;
  const marginXP=win?Math.round(.5*margin):0;
  const comebackXP=win&&deficit>=20?Math.round(10+40*clamp((deficit-20)/40,0,1)):0;
  const upsetXP=win&&odds!==null&&odds<=40?Math.round(15+60*clamp((40-odds)/30,0,1)):0;
  return {win,margin,deficit,odds,base,marginXP,comebackXP,upsetXP,total:base+marginXP+comebackXP+upsetXP};
 }
 const key='jayo.demo.xp.v1';let memory=0;
 function balance(){try{const n=Number(localStorage.getItem(key));if(Number.isFinite(n)&&n>=0)memory=Math.max(memory,Math.floor(n));}catch{}return memory;}
 function settle(s,t,title,odds){
  if(!t||t.settled)return t?.receipt||null;
  const r=calculate(s,t,title,odds);
  t.settled=true;memory=balance()+r.total;
  try{localStorage.setItem(key,String(memory));}catch{}
  t.receipt={...r,lifetime:memory};return t.receipt;
 }
 function html(r){
  if(!r||!r.win)return '';
  const fmt=n=>Math.round(n)+'%';
  const row=(label,detail,n)=>'<div class="xp-row'+(n?' earned':'')+'"><span>'+label+'<small>'+detail+'</small></span><b>+'+n+' XP</b></div>';
  return '<section class="victory-xp" aria-label="Victory XP breakdown"><div class="xp-total"><span>XP EARNED</span><strong>+'+r.total+' XP</strong></div>'+
   row('Victory','Base reward',r.base)+row('Win margin',fmt(r.margin)+' final HP advantage',r.marginXP)+row('Comeback victory',fmt(r.deficit)+' largest HP deficit',r.comebackXP)+row('Upset',r.odds===null?'Opening estimate unavailable':fmt(r.odds)+' opening win chance',r.upsetXP)+
   '<div class="xp-lifetime">Demo collection XP <b>'+r.lifetime+'</b></div></section>';
 }
 return {tracker,observe,calculate,settle,html};
})();
