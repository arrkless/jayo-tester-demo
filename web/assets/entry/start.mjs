import {mountJayoBattleEntry} from './jayo-battle-entry.mjs?v=front-face-1';
const id='men-soccer-erling-haaland';
// Fetch the opponents while the box is being opened, so they are ready in 3D on the next screen.
window.JAYORigs.preload(['men-cricket-virat-kohli','men-soccer-virgil-van-dijk','men-soccer-gianluigi-donnarumma','men-tennis-carlos-alcaraz','men-tennis-rafael-nadal','women-tennis-coco-gauff','men-gridiron-saquon-barkley','women-basketball-aja-wilson',id]);
mountJayoBattleEntry({
  battleRoot:document.getElementById('battle-root'),
  onReveal:()=>{window.JAYOCollection.claim(id);window.JAYOSelect.ready();},
  startFight:()=>window.JAYOSelect.open(true).then(id=>window.startJayoFight(id))
});
