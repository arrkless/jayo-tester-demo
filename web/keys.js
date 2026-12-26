'use strict';
// Laptop controls. Arrows or WASD aim and dodge (evade.js), Space volleys (counter.js), 1-4 attack, 5 recovers.
// They feed the same input as the thumb stick, so the rules and odds are the same on both.
const JAYOKeys=(()=>{
 const on=matchMedia('(hover: hover) and (pointer: fine)').matches;
 document.documentElement.classList.toggle('has-keys',on);
 return {on,say:(touch,keys)=>on?keys:touch};
})();
window.JAYOKeys=JAYOKeys;
window.addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!/^[1-5]$/.test(e.key)||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(document.querySelector('dialog[open]')||document.getElementById('battle-root').inert||document.getElementById('battle-root').hidden)return;
 const move=document.querySelector('#moves [data-move="'+(e.key-1)+'"]');if(!move||move.disabled)return;
 e.preventDefault();move.click();
});
