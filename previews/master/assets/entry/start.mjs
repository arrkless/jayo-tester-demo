import {mountJayoBattleEntry} from './jayo-battle-entry.mjs?v=front-face-1';
const id='men-soccer-erling-haaland';
// Fetch the fighters shown first while the box is being opened, so they are ready in 3D on the next screen. The others come as you slide to them.
window.JAYORigs.preload([...window.JAYOSelect.first(),id]);
mountJayoBattleEntry({
  battleRoot:document.getElementById('battle-root'),
  onReveal:()=>{window.JAYOCollection.claim(id);window.JAYOSelect.ready();},
  startFight:()=>window.JAYOSelect.open(true).then(id=>window.startJayoFight(id))
});
