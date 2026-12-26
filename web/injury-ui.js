'use strict';
// Animation mapping only. The same shared TurnEngine impact location is used
// by the browser, probability workers and balance simulations.
const JAYOInjury=(()=>{
 const clips={body:'Body_Recoil',arm:'Arm_Grab',head:'Head_Clutch',leg:'Limp'};
 function clipForRegion(region){return clips[region]||clips.body;}
 return {clipForRegion};
})();
if(typeof window!=='undefined')window.JAYOInjury=JAYOInjury;
if(typeof module!=='undefined')module.exports=JAYOInjury;
