'use strict';
/* JAYO Meshy 7.5-derived preview combat rigs: fitted shared skeleton and textured toy surfaces. */
let rigOverhead=0; // 0 normal camera, 1 looking down (overhead.js)
window.JAYORigs = (() => {
const manifest={
"women-tennis-serena-williams":"assets/rigs/Serena_Williams.glb.pack?v=jayo-meshy26-anatomy-v4",
"men-basketball-yao-ming":"assets/rigs/Yao_Ming.glb.pack?v=jayo-meshy26-anatomy-v2",
"men-cricket-jasprit-bumrah":"assets/rigs/Jasprit_Bumrah.glb.pack?v=three-v5-polish-1-celebration-6",
"men-baseball-aaron-judge":"assets/rigs/Aaron_Judge.glb.pack?v=three-v5-polish-1-celebration-6",
"men-baseball-mookie-betts":"assets/rigs/Mookie_Betts.glb.pack?v=three-v5-polish-1-celebration-6",
"men-gridiron-odell-beckham-jr":"assets/rigs/Odell_Beckham_Jr.glb.pack?v=four-release-1-celebration-6",
  "men-soccer-cristiano-ronaldo": "assets/rigs/Cristiano_Ronaldo.glb.pack?v=meshy75-jayo18-r1",
  "men-soccer-erling-haaland": "assets/rigs/Erling_Haaland.glb.pack?v=meshy75-jayo18-r2-ball-free",
  "men-soccer-gianluigi-donnarumma": "assets/rigs/Gianluigi_Donnarumma.glb.pack?v=meshy75-jayo18-r1",
  "men-soccer-lionel-messi": "assets/rigs/Lionel_Messi.glb.pack?v=meshy75-jayo18-r1",
  "men-soccer-virgil-van-dijk": "assets/rigs/Virgil_van_Dijk.glb.pack?v=meshy75-jayo18-r2-ball-free",
  "men-cricket-virat-kohli": "assets/rigs/Virat_Kohli.glb.pack?v=meshy75-jayo18-r1",
  "women-basketball-aja-wilson": "assets/rigs/Aja_Wilson.glb.pack?v=meshy75-jayo18-r1",
  "men-basketball-lebron-james": "assets/rigs/LeBron_James.glb.pack?v=meshy75-jayo18-r1",
  "men-basketball-shaquille-oneal": "assets/rigs/Shaquille_ONeal.glb.pack?v=meshy75-jayo18-r1",
  "men-basketball-stephen-curry": "assets/rigs/Stephen_Curry.glb.pack?v=meshy75-jayo18-r1",
  "men-tennis-carlos-alcaraz": "assets/rigs/Carlos_Alcaraz.glb.pack?v=meshy75-jayo18-r1",
  "women-tennis-coco-gauff": "assets/rigs/Coco_Gauff.glb.pack?v=meshy75-jayo18-r1",
  "men-tennis-rafael-nadal": "assets/rigs/Rafael_Nadal.glb.pack?v=meshy75-jayo18-r1",
  "men-gridiron-saquon-barkley": "assets/rigs/Saquon_Barkley.glb.pack?v=meshy75-jayo18-r1",
  "men-gridiron-tom-brady": "assets/rigs/Tom_Brady.glb.pack?v=meshy75-jayo18-r1",
  "men-baseball-shohei-ohtani": "assets/rigs/Shohei_Ohtani.glb.pack?v=meshy75-jayo18-r1",
  "women-track-shacarri-richardson": "assets/rigs/Shacarri_Richardson.glb.pack?v=meshy75-jayo18-r1",
  "men-track-usain-bolt": "assets/rigs/Usain_Bolt.glb.pack?v=meshy75-jayo18-r1",
  "men-gridiron-travis-kelce":"assets/rigs/Travis_Kelce.glb.pack?v=kelce-v2",
  "men-golf-tiger-woods":"assets/rigs/Tiger_Woods.glb.pack?v=meshy75-jayo18-golf-v3"
};
const HAALAND='men-soccer-erling-haaland',KEEPER='men-soccer-gianluigi-donnarumma',DEFENDER='men-soccer-virgil-van-dijk',RONALDO='men-soccer-cristiano-ronaldo',MESSI='men-soccer-lionel-messi';
// Fighters built on Haaland's skeleton that ship their own keyframed clips. Every tennis, basketball, baseball and American football player is one.
const four=id=>["men-cricket-jasprit-bumrah", "men-baseball-aaron-judge", "men-baseball-mookie-betts", "men-gridiron-odell-beckham-jr"].includes(id);
const custom=id=>four(id)||id===KEEPER||id===DEFENDER||id===RONALDO||id===MESSI||/-(tennis|basketball|baseball|gridiron|track|golf)-/.test(id);
const frontal=id=>id===HAALAND||custom(id)||manifest[id]?.includes('meshy75-jayo18');
const battleBase=(side,id)=>side==='p'?(frontal(id)?-.38:-2.31):.52;
// The neutral pose reads like a collectible photographed from slightly above:
// 60° front-three-quarter with an elevated view on both fighters.
const neutralAngle=side=>side==='p'?-1.04:1.04;
const neutralOffset=(side,id)=>frontal(id)?neutralAngle(side)-battleBase(side,id):(side==='p'?-.63:.58);
const neutralPitch=.36;
// Tips of what a fighter holds in the right hand, in the bind pose: Kohli's bat, and the racket every tennis player shares. A baseball bat is held the same way.
const BAT_TIP=[-.38159606,.19295758,.53507179],RACKET_TIP=[-.5607,1.3963,1.2513],RACKET_HEAD=[-.5753,1.4255,.9601];
// Rest-space contact points fitted from >85% hand-weighted mesh vertices.
// Bats/rackets use the center of the actual barrel/head cross-section, not
// shared coordinates; left-handed equipment anchors already name hand.L.
const MESH_CONTACT=Object.freeze({
 "men-baseball-shohei-ohtani": {
  "gloveL": [
   "hand.L",
   [
    0.5421,
    1.3696,
    0.0101
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5534,
    1.3593,
    0.0841
   ]
  ],
  "bat": [
   "hand.L",
   [
    0.4648,
    0.3968,
    -0.017
   ]
  ],
  "racket": [
   "hand.L",
   [
    0.4648,
    0.3968,
    -0.017
   ]
  ]
 },
 "men-basketball-lebron-james": {
  "gloveL": [
   "hand.L",
   [
    0.5631,
    1.4495,
    -0.0649
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5625,
    1.4512,
    0.1356
   ]
  ]
 },
 "men-basketball-shaquille-oneal": {
  "gloveL": [
   "hand.L",
   [
    0.6275,
    1.417,
    0.0628
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.6284,
    1.4248,
    0.1012
   ]
  ]
 },
 "men-basketball-stephen-curry": {
  "gloveL": [
   "hand.L",
   [
    0.5956,
    1.4879,
    0.0115
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5943,
    1.4874,
    0.0101
   ]
  ]
 },
 "men-cricket-virat-kohli": {
  "gloveL": [
   "hand.L",
   [
    0.6695,
    1.4322,
    0.2407
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5094,
    1.433,
    -0.3405
   ]
  ],
  "bat": [
   "hand.R",
   [
    -0.6789,
    0.4515,
    -0.222
   ]
  ],
  "racket": [
   "hand.R",
   [
    -0.6789,
    0.4515,
    -0.222
   ]
  ]
 },
 "men-gridiron-saquon-barkley": {
  "gloveL": [
   "hand.L",
   [
    0.602,
    1.4491,
    -0.0993
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5859,
    1.4373,
    0.2695
   ]
  ]
 },
 "men-gridiron-tom-brady": {
  "gloveL": [
   "hand.L",
   [
    0.6185,
    1.4119,
    0.0692
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.614,
    1.4115,
    0.0689
   ]
  ]
 },
 "men-soccer-cristiano-ronaldo": {
  "gloveL": [
   "hand.L",
   [
    0.5605,
    1.4707,
    -0.0105
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5473,
    1.4713,
    0.1588
   ]
  ]
 },
 "men-soccer-erling-haaland": {
  "gloveL": [
   "hand.L",
   [
    0.6055,
    1.4821,
    -0.0445
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5659,
    1.4792,
    0.249
   ]
  ]
 },
 "men-soccer-gianluigi-donnarumma": {
  "gloveL": [
   "hand.L",
   [
    0.5641,
    1.415,
    0.0169
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5546,
    1.4118,
    0.2443
   ]
  ]
 },
 "men-soccer-lionel-messi": {
  "gloveL": [
   "hand.L",
   [
    0.5822,
    1.4318,
    0.0109
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5771,
    1.4224,
    0.1555
   ]
  ]
 },
 "men-soccer-virgil-van-dijk": {
  "gloveL": [
   "hand.L",
   [
    0.5843,
    1.4286,
    -0.1557
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5542,
    1.4329,
    0.2014
   ]
  ]
 },
 "men-tennis-carlos-alcaraz": {
  "gloveL": [
   "hand.L",
   [
    0.798,
    1.3692,
    0.0289
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5585,
    1.3926,
    -0.1182
   ]
  ],
  "bat": [
   "hand.R",
   [
    -0.6465,
    0.725,
    0.0846
   ]
  ],
  "racket": [
   "hand.R",
   [
    -0.6465,
    0.725,
    0.0846
   ]
  ]
 },
 "men-tennis-rafael-nadal": {
  "gloveL": [
   "hand.L",
   [
    0.572,
    1.3905,
    0.0655
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.7221,
    1.3618,
    -0.1219
   ]
  ],
  "bat": [
   "hand.L",
   [
    0.6098,
    0.6744,
    0.1753
   ]
  ],
  "racket": [
   "hand.L",
   [
    0.6098,
    0.6744,
    0.1753
   ]
  ]
 },
 "men-track-usain-bolt": {
  "gloveL": [
   "hand.L",
   [
    0.6178,
    1.3788,
    -0.0633
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.6065,
    1.3783,
    0.1577
   ]
  ]
 },
 "women-basketball-aja-wilson": {
  "gloveL": [
   "hand.L",
   [
    0.619,
    1.4456,
    0.0644
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.6178,
    1.4506,
    0.0649
   ]
  ]
 },
 "women-tennis-coco-gauff": {
  "gloveL": [
   "hand.L",
   [
    0.6931,
    1.3977,
    0.1011
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.4739,
    1.4176,
    0.1136
   ]
  ],
  "bat": [
   "hand.R",
   [
    -0.5772,
    0.7248,
    0.227
   ]
  ],
  "racket": [
   "hand.R",
   [
    -0.5772,
    0.7248,
    0.227
   ]
  ]
 },
 "women-track-shacarri-richardson": {
  "gloveL": [
   "hand.L",
   [
    0.5905,
    1.3938,
    0.1179
   ]
  ],
  "glove": [
   "hand.R",
   [
    -0.5911,
    1.3933,
    0.1052
   ]
  ]
 }
});
function meshContact(model,key){return model.j.extras?.jayoAnchors?.[key]||MESH_CONTACT[model.athlete?.id]?.[key]||null;}
// One download per file, shared by the opponent screen and the battle. A dropped connection is tried again.
const repairDownloads=new Map();
const repairV4=new Set(['Gianluigi_Donnarumma','Lionel_Messi','Rafael_Nadal','Shaquille_ONeal','Shohei_Ohtani','Virgil_van_Dijk']);
const repairV5=new Set(["Carlos_Alcaraz","Cristiano_Ronaldo","Erling_Haaland","Gianluigi_Donnarumma","LeBron_James","Lionel_Messi","Rafael_Nadal","Shaquille_ONeal","Shohei_Ohtani","Stephen_Curry","Tiger_Woods","Tom_Brady","Virgil_van_Dijk"]);
const repairURL=url=>{const clean=url.split("?")[0],name=clean.split("/").pop().replace(".glb.pack","");return clean.replace(".glb.pack",repairV5.has(name)?".repair-v5.pack?v=5":repairV4.has(name)?".repair-v4.pack?v=4":".repair-v3.pack?v=3");};
const downloads=new Map(),packed=new Map(),pinned=new Set(),queue=[];
const filesOf=url=>!url?[]:url.includes("jayo-meshy26")?[url]:url.includes('/Travis_Kelce.glb.pack')?[url]:url.includes('meshy75-jayo18')?[url,repairURL(url)]:[url,url.replace('.glb.','.jcm.')];
const mobile=typeof navigator!=='undefined'&&navigator.deviceMemory&&navigator.deviceMemory<=2;
const PACK_LIMIT=(mobile?16:24)*1024*1024,DECODE_LIMIT=(mobile?24:40)*1024*1024;
const touch=(map,key,rec)=>{map.delete(key);map.set(key,rec);return rec;};
function trim(map,limit,max){let bytes=0;for(const r of map.values())bytes+=r.bytes||0;
 for(const [key,r] of map){if(bytes<=limit&&map.size<=max)break;if(!r.done||pinned.has(key))continue;bytes-=r.bytes||0;map.delete(key);}}
const trimCaches=()=>{trim(packed,PACK_LIMIT,24);trim(downloads,DECODE_LIMIT,4);trim(repairDownloads,8*1024*1024,8);};
let active=0,lowActive=0;
function pump(){while(active<3){let i=queue.findIndex(r=>r.priority==='high');if(i<0){if(lowActive>=1)return;i=0;}if(!queue.length)return;
 const r=queue.splice(i,1)[0],low=r.priority==='low';active++;if(low)lowActive++;
 (async()=>{for(let n=0;;n++)try{const res=await fetch(r.url,{priority:r.priority==='high'?'high':'low'});if(!res.ok)throw Error('Download failed: '+res.status);return await res.arrayBuffer();}
 catch(e){if(n>=(r.priority==='high'?3:1))throw e;await new Promise(ok=>setTimeout(ok,500*2**n));}})()
 .then(b=>{r.bytes=b.byteLength;r.done=true;r.resolve(b);trimCaches();},e=>{if(packed.get(r.url)===r)packed.delete(r.url);r.reject(e);})
 .finally(()=>{active--;if(low)lowActive--;pump();});}}
function getPacked(url,priority='high'){let r=packed.get(url);if(r){touch(packed,url,r);if(priority==='high')r.priority='high';pump();return r.promise;}
 r={url,priority,bytes:0,done:false};r.promise=new Promise((resolve,reject)=>Object.assign(r,{resolve,reject}));packed.set(url,r);queue.push(r);pump();return r.promise;}
function cachedDecode(map,url,decode){let r=map.get(url);if(r){touch(map,url,r);return r.promise;}
 r={done:false,bytes:0};map.set(url,r);r.promise=getPacked(url,'high').then(decode).then(b=>{r.done=true;r.bytes=b.byteLength;trimCaches();return b;},e=>{if(map.get(url)===r)map.delete(url);throw e;});return r.promise;}

// Undo source/pack-rig.py: gunzip, put like bytes back together, and turn steps back into vertex numbers.
function join(bytes,n){const count=bytes.length/n,out=new Uint8Array(bytes.length);for(let k=0;k<n;k++)for(let i=0,o=k,q=k*count;i<count;i++,o+=n,q++)out[o]=bytes[q];bytes.set(out);}
function sum(u32){for(let i=1;i<u32.length;i++)u32[i]+=u32[i-1];}
async function unpack(r){
 const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),dv=new DataView(b),text=(o,l)=>JSON.parse(new TextDecoder().decode(new Uint8Array(b,o,l)));
 if(dv.getUint32(0,false)===0x4a434d31){
  const l=dv.getUint32(4,true),seen=new Set();
  for(const c of Object.values(text(8,l).clips))for(const f of c.frames){if(!f.count||seen.has(f.offset))continue;seen.add(f.offset);const o=8+l+f.offset,n=f.count;join(new Uint8Array(b,o,4*n),4);sum(new Uint32Array(b,o,n));join(new Uint8Array(b,o+4*n,6*n),6);}
 }else{const l=dv.getUint32(12,true);for(const v of text(20,l).bufferViews){const o=28+l+v.byteOffset;if(v.planes)join(new Uint8Array(b,o,v.byteLength),v.planes);if(v.delta)sum(new Uint32Array(b,o,v.byteLength/4));}}
 return b;
}
function download(url){return cachedDecode(downloads,url,b=>unpack(new Response(b)));}
// Owner-approved motion overlays are independent of mesh/skin/repair packs.
 // The source poses have been sampled on the matching bind skeleton. Keep the
 // live model, physics, ball ownership, and attack contact clock authoritative.
const APPROVED_MOTION_IDS=new Set(["men-baseball-aaron-judge","men-baseball-mookie-betts","men-baseball-shohei-ohtani","men-basketball-lebron-james","men-basketball-shaquille-oneal","men-basketball-stephen-curry","men-cricket-jasprit-bumrah","men-cricket-virat-kohli","men-golf-tiger-woods","men-gridiron-odell-beckham-jr","men-gridiron-saquon-barkley","men-gridiron-tom-brady","men-gridiron-travis-kelce","men-soccer-cristiano-ronaldo","men-soccer-erling-haaland","men-soccer-gianluigi-donnarumma","men-soccer-lionel-messi","men-soccer-virgil-van-dijk","men-tennis-carlos-alcaraz","men-tennis-rafael-nadal","men-track-usain-bolt","women-tennis-coco-gauff","women-track-shacarri-richardson"]);
const approvedMotionURL=id=>APPROVED_MOTION_IDS.has(id)?'assets/motions/'+id+'.motion-v1.pack?v=4':null;
const motionFiles=id=>[...filesOf(manifest[id]),...(approvedMotionURL(id)?[approvedMotionURL(id)]:[])];
async function loadApprovedMotion(id){
 const url=approvedMotionURL(id);if(!url)return null;
 try{const bytes=await getPacked(url);return JSON.parse(await new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))).text());}
 catch(e){console.warn('Approved motion unavailable',id,e);return null;}
}
function installMotionFallbacks(clips,a){
 // A failed overlay request must never leave a gameplay action without a
 // usable visual. Fallbacks stay visibly unapproved in the browser QA probe.
 const table=a?.sport==='golf'?{Golf_Chip_Shot:'Golf_Drive',Golf_Iron_Strike:'Golf_Drive',Golf_Power_Drive:'Golf_Drive',Golf_Capture_Ready:'Capture_Ready',Golf_Capture_Control:'Capture_Control',Golf_Rally_Return:'Golf_Drive'}:a?.sport==='track'?{Track_Match_Start:'Arena_Entrance'}:a?.sport==='cricket'&&a.role==='Batter'?{Batter_Ready:'Capture_Ready',Batter_Control:'Capture_Control',Batter_Return:'Rally_Return'}:a?.id==='men-gridiron-tom-brady'?{QB_Deep_Bomb_V5:'Deep_Bomb',QB_Precision_Pass_V5:'Precision_Pass'}:a?.id==='men-gridiron-saquon-barkley'?{Breakout_Run:'Halfback_Pass',Catch_And_Dash:'Goal_Line_Smash'}:a?.id==='men-basketball-stephen-curry'?{Insane_Handles:'Quick_Release'}:a?.id==='men-basketball-shaquille-oneal'?{Shaq_Pass:'Turnaround_Jumper'}:{};
 for(const [name,base] of Object.entries(table))if(!clips[name]&&clips[base])clips[name]=clips[base];
}
function installApprovedMotion(j,clips,pack,athlete,originalBind=j.nodes){
 if(!pack||pack.version!==1||pack.id!==athlete?.id||!Array.isArray(pack.nodes)||!Array.isArray(pack.bind)||pack.nodes.length!==j.nodes.length||pack.bind.length!==j.nodes.length||pack.nodes.some((n,i)=>n!==j.nodes[i].name))return;
 if(pack.bind.some((b,i)=>['translation','rotation','scale','children'].some(k=>{const v=originalBind[i][k]||(k==='translation'?[0,0,0]:k==='rotation'?[0,0,0,1]:k==='scale'?[1,1,1]:[]);return v.length!==b[k].length||v.some((x,j)=>Math.abs(x-b[k][j])>1e-6); })))return;
 const aliases={QB_Deep_Bomb_V5:['Deep_Bomb'],QB_Precision_Pass_V5:['Precision_Pass'],Insane_Handles:['Quick_Release'],Shaq_Pass:['Turnaround_Jumper'],Breakout_Run:['Halfback_Pass']};
 for(const [name,data] of Object.entries(pack.clips)){
  if(!(data.duration>0)||data.frames.length<2||data.frames.some(f=>f.length!==j.nodes.length*10||f.some(x=>!Number.isFinite(x))))continue;
  const keys=[name,...(aliases[name]||[])];
  // Preserve the existing, audited Ronaldo shoulder anchor repair in baked motion too.
  if(originalBind!==j.nodes){for(let i=0;i<j.nodes.length;i++){const from=originalBind[i].translation||[0,0,0],to=j.nodes[i].translation||[0,0,0];for(let k=0;k<3;k++){const d=to[k]-from[k];if(d)for(const f of data.frames)f[i*10+k]+=d;}}}
  if(athlete.sport==='track'&&!name.startsWith('Track_'))keys.push('JAYO_'+name);
  if(athlete.sport==='golf'){const a={Golf_Capture_Ready:'Capture_Ready',Golf_Capture_Control:'Capture_Control',Golf_Rally_Return:'Rally_Return',Golf_Club_Guard:'Body_Shield',Golf_Glancing_Deflect:'Glancing_Deflect',Golf_Swing_Miss:'Failed_Rally'}[name];if(a)keys.push(a);}
  if(athlete.sport==='cricket'&&athlete.role==='Batter'){const a={Batter_Ready:'Capture_Ready',Batter_Control:'Capture_Control',Batter_Return:'Rally_Return',Batter_Miss:'Failed_Rally',Bat_Deflection:'Glancing_Deflect'}[name];if(a)keys.push(a);}
  if(athlete.sport==='baseball'){const a={Capture_Ready:'Baseball_Rally_Ready',Capture_Control:'Baseball_Rally_Control',Rally_Return:'Baseball_Rally_Return',Swing_Miss:'Failed_Rally'}[name];if(a)keys.push(a);}
  if(name==='TE_Ready')keys.push('Capture_Ready');
  if(athlete.sport==='tennis'&&name==='Defensive_Slice')keys.push('Glancing_Deflect');
  const receiverAlias={Receiver_Ready:'Capture_Ready',Receiver_Control:'Capture_Control',Receiver_Return:'Rally_Return',Hand_Block:'Glancing_Deflect'}[name];if(athlete.id==='men-gridiron-odell-beckham-jr'&&receiverAlias)keys.push(receiverAlias);
  if(athlete.sport==='soccer'&&data.retarget&&['Cannon_Shot','Curve_Shot','Rocket_Header'].includes(name)&&clips[name])for(const [alias,clip] of Object.entries(clips))if(clip===clips[name]&&!pack.clips[alias]&&!keys.includes(alias))keys.push(alias);
  for(const key of keys){
   const original=clips[key]||clips[name],legacyDuration=original?.duration;
   const d=data.contact?Math.max(.9,legacyDuration||35/24):data.duration;
   clips[key]={...original,channels:[],duration:d,approvedMotion:data,approvedName:name,approvedNodes:pack.nodes,legacy:undefined,retargetRevision:undefined,part:undefined};
   if(key==='Glancing_Deflect'&&athlete.sport==='tennis'&&name==='Defensive_Slice')clips[key]=clips[name];
  }
 }
}
function approvedMotionTime(c,t){
 const d=c.approvedMotion, u=Math.max(0,Math.min(c.duration,t)), hit=d.contact;
 if(hit&&c.duration>15/24)return u<=15/24?u*hit/(15/24):hit+(u-15/24)*(d.duration-hit)/(c.duration-15/24);
 return u*d.duration/c.duration;
}
function approvedMotionPose(c,t){
 const d=c.approvedMotion,f=approvedMotionTime(c,t)/d.duration*(d.frames.length-1),i=Math.min(d.frames.length-1,Math.floor(f)),a=d.frames[i],b=d.frames[Math.min(i+1,d.frames.length-1)],w=f-i;
 const v=[];for(let k=0;k<a.length;k+=10){const lerp=(x,y)=>x+(y-x)*w,translation=a.slice(k,k+3).map((x,j)=>lerp(x,b[k+j])),q=a.slice(k+3,k+7),r=b.slice(k+3,k+7),sign=q.reduce((sum,x,j)=>sum+x*r[j],0)<0?-1:1,rr=q.map((x,j)=>lerp(x,r[j]*sign)),len=Math.hypot(...rr)||1,rotation=rr.map(x=>x/len),scale=a.slice(k+7,k+10).map((x,j)=>lerp(x,b[k+7+j]));v.push({translation,rotation,scale});}
 // Approved V16 glove envelope; isolated to the contact hand, never arm length.
 const catchSpec={Receiver_Control:[.5,['hand.L','hand.R']],One_Hand_Catch:[.98,['hand.R'],true],High_Catch:[.5,['hand.R']],TE_Perfect_Catch:[.5,['hand.L','hand.R']],TE_High_Catch:[.5,['hand.R']],Betts_High_Catch:[.8,['hand.L']]}[c.approvedName];
 if(catchSpec&&c.approvedNodes){const [hit,hands,slow]=catchSpec,rise=slow?.36:.19,tail=slow?.64:.31,fall=slow?.46:.23,at=approvedMotionTime(c,t),ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},factor=1+.6*ease((at-hit+rise)/rise)*ease((hit+tail-at)/fall);for(const hand of hands){const i=c.approvedNodes.indexOf(hand);if(i>=0)v[i].scale=v[i].scale.map(x=>x*factor);}}
 const grip=(d.grip[i]||0)*(1-w)+(d.grip[Math.min(i+1,d.grip.length-1)]||0)*w;if(grip)v.jayoDualGrip=grip;
 return v;
}
const constrained=()=>typeof navigator!=='undefined'&&(navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType||''));
function preload(ids,{priority='low'}={}){if(priority==='low'&&constrained())return Promise.resolve([]);return Promise.allSettled([...new Set(ids.flatMap(motionFiles))].map(u=>getPacked(u,priority)));}
const keepOnly=ids=>{pinned.clear();ids.flatMap(motionFiles).forEach(u=>pinned.add(u));trimCaches();};
const cacheStats=()=>({packed:packed.size,decoded:downloads.size,repairs:repairDownloads.size,packedBytes:[...packed.values()].reduce((n,r)=>n+r.bytes,0),decodedBytes:[...downloads.values()].reduce((n,r)=>n+r.bytes,0),active,queued:queue.length});
function makeRenderer(host,side) {
 const canvas=document.createElement('canvas'); canvas.className='rig-canvas'; canvas.setAttribute('aria-hidden','true'); host.append(canvas);
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)return {set:()=>{},play:()=>{},reset:()=>{},camera:()=>{}};
 const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c;}
function trs(t,q,s){let [x,y,z,w]=q,[a,b,c]=s;return new Float32Array([(1-2*y*y-2*z*z)*a,(2*x*y+2*w*z)*a,(2*x*z-2*w*y)*a,0,(2*x*y-2*w*z)*b,(1-2*x*x-2*z*z)*b,(2*y*z+2*w*x)*b,0,(2*x*z+2*w*y)*c,(2*y*z-2*w*x)*c,(1-2*x*x-2*y*y)*c,0,...t,1]);}
const sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((x,v,i)=>x+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(x=>x/l)};
function view(e,t){let z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
function persp(f,a,n,far){let t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]);}
function compile(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
// What the vertex shader needs to bend each arm: elbow and wrist, at rest and now, how the upper arm, forearm and hand are turned, and how far
// the forearm is rolled against the upper arm, the hand against the forearm, and the upper arm has to roll to face the bend.
function armBend(model,bones){
 const rest=model.armRest??=[7,8,11,12,6,10].map(k=>{const b=model.ibm.slice(k*16,k*16+16);return [0,1,2].map(i=>-(b[i*4]*b[12]+b[i*4+1]*b[13]+b[i*4+2]*b[14]));});
 const quat=k=>{const b=bones.subarray(k*16,k*16+16),t=[b[0]-b[5]-b[10],b[5]-b[0]-b[10],b[10]-b[0]-b[5],b[0]+b[5]+b[10]],i=t.indexOf(Math.max(...t)),r=[b[6]-b[9],b[8]-b[2],b[1]-b[4]],m=[[0,b[1]+b[4],b[8]+b[2]],[b[1]+b[4],0,b[6]+b[9]],[b[8]+b[2],b[6]+b[9],0]],q=i===3?[...r,1+t[3]]:[0,1,2].map(n=>n===i?1+t[i]:m[i][n]).concat(r[i]),l=Math.hypot(...q);return q.map(x=>x/l);};
 const roll=(a,b,axis)=>{const v=cross(a,b).map((x,i)=>a[3]*b[i]-b[3]*a[i]-x),w=a[3]*b[3]+a[0]*b[0]+a[1]*b[1]+a[2]*b[2],r=2*Math.atan2(dot(v,axis),w);return r>Math.PI?r-2*Math.PI:r<-Math.PI?r+2*Math.PI:r;};
 const at=rest.slice(0,4).map((v,n)=>{const k=[7,8,11,12][n]*16;return [0,1,2].map(i=>bones[k+i]*v[0]+bones[k+4+i]*v[1]+bones[k+8+i]*v[2]+bones[k+12+i]);}),turns=[6,7,8,10,11,12].map(quat);
 const rolls=[0,1].map(k=>{const axis=norm(sub(rest[k*2+1],rest[k*2]));
  // Which way the forearm leaves the upper arm: 0 is straight ahead, the way an elbow folds. Past a right angle to that, ease off again.
  const spin=(q,v,s=1)=>{const u=q.slice(0,3).map(x=>x*s),t=cross(u,v).map((x,i)=>x+q[3]*v[i]),c=cross(u,t);return v.map((x,i)=>x+2*c[i]);};
  const above=norm(sub(rest[k*2],rest[4+k])),ahead=norm([0,0,1].map((x,i)=>x-above[2]*above[i])),to=spin(turns[k*3],spin(turns[k*3+1],axis),-1),bend=Math.acos(Math.max(-1,Math.min(1,dot(to,above)))),way=Math.atan2(dot(to,cross(above,ahead)),dot(to,ahead)),x=Math.max(0,Math.min(1,(bend-.25)/.8));
  const fold=(Math.abs(way)>Math.PI/2?Math.sign(way)*Math.PI-way:way)*x*x*(3-2*x);
  return [roll(turns[k*3],turns[k*3+1],axis),roll(turns[k*3+1],turns[k*3+2],axis),fold];});
 return {rest:rest.flat(),at:at.flat(),turns:turns.flat(),rolls:rolls.flat()};
}
// Calibrated body-only weight feathering for older rigs. Hand/prop weights
// and V5 corrective-mapped figures remain unchanged.
const POLISHED_SKIN=new Set(["men-basketball-lebron-james", "men-basketball-shaquille-oneal", "men-basketball-stephen-curry", "men-gridiron-saquon-barkley", "men-gridiron-tom-brady", "men-soccer-cristiano-ronaldo", "men-soccer-erling-haaland", "men-soccer-gianluigi-donnarumma", "men-soccer-lionel-messi", "men-soccer-virgil-van-dijk", "men-tennis-carlos-alcaraz", "men-tennis-rafael-nadal", "men-track-usain-bolt", "women-basketball-aja-wilson", "women-tennis-coco-gauff", "women-track-shacarri-richardson"]);
function setBones(model,bones){
 gl.uniformMatrix4fv(locBone,false,bones);gl.uniform1i(locPolishSkin,POLISHED_SKIN.has(model.athlete?.id)?1:0);const legacy=!model.j.extras?.jayoRetarget&&!model.j.extras?.jayoFourRelease;gl.uniform1i(locLegacyArm,legacy?1:0);if(!legacy)return;const a=armBend(model,bones);
 gl.uniform3fv(locArms[0],a.rest);gl.uniform3fv(locArms[1],a.at);gl.uniform4fv(locArms[2],a.turns);gl.uniform3fv(locArms[3],a.rolls);
}
let pg,loc,locVP,locBone,locColor,locBase,locRough,locHasBase,locHasRough,locEye,locRoughness,locHaalandFace,locMasterKind,locCharacterStyle,locArms,locLegacyArm,locPolishSkin;
function setup(){let v=compile(gl.VERTEX_SHADER,`#version 300 es
precision highp float;
layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec4 joint;layout(location=3)in vec4 weight;layout(location=4)in vec4 pigment;layout(location=5)in vec2 uv;layout(location=6)in vec3 correction;
uniform mat4 vp;uniform mat4 bones[24];uniform highp int characterStyle;
uniform bool polishSkin;uniform bool legacyArm;uniform vec3 armRest[6];uniform vec3 armAt[4];uniform vec4 armTurn[6];uniform vec3 armRoll[2];
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 both(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
vec4 between(vec4 a,vec4 b,float t){return normalize(mix(a,dot(a,b)<0.?-b:b,t));}
out vec3 n;out vec3 p;out vec4 vColor;out vec2 vUV;out vec3 vRest;out float vUpperArm;out float vArm;
void main(){vec4 skinWeights=weight;
 if(polishSkin){float held=0.;for(int i=0;i<4;i++){int j=int(joint[i]);if(j==8||j==9||j==12||j==13||j>=20)held+=weight[i];}
  // Gradually soften only multi-joint body influences, keeping the molded
  // palm and rigid shaft stable. Original vertex positions/UVs stay intact.
  if(held<.7){vec4 expanded=sqrt(max(weight,vec4(0.)));float total=dot(expanded,vec4(1.));if(total>0.)skinWeights=mix(weight,expanded/total,.65*(1.-smoothstep(.15,.7,held)));}
 }
 mat4 sk=skinWeights.x*bones[int(joint.x)]+skinWeights.y*bones[int(joint.y)]+skinWeights.z*bones[int(joint.z)]+skinWeights.w*bones[int(joint.w)];vec3 shaped=pos;
 // Derive material-region weights from the actual retained skeleton, not the screen.
 vUpperArm=0.;vArm=0.;
 for(int k=0;k<4;k++){
  int j=int(joint[k]);
  if(j==6||j==10){vUpperArm+=weight[k];vArm+=weight[k];}
  else if(j==7||j==11)vArm+=weight[k];
 }
 // Local calf silhouette: broaden the molded sock only, not the knee or shoe.
 if(characterStyle==1){
  float calf=smoothstep(.30,.48,pos.y)*(1.-smoothstep(.73,.94,pos.y));
  float axis=.46-.15*clamp((pos.y-.34)/.64,0.,1.);
  shaped.x+=(pos.x-sign(pos.x)*axis)*.20*calf;
  shaped.z+=(pos.z+.045)*.14*calf;
 }
 vec3 q=shaped+correction,at=(sk*vec4(q,1.)).xyz,face=mat3(sk)*normal;
 // Elbows and wrists. Averaging bone matrices, as everywhere else, squeezes a joint that turns far. Here the surface goes round the joint
 // instead, and the roll of the hand is spread along the forearm, as in a real arm, not wrung at one end.
 // The upper arm rolls too, so that the inside of the elbow is on the side it bends to.
 if(legacyArm)for(int k=0;k<2;k++){
  float up=0.,fore=0.,hand=0.;
  for(int i=0;i<4;i++){int j=int(joint[i])-(k==0?6:10);if(j==0)up+=weight[i];else if(j==1)fore+=weight[i];else if(j==2)hand+=weight[i];}
  if(up+fore+hand<=0.)continue;
  vec3 elbow=armRest[k*2],wrist=armRest[k*2+1],axis=wrist-elbow,above=elbow-armRest[4+k];float along=clamp(dot(pos-elbow,axis)/dot(axis,axis),0.,1.),roll=.5*mix(armRoll[k].z-armRoll[k].x,armRoll[k].y,along),lift=.5*armRoll[k].z*smoothstep(.15,.85,1.+dot(pos-elbow,above)/dot(above,above));
  vec4 f=both(armTurn[k*3+1],vec4(normalize(axis)*sin(roll),cos(roll))),e=between(both(armTurn[k*3],vec4(normalize(above)*sin(lift),cos(lift))),f,(fore+hand)/(up+fore+hand)),h=between(f,armTurn[k*3+2],hand/(up+fore+hand));
  float near=smoothstep(.35,.65,along),all=up+fore+hand;
  vec3 bent=mix(armAt[k*2]+turn(e,q-elbow),armAt[k*2+1]+turn(h,q-wrist),near),facing=mix(turn(e,normal),turn(h,normal),near);
  at+=bent*all;face+=facing*all;
  for(int i=0;i<4;i++){int j=int(joint[i])-(k==0?6:10);if(j>=0&&j<=2){at-=weight[i]*(bones[int(joint[i])]*vec4(q,1.)).xyz;face-=weight[i]*(mat3(bones[int(joint[i])])*normal);}}
 }
 vec4 w=vec4(at,1.);p=at;vRest=pos;vColor=pigment;vUV=uv;n=normalize(face);gl_Position=vp*w;}`);let f=compile(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 n;in vec3 p;in vec4 vColor;in vec2 vUV;in vec3 vRest;in float vUpperArm;in float vArm;uniform float dim;uniform float topFlash;uniform bool haalandFace;uniform int masterKind;uniform highp int characterStyle;uniform vec4 color;uniform sampler2D baseMap;uniform sampler2D roughMap;uniform bool hasBase;uniform bool hasRough;uniform float roughness;uniform vec3 eye;out vec4 outColor;
// Rest-space facial pigment: follows the original skinned model, not screen coordinates.
vec3 linearPigment(vec3 c){c/=255.;return pow((c+.055)/1.055,vec3(2.4));}
float oval(vec2 pt,vec2 center,vec2 radius,float slope,float soft){vec2 d=pt-center;d.y-=d.x*slope;d/=radius;return 1.-smoothstep(1.-soft,1.,dot(d,d));}
vec3 facePigment(vec3 base,vec3 model){
 float x=model.x,y=-model.z,z=model.y;
 vec2 q=vec2(x,z);
 float face=(1.-smoothstep(-.10,.045,y))*smoothstep(2.70,2.78,z)*(1.-smoothstep(3.008,3.05,z))*(1.-smoothstep(.125,.163,abs(x)));
 base=mix(base,linearPigment(vec3(213,155,111)),face);
 float front=1.-smoothstep(-.122,-.068,y);
 for(int j=0;j<2;j++){
  float side=j==0?-1.:1.;
  float cx=side*.044,cz=j==0?2.971:2.980,sl=side*.12;
  base=mix(base,linearPigment(vec3(223,153,119)),front*.32*oval(q,vec2(side*.075,2.913),vec2(.032,.028),0.,.8));
  base=mix(base,linearPigment(vec3(166,108,77)),front*.39*oval(q,vec2(side*.023,2.904),vec2(.010,.0045),side*.13,.7));
  base=mix(base,linearPigment(vec3(169,118,85)),front*.40*oval(q,vec2(cx,cz),vec2(.037,.013),sl,.65));
  base=mix(base,linearPigment(vec3(79,52,35)),front*.97*oval(q,vec2(cx,cz),vec2(.027,.0078),sl,.28));
  base=mix(base,linearPigment(vec3(236,224,203)),front*oval(q,vec2(cx,cz-.0008),vec2(.024,.0055),sl,.3));
  base=mix(base,linearPigment(vec3(72,107,119)),front*oval(q,vec2(cx+.001,cz-.0003),vec2(.0065,.006),0.,.25));
  base=mix(base,linearPigment(vec3(28,38,43)),front*oval(q,vec2(cx+.001,cz-.0003),vec2(.0033,.0047),0.,.28));
  base=mix(base,linearPigment(vec3(251,243,225)),front*.95*oval(q,vec2(cx-.001,cz+.0019),vec2(.0017,.0016),0.,.5));
  base=mix(base,linearPigment(vec3(130,87,48)),front*.98*oval(q,vec2(cx,cz+.013),vec2(.032,.0038),sl*.85,.4));
  base=mix(base,linearPigment(vec3(179,126,67)),front*.65*oval(q,vec2(cx,cz+.0147),vec2(.025,.0018),sl*.85,.45));
 }
 base=mix(base,linearPigment(vec3(194,133,101)),front*.86*oval(q,vec2(0.,2.864),vec2(.038,.009),.02,.65));
 base=mix(base,linearPigment(vec3(126,79,57)),front*.92*oval(q,vec2(0.,2.867),vec2(.036,.0032),.015,.6));
 base=mix(base,linearPigment(vec3(229,174,136)),front*.55*oval(q,vec2(0.,2.858),vec2(.026,.0035),.02,.7));
 return base;
}
// Material refinement on the rest-space mesh. Keep the existing rear lettering,
// glove/bat and face textures; repaint only defined garment zones and trim.
float band(float v,float lo,float hi,float edge){return smoothstep(lo-edge,lo+edge,v)*(1.-smoothstep(hi-edge,hi+edge,v));}
vec3 toyFinish(vec3 base,vec3 q){
 float y=q.y,x=abs(q.x-(masterKind==2?.135:0.)),front=smoothstep(-.015,.095,q.z);
 vec3 blue=linearPigment(masterKind==1?vec3(111,171,220):vec3(28,70,163));
 vec3 trim=linearPigment(masterKind==1?vec3(21,38,73):vec3(243,111,22));
 float blueGate=smoothstep(.018,.10,base.b-base.r);
 float torso=band(y,1.92,2.54,.04)*(1.-smoothstep(.30,.37,x));
 // Broad fabric fills preserve subtle sculpted shading and define clean seams.
 vec3 pigment=blue*(.88+.17*clamp(dot(base,vec3(.3,.55,.15))/.35,0.,1.));
 base=mix(base,pigment,torso*front*.88);
 float sideStripe=band(x,masterKind==1?.292:.215,masterKind==1?.318:.254,.006)*torso*front;
 base=mix(base,trim,sideStripe*.97);
 // Collar is a narrow curved edge on the upper chest, not a broad texture smear.
 float collarY=2.60+.075*pow(clamp(x/.29,0.,1.),1.3);
 float collar=band(y-collarY,-.044,-.013,.006)*(1.-smoothstep(.23,.29,x))*front;
 base=mix(base,trim,collar*.92);
 if(masterKind==1){
  // The baked original sleeve edge is above the old procedural stripe.
  // Fit one continuous rest-space cuff to the actual upper-arm geometry.
  // Replace both the old navy pigment and its halo; keep the arm/torso mesh intact.
  float sleeveEdge=2.245+.20*(x-.385);
  float t=y-sleeveEdge;
  float armZone=smoothstep(.321,.347,x)*(1.-smoothstep(.585,.615,x));
  float sleeveZone=armZone*band(t,-.055,.175,.022);
  vec3 cleanSkin=linearPigment(vec3(218,158,112));
  vec3 cleanBlue=linearPigment(vec3(113,175,222));
  vec3 cuffPigment=linearPigment(vec3(24,43,74));
  // Preserve the molded volume through real lighting, not baked dark speckles.
  vec3 clean=mix(cleanSkin,cuffPigment,smoothstep(.044,.049,t));
  clean=mix(clean,cleanBlue,smoothstep(.081,.086,t));
  base=mix(base,clean,sleeveZone);
  float wrist=band(x,.56,.78,.018)*band(y,1.59,1.71,.006);
  base=mix(base,blue,wrist*.96);
  float shorts=band(y,1.36,1.83,.035)*(1.-smoothstep(.41,.47,x))*blueGate;
  base=mix(base,pigment,shorts*.75);
  float hem=1.286+.065*smoothstep(.28,.43,x);
  base=mix(base,trim,band(y-hem,-.004,.024,.005)*(1.-smoothstep(.42,.47,x))*.89);
  float socks=band(y,.78,1.00,.013)*(1.-smoothstep(.51,.60,x))*blueGate;
  base=mix(base,blue,socks*.92);
  base=mix(base,trim,band(y-.902,-.018,.023,.004)*(1.-smoothstep(.51,.60,x))*.90);
 }else{
  float sleeveEdge=2.245+.46*(x-.38);
  float cuff=band(x,.35,.58,.014)*band(y-sleeveEdge,-.005,.025,.006);
  base=mix(base,trim,cuff*.94);
  float sleeve=band(x,.35,.57,.024)*band(y-sleeveEdge,.035,.145,.012);
  base=mix(base,pigment,sleeve*.72);
  float pants=band(y,1.15,1.83,.035)*(1.-smoothstep(.46,.52,x))*blueGate;
  base=mix(base,pigment,pants*.72);
  // Leg pad shell polishing preserves the original blue raised ribs and straps.
  float pad=band(y,.23,1.08,.02)*blueGate*(1.-smoothstep(.46,.56,x));
  base=mix(base,pigment,pad*.55);
 }
 return base;
}
// V66: fit the blue/navy/skin transitions to the actual skinned Haaland upper
// arm. A narrow continuous 3D plane follows the arm around its circumference.
// Skin is lightly de-textured to remove baked blotches; geometry provides shading.
vec3 sleeveAndArmFinish(vec3 base,vec3 q){
 if(characterStyle!=1)return base;
 float x=abs(q.x);
 float arm=smoothstep(.25,.75,vArm)*smoothstep(.28,.36,x);
 float skinGate=smoothstep(.014,.09,base.r-base.b);
 float skinRegion=band(q.y,1.73,2.32,.035)*arm*skinGate;
 vec3 skin=linearPigment(vec3(218,158,112));
 float lum=dot(base,vec3(.2126,.7152,.0722));
 float reference=dot(skin,vec3(.2126,.7152,.0722));
 vec3 smoothSkin=skin*mix(.98,1.02,clamp(lum/max(.01,reference)-.5,0.,1.));
 base=mix(base,smoothSkin,.80*skinRegion);
 float plane=2.143+.367*x-.022*q.z;
 float t=q.y-plane;
 float cuffMask=smoothstep(.12,.58,vUpperArm)*smoothstep(.285,.34,x)*band(t,-.077,.100,.021);
 vec3 navy=linearPigment(vec3(24,43,74));
 vec3 jersey=linearPigment(vec3(113,175,222));
 // Sleeve begins after the molded navy cuff, not after a second baked stripe.
 vec3 paint=mix(smoothSkin,navy,smoothstep(-.005,.002,t));
 paint=mix(paint,jersey,smoothstep(.030,.037,t));
 base=mix(base,paint,cuffMask);
 return base;
}
// Stylize the baked UV materials without applying the retired face overlays.
vec3 articulatedFinish(vec3 base,vec3 q){
 float centre=characterStyle==2?.055:0.;
 float x=abs(q.x-centre);
 float blue=smoothstep(.015,.075,base.b-base.r);
 // Curved, narrow chest / lower torso articulation seam, on the jersey only.
 float seamY=(characterStyle==1?1.985:1.975)+.045*(1.-clamp(x/.29,0.,1.));
 float torso=(1.-smoothstep(.29,.35,x))*blue;
 float front=smoothstep(.005,.115,q.z);
 float seam=band(q.y-seamY,-.014,.008,.005)*torso*front;
 float highlight=band(q.y-seamY,-.026,-.016,.004)*torso*front;
 base=mix(base,base*.25,seam*.90);
 base=mix(base,base*1.17,highlight*.70);
 return base;
}
void main(){vec3 N=normalize(n),V=normalize(eye-p),L=normalize(vec3(-.45,.75,.85)),F=normalize(vec3(.8,.4,-.45));vec3 base=color.rgb*vColor.rgb*(hasBase?texture(baseMap,vUV).rgb:vec3(1.));if(characterStyle>0)base=articulatedFinish(base,vRest);base=sleeveAndArmFinish(base,vRest);if(masterKind>0&&vRest.y<2.70&&vRest.y>.20)base=toyFinish(base,vRest);if(haalandFace&&vRest.y>2.70&&vRest.y<3.05&&vRest.z>-.045)base=facePigment(base,vRest);// Satin vinyl: keep painted identity and varied roughness, add broad softbox reflections.
float rawR=hasRough?texture(roughMap,vUV).g:roughness;
float r=clamp(mix(rawR,.43,.67),.29,.65);
float a=max(dot(N,L),0.),b=max(dot(N,F),0.),nv=max(dot(N,V),0.);
vec3 H=normalize(L+V),H2=normalize(F+V),R=normalize(vec3(.30,.38,-.88));
float soft=pow(max(dot(N,H),0.),mix(36.,9.,r))*(.17+.14*(1.-r));
float coat=pow(max(dot(N,H),0.),75.)*.047 + pow(max(dot(N,H2),0.),28.)*.054;
float edge=pow(1.-nv,3.)*max(dot(N,R),0.);
vec3 irradiance=vec3(.39,.405,.43)+a*vec3(.68,.64,.56)+b*vec3(.18,.25,.31)+nv*.10;
vec3 c=base*irradiance+vec3(1.,.96,.88)*soft+vec3(.86,.94,1.)*coat+vec3(.095,.15,.20)*edge;
// Selection-only overhead softbox pulse; battle renderers retain the zero default.
vec3 T=normalize(vec3(.03,.99,.12));float top=max(dot(N,T),0.),glint=pow(max(dot(N,normalize(T+V)),0.),17.);
c+=topFlash*(base*vec3(.53,.60,.69)*top+vec3(.74,.85,1.)*.12*glint);
c=c/(1.+max(c-vec3(.82),vec3(0.))*.7);
outColor=vec4(pow(max(c,vec3(0.)),vec3(.4545))*(1.-dim),1.);}`);pg=gl.createProgram();gl.attachShader(pg,v);gl.attachShader(pg,f);gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));locVP=gl.getUniformLocation(pg,'vp');locBone=gl.getUniformLocation(pg,'bones[0]');locPolishSkin=gl.getUniformLocation(pg,'polishSkin');locColor=gl.getUniformLocation(pg,'color');locBase=gl.getUniformLocation(pg,'baseMap');locRough=gl.getUniformLocation(pg,'roughMap');locHasBase=gl.getUniformLocation(pg,'hasBase');locHasRough=gl.getUniformLocation(pg,'hasRough');locEye=gl.getUniformLocation(pg,'eye');locRoughness=gl.getUniformLocation(pg,'roughness');locHaalandFace=gl.getUniformLocation(pg,'haalandFace');locMasterKind=gl.getUniformLocation(pg,'masterKind');locCharacterStyle=gl.getUniformLocation(pg,'characterStyle');locLegacyArm=gl.getUniformLocation(pg,'legacyArm');locArms=['armRest','armAt','armTurn','armRoll'].map(k=>gl.getUniformLocation(pg,k+'[0]'));gl.enable(gl.DEPTH_TEST);}
const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
async function loadCorrectives(url,count){
 const b=await download(filesOf(url)[1]),dv=new DataView(b);if(b.byteLength<8||dv.getUint32(0,false)!==0x4a434d31)throw Error('bad JCM header');
 const l=dv.getUint32(4,true), data=8+l;if(data>b.byteLength||data%4)throw Error('bad JCM metadata length');
 const h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,l)));
 if(h.vertexCount!==count||h.format!=='JCM1'||!Number.isFinite(h.fps)||h.fps<1)throw Error('JCM vertex mismatch');
 for(const clip of Object.values(h.clips))for(const f of clip.frames){
  const off=data+f.offset;if(off%4||off< data||f.count<0||off+f.count*10>b.byteLength||!Number.isFinite(f.scale))throw Error('bad JCM sample');
  f.indices=new Uint32Array(b,off,f.count);f.deltas=new Int16Array(b,off+f.count*4,f.count*3);
  for(const index of f.indices)if(index>=count)throw Error('JCM vertex out of range');
 }
 return h;
}
// Keep the original mesh, UVs and animation curves. Reconcile UV-split skin
// vertices and diffuse isolated abrupt changes along the actual triangle
// surface, never across spatially close but disconnected limbs.
// Props are baked into five meshes; keep their authored joint assignments
// except at coincident seams, so a racket/bat cannot be softened into a limb.
function repairRetargetWeights(pos, joints, weights, indices, jointCount, hasEquipment) {
 const count=pos.length/3, inv=new Uint32Array(count), groups=new Map(), locations=[], counts=[], sums=[];
 for(let i=0;i<count;i++){
  const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2],key=[x,y,z].map(v=>Math.round(v*1e5)).join(',');
  let g=groups.get(key);
  if(g===undefined){g=locations.length/3;groups.set(key,g);locations.push(x,y,z);counts.push(0);for(let k=0;k<jointCount;k++)sums.push(0);}
  inv[i]=g;counts[g]++;
  for(let k=0;k<4;k++)sums[g*jointCount+joints[4*i+k]]+=weights[4*i+k]/255;
 }
 const n=counts.length, size=n*jointCount,base=new Float32Array(size);
 for(let g=0;g<n;g++)for(let k=0;k<jointCount;k++)base[g*jointCount+k]=sums[g*jointCount+k]/counts[g];
 let corrected=base;
 if(!hasEquipment){
  const adjacency=Array.from({length:n},()=>new Map()), stress=new Float32Array(n);
  function add(i,j){
   i=inv[i];j=inv[j];if(i===j||adjacency[i].has(j))return;
   const d=Math.hypot(locations[3*i]-locations[3*j],locations[3*i+1]-locations[3*j+1],locations[3*i+2]-locations[3*j+2]);
   const value=1/Math.max(d,.002);adjacency[i].set(j,value);adjacency[j].set(i,value);
   let sharp=0;for(let k=0;k<jointCount;k++)sharp+=Math.abs(base[i*jointCount+k]-base[j*jointCount+k]);
   stress[i]=Math.max(stress[i],sharp);stress[j]=Math.max(stress[j],sharp);
  }
  for(let i=0;i<indices.length;i+=3){add(indices[i],indices[i+1]);add(indices[i+1],indices[i+2]);add(indices[i+2],indices[i]);}
  const alpha=new Float32Array(n), rowSum=new Float32Array(n);
  for(let i=0;i<n;i++){let avg=new Float32Array(jointCount),total=0;
   for(const [j,w] of adjacency[i]){total+=w;for(let k=0;k<jointCount;k++)avg[k]+=w*base[j*jointCount+k];}
   if(total){rowSum[i]=total;let delta=0;for(let k=0;k<jointCount;k++)delta+=Math.abs(avg[k]/total-base[i*jointCount+k]);alpha[i]=Math.min(.76,.19+1.6*delta+.5*stress[i]);}
  }
  corrected=base.slice();let next=new Float32Array(size);
  for(let it=0;it<8;it++){
   for(let i=0;i<n;i++){const a=alpha[i]*(it<3?1:Math.min(1,stress[i]/.45));const o=i*jointCount;
    if(!a){for(let k=0;k<jointCount;k++)next[o+k]=corrected[o+k];continue;}
    for(let k=0;k<jointCount;k++)next[o+k]=(1-a)*corrected[o+k];
    for(const [j,w] of adjacency[i]){const f=a*w/rowSum[i];for(let k=0;k<jointCount;k++)next[o+k]+=f*corrected[j*jointCount+k];}
   }
   [corrected,next]=[next,corrected];
  }
 }
 // Top four normalized influences, encoded with 16-bit precision to avoid
 // reintroducing 8-bit quantization steps. Compute once per welded position.
 const groupJoints=new Uint8Array(n*4),groupWeights=new Uint16Array(n*4),rank=Array.from({length:jointCount},(_,i)=>i);
 for(let i=0;i<n;i++){
  const o=i*jointCount;rank.sort((a,b)=>corrected[o+b]-corrected[o+a]||a-b);
  let total=0;for(let k=0;k<4;k++)total+=corrected[o+rank[k]];
  let remaining=65535;
  for(let k=0;k<4;k++){groupJoints[4*i+k]=rank[k];const q=k===3?remaining:Math.min(remaining,Math.round(65535*corrected[o+rank[k]]/Math.max(total,1e-8)));groupWeights[4*i+k]=q;remaining-=q;}
 }
 const outJoints=new Uint8Array(count*4),outWeights=new Uint16Array(count*4);
 for(let i=0;i<count;i++){const g=inv[i]*4;for(let k=0;k<4;k++){outJoints[4*i+k]=groupJoints[g+k];outWeights[4*i+k]=groupWeights[g+k];}}
 return {joints:outJoints,weights:outWeights};
}

// Versioned offline surface repair. The source GLB (textures, animations and
// all original vertices) is immutable; the supplement holds fitted weights
// and the two small cut-and-cap surface patches. CRC binds it to that mesh.
function downloadRepair(url){return cachedDecode(repairDownloads,repairURL(url),b=>new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
const repairCRCtable=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0;});
function repairCRC(...arrays){
 let c=0xffffffff;
 for(const a of arrays)for(const byte of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))c=(c>>>8)^repairCRCtable[(c^byte)&255];
 return (c^0xffffffff)>>>0;
}
function parseRigRepair(buffer,pos,normal,uv,sourceIndices,jointCount){
 const d=new DataView(buffer),base=pos.length/3;
 const magic=buffer.byteLength>=28?d.getUint32(0,false):0;
 if(buffer.byteLength<28||(magic!==0x4a525033&&magic!==0x4a525034)||d.getUint32(4,true)!==base||d.getUint32(8,true)!==sourceIndices.length||d.getUint32(24,true)!==repairCRC(pos,sourceIndices))throw Error('Rig repair source mismatch');
 const count=d.getUint32(12,true),removed=d.getUint32(16,true),added=d.getUint32(20,true),extra=count-base;
 if(extra<0||extra>5000||removed>sourceIndices.length/3||added%3||added>50000)throw Error('Rig repair count invalid');
 let o=28;
 const take=(Type,n)=>{const a=new Type(buffer,o,n);o+=a.byteLength;return a;};
 const joints=take(Uint8Array,count*4),weights=take(Uint16Array,count*4);
 for(let i=0;i<count;i++){
  let sum=0;for(let k=0;k<4;k++){if(joints[4*i+k]>=jointCount)throw Error('Rig repair joint range');sum+=weights[4*i+k];}
  if(sum!==65535)throw Error('Rig repair non-normalized weights');
 }
 function extend(base,extra){const a=new base.constructor(base.length+extra.length);a.set(base);a.set(extra,base.length);return a;}
 let positions=pos,normals=normal,uvs=uv,indices=sourceIndices;
 if(extra){positions=extend(pos,take(Float32Array,extra*3));normals=extend(normal,take(Int8Array,extra*3));o=(o+3)&~3;uvs=extend(uv,take(Uint16Array,extra*2));}
 const remove=take(Uint32Array,removed),append=take(Uint32Array,added);
 if(magic===0x4a525034){
  if(o+4>buffer.byteLength)throw Error('Rig repair UV header');
  const patches=d.getUint32(o,true);o+=4;
  if(patches>count||o+patches*8!==buffer.byteLength)throw Error('Rig repair UV count');
  uvs=uvs.slice();const seen=new Set();
  for(let k=0;k<patches;k++,o+=8){const i=d.getUint32(o,true);if(i>=count||seen.has(i))throw Error('Rig repair UV vertex');seen.add(i);uvs[i*2]=d.getUint16(o+4,true);uvs[i*2+1]=d.getUint16(o+6,true);}
 }
 if(o!==buffer.byteLength)throw Error('Rig repair byte count');
 if(removed||added){
  const del=new Set(remove);if(del.size!==removed||remove.some(i=>i>=sourceIndices.length/3)||append.some(i=>i>=count))throw Error('Rig repair triangle range');
  indices=new Uint32Array(sourceIndices.length-removed*3+added);let p=0;
  for(let i=0;i<sourceIndices.length;i+=3)if(!del.has(i/3)){indices[p++]=sourceIndices[i];indices[p++]=sourceIndices[i+1];indices[p++]=sourceIndices[i+2];}
  indices.set(append,p);
 }
 return {joints,weights,positions,normals,uvs,indices,count,topology:extra>0,v3:true};
}
// Ronaldo's supplied bind places upper_arm.R one unit above its matching
// shoulder. Move that joint down to the left shoulder's height, keeping
// forearm/wrist rest world coordinates, local rotations, all clip timing and
// every other bind joint unchanged. Update the inverse bind, not the mesh.
function repairRonaldoShoulder(j,acc,athlete){
 if(!j.extras?.jayoRetarget||athlete?.id!==RONALDO)return false;
 const skin=j.skins[0],ibm=acc(skin.inverseBindMatrices)[0],L=6,R=10,F=11,chest=3;
 const arm=skin.joints[R],elbow=skin.joints[F];
 if(j.nodes[arm].name!=='upper_arm.R'||j.nodes[elbow].name!=='forearm.R')return false;
 const height=k=>{const o=k*16;return -(ibm[o+4]*ibm[o+12]+ibm[o+5]*ibm[o+13]+ibm[o+6]*ibm[o+14]);};
 const dy=height(L)-height(R);
 if(Math.abs(dy)<.5||Math.abs(dy)>1.5)return false;
 const vector=k=>{const o=k*16;return [ibm[o+4]*dy,ibm[o+5]*dy,ibm[o+6]*dy];};
 const a=vector(chest),b=vector(R),deltas=new Map([[arm,a],[elbow,b.map(x=>-x)]]);
 for(const [node,delta] of deltas)j.nodes[node].translation=j.nodes[node].translation.map((x,i)=>x+delta[i]);
 const patched=new Set();
 for(const clip of j.animations)for(const ch of clip.channels){
  const delta=deltas.get(ch.target.node);if(!delta||ch.target.path!=='translation')continue;
  const id=clip.samplers[ch.sampler].output;if(patched.has(id))continue;patched.add(id);
  const [arr]=acc(id);for(let i=0;i<arr.length;i++)arr[i]+=delta[i%3];
 }
 for(let i=0;i<3;i++)ibm[R*16+12+i]-=b[i];
 j.extras.jayoShoulderAnchorRepair=true;return true;
}

async function getModel(url,athlete){const approvedMotion=loadApprovedMotion(athlete?.id);const supplement=url.includes("meshy75-jayo18")?downloadRepair(url).catch(e=>{console.warn("JAYO rig supplement fallback",e);return null;}):Promise.resolve(null);let buffer=await download(url);if(athlete?.id===RONALDO)buffer=buffer.slice(0);let dv=new DataView(buffer),len=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(buffer.slice(20,20+len))),bin=28+len;
 function acc(i){let a=j.accessors[i],v=j.bufferViews[a.bufferView],C=types[a.componentType],n=sizes[a.type],off=bin+(v.byteOffset||0)+(a.byteOffset||0);if(v.byteStride&&v.byteStride!==n*C.BYTES_PER_ELEMENT){let out=new C(a.count*n);for(let k=0;k<a.count;k++)out.set(new C(buffer,off+k*v.byteStride,n),k*n);return [out,a,n];}return [new C(buffer,off,a.count*n),a,n];}
 const repairBuffer=await supplement;
 const originalBind=athlete?.id===RONALDO?JSON.parse(JSON.stringify(j.nodes)):j.nodes;
 repairRonaldoShoulder(j,acc,athlete);
 const textureCache=new Map();async function tex(index,srgb){if(index===undefined)return null;const key=index+':'+srgb;if(textureCache.has(key))return textureCache.get(key);let im=j.images[j.textures[index].source],bv=j.bufferViews[im.bufferView];let bm=await createImageBitmap(new Blob([buffer.slice(bin+(bv.byteOffset||0),bin+(bv.byteOffset||0)+bv.byteLength)],{type:im.mimeType}),{colorSpaceConversion:'none'});let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,bm);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);const an=gl.getExtension("EXT_texture_filter_anisotropic");if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));bm.close();textureCache.set(key,t);return t;}
 const buffers=[],keepBuffer=()=>{const b=gl.createBuffer();buffers.push(b);return b;};
 let primitives=[];for(let mesh of j.meshes)for(let prim of mesh.primitives){
 let repaired=null;
 const attr=prim.attributes;
 if(j.extras?.jayoRetarget&&!j.extras?.jayoMeshyNew&&attr.POSITION!==undefined&&attr.JOINTS_0!==undefined&&attr.WEIGHTS_0!==undefined){
  const [weights,wa]=acc(attr.WEIGHTS_0),[joints,ja]=acc(attr.JOINTS_0);
  if(j.extras?.jayoGolf&&prim===j.meshes[0].primitives[0]&&wa.componentType===5126&&ja.componentType===5121&&repairBuffer){
   try{repaired=parseRigRepair(repairBuffer,acc(attr.POSITION)[0],acc(attr.NORMAL)[0],acc(attr.TEXCOORD_0)[0],acc(prim.indices)[0],j.skins[0].joints.length);}catch(e){console.warn('JAYO golf body repair fallback',e);}
  }else if(wa.componentType===5121&&wa.normalized&&ja.componentType===5121){
   if(repairBuffer)try{repaired=parseRigRepair(repairBuffer,acc(attr.POSITION)[0],acc(attr.NORMAL)[0],acc(attr.TEXCOORD_0)[0],acc(prim.indices)[0],j.skins[0].joints.length);}catch(e){console.warn('JAYO rig repair fallback',e);}
   if(!repaired)repaired=repairRetargetWeights(acc(attr.POSITION)[0],joints,weights,acc(prim.indices)[0],j.skins[0].joints.length,['cricket','tennis','baseball'].includes(athlete?.sport));
  }
 }
 let vao=gl.createVertexArray();gl.bindVertexArray(vao);for(let [attr,idx]of [['POSITION',0],['NORMAL',1],['JOINTS_0',2],['WEIGHTS_0',3],['COLOR_0',4],['TEXCOORD_0',5]]){if(prim.attributes[attr]===undefined){gl.disableVertexAttribArray(idx);gl.vertexAttrib4f(idx,idx===4?1:0,idx===4?1:0,idx===4?1:0,1);continue;}let [arr,a,n]=acc(prim.attributes[attr]);
 if(repaired?.v3&&attr==='POSITION')arr=repaired.positions;
 if(repaired?.v3&&attr==='NORMAL')arr=repaired.normals;
 if(repaired?.v3&&attr==='TEXCOORD_0')arr=repaired.uvs;
 if(repaired&&attr==='JOINTS_0'){arr=repaired.joints;}
 if(repaired&&attr==='WEIGHTS_0'){arr=repaired.weights;a={...a,componentType:5123,normalized:true};}
 let b=keepBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(idx);gl.vertexAttribPointer(idx,n,a.componentType,!!a.normalized,0,0);}
 const vertexCount=repaired?.count||j.accessors[prim.attributes.POSITION].count;
 let correctionBuffer=keepBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,correctionBuffer);gl.bufferData(gl.ARRAY_BUFFER,vertexCount*12,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,3,gl.FLOAT,false,0,0);
 let [indices,a]=acc(prim.indices),ib=keepBuffer();if(repaired?.v3){indices=repaired.indices;a={...a,count:indices.length,componentType:5125};}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);const m=j.materials[prim.material]?.pbrMetallicRoughness||{};primitives.push({vao,vertexCount,golfHead:j.extras?.jayoGolf&&prim===j.meshes[0].primitives[1]?golfHeadDelta(acc(attr.POSITION)[0]):null,equipment:!!prim.extras?.jayoEquipment,skinRepair:!!repaired,surfaceRepair:!!repaired?.v3,topologyRepair:!!repaired?.topology,correctionBuffer,delta:new Float32Array(vertexCount*3),dirty:false,count:a.count,type:a.componentType,color:m.baseColorFactor||[1,1,1,1],base:await tex(m.baseColorTexture?.index,true),rough:await tex(m.metallicRoughnessTexture?.index,false),roughness:m.roughnessFactor??.35});}
 const skin=j.skins[0],ibm=acc(skin.inverseBindMatrices)[0];let clips={};for(let a of j.animations){let channels=[],duration=0;for(let c of a.channels){let s=a.samplers[c.sampler], input=acc(s.input)[0], [output,_,n]=acc(s.output);duration=Math.max(duration,input[input.length-1]);channels.push({node:c.target.node,path:c.target.path,input,output,n,kind:s.interpolation});}clips[a.name.replace(/^JAYO_/,'')]={channels,duration};}if(j.extras?.jayoGripLateralAxes)for(const n of ["All_Rise", "Baseball_Rally_Control", "Baseball_Rally_Ready", "Baseball_Rally_Return", "Bunt", "Bunt_Shot", "Capture_Control", "Capture_Ready", "Gap_Shot", "Glancing_Deflect", "High_Heat", "Home_Run", "Home_Run_Blast", "Idle", "Line_Drive", "Mookie_Magic", "Precision_Homer", "Pull_Shot", "Rally_Return", "Safety_Squeeze", "Swing_Miss", "Ultimate_Attack"])if(clips[n])clips[n].dualGrip=true;const authoredFour=j.extras?.jayoFourRelease?{...clips}:null;const root=j.nodes[j.scenes[j.scene||0].nodes[0]],center=root.translation||[0,0,0];let corrections=null;
 // Haaland's idle is a continuous three-beat timeline instead of restarting
 // at the last authored frame (whose chest/head keys are not loop-closed).
 if(!authoredFour&&(athlete?.id===HAALAND||j.extras?.jayoRetarget)&&clips.Idle?.duration>0){
  clips.Idle.idleBeat=clips.Idle.duration;
  clips.Idle.duration=3*clips.Idle.idleBeat;
 }
 try{if(j.extras?.jayoFourRelease||!j.extras?.jayoRetarget&&primitives.length===1)corrections=await loadCorrectives(url,primitives[0].vertexCount);}catch(err){console.warn('JAYO corrective load fallback:',err);}
 for(const name of ['Sidestep_Dodge','Duck_Dodge','Jump_Dodge'])clips[name]={procedural:name,duration:1,channels:[]};
 // A racket is carried, lowered and kept clear of the head the same way as a bat.
 const baseball=athlete?.sport==='baseball',racket=baseball||athlete?.sport==='tennis',lefty=racket&&window.JAYOSportMotion?.preferredSide(athlete)==='left',hasBat=racket||athlete?.sport==='golf'||url.includes('Virat_Kohli');
 // V108 original bone-space production clips. Shared rig names, distinct
 // sport-specific posing; authored attack contact is retained exactly.
 const newDur={Forward_Run:1,Backpedal:1,Pivot_Plant:.42,Brake_Stop:.36,Backward_Dodge:.65,
   Capture_Ready:.35,Capture_Control:.46,Failed_Rally:.55,Light_Fatigue:1.4,Recover_Energy:.50,
   Arena_Entrance:.46,Switch_Out:.35,Switch_In:.45,Victory:1.5,Defeat:1.25};
 // These fighters ship their own keyframed clips. Keep those, and mark the ones that are pure
 // presentation so a sustained injury still shows through them exactly as it does for Haaland.
 const defender=url.includes('Virgil'),hoops=athlete?.sport==='basketball',back=url.includes('Barkley'),tightEnd=athlete?.role==='Tight End'&&athlete?.sport==='nfl',passer=!tightEnd&&!hoops&&!!clips.Quick_Release,keeper=tightEnd||defender||racket||hoops||back||passer||url.includes('Donnarumma');
 if(keeper){for(const n of ['Capture_Ready','Arena_Entrance','Wingspan','Victory'])if(clips[n])clips[n].cosmetic=true;}
 for(const [name,duration] of Object.entries(newDur))if(!keeper||!clips[name]||(j.extras?.jayoRetarget&&['Forward_Run','Backpedal','Brake_Stop'].includes(name)))clips[name]={procedural:name,choreo:true,duration,channels:[]};
 if(j.extras?.jayoRetarget){
  for(const [name,duration] of Object.entries({Backward_Dodge:.65,Capture_Ready:.35,Capture_Control:.46,Failed_Rally:.55,Light_Fatigue:1.4,Arena_Entrance:2.55,Switch_Out:1.20,Switch_In:1.55,Victory:2.5,Defeat:2.5})){
   // Preserve existing authored sport-specific alternatives and reduced-motion clips.
   const legacy=clips[name];clips[name]={procedural:name,choreo:true,duration,channels:[],retargetRevision:true,legacy};
  }
 }
 if(useRecoverEnergy({j,athlete}))clips.Recover_Energy={procedural:'Recover_Energy',choreo:true,duration:3.2,channels:[]};
 if(j.extras?.jayoGolf){
  clips.Cannon_Shot=clips.Golf_Drive;clips.Cover_Drive=clips.Golf_Drive;clips.Six_Smash=clips.Golf_Drive;clips.Rally_Return=clips.Golf_Drive;clips.Ultimate_Attack=clips.Golf_Drive;
  for(const [name,duration] of Object.entries({Body_Shield:.7,Head_Clutch:1.1,Arm_Grab:1.1,Limp:1.1,Body_Recoil:1.1,Knockdown:1.25}))clips[name]={procedural:name,choreo:true,duration,channels:[]};
 }
 const bases={Rally_Return:hasBat?'Cover_Drive':'Cannon_Shot',Ultimate_Attack:hasBat?'Six_Smash':'Cannon_Shot',Glancing_Deflect:hasBat?'Forward_Block':'Body_Shield'};
 if(j.extras?.jayoGolf)bases.Glancing_Deflect='Body_Shield';
 for(const [region,base] of Object.entries({Head:'Head_Clutch',Arm:'Arm_Grab',Leg:'Limp',Body:'Body_Recoil'})){
   bases['Deflect_'+region]=base;bases['Failed_Rally_'+region]=base;
 }
 if(baseball){clips.Rally_Return=clips.Line_Drive;clips.Ultimate_Attack=clips.Two_Way_Blast||clips.Home_Run;clips.Glancing_Deflect=clips.Bunt;}
 else if(racket){clips.Rally_Return=clips.Backhand_Return;clips.Ultimate_Attack=clips.Queens_Ace||clips.Nice_Slice||clips.Lasso_Whip||clips.Backhand_Blast||clips.Backhand_Return;clips.Glancing_Deflect=clips.Defensive_Slice;}
 else if(hoops){clips.Ultimate_Attack=clips.Great_Wall_Hook||clips.Royal_Tomahawk||clips.Ace_High||clips.Earthshaker_Dunk||clips.Splash_Barrage||clips.Power_Dunk||clips.Drop_Step||clips.Deep_Three;clips.Glancing_Deflect=clips.Swat_Aside;}
 else if(back){
  clips.Rally_Return=clips.Goal_Line_Smash;clips.Ultimate_Attack=clips.Reverse_Hurdle;clips.Glancing_Deflect=clips.Stiff_Arm;
  // His hurdle is his dodge, whatever the ball does. It leans as far as the other dodges, so it scales the same way near a screen edge.
  clips.Hurdle_Dodge.hurdle=clips.Hurdle_Dodge_R.hurdle=true;
 }else if(tightEnd){
  for(const [name,duration] of Object.entries({TE_Seam_Buster:35/24,TE_Kelce_Lateral:35/24,TE_Crack_Block:35/24,TE_87_Special:35/24,TE_Perfect_Catch:1.05,TE_High_Catch:1.05,TE_Spin_Dodge:1,TE_Hand_Block:.95,TE_Block_Return:35/24}))clips[name]={procedural:name,choreo:true,tightEnd:true,duration,channels:[]};
  clips.Rally_Return=clips.TE_Block_Return;clips.Ultimate_Attack=clips.TE_87_Special;clips.Glancing_Deflect=clips.TE_Hand_Block;clips.TE_Chip_Release=clips.TE_Kelce_Lateral;
 }else if(passer){clips.Rally_Return=clips.Quick_Release;clips.Ultimate_Attack=clips.Perfect_Spiral||clips.Deep_Bomb;clips.Glancing_Deflect=clips.Bat_Down;}
 else if(keeper){clips.Ultimate_Attack=defender?clips.Super_Slide||clips.Tower_Header:clips.Golden_Glove;clips.Glancing_Deflect=defender?clips.Slide_Block:clips.Derby_Stretch;}
 for(const [name,base] of Object.entries(bases))if(!clips[name])clips[name]={procedural:name,choreo:true,base,duration:clips[base].duration,channels:[]};
 const sport=athlete?.sport==='golf'?'golf':hasBat&&!racket?'cricket':athlete?.sport||'soccer';
 // Named sport families exist only on the appropriate rig. Shared legacy
 // clips stay available for production QA and non-sport-specific actions.
 for(const spec of window.JAYOSportMotion?.library(sport)||[]){
   if(spec.base&&!clips[spec.base])continue;
   clips[spec.name]={procedural:spec.name,choreo:true,sportSpec:spec,base:spec.base,duration:spec.base?clips[spec.base].duration:spec.duration,channels:[]};
 }
 // Intros: the player's own, their sport's, and the lead-in to a signature attack.
 for(const c of window.JAYOSportMotion?.introClips(athlete)||[])clips[c.name]=c.authored&&clips[c.authored]?{...clips[c.authored],base:c.authored,cosmetic:true}:{procedural:c.name,choreo:true,intro:true,duration:c.duration,channels:[]};
 // Celebrations: whole for a win, and cut short, ending in the idle stance, around a signature attack (part: the whole one it is cut from).
 for(const c of window.JAYOSportMotion?.allCelebrations(athlete)||[]){
  const whole=clips[c.name]=c.authored&&clips[c.authored]?{...clips[c.authored],base:c.authored,cosmetic:true,win:true,camera:c.camera,loop:c.loop,duration:c.duration}:{procedural:c.name,choreo:true,win:true,camera:c.camera,loop:c.loop,duration:c.duration,channels:[]};
  const short=window.JAYOSportMotion.shortOf(c);clips[short.name]={celebration:true,choreo:true,part:whole,duration:short.seconds,channels:[]};
 }
 if(authoredFour){
  Object.assign(clips,authoredFour);
  const a=athlete.id, bowler=a==='men-cricket-jasprit-bumrah',receiver=a==='men-gridiron-odell-beckham-jr',hitter=athlete.sport==='baseball';
  const alias=(to,from)=>{if(authoredFour[from])clips[to]={...authoredFour[from],base:from};};
  alias('Cannon_Shot',bowler?'Thunder_Yorker':receiver?'Route_Cutter':'Line_Drive');
  alias('Cover_Drive',bowler?'Bowling_Rally_Return':receiver?'Receiver_Return':'Line_Drive');
  alias('Body_Shield',receiver?'Hand_Block':'Glancing_Deflect');alias('Forward_Block',bowler?'Glancing_Deflect':'Bunt');
  if(bowler){alias('Cricket_Rally_Ready','Bowling_Rally_Ready');alias('Cricket_Rally_Control','Bowling_Rally_Control');alias('Cricket_Rally_Return','Bowling_Rally_Return');}
  if(hitter){alias('Rally_Return','Line_Drive');alias('Glancing_Deflect','Bunt');}
  if(receiver){alias('Rally_Return','Receiver_Return');alias('Glancing_Deflect','Hand_Block');}
  const featured={
   'men-cricket-jasprit-bumrah':{'Bumrah_Win':'bowler-salute','Bumrah_Fist_Pump':'bowler-response'},
   'men-baseball-aaron-judge':{'Judge_Win':'judge-salute'},
   'men-baseball-mookie-betts':{'Betts_Win':'betts-salute'},
   'men-gridiron-odell-beckham-jr':{'OBJ_Win':'receiver-flex','OBJ_Flex':'receiver-response'}
  }[a]||{};
  for(const [name,kind] of Object.entries(featured))clips[name]={featuredWin:kind,procedural:name,choreo:true,win:true,duration:2.4,loop:1,channels:[]};
  const spec=window.JAYOSportMotion?.win(athlete);if(spec&&clips[spec.name])clips[spec.name]={...clips[spec.name],win:true,loop:Math.min(1,clips[spec.name].duration*.65),camera:spec.camera};
  if(spec&&clips[spec.name])clips.Victory={...clips[spec.name],base:spec.name};
  for(const c of window.JAYOSportMotion?.allCelebrations(athlete)||[]){if(clips[c.name]){const short=window.JAYOSportMotion.shortOf(c);clips[short.name]={...clips[c.name],base:c.name,part:clips[c.name],duration:Math.min(short.seconds,clips[c.name].duration),celebration:true,win:false,loop:false};}}
 }
 // A rig-proportional free-hand reach preserves the equipment grip and
 // reduces overextended shoulder poses on the measured legacy roster.
 if((hasBat||(j.extras?.jayoRetarget&&!j.extras?.jayoFourRelease&&!j.extras?.jayoTightEnd))&&!['men-cricket-virat-kohli','men-basketball-shaquille-oneal'].includes(athlete?.id)){
  for(const name of ['Head_Clutch','Deflect_Head','Failed_Rally_Head']){
   const prior=clips[name];clips[name]={procedural:name,headReach:true,duration:prior?.duration||1.1,channels:[]};
  }
 }
 installApprovedMotion(j,clips,await approvedMotion,athlete,originalBind);
 installMotionFallbacks(clips,athlete);
 // The Haaland master has a symmetric bind skeleton but asymmetric mesh UVs.
 // Retarget joint motion without flipping the mesh, then transfer sparse
 // pre-skin corrective deltas to nearby reflected rest vertices.
 const mirrored=window.JAYOSportMotion?.preferredSide(athlete)==='left'&&athlete?.sport==='soccer';
 const mirrorMap=!j.extras?.jayoRetarget&&mirrored&&primitives.length===1?reflectVertexMap(acc(j.meshes[0].primitives[0].attributes.POSITION)[0]):null;
 const free=()=>{for(const p of primitives)gl.deleteVertexArray(p.vao);buffers.forEach(b=>gl.deleteBuffer(b));textureCache.forEach(t=>gl.deleteTexture(t));};
 return{free,j,primitives,skin,ibm,clips,center,corrections,athlete,mirrorMap,mirrorScratch:mirrorMap?new Float32Array(mirrorMap.length*3):null,hasBat,racket,keeper,lefty,painted:!!j.extras?.jayoRetarget||keeper||/Ronaldo|Messi/.test(url),evadeDir:(side==='p'?-1:1)*(lefty?-1:1)};}
function reflectVertexMap(pos){
 // Destination -> nearest reflected source; bound distance so unmatched
 // asymmetric details do not inherit unrelated corrections.
 const cell=.025,maxDist=.045,maxSq=maxDist*maxDist,bins=new Map(),n=pos.length/3;
 const key=(x,y,z)=>((x+128)*512+(y+128))*512+(z+128);
 for(let i=0;i<n;i++){let k=key(Math.floor(pos[3*i]/cell),Math.floor(pos[3*i+1]/cell),Math.floor(pos[3*i+2]/cell));if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);}
 const map=new Int32Array(n);map.fill(-1);
 for(let i=0;i<n;i++){
  const x=-pos[3*i],y=pos[3*i+1],z=pos[3*i+2],ix=Math.floor(x/cell),iy=Math.floor(y/cell),iz=Math.floor(z/cell);let best=maxSq,which=-1;
  // A 3x3x3 neighborhood normally contains the opposite point; use
  // the wider neighborhood only when no nearby result exists.
  for(let radius=1;radius<=2;radius++){
   for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++)for(let dz=-radius;dz<=radius;dz++){
    if(radius===2&&Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))!==2)continue;
    for(const j of bins.get(key(ix+dx,iy+dy,iz+dz))||[]){let d=(x-pos[j*3])**2+(y-pos[j*3+1])**2+(z-pos[j*3+2])**2;if(d<best){best=d;which=j;}}
   }if(best<cell*cell)break;
  }map[i]=which;
 }return map;
}
// Left-handed tennis players and hitters hold the racket or bat in the left hand and their own clips are left-handed. Every pose in this file is worked out
// for a right-hander, so their clips are turned round when read and the finished pose is turned back in skeleton().
function flip(model,values){
 const twin=model.twin??=(()=>{const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i]));return model.j.nodes.map(n=>ids.get((n.name||'').replace(/\.([LR])$/,(_,s)=>'.'+(s==='L'?'R':'L'))));})();
 if(model.j.extras?.jayoRetarget){
  const qmul=(a,b)=>norm([a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]);
  return values.map((v,i)=>{const k=twin[i]??i, a=model.j.nodes[i],b=model.j.nodes[k],src=values[k],at=a.translation||[0,0,0],bt=b.translation||[0,0,0],ar=a.rotation||[0,0,0,1],br=b.rotation||[0,0,0,1],delta=src.translation.map((x,j)=>x-bt[j]),q=qmul([-br[0],-br[1],-br[2],br[3]],src.rotation);return {translation:at.map((x,j)=>x+delta[j]*(j===0?-1:1)),rotation:qmul(ar,[q[0],-q[1],-q[2],q[3]]),scale:src.scale.map((x,j)=>x*(a.scale||[1,1,1])[j]/(b.scale||[1,1,1])[j])};});
 }
 return values.map((v,i)=>{const {translation:t,rotation:r,scale}=values[twin[i]??i];return {translation:[-t[0],t[1],t[2]],rotation:[r[0],-r[1],-r[2],r[3]],scale};});
}
function mirrorClip(model,name){return !!window.JAYOSportMotion?.mirrorSoccer(model.athlete,name);}
// Smooth periodic interpolation of the authored neutral, upper and lower
// idle poses. At every beat boundary the base pose and velocity are continuous.
function idleLoopKeys(model,t){
 const beat=model.clips.Idle.idleBeat;let phase=((t/beat)%1+1)%1;
 if(phase<1e-8||1-phase<1e-8)return [0,0,0];
 const q=phase*4,k=Math.min(3,Math.floor(q)),x=q-k,w=x*x*(3-2*x),keys=[0,beat*.48,0,beat,0];
 return [keys[k],keys[k+1],w];
}
// Exact head-only impact punch from the approved golf V3 dock. This is a
// transient pre-skin vertex effect on the separate driver, never a joint scale.
function golfHeadDelta(pos){
 const out=new Float32Array(pos.length),smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 for(let i=0;i<pos.length;i+=3){const x=pos[i],y=pos[i+1],z=pos[i+2];if(y>=-1.075)continue;const w=smooth((-1.075-y)/.20);out[i]=(x+.0448)*1.65*w;out[i+1]=(y+1.5132)*.65*w;out[i+2]=(z-.0249)*1.65*w;}return out;
}
function golfHeadWeight(c,t){if(c?.approvedName!=='Golf_Power_Drive'||matchMedia('(prefers-reduced-motion: reduce)').matches)return 0;const a=approvedMotionTime(c,t),smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};return smooth((a-.875)/.125)*(1-smooth((a-1.055)/.19));}
function sampleCorrectives(model,clip,t,out){
 out.fill(0);
 const desc=model.clips[clip];if(desc?.approvedMotion)return false;const base=desc?.base||(desc?.procedural?'Idle':clip);const frames=model.corrections?.clips?.[base]?.frames; if(desc?.procedural&&!desc.base)t=0;if(!frames?.length)return false;
 function add(s,w){if(w<=0)return;const fac=s.scale*w;for(let i=0;i<s.count;i++){let p=s.indices[i]*3,q=i*3;out[p]+=s.deltas[q]*fac;out[p+1]+=s.deltas[q+1]*fac;out[p+2]+=s.deltas[q+2]*fac;}}
 function addAt(time,mix){
  if(mix<=0)return;const f=1+time*model.corrections.fps;let k=0;while(k<frames.length-1&&frames[k+1].frame<=f)k++;
  const a=frames[k],b=frames[Math.min(k+1,frames.length-1)],w=a===b?0:Math.max(0,Math.min(1,(f-a.frame)/(b.frame-a.frame)));
  add(a,(1-w)*mix);if(b!==a)add(b,w*mix);
 }
 if(clip==='Idle'&&desc.idleBeat){const [a,b,w]=idleLoopKeys(model,t);addAt(a,1-w);addAt(b,w);}else addAt(t,1);
 if(!model.j.extras?.jayoFourRelease&&mirrorClip(model,clip)&&model.mirrorMap){const src=model.mirrorScratch;src.set(out);for(let i=0;i<model.mirrorMap.length;i++){const j=model.mirrorMap[i]*3,k=i*3;if(j<0){out[k]=out[k+1]=out[k+2]=0;}else{out[k]=-src[j];out[k+1]=src[j+1];out[k+2]=src[j+2];}}}
 return true;
}
function sample(c,t){let x=c.input,y=c.output,n=c.n;let i=0;while(i<x.length-1&&x[i+1]<=t)i++;if(i===x.length-1||c.kind==='STEP')return Array.from(y.slice(i*n,i*n+n));let f=(t-x[i])/(x[i+1]-x[i]);f=Math.max(0,Math.min(1,f));let a=Array.from(y.slice(i*n,i*n+n)),b=Array.from(y.slice((i+1)*n,(i+2)*n));if(c.path==='rotation'){if(dot(a,b)<0)b=b.map(v=>-v);return norm(a.map((v,k)=>v+(b[k]-v)*f));}return a.map((v,k)=>v+(b[k]-v)*f);}
// Original reusable bone-space evade clips: larger silhouette, identical root travel.
// A slimmer fighter's shoulders are closer together, and the racket moves in with the hand. How far, against the shared body.
function gripShift(model){
 if(model.gripShift===undefined){const k=model.skin.joints.findIndex(j=>model.j.nodes[j].name==='hand.R'),b=model.ibm.slice(k*16,k*16+16);model.gripShift=model.racket?.655-(b[0]*b[12]+b[1]*b[13]+b[2]*b[14]):0;}
 return model.gripShift;
}
// Which way the bat or racket points from the right hand, when the hand is turned by q.
function batReach(model,q){
 if(!model.batReach){
  const k=model.skin.joints.findIndex(j=>model.j.nodes[j].name==='hand.R'),b=model.ibm.slice(k*16,k*16+16),[x,y,z]=model.racket?RACKET_TIP:BAT_TIP;
  const sx=x+gripShift(model);model.batReach=[0,1,2].map(i=>b[i]*sx+b[4+i]*y+b[8+i]*z+b[12+i]);
 }
 const p=model.batReach,u=q.slice(0,3),c=cross(u,p),d=cross(u,c);return p.map((v,i)=>v+2*q[3]*c[i]+2*d[i]);
}
function evadePose(model,name,t){
 const values=pose(model,model.clips.Idle,0),dir=model.evadeDir;
 const curve=(a,b,x)=>{let z=Math.max(0,Math.min(1,(x-a)/(b-a)));return z*z*(3-2*z)};
 const up=curve(.06,.37,t),down=1-curve(.66,1,t),a=up*down,anticipate=curve(0,.09,t)*(1-curve(.09,.24,t));
 const bone=n=>values[model.j.nodes.findIndex(x=>x.name===n)];
 const mulQ=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function rot(n,x,y,z){let v=bone(n);if(!v)return;for(let [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mulQ(v.rotation,q)}}
 function translate(n,x,y,z){let v=bone(n);if(v)v.translation=v.translation.map((k,i)=>k+[x,y,z][i]);}
 if(name==='Sidestep_Dodge'&&useRetargetMotion(model)){
  return explosiveSidestep(model,values,t,dir);
 }else if(name==='Sidestep_Dodge'){
  translate('pelvis',dir*.57*a,-.095*a-.07*anticipate,.22*a);
  rot('pelvis',0,.18*dir*a,-.22*dir*a);rot('spine',.17*a,0,-.29*dir*a);rot('chest',0,-.30*dir*a,.22*dir*a);
  rot('thigh.L',-.27*a,0,.24*dir*a);rot('thigh.R',.20*a,0,.23*dir*a);
  rot('shin.L',.34*a,0,0);rot('shin.R',.26*a,0,0);
  rot('upper_arm.L',.15*a,0,.20*a);rot('upper_arm.R',-.16*a,0,-.18*a);
 }else if(name==='Duck_Dodge'){
  // V116: a fast, grounded slip under the incoming high shot. The defending
  // athlete compresses through the knees, tucks the head, holds through the
  // existing .48 pass key, then recovers; neither ankle leaves its rest anchor.
  // Here the hips also travel as far to the side, and lean away from the ball, as in every other two-way dodge.
  const d=curve(.035,.275,t)*(1-curve(.65,1,t));if(d<1e-8)return values;
  const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
  model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
  const add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
  const rotate=(q,p)=>{const u=q.slice(0,3),v=cross(u,p);return add(p,add(scale(v,2*q[3]),scale(cross(u,v),2)));};
  function world(name){let i=ids.get(name),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mulQ(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
  const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
  function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;bone(name).rotation=parent?mulQ(inv(world(parent).q),q):q;}
  function aim(n,child,target){const A=world(n),B=world(child);orient(n,mulQ(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
  function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}
  const rest={};for(const n of ['foot.L','foot.R','shin.L','shin.R','hand.L','hand.R','forearm.L','forearm.R'])rest[n]=world(n);
  translate('pelvis',dir*.36*d,-.54*d,-.13*d);rot('pelvis',.15*d,0,0);
  rot('spine',.63*d,0,-.20*dir*d);rot('chest',.37*d,.035*dir*d,0);rot('neck',.14*d,0,0);rot('head',-.08*d,0,0);
  // Two-bone IK anchors both feet in world space; restore boot orientations so
  // the action reads as a squat rather than sinking the character below ground.
  for(const side of ['L','R']){
   const foot='foot.'+side,shin='shin.'+side,thigh='thigh.'+side,sign=side==='L'?1:-1;
   solve(thigh,shin,foot,rest[foot].p,add(rest[shin].p,[sign*.18*d,0,.75*d]));orient(foot,rest[foot].q);
  }
  if(useRetargetMotion(model)){
   // New rigs have different elbow axes; avoid antiparallel wrist IK flips.
   // Shoulder-led symmetrical brace, fixed wrist, equipment stays carried.
   for(const side of ['L','R']){
    if(recoverEquipmentHand(model)===side)continue;
    const sign=side==='L'?1:-1;
    rot('upper_arm.'+side,-.72*d,0,sign*.32*d);
    rot('forearm.'+side,-.46*d,0,0);
   }
   // The long golf club and Ohtani's low bat hang beneath the crouch unless
   // lifted from the shoulder. Leave the attached wrist and grip unchanged.
   if(model.athlete?.id==='men-golf-tiger-woods')rot('upper_arm.R',.45*d,0,-1.8*d);
   if(model.athlete?.id==='men-baseball-shohei-ohtani')rot('upper_arm.R',.90*d,0,0);
  }else{
  // Brace hands in front of the body. Cricket keeps the bat on its dominant
  // hand and rotates the blade up and outward to clear both the floor and head.
  for(const side of ['L','R']){
   const hand='hand.'+side,fore='forearm.'+side,upper='upper_arm.'+side,sign=side==='L'?1:-1;
   const bat=model.hasBat&&side==='R';const delta=bat?[-.14*d,-.12*d,.34*d]:[-sign*.20*d,.06*d,.40*d];
   const target=add(rest[hand].p,delta),pole=add(rest[fore].p,[sign*.34*d,-.10*d,.32*d]);
   solve(upper,fore,hand,target,pole);
   if(bat){const old=norm(batReach(model,rest[hand].q)),out=norm([-.95,.28,.72]);const direction=norm(add(scale(old,1-d),scale(out,d)));orient(hand,mulQ(swing(old,direction),rest[hand].q));}
   else orient(hand,mulQ(swing([0,-1,0],[0,-1,.65*d]),rest[hand].q));
  }
  // Haaland duck V2: match the extended-arm brace on the right of the review
  // camera (the athlete's left) across both arms and wrists. Fade the correction in and out so the
  // original ready stance and timing remain intact.
  if(useRetargetMotion(model)&&!recoverEquipmentHand(model)){
   const mix=d*d*(3-2*d);
   for(const name of ['upper_arm','forearm','hand']){
    const right=bone(name+'.R'),left=bone(name+'.L'),q=left.rotation;
    let reflected=[q[0],-q[1],-q[2],q[3]];
    if(dot(right.rotation,reflected)<0)reflected=reflected.map(x=>-x);
    right.rotation=norm(right.rotation.map((x,i)=>x+(reflected[i]-x)*mix));
   }
  }
  }
 }else {
  let jump=Math.sin(Math.PI*curve(.12,.86,t));translate('pelvis',dir*.40*a,.60*jump-.16*anticipate,-.04*a);
  rot('spine',.13*a,0,-.16*dir*a);rot('thigh.L',-.48*a,0,0);rot('thigh.R',-.37*a,0,0);
  rot('shin.L',.55*a,0,0);rot('shin.R',.47*a,0,0);rot('foot.L',-.16*a,0,0);rot('foot.R',-.16*a,0,0);
  if(name==='Jump_Dodge'&&useRetargetMotion(model)){
   // Knee tuck accent during flight only, with the existing hip trajectory and landing clock.
   for(const side of ['L','R']){
    rot('thigh.'+side,-.60*jump,0,0);rot('shin.'+side,.65*jump,0,0);rot('foot.'+side,-.05*jump,0,0);
   }
  }
  rot('upper_arm.L',.17*a,0,.23*a);rot('upper_arm.R',.17*a,0,-.23*a);
  if(name==='Jump_Dodge'&&useRetargetMotion(model)){
   // Simple shoulder-led overhead lift. Keep the elbow and wrist local
   // rotations fixed to the baseline throughout the entire dodge.
   const lift=curve(.075,.36,t)*(1-curve(.60,.90,t));
   for(const side of ['L','R']){
    if(recoverEquipmentHand(model)===side)continue;
    const sign=side==='L'?1:-1,arm=bone('upper_arm.'+side),angle=sign*2.15*lift;
    const q=[0,0,Math.sin(angle/2),Math.cos(angle/2)];
    arm.rotation=mulQ(q,arm.rotation);
   }
   // Bring the raised fists slightly inward toward a narrow overhead guard.
   // Turn the entire arm at its shoulder; the elbow and wrist are untouched.
   // Keep the dodge's forearms and wrists in their neutral local pose after the shoulder lift.
   // This preserves the authored hand shape and avoids a rig-axis-dependent wrist bend.

  }

 }
 return values;
}
// Pose-only choreography. No lateral root translation, collision or timing changes.
// Intros are posed by pointing each arm, and the bat, in a direction: x is the fighter's left, y up, z forward.
// Every one starts and ends exactly in the idle pose.
// Kelce V2 approval candidate. All ranges/tariffs/attack timings remain unchanged.
// Keyframes describe world-space wrist targets, posture, and planted ankle targets.
// Analytic two-bone IK uses the fitted Meshy asset's actual segment lengths.
// Bake the pose curves on the game's 24 FPS contact grid; rate-limit anomalous
// IK twist changes in both directions, then interpolate for arbitrary playback.
function kelceV2Pose(model,name,u){
 const duration=model.clips[name]?.duration||1,steps=Math.max(1,Math.round(duration*24)),dir=name==='TE_Spin_Dodge'?(model.evadeDir<0?'R':'L'):'',key=name+dir;
 const cache=model.kelceV2Cache??=new Map();let frames=cache.get(key);
 if(!frames){
  frames=Array.from({length:steps+1},(_,i)=>kelceV2PoseRaw(model,name,i/steps));
  const angle=(a,b)=>2*Math.acos(Math.max(-1,Math.min(1,Math.abs(dot(a,b)))));
  function sq(a,b,t){let d=dot(a,b);if(d<0){b=b.map(x=>-x);d=-d;}d=Math.min(1,d);if(d>.9999)return norm(a.map((x,k)=>x+(b[k]-x)*t));const o=Math.acos(d),s=Math.sin(o);return norm(a.map((x,k)=>(x*Math.sin((1-t)*o)+b[k]*Math.sin(t*o))/s));}
  for(let bone=0;bone<model.j.nodes.length;bone++){
   const n=model.j.nodes[bone].name||'',cap=(n==='root'?46:/upper_arm|forearm/.test(n)?30:/thigh|shin/.test(n)?30:28)*Math.PI/180;
   const raw=frames.map(f=>f[bone].rotation),q=raw.map(x=>[...x]);
   // A symmetric, selective low-pass for a short-lived orientation singularity.
   for(let i=1;i<steps;i++){
    const across=angle(raw[i-1],raw[i+1]),edge=Math.max(angle(raw[i-1],raw[i]),angle(raw[i],raw[i+1]));
    if(edge>cap*1.35&&across<cap*1.8)q[i]=sq(raw[i],sq(raw[i-1],raw[i+1],.5),.82);
   }
   // Forward/backward projection ensures a stable start, end, and no single-frame snap.
   for(let pass=0;pass<5;pass++){
    for(let i=1;i<steps;i++){const d=angle(q[i-1],q[i]);if(d>cap)q[i]=sq(q[i-1],q[i],cap/d);}
    for(let i=steps-1;i>0;i--){const d=angle(q[i+1],q[i]);if(d>cap)q[i]=sq(q[i+1],q[i],cap/d);}
   }
   q.forEach((x,i)=>{frames[i][bone].rotation=x;});
  }
  cache.set(key,frames);
 }
 const x=Math.max(0,Math.min(steps,u*steps)),i=Math.min(steps-1,Math.floor(x));
 return blendPose(frames[i],frames[i+1],x-i);
}

function kelceV2PoseRaw(model,name,u){
 const v=poseRaw(model,model.clips.Idle,0),ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 if(u<=0||u>=1)return v;
 const get=n=>v[ids.get(n)],add=(x,y)=>x.map((a,i)=>a+y[i]),sub=(x,y)=>x.map((a,i)=>a-y[i]),scale=(x,s)=>x.map(a=>a*s),mix=(x,y,s)=>x.map((a,i)=>a+(y[i]-a)*s),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const axis=(i,a)=>{const q=[0,0,0,Math.cos(a/2)];q[i]=Math.sin(a/2);return q;},rotate=(q,x)=>{const p=mq(mq(q,norm([...x,0])),inv(q));return scale(p.slice(0,3),Math.hypot(...x));};
 function world(n){let i=ids.get(n),chain=[],m=I(),q=[0,0,0,1];while(i!==undefined){chain.unshift(i);i=parents.get(i);}for(const k of chain){const a=v[k];m=mul(m,trs(a.translation,a.rotation,a.scale));q=mq(q,a.rotation);}return {p:[m[12],m[13],m[14]],q};}
 function orient(n,q){const p=model.j.nodes[parents.get(ids.get(n))]?.name;get(n).rotation=p?mq(inv(world(p).q),q):q;}
 function swing(a,b){a=norm(a);b=norm(b);const d=clamp(dot(a,b),-1,1);if(d<-.99999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+d]);}
 function aim(n,c,to){const a=world(n),b=world(c);if(Math.hypot(...sub(to,a.p))<1e-6)return;orient(n,mq(swing(sub(b.p,a.p),sub(to,a.p)),a.q));}
 function solve(n,lower,end,target,pole,maxReach=.985){
  const A0=world(n),B0=world(lower),C0=world(end),A=A0.p,B=B0.p,C=C0.p,orig1=sub(B,A),orig2=sub(C,B),L1=Math.hypot(...orig1),L2=Math.hypot(...orig2),delta=sub(target,A),len=Math.hypot(...delta);if(len<1e-5)return;
  const ax=scale(delta,1/len),r=clamp(len,Math.abs(L1-L2)+.018,(L1+L2)*maxReach),goal=add(A,scale(ax,r)),pp=sub(pole,A);
  let perp=sub(pp,scale(ax,dot(pp,ax)));if(Math.hypot(...perp)<.01)perp=cross(ax,[0,0,1]);perp=norm(perp);
  const along=(L1*L1-L2*L2+r*r)/(2*r),height=Math.sqrt(Math.max(0,L1*L1-along*along)),elbow=add(A,add(scale(ax,along),scale(perp,height))),d1=sub(elbow,A),d2=sub(goal,elbow);
  // Parallel-transport the rest arm's bend plane onto the solved plane. This
  // avoids the 180-degree forearm twist caused by independently aiming bones.
  let baseNormal=cross(orig1,orig2),targetNormal=cross(d1,d2);
  if(Math.hypot(...baseNormal)<1e-5)baseNormal=cross(orig1,pp);
  if(Math.hypot(...targetNormal)<1e-5)targetNormal=cross(ax,perp);
  baseNormal=norm(baseNormal);targetNormal=norm(targetNormal);
  const aligned=(from,to,q)=>{const move=swing(from,to),b=norm(to),old=rotate(move,baseNormal),a=norm(sub(old,scale(b,dot(old,b)))),dest=norm(sub(targetNormal,scale(b,dot(targetNormal,b)))),angle=Math.atan2(dot(b,cross(a,dest)),clamp(dot(a,dest),-1,1)),roll=[...scale(b,Math.sin(angle/2)),Math.cos(angle/2)];return mq(mq(roll,move),q);};
  orient(n,aligned(orig1,d1,A0.q));orient(lower,aligned(orig2,d2,B0.q));
 }
 const rest={};for(const n of ['hand.R','hand.L','foot.R','foot.L','head','chest','pelvis','root'])rest[n]=world(n);
 const idle={r:rest['hand.R'].p,l:rest['hand.L'].p,h:[0,0,0],sp:[0,0,0],ch:[0,0,0],hd:[0,0,0],fr:[0,0,0],fl:[0,0,0],yaw:0};
 const C=15/35,K=.5/1.05,B=.5/.95;
 const S={
 // Short reception, pivot, stiff-arm drive, recover. Ball releases from right glove at C.
 TE_Seam_Buster:[[0,{}],[.13,{r:[-.29,2.16,.49],l:[.28,2.14,.50],h:[-.03,-.045,0],ch:[.08,-.14,0]}],[.27,{r:[-.26,2.18,.37],l:[.28,2.08,.42],h:[-.08,-.09,.03],sp:[.10,-.24,.04],ch:[-.04,-.22,0],fl:[.04,.025,.14]}],[C,{r:[-.46,2.31,.76],l:[.29,2.08,.34],h:[.045,-.10,.14],sp:[.10,.25,-.075],ch:[.10,.20,-.05],hd:[-.06,-.12,0],fl:[.06,0,.19]}],[.59,{r:[-.38,2.34,.68],l:[.30,1.92,.24],h:[.075,-.07,.16],sp:[.11,.32,-.06],ch:[.04,.18,0],fl:[.06,0,.19]}],[1,{}]],
 // Receive near the sternum, glance sideways, compact sidearm push without a QB windup.
 TE_Kelce_Lateral:[[0,{}],[.11,{r:[-.26,2.10,.43],l:[.27,2.11,.44],h:[0,-.035,0],ch:[.04,-.08,0]}],[.28,{r:[-.62,2.03,.14],l:[.22,2.08,.36],h:[-.05,-.06,.025],sp:[.05,-.19,.035],ch:[0,-.17,0],hd:[-.02,-.18,0]}],[C,{r:[-.53,2.13,.74],l:[.30,1.96,.30],h:[.06,-.045,.08],sp:[.04,.22,-.035],ch:[0,.27,-.02],hd:[-.02,.16,0]}],[.56,{r:[-.08,2.18,.71],l:[.45,1.86,.19],h:[.07,-.04,.07],sp:[.04,.30,-.015],ch:[0,.26,0]}],[1,{}]],
 // Foot plant, two hand extension, shoulder and hip drive at the existing contact frame.
 TE_Crack_Block:[[0,{}],[.20,{r:[-.50,2.10,.25],l:[.50,2.10,.25],h:[0,-.14,-.07],sp:[.21,0,0],ch:[.10,0,0],fr:[-.065,0,-.065],fl:[.065,0,.095]}],[C,{r:[-.37,2.25,.73],l:[.37,2.25,.73],h:[0,-.12,.14],sp:[.18,0,0],ch:[.12,0,0],fr:[-.065,0,-.065],fl:[.065,0,.095]}],[.62,{r:[-.44,2.14,.60],l:[.44,2.14,.60],h:[0,-.095,.14],sp:[.13,0,0],ch:[.07,0,0],fr:[-.065,0,-.065],fl:[.065,0,.095]}],[1,{}]],
 // One-hand high reception, landing with a coiled torso, lateral sling at C.
 TE_87_Special:[[0,{}],[.08,{r:[-.43,2.44,.45],l:[.49,2.15,.40],h:[0,-.13,0],sp:[.13,0,0]}],[.18,{r:[-.43,3.20,.33],l:[.42,2.55,.36],h:[-.07,.33,.04],sp:[-.10,-.12,.025],ch:[-.12,-.10,0],hd:[-.22,-.06,0],fr:[0,.30,-.05],fl:[0,.40,.12]}],[.30,{r:[-.62,2.30,.12],l:[.24,2.20,.43],h:[-.08,-.065,.04],sp:[.08,-.42,.025],ch:[0,-.34,.04],hd:[0,-.13,0],fl:[.04,.04,.15]}],[C,{r:[-.46,2.42,.79],l:[.45,2.03,.28],h:[.06,-.10,.14],sp:[.09,.40,-.06],ch:[.05,.33,0],hd:[-.02,.18,0],fl:[.05,0,.18]}],[.59,{r:[-.05,2.32,.69],l:[.49,1.82,.24],h:[.07,-.06,.13],sp:[.06,.42,-.055],ch:[.05,.31,0],fl:[.05,0,.18]}],[1,{}]],
 // Secure catch: hands cradle around contact, pull inward to chest, then release in idle.
 TE_Perfect_Catch:[[0,{}],[.23,{r:[-.34,2.12,.44],l:[.34,2.12,.44],h:[0,-.04,0],sp:[.06,0,0]}],[K,{r:[-.25,2.33,.64],l:[.25,2.33,.64],h:[0,-.075,.045],sp:[.10,0,0],hd:[.08,0,0]}],[.68,{r:[-.23,2.19,.34],l:[.23,2.19,.34],h:[0,-.12,-.04],sp:[.14,0,0],ch:[.055,0,0],hd:[.17,0,0]}],[.86,{r:[-.23,2.12,.34],l:[.23,2.12,.34],h:[0,-.04,0],hd:[.09,0,0]}],[1,{}]],
 // High catch: small load, one-handed leap, tuck into chest on landing.
 TE_High_Catch:[[0,{}],[.18,{r:[-.48,2.29,.40],l:[.43,2.03,.27],h:[0,-.13,0],sp:[.10,0,0],hd:[-.10,0,0]}],[K,{r:[-.36,3.20,.34],l:[.42,2.55,.38],h:[-.04,.32,.04],sp:[-.11,-.08,.025],ch:[-.10,0,0],hd:[-.24,-.055,0],fr:[0,.29,-.04],fl:[0,.37,.07]}],[.68,{r:[-.27,2.35,.35],l:[.30,2.14,.38],h:[-.035,-.065,.03],sp:[.08,0,0],hd:[.10,0,0]}],[.86,{r:[-.25,2.17,.34],l:[.29,2.12,.32],h:[0,-.03,0],hd:[.10,0,0]}],[1,{}]],
 // A planted parallel palms deflection, no hold, quick withdrawal.
 TE_Hand_Block:[[0,{}],[.20,{r:[-.51,2.09,.29],l:[.51,2.09,.29],h:[0,-.10,-.04],sp:[.16,0,0],fr:[-.04,0,0],fl:[.04,0,0]}],[B,{r:[-.42,2.27,.69],l:[.42,2.27,.69],h:[0,-.09,.08],sp:[.12,0,0],ch:[.07,0,0],fr:[-.04,0,0],fl:[.04,0,0]}],[.70,{r:[-.48,2.08,.43],l:[.48,2.08,.43],h:[0,-.075,.06],sp:[.10,0,0]}],[1,{}]],
 // Different from hand block: absorb toward the chest, redirect with both forearms.
 TE_Block_Return:[[0,{}],[.18,{r:[-.37,2.24,.46],l:[.37,2.24,.46],h:[-.035,-.08,-.045],sp:[.07,-.13,0]}],[.30,{r:[-.32,2.19,.33],l:[.32,2.17,.36],h:[-.06,-.14,-.065],sp:[.11,-.20,0],ch:[.04,-.08,0]}],[C,{r:[-.30,2.35,.73],l:[.42,2.28,.70],h:[.055,-.10,.10],sp:[.13,.24,-.02],ch:[.07,.10,0],fl:[.035,0,.11]}],[.60,{r:[-.21,2.34,.66],l:[.45,2.19,.54],h:[.075,-.06,.11],sp:[.09,.24,-.04],ch:[.06,.16,0],fl:[.035,0,.11]}],[1,{}]],
 // Entrance: distinct draw, aim, loose the imaginary arrow, then hands down.
 Kelce_Bow_Arrow:[[0,{}],[.15,{r:[-.33,2.13,.33],l:[.35,2.18,.38],h:[0,-.035,0],ch:[0,.10,0]}],[.34,{r:[.03,2.48,.40],l:[.89,2.62,.32],h:[-.025,-.025,0],sp:[-.055,.18,0],ch:[-.02,.28,0],hd:[-.12,.42,0]}],[.58,{r:[-.38,2.62,.28],l:[.97,2.66,.29],h:[-.03,-.015,0],sp:[-.07,.24,0],ch:[-.035,.30,-.035],hd:[-.12,.46,0]}],[.69,{r:[-.53,2.68,.05],l:[.94,2.69,.29],h:[-.03,-.015,0],sp:[-.06,.25,0],ch:[-.03,.31,-.03],hd:[-.12,.46,0]}],[.83,{r:[-.45,2.31,.16],l:[.76,2.40,.25],ch:[0,.16,0],hd:[-.06,.21,0]}],[1,{}]],
 };
 const dir=(model.evadeDir||1)<0?-1:1;
 if(name==='TE_Spin_Dodge'){
  // Spin in place while the movement engine retains the actual lateral distance.
  S[name]=[[0,{}],[.18,{r:[-.32,2.12,.42],l:[.32,2.12,.42],h:[dir*.06,-.16,0],sp:[.22,0,dir*.09],yaw:dir*.22}],[.38,{r:[-.25,2.15,.34],l:[.26,2.15,.33],h:[dir*.13,-.08,.02],sp:[.18,0,dir*.06],yaw:dir*2.0,fr:[0,.08,-.08],fl:[0,.025,.08]}],[.62,{r:[-.28,2.16,.36],l:[.27,2.15,.34],h:[dir*.13,-.07,0],sp:[.12,0,-dir*.07],yaw:dir*4.65,fl:[0,.08,-.07],fr:[0,.02,.07]}],[.82,{r:[-.43,1.96,.27],l:[.42,1.95,.26],h:[dir*.05,-.09,0],sp:[.10,0,0],yaw:dir*6.18}],[1,{yaw:dir*Math.PI*2}]];
 }
 if(name==='Kelce_Chicken_Head'||name==='Kelce_Cha_Cha'){
  const chicken=name==='Kelce_Chicken_Head',keys=[[0,{}],[.14,{r:[-.58,2.11,.31],l:[.58,2.11,.31],h:[0,-.075,0],sp:[.07,0,0]}]];
  for(let i=0;i<7;i++){
   const t=.18+i*.102,s=i%2?-1:1,step=i%3===1?.105:.05;
   keys.push([t,chicken?{r:[-.55,2.14+s*.12,.35],l:[.55,2.14-s*.12,.35],h:[s*.065,-.06-(i%2)*.05,0],sp:[.09,s*.075,s*.09],ch:[.04,s*.13,-s*.08],hd:[i%2?-.13:.19,s*.06,s*.025],fr:[-s*.025,i%2?step:0,.035],fl:[s*.025,i%2?0:step,-.035]}:
    {r:[-.43+s*.13,2.03+s*.13,.35],l:[.44+s*.13,2.03-s*.13,.36],h:[s*.13,-.045-(i%2)*.035,0],sp:[.045,s*.13,s*.07],ch:[.01,s*.16,-s*.06],hd:[-.05,s*.075,0],fr:[-s*.12,i%2?step:0,.025],fl:[s*.12,i%2?0:step,-.025]}]);
  }
  keys.push([.91,{r:[-.40,1.97,.26],l:[.40,1.97,.26],h:[0,-.03,0]}],[1,{}]);S[name]=keys;
 }
 let keys=S[name];if(!keys)return v;const a=keys.findLastIndex(k=>k[0]<=u),A=keys[a],D=keys[Math.min(keys.length-1,a+1)],p=ease((u-A[0])/Math.max(.001,D[0]-A[0])),state={};
 for(const k of Object.keys(idle)){let x=A[1][k]??idle[k],y=D[1][k]??idle[k];state[k]=Array.isArray(x)?mix(x,y,p):x+(y-x)*p;}
 // Root yaw stays visual: the battle arena's movement/energy model owns displacement.
 get('root').rotation=mq(axis(1,state.yaw),get('root').rotation);
 const rq=axis(1,state.yaw),root=rest.root.p,wrap=x=>add(root,rotate(rq,sub(x,root)));
 get('pelvis').translation=add(get('pelvis').translation,state.h);
 for(const [n,k] of [['spine','sp'],['chest','ch'],['head','hd']]){
  let bone=get(n);for(let i=0;i<3;i++)bone.rotation=mq(bone.rotation,axis(i,state[k][i]));
 }
 // Fit the feet to ground-contact targets, and preserve the local foot orientation during the plant.
 for(const [s,k,sgn] of [['R','fr',-1],['L','fl',1]]){
  const f='foot.'+s,tar=wrap(add(rest[f].p,state[k]));solve('thigh.'+s,'shin.'+s,f,tar,wrap([sgn*.39,.91,.85]),.999);orient(f,mq(rq,rest[f].q));
 }
 for(const [s,k,sgn] of [['R','r',-1],['L','l',1]]){
  const target=wrap(state[k]);const original=world('forearm.'+s).p,amount=ease(Math.hypot(...sub(target,wrap(rest['hand.'+s].p)))/.25);const pole=mix(original,wrap([sgn*1.07,1.96,-.25]),amount);solve('upper_arm.'+s,'forearm.'+s,'hand.'+s,target,pole,.98);
 }
 return blendPose(poseRaw(model,model.clips.Idle,0),v,ease(Math.min(u/.10,(1-u)/.10)));
}

function introPose(model,name,u){
 if(model.j.extras?.jayoTightEnd&&(name.startsWith("TE_")||["Kelce_Bow_Arrow","Kelce_Chicken_Head","Kelce_Cha_Cha"].includes(name)))return kelceV2Pose(model,name,u);
 const v=poseRaw(model,model.clips.Idle,0),ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),up=new Map();model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>up.set(k,i)));
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const world=n=>{let i=typeof n==='number'?n:ids.get(n),chain=[],m=I(),q=[0,0,0,1];while(i!==undefined){chain.unshift(i);i=up.get(i);}for(const k of chain){const a=v[k];m=mul(m,trs(a.translation,a.rotation,a.scale));q=mq(q,a.rotation);}return {m,q,p:[m[12],m[13],m[14]]};};
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},hold=(a,b,c,d)=>ease((u-a)/(b-a))*(1-ease((u-c)/(d-c)));
 function rot(n,x,y,z){const a=v[ids.get(n)];if(!a)return;for(const [i,k] of [[0,x],[1,y],[2,z]]){const q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);a.rotation=mq(a.rotation,q);}}
 // Turn bone n in the world so that `from` moves k of the way to `to`.
 function turn(n,from,to,k){
  const a=norm(from),b=norm(to),c=Math.max(-1,Math.min(1,dot(a,b)));let x=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];if(Math.hypot(...x)<1e-5)return;x=norm(x);
  const half=Math.acos(c)*k/2,q=[...x.map(e=>e*Math.sin(half)),Math.cos(half)],bone=v[ids.get(n)],p=world(up.get(ids.get(n))).q;bone.rotation=mq(mq(mq(inv(p),q),p),bone.rotation);
 }
 const aim=(n,child,to,k)=>{const a=world(n).p,b=world(child).p;turn(n,b.map((x,i)=>x-a[i]),to,k);};
 const arm=(s,upper,fore,k)=>{aim('upper_arm.'+s,'forearm.'+s,upper,k);aim('forearm.'+s,'hand.'+s,fore,k);};
 // The bat or racket is fixed to the right hand.
 const bat=(to,k)=>{if(model.hasBat)turn('hand.R',batReach(model,world('hand.R').q),to,k);};
 // Roll a bone about its own length.
 const twist=(n,child,angle)=>{const a=world(n),b=world(child).p,x=norm(b.map((e,i)=>e-a.p[i])),q=[...x.map(e=>e*Math.sin(angle/2)),Math.cos(angle/2)],bone=v[ids.get(n)],p=world(up.get(ids.get(n))).q;bone.rotation=mq(mq(mq(inv(p),q),p),bone.rotation);};
 const beat=(at,w)=>Math.max(0,1-Math.abs(u-at)/w);
 if(name.startsWith('TE_')){
  const load=hold(.01,.18,.23,.43),contact=hold(.18,.43,.53,.98),active=Math.max(load,contact);
  const catchMove=name==='TE_Perfect_Catch',block=name==='TE_Hand_Block',two=name==='TE_Crack_Block'||name==='TE_Block_Return';
  const hip=v[ids.get('pelvis')];
  if(catchMove||block||two){
   const k=catchMove?hold(.02,.46,.75,.99):block?hold(.02,.52,.64,.99):contact,draw=catchMove?hold(.47,.69,.80,.99):0;
   rot('spine',.10*k,0,0);rot('chest',.08*k,0,0);rot('head',.06*k,0,0);
   for(const [side,x] of [['L',1],['R',-1]]){
    const upper=[x*(catchMove?.20:.42),-.15+.12*draw,.96-.27*draw],fore=[-x*(catchMove?.38:.10),catchMove?.32+.50*draw:.06,.92-.55*draw];
    arm(side,upper,fore,k);rot('thigh.'+side,-.10*k,0,0);rot('shin.'+side,.20*k,0,0);rot('foot.'+side,-.10*k,0,0);
   }
  }else{
   const special=name==='TE_87_Special',chip=name==='TE_Chip_Release',wind=load*(1-contact);
   rot('spine',-.08*wind+.13*contact,-.22*wind+.14*contact,0);rot('chest',-.09*wind+.11*contact,-.30*wind+.22*contact,0);
   arm('R',[-.48-.20*wind,(special?.22:chip?-.20:.04)+.48*wind,.82-1.18*wind],[.10,.24+.70*wind,.96-.70*wind],active);
   arm('L',[.58,-.20,.75],[-.26,.42,.85],Math.min(1,active*.85));
   rot('thigh.L',-.15*active,0,0);rot('shin.L',.27*active,0,0);rot('foot.L',-.12*active,0,0);
  }
 }else if(name==='Kelce_Glove_Clap'||name==='Kelce_87_Flex'||name==='Kelce_First_Down_Win'){
  const k=hold(.01,.20,.77,.99),pulse=ease(beat(.34,.11))+ease(beat(.57,.11));
  if(name==='Kelce_Glove_Clap'){for(const [side,x] of [['L',1],['R',-1]])arm(side,[x*(.65-.40*pulse),-.17,.76],[-x*(.42+.40*pulse),.26,.78],k);}
  else{arm('R',[-.62,.48+.30*pulse,.25],[-.10,.96,.20],k);arm('L',[.65,name==='Kelce_First_Down_Win'?.11:.54,.55],name==='Kelce_First_Down_Win'?[.56,.22,.79]:[.08,.98,.14],k);rot('head',-.10*k,.12*k,0);rot('chest',-.09*k,.14*k,0);}
 }else if(name==='Bolt_Lightning_Win'||name==='Richardson_Crown_Win'||name==='Tiger_Fist_Pump_Win'){
  // These three distinct showcase poses are grounded, with local joint rotations
  // and rig-relative arm directions. No limb scaling or gameplay displacement.
  const k=hold(.02,.22,.82,.99),pulse=ease(beat(.43,.17))+.55*ease(beat(.67,.12));
  if(name==='Bolt_Lightning_Win'){
   rot('chest',-.05*k,.29*k,-.16*k);rot('head',-.10*k,.26*k,-.09*k);
   arm('L',[.73,.66,.08],[.73,.66,.08],k);
   arm('R',[-.70,.13,.28],[.64,.69,.21],k);
  }else if(name==='Richardson_Crown_Win'){
   rot('spine',-.035*k,-.19*k,.055*k);rot('chest',-.05*k,-.22*k,.07*k);
   rot('head',-.085*k,.20*k,.055*pulse);
   arm('R',[-.70,.39+.22*pulse,.31],[.40,.81,.24],k);
   arm('L',[.40,-.78,.26],[-.71,.12,.54],k);
  }else{
   // Tiger's approved club attachment is never changed. Animate the free left
   // arm and a restrained torso nod; the selector transfers motion onto upright idle.
   rot('chest',.04*k-.07*pulse,.055*k,0);rot('head',.09*k-.15*pulse,0,0);
   arm('L',[.54,-.20+.56*pulse,.51],[-.16,.96,.19],k);
  }
 }else if(name.endsWith('_Win')){
  // Up in a third of a second, then two pumps per loop, so the end meets the start of the loop.
  const k=ease((u-.02)/.20),pump=u>1/3?.5-.5*Math.cos((u-1/3)*Math.PI*6):0,jump=Math.sin(Math.PI*Math.max(0,Math.min(1,(u-.05)/.22))),hip=v[ids.get('pelvis')];
  hip.translation=[hip.translation[0],hip.translation[1]+.30*jump+.03*pump,hip.translation[2]];
  for(const s of ['L','R']){rot('thigh.'+s,-.35*jump,0,0);rot('shin.'+s,.75*jump,0,0);}
  rot('spine',-.07*k,0,0);rot('chest',-.09*k-.04*pump,0,0);
  if(name==='Kohli_Win'){
   rot('head',-.12*k,.10*k,0);arm('R',[-.62,.78,.12],[-.12,1,.10],k);bat([-.18,1,.05],k);arm('L',[.86,.42+.30*pump,.22],[.12,1,.18],k);
  }else if(name==='Van_Dijk_Win'){
   rot('head',-.14*k-.06*pump,0,0);for(const [s,x] of [['L',1],['R',-1]])arm(s,[x*.90,.02+.14*pump,.22],[x*.42,.88+.16*pump,.30],k);
  }else if(name==='Alcaraz_Win'){
   // Racket up in one hand, the other cupped at his ear to hear the crowd.
   rot('head',-.08*k,.10*k,(.07+.05*pump)*k);arm('R',[-.62,.70+.12*pump,.16],[.06,1,.16],k);bat([.62,.80,.10],k);arm('L',[.90,.34,.26],[-.62,.72-.06*pump,-.06],k);
  }else if(name==='Ronaldo_Win'){
   // Leans toward the crowd with his right hand at his ear, listening; his left fist beats in front of his shoulder.
   rot('head',-.05*k,-.20*k,-.16*k-.04*pump);arm('R',[-.80,.16,.30],[.60,.80,-.02],k);arm('L',[.72,-.50+.12*pump,.36],[-.22,.86,.40],k);
  }else if(name==='James_Win'){
   // Lowers a crown onto his own head, then holds it there. The hands stay beside the face, never in front of it.
   const set=ease((u-.12)/.20);rot('head',-.10*k,0,0);for(const [s,x] of [['L',1],['R',-1]])arm(s,[x*(.86+.06*set),.62-.34*set+.08*pump,.02],[-x*(.10+.42*set),1,.06],k);
  }else if(name==='Barkley_Win'){
   // Right fist up, arm bent. Then his end zone dance from the snow game: bent low, knees high, arms swinging wide, a step every quarter second.
   // Three swings per loop, and back to the raised fist.
   const s=u*3,d=ease((s-1)/.16)*(1-ease((s-2.52)/.18)),f=((s-1)/.52+2)%1,step=Math.sin(2*Math.PI*f),up=k*(1-d);
   const swing=keys=>{const i=Math.floor(f*3)%3,q=ease(f*3-Math.floor(f*3)),a=keys[i],b=keys[(i+1)%3];return a.map((x,j)=>x.map((y,n)=>y+(b[j][n]-y)*q));};
   const mix=(a,b)=>a.map((x,i)=>x+(b[i]-x)*d);
   hip.translation=[hip.translation[0],hip.translation[1]+d*(.07*Math.abs(step)-.02),hip.translation[2]];
   for(const [n,l] of [['L',Math.max(0,step)],['R',Math.max(0,-step)]]){rot('thigh.'+n,-1.05*l*d,0,0);rot('shin.'+n,1.35*l*d,0,0);rot('foot.'+n,.25*l*d,0,0);}
   rot('spine',.30*d,.16*step*d,-.06*d);rot('chest',.28*d,.22*step*d,-.08*d-.05*step*d);rot('head',-.16*up-.34*d,-.18*step*d,.06*d);
   // Each swing: both arms wide, then right elbow back and left hand in front, then right arm down and left arm flung out.
   const R=swing([[[-.74,-.60,.05],[-.26,-.55,.70]],[[-.72,-.22,-.55],[-.20,.12,.95]],[[-.42,-.85,.20],[-.05,-.92,.38]]]),L=swing([[[.74,-.55,.30],[.22,-.62,.70]],[[.66,-.28,.66],[-.62,.16,.70]],[[.72,.18,.62],[.34,.66,.60]]]);
   arm('R',mix([-.72,.70+.06*pump,.10],R[0]),mix([-.10,1,.10],R[1]),k);arm('L',mix([.80,-.52,.36],L[0]),mix([-.88,.34,.46-.34*pump],L[1]),k);
  }else if(name==='Nadal_Win'){
   // Leans back and roars, racket hand and free fist both pumping beside his head. Written right-handed, like every pose here.
   rot('spine',-.10*k,0,0);rot('head',-.10*k,0,-.06*pump*k);arm('R',[-.66,.24+.12*pump,.20],[.02,1,.18],k);bat([.80,.62,.10],k);arm('L',[.76,.08+.34*pump,.34],[-.16,1,.20],k);
  }else if(name==='Donnarumma_Win'){
   rot('head',-.12*k,0,0);for(const [s,x] of [['L',1],['R',-1]])arm(s,[x*.86,.50+.22*pump,.12],[x*.34,1,.14],k);
  }else{
   rot('head',-.10*k,0,0);for(const [s,x] of [['L',1],['R',-1]]){arm(s,[x*.88,.42+.34*pump,.12],[x*.16,1,.14],k);twist('forearm.'+s,'hand.'+s,-x*.95*k);twist('hand.'+s,'grip.'+s,-x*.62*k);}
  }
 }else if(name==='Haaland_Flex'){
  const k=hold(.02,.24,.80,.98),pump=ease(beat(.42,.13))+ease(beat(.66,.13));
  rot('spine',-.10*k-.05*pump,0,0);rot('chest',-.10*k-.08*pump,0,0);rot('head',.05*k,.30*hold(.30,.44,.56,.70)-.30*hold(.56,.70,.80,.96),0);
  for(const [s,x] of [['L',1],['R',-1]]){arm(s,[x*.95,.18+.22*pump,.10],[-x*(.22+.26*pump),1,.12],k);twist('forearm.'+s,'hand.'+s,-x*.95*k);twist('hand.'+s,'grip.'+s,-x*.62*k);aim('hand.'+s,'grip.'+s,[-x*.75,.66,0],.6*k);} // fists curl in toward the head
 }else if(name==='Kohli_Bat_Raise'){
  const k=hold(.02,.28,.80,.98),pump=ease(beat(.46,.12))+ease(beat(.68,.12));
  rot('spine',-.08*k,0,0);rot('chest',-.08*k,0,0);rot('head',-.22*k,0,0);
  arm('R',[-.62,.76,.16],[-.02,1,.12],k);bat([-.76,.64,.06],k);arm('L',[.80,-.30+.30*pump,.35],[.20,1,.30],k);
 }else if(name==='Van_Dijk_Arms_Folded'){
  const k=hold(.02,.26,.82,.98),nod=ease(beat(.52,.12))+.6*ease(beat(.72,.09));
  rot('spine',-.05*k,0,0);rot('chest',-.06*k,0,0);rot('head',-.10*k+.30*nod,0,0);
  arm('L',[.42,-.66,.65],[-.87,.13,.48],k);arm('R',[-.42,-.61,.71],[.83,.18,.53],k);
 }else if(name==='Tennis_Intro'||name==='Baseball_Intro'){
  // Swings the racket or bat loose, left and right, then points it at the opponent.
  // The hand remains close to its neutral wrist orientation; the shoulder and forearm carry the silhouette.
  const k=hold(.02,.24,.80,.98),point=ease((u-.50)/.14)*(1-ease((u-.80)/.16)),swing=(ease(beat(.20,.12))-ease(beat(.38,.12)))*(1-point);
  rot('spine',.06*k,.10*point+.14*swing,0);rot('head',-.05*k,-.10*swing,0);arm('R',[-.42-.14*swing,-.68+.42*point,.44+.38*point],[.10-.32*swing,.08+.08*point,.98],k);bat([.10-.65*swing,.80-.35*point,.72+.25*point],k);arm('L',[.72,-.62,.20],[-.30,-.10,.85],k*.7);
  const idleHand=poseRaw(model,model.clips.Idle,0)[model.j.nodes.findIndex(n=>n.name==='hand.R')].rotation,hand=v[model.j.nodes.findIndex(n=>n.name==='hand.R')];let handQ=hand.rotation;if(dot(idleHand,handQ)<0)handQ=handQ.map(x=>-x);hand.rotation=norm(idleHand.map((x,i)=>x+(handQ[i]-x)*.72));
 }else if(name==='Golf_Intro'){
  const k=hold(.02,.24,.80,.98),point=ease((u-.50)/.14)*(1-ease((u-.80)/.16));
  rot('spine',.04*k,.06*point,0);rot('head',-.04*k,-.06*point,0);arm('R',[-.46,-.18+.22*point,.78],[.02,.22+.18*point,.98],k);bat([.04,.34+.18*point,.84+.12*point],k);arm('L',[.58,-.52,.20],[-.28,-.10,.78],k*.65);
 }else if(name==='Track_Intro'){
  const k=hold(.02,.23,.78,.98),drive=ease(beat(.48,.20));
  rot('spine',.25*k,0,0);rot('chest',.14*k,0,0);rot('head',-.12*k,0,0);
  arm('R',[-.28,-.65,-.52],[.08,.18,.98],k);arm('L',[.26,-.62,.60],[.12,.70,.60],k);
  rot('chest',-.12*drive,.17*drive,0);
 }else if(name==='Soccer_Intro'){
  const k=hold(.02,.24,.80,.98),wave=Math.sin((u-.24)*Math.PI*6)*hold(.22,.32,.70,.82);
  rot('chest',-.05*k,.10*k,0);rot('head',-.05*k,0,.05*k);arm('L',[.70,.68,.15],[.10+.45*wave,1,.10],k);
 }else if(name==='Basketball_Intro'){
  // Right fist to the heart twice, then one arm straight up.
  const k=hold(.02,.18,.82,.98),up=ease((u-.50)/.14),thump=ease(beat(.27,.06))+ease(beat(.41,.06));
  rot('spine',-.05*k*up,0,0);rot('chest',-.06*k*up+.05*thump,0,0);rot('head',(-.22*up+.08*thump)*k,0,0);
  arm('R',[-.45*(1-up)-.30*up,-.80*(1-up)+.92*up,.42+.16*thump-.30*up],[.80*(1-up)-.02*up,.44*(1-up)+up,.42+.30*(1-thump)*(1-up)-.34*up],k);arm('L',[.55,-.82,.12],[.10,-.90,.45],k*.7);
 }else if(name==='Cricket_Intro'){
  const k=hold(.02,.28,.74,.98);
  rot('spine',.05*k,.10*k,0);arm('R',[-.35,-.25,.95],[.05,.06,1],k);bat([.05,.22,1],k);rot('head',-.04*k,0,0);
 }else if(name==='Gridiron_Intro'){
  // The first down signal: the arm comes up, then chops down to point straight ahead.
  const k=hold(.02,.22,.80,.98),chop=ease((u-.38)/.10);
  rot('spine',.06*k*chop,.12*k*chop,0);rot('head',-.05*k,-.08*k*chop,0);arm('R',[-.42+.24*chop,.62-.62*chop,.30+.66*chop],[.02,1-.98*chop,.10+.90*chop],k);arm('L',[.72,-.66,.20],[-.55,-.30,.62],k*.6);
 }else if(name==='Kohli_Bat_Twirl'){
  // One full turn of the bat beside him, clear of his face, then it stops dead, pointing at the opponent.
  const k=hold(.0,.18,.84,1),spin=ease((u-.14)/.44)*Math.PI*2,point=ease((u-.54)/.12);
  rot('chest',-.05*k,-.10*k,0);arm('R',[-.80+.35*point,-.30+.20*point,.50+.35*point],[-.25+.25*point,.55-.40*point,.80+.20*point],k);
  const a=Math.PI/2+spin,ring=[-.50*Math.cos(a),Math.sin(a),.86*Math.cos(a)];bat(ring.map((x,i)=>x*(1-point)+[.05,.30,1][i]*point),k);arm('L',[.70,-.55,.10],[-.55,-.35,.60],k*.8);
 }
 return v;
}
function choreoPose(model,c,t){
 if(c.tightEnd||c.intro||c.win)return introPose(model,c.procedural,Math.max(0,Math.min(1,t/c.duration)));
 const name=c.procedural,u=Math.max(0,Math.min(1,t/(c.duration||1))),wave=Math.sin(Math.PI*2*u),ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const env=Math.sin(Math.PI*u),entry=1-ease(u),ready=ease(u),contact=15/24;
 let v=c.base?pose(model,model.clips[c.base],Math.min(t,model.clips[c.base].duration),true):poseRaw(model,model.clips.Idle,0);
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>v[ids.get(n)],mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function rot(n,x,y,z){const a=get(n);if(!a)return;for(const [i,k] of [[0,x],[1,y],[2,z]]){const q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);a.rotation=mq(a.rotation,q);}}
 function jointY(n){let k=ids.get(n),chain=[];while(k!==undefined){chain.unshift(k);k=parents.get(k);}let m=I();for(const i of chain){const a=v[i];m=mul(m,trs(a.translation,a.rotation,a.scale));}return m[13];}
 const floor=Math.min(jointY('foot.L'),jointY('foot.R')),hip=get('pelvis');
 const crouch=(a)=>{for(const side of ['L','R']){rot('thigh.'+side,-.28*a,0,0);rot('shin.'+side,.51*a,0,0);rot('foot.'+side,-.20*a,0,0);}rot('spine',.34*a,0,0);rot('chest',.12*a,0,0);};
 const batCarry=(a,w=0)=>{if(model.hasBat){rot('upper_arm.R',(.38-.22*w)*a,0,-.38*a);rot('forearm.R',-.16*a,0,0);rot('hand.R',(.25-.12*w)*a,0,-.46*a);}};
 const arms=(a,w=0)=>{rot('upper_arm.L',(-.54+.35*w)*a,0,.16*a);rot('forearm.L',-.52*a,0,0);if(!model.hasBat){rot('upper_arm.R',(-.50-.35*w)*a,0,-.16*a);rot('forearm.R',-.48*a,0,0);}else batCarry(a,w);};
 // The approved shared motions use each Meshy rig's joint lengths and actual foot anchors.
 if(c.retargetRevision&&useRetargetMotion(model)){
  if(name==='Backward_Dodge')return backwardSpringPose(model,v,u);
  if(name==='Capture_Ready')return plantedCaptureReady(model,v,u);
  if(name==='Capture_Control'){const r=model.clips.Capture_Ready;return plantedCaptureControl(model,pose(model,r,r.duration,true),u);}
  if(name==='Failed_Rally')return desperateRallyReach(model,v,u);
  if(name==='Arena_Entrance')return confidentArenaEntrance(model,v,t,c.duration);
  if(name==='Switch_Out'||name==='Switch_In')return explosiveSwitchPose(model,v,t,c.duration,name);
  if(name==='Victory')return explosiveVictory(model,v,t,c.duration);
  if(name==='Defeat')return emotionalDefeat(model,v,t,c.duration);
 }
 // Track athletes use sprint biomechanics and a JAYO kinetic impulse, never a soccer kick.
 if(c.sportSpec?.sport==='track'){
   const st=c.sportSpec.style,prep=st==='ready'||st==='control',dodge=['flash','afterimage','recovery'].includes(st);
   const rich=model.athlete?.id==='women-track-shacarri-richardson',ult=['cyclone','nitro'].includes(st);
   const far=['topSpeed','finish'].includes(st),close=['velocity','mirage'].includes(st);
   const phase=prep?ready:Math.sin(Math.PI*u),s=Math.sin(2*Math.PI*(u*(rich?2.35:1.8)-.12));
   const load=Math.sin(Math.PI*Math.min(1,u/.38))*(u<.38?1:0);
   const release=Math.max(0,1-Math.abs(u-contact)/.19),bounce=(.04+.04*Math.abs(s))*phase;
   const stride=(far?1.10:close?.62:ult?1.0:.89)*phase;
   const dir=(st==='mirage'||st==='afterimage'||st==='nitro')?-1:1;
   rot('spine',(.35*phase+.18*load)-.22*release,0,dir*(dodge?.24:.10)*phase);
   rot('chest',.15*phase,(ult?.70:.26)*dir*release+(rich?.18:.10)*s*phase,dir*.08*phase);
   rot('neck',-.11*phase,0,0);rot('head',-.09*phase,.07*s*phase,0);
   if(dodge){rot('pelvis',0,dir*.24*phase,dir*.13*phase);rot('chest',-.18*phase,dir*.30*phase,0);}
   for(const [side,k] of [['L',s],['R',-s]]){
     const sign=side==='L'?1:-1,front=Math.max(0,k),back=Math.max(0,-k);
     rot('thigh.'+side,(-1.10*front+.58*back)*stride-.22*load,0,dodge?sign*.24*phase:sign*.04*phase);
     rot('shin.'+side,(.16+1.0*front+.30*back)*stride+.38*load,0,0);rot('foot.'+side,-.23*front*stride,0,0);
     rot('upper_arm.'+side,(.85*k-.32*release)*stride,sign*(ult?.45:.10)*release,sign*(.14+.35*release)*phase);
     rot('forearm.'+side,-(.56+.28*back)*phase+.32*release,0,0);
   }
   if(prep){crouch(.45*phase);arms(.65*phase);}
   if(hip){const lowest=Math.min(jointY('foot.L'),jointY('foot.R'));hip.translation=[hip.translation[0],hip.translation[1]+Math.max(-.35,Math.min(.35,floor-lowest+bounce)),hip.translation[2]];}
   return v;
 }
 // Sport-separated windup and rally choreography. Arm/bat and foot contact
 // at the authored keyframe are never changed; only the loading and recovery
 // silhouettes receive extra motion. No change to root X/Z, target or clock.
 if(c.sportSpec){
   const spec=c.sportSpec,cricket=spec.sport==='cricket';
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   if(c.base){
    if(reduced||Math.abs(t-contact)<1e-7)return v;
    const before=t<contact,p=before?t/contact:(t-contact)/Math.max(.001,c.duration-contact);
    const a=Math.sin(Math.PI*Math.max(0,Math.min(1,p)));
    const power=spec.style==='ultimate'?1.28:spec.style==='power'?1.08:spec.style==='return'?.78:.86,k=power*a;
    if(cricket){
      // Bat is bound to the right-hand joint. Preserve arm/wrist grip geometry
      // from the authored stroke, and coil the whole upper body as one unit.
      const low=spec.style==='sweep',drive=spec.style==='drive'||spec.style==='return';
      rot('pelvis',low?.13*k:.04*k,(before?-.20:.18)*k,0);
      rot('spine',(before?(low?.32:.11):.15)*k,(before?-.18:.20)*k,0);
      rot('chest',(before?-.10:.12)*k,(before?-.32:.36)*k,(before?-.13:.11)*k);
      if(low){rot('thigh.L',-.24*k,0,.08*k);rot('shin.L',.30*k,0,0);}
      else if(!drive){rot('thigh.R',.13*k,0,-.05*k);rot('shin.R',.18*k,0,0);}
      // A composed head and balanced lead leg read as a real batting setup.
      rot('neck',-.06*k,(before?.10:-.08)*k,0);
    }else{
      const header=spec.style==='header',curve=spec.style==='curve';
      rot('pelvis',0,(before?-.29:.31)*k,(before?-.11:.10)*k);
      rot('spine',(before?(header?-.31:-.16):.20)*k,(curve?.20:.10)*k,0);
      rot('chest',(before?-.13:.17)*k,(before?-.23:.24)*k,.08*k);
      if(header){rot('thigh.L',-.19*k,0,0);rot('thigh.R',-.19*k,0,0);rot('shin.L',.25*k,0,0);rot('shin.R',.23*k,0,0);}
      else{rot('thigh.R',(before?.30:-.18)*k,0,0);rot('shin.R',(before?.34:.12)*k,0,0);rot('foot.R',-.10*k,0,0);}
      rot('upper_arm.L',(before?-.32:.18)*k,0,.27*k);rot('upper_arm.R',(before?.24:-.20)*k,0,-.22*k);
    }
   }else{
    if(reduced)return v;
    const a=spec.phase==='ready'?ready:Math.min(1,ease(u*3.7));
    if(cricket){
      // Receive with the compact authored drive preparation rather than
      // the generic hand catch. The bat never detaches from its grip.
      const loaded=pose(model,model.clips.Cover_Drive,spec.phase==='ready'?.18:.27);
      v=blendPose(v,loaded,(spec.phase==='ready'?.68:.90)*a);
      rot('spine',.07*a,-.12*a,0);rot('chest',.09*a,-.14*a,0);
      rot('thigh.L',-.09*a,0,0);rot('shin.L',.15*a,0,0);
    }else{
      // One planted leg and a light elevated trapping foot, arms as balance.
      rot('thigh.L',-.16*a,0,.04*a);rot('shin.L',.28*a,0,0);
      rot('thigh.R',-(spec.phase==='ready'?.36:.67)*a,0,-.12*a);
      rot('shin.R',.36*a,0,0);rot('foot.R',-.22*a,0,0);
      rot('pelvis',0,-.18*a,-.08*a);rot('spine',.20*a,0,.11*a);
      rot('upper_arm.L',-.24*a,0,.42*a);rot('upper_arm.R',.18*a,0,-.39*a);
      rot('forearm.L',-.24*a,0,0);rot('forearm.R',-.29*a,0,0);
    }
   }
   // Restore original support height (including original header jump height).
   const h=get('pelvis'),lowest=Math.min(jointY('foot.L'),jointY('foot.R'));
   if(h)h.translation=[h.translation[0],h.translation[1]+Math.max(-.35,Math.min(.30,floor-lowest)),h.translation[2]];
   return v;
 }
 // Exact authored release for both derived attacks. Only the anticipatory
 // silhouette and follow-through differ from the underlying attack.
 if(name==='Rally_Return'||name==='Ultimate_Attack'){
   if(Math.abs(t-contact)<1e-7||matchMedia('(prefers-reduced-motion: reduce)').matches)return v;
   const phase=t<contact?t/contact:(t-contact)/Math.max(.001,c.duration-contact),a=Math.sin(Math.PI*Math.max(0,Math.min(1,phase)));
   const big=name==='Ultimate_Attack',f=big?1:.65;
   rot('spine',(t<contact?-.27:.20)*a*f,.20*a*f,0);rot('chest',(t<contact?-.20:.12)*a*f,-.30*a*f,.13*a*f);
   rot('upper_arm.L',-(big?.68:.48)*a,0,.18*a);rot('forearm.L',-.25*a,0,0);
   if(!model.hasBat)rot('upper_arm.R',.25*a,0,-.12*a);
   return v;
 }
 // Glancing and failed returns that cause damage preserve the exact
 // region-specific reaction and its corrective frames, adding only an
 // early flinch or a defensive recoil accent.
 if(c.base){
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return v;
   const a=Math.sin(Math.PI*Math.min(1,u/.35))*.65;
   rot('spine',(name.startsWith('Deflect')||name==='Glancing_Deflect'?-.18:.22)*a,0,.12*model.evadeDir*a);
   rot('chest',.13*a,-.25*model.evadeDir*a,0);
   if(!model.hasBat)rot('upper_arm.L',-.22*a,0,.18*a);
   return v;
 }
 if(name==='Forward_Run'||name==='Backpedal'||name==='Arena_Entrance'||name==='Switch_In'||name==='Switch_Out'){
   const walking=name==='Arena_Entrance'||name==='Switch_In'||name==='Switch_Out',a=walking?env:.88,back=name==='Backpedal',w=walking?Math.sin(4*Math.PI*u):wave;
   rot('spine',(back?-.20:.32)*a,0,.045*w*a);rot('chest',.07*a,.13*w*a,0);
   // Haaland backpedal: head and neck briefly recoil on alternate steps.
   // The pulse resolves to the original pose between steps without changing
   // footwork, root travel, cadence, or attack/defense timing.
   if(back&&(model.athlete?.id===HAALAND||model.j.extras?.jayoRetarget)){const bob=Math.pow(Math.abs(w),1.35);rot('neck',-.12*bob,0,0);rot('head',-.15*bob,0,0);}

   for(const [side,k] of [['L',w],['R',-w]]){const highKnee=name==='Forward_Run'&&(model.athlete?.id===HAALAND||model.j.extras?.jayoRetarget),f=Math.max(0,k),b=Math.max(0,-k);rot('thigh.'+side,(back?.58:highKnee?-1.58:-1.02)*f*a+(back?-.62:.56)*b*a,0,0);rot('shin.'+side,(.10+(highKnee?1.15:.84)*f+.42*b)*a,0,0);rot('foot.'+side,-.24*f*a,0,0);
    if(side==='L'||!model.hasBat){rot('upper_arm.'+side,(highKnee?1.00:.62)*k*a,0,(side==='L'?.09:-.09)*a);rot('forearm.'+side,-(highKnee?.57+.17*b:.48)*a,0,0);}}
   batCarry(a,-w);
 }else if(name==='Brake_Stop'&&(model.athlete?.id===HAALAND||model.j.extras?.jayoRetarget)){
   // Both heels plant at once, feet close and toes up. The motion resolves to
   // the ready stance without changing the original brake clock.
   const a=Math.sin(Math.PI*u),plant=Math.sin(Math.PI*Math.min(1,u*1.2));
   brakeHeelPose(model,v,plant);
   rot('spine',-.38*a,0,0);rot('chest',-.32*a,.035*a,0);
   rot('neck',.12*a,0,0);rot('head',.06*a,0,0);
   rot('upper_arm.L',-.55*a,0,.40*a);rot('upper_arm.R',-.40*a,0,-.40*a);
   rot('forearm.L',-.55*a,0,0);rot('forearm.R',-.48*a,0,0);
   return v;
 }else if(name==='Pivot_Plant'||name==='Brake_Stop'||name==='Backward_Dodge'){
   const a=name==='Backward_Dodge'?env:Math.sin(Math.PI*Math.min(1,u*1.35));crouch(.70*a);
   const k=name==='Pivot_Plant'?1:name==='Backward_Dodge'?.8:0;
   rot('pelvis',0,.33*model.evadeDir*a*k,-.10*model.evadeDir*a*k);rot('chest',name==='Backward_Dodge'?-.56*a:-.23*a,-.18*model.evadeDir*a*k,0);
   rot('thigh.L',-.28*a,0,.16*a);rot('thigh.R',.16*a,0,-.12*a);arms(.66*a);
 }else if(name==='Capture_Ready'||name==='Capture_Control'){
   const a=name==='Capture_Ready'?ready:Math.min(1,ease(u*4));crouch(.60*a);
   rot('chest',.16*a,0,0);arms(a);if(!model.hasBat){rot('upper_arm.L',-.22*a,0,-.15*a);rot('upper_arm.R',-.22*a,0,.15*a);}
   if(name==='Capture_Control'){rot('spine',-.18*a,0,0);rot('forearm.L',-.40*a,0,0);if(!model.hasBat)rot('forearm.R',-.40*a,0,0);}
 }else if(name==='Knockdown'&&model.j.extras?.jayoGolf){
  // Golf reaction: sink into a low, one-sided brace, keep the club grip and
  // return to the starting stance. The shared floor alignment below holds
  // the lowest foot at its starting height.
  crouch(2.15*env);rot('spine',.40*env,0,.23*env);rot('chest',.16*env,0,.16*env);
  rot('head',.20*env,0,0);rot('upper_arm.L',-.95*env,0,.45*env);
  rot('forearm.L',-.42*env,0,0);rot('upper_arm.R',1.35*env,0,-1.8*env);
 }else if(model.j.extras?.jayoGolf&&["Head_Clutch","Arm_Grab","Limp","Body_Recoil","Body_Shield"].includes(name)){
  crouch(.5*env);rot("spine",.35*env,0,.22*env);rot("chest",.18*env,0,0);if(name==="Head_Clutch"){rot("upper_arm.L",-1.3*env,0,.35*env);rot("forearm.L",-1.2*env,0,0);}else if(name==="Arm_Grab"){rot("upper_arm.L",-.9*env,0,.5*env);rot("forearm.L",-1.1*env,0,0);}else if(name==="Limp"){rot("thigh.L",-.32*env,0,0);rot("shin.L",.65*env,0,0);}else arms(.5*env);
 }else if(name==='Failed_Rally'){
   crouch(.65*env);rot('spine',.38*env,0,.18*env*model.evadeDir);arms(.75*env,wave);
 }else if(name==='Recover_Energy'&&useRecoverEnergy(model)){
   return recoverEnergyPose(model,v,t,c.duration);
 }else if(name==='Light_Fatigue'||name==='Recover_Energy'){
   const a=name==='Light_Fatigue'?.18*(.6+.4*Math.sin(Math.PI*2*u)):.80*env;
   crouch(a);rot('neck',.18*a,0,0);rot('upper_arm.L',.18*a,0,.20*a);if(!model.hasBat)rot('upper_arm.R',.18*a,0,-.20*a);else batCarry(.40*a);
   if(name==='Light_Fatigue'&&useRetargetMotion(model)){
    // One smooth breath per established 1.4-second beat. Chest rises on
    // inhale, shoulders follow, then head nods slightly later on exhale.
    // Upper body only: keep the original athletic base, feet and cadence.
    const air=.5-.5*wave,late=.5-.5*Math.sin(2*Math.PI*(u-.09));
    const chest=get('chest');chest.translation=[...chest.translation];
    chest.translation[1]+=.14*air-.035;chest.translation[2]+=.035*(air-.5);
    rot('spine',.065*(1-air)-.035*air,0,0);
    rot('chest',.075*(1-air)-.13*air,0,0);
    for(const side of ['L','R']){
     if(recoverEquipmentHand(model)===side)continue;
     const sign=side==='L'?1:-1,shoulder=get('upper_arm.'+side);
     shoulder.translation=[...shoulder.translation];shoulder.translation[1]+=.025*air;
     rot('upper_arm.'+side,.065*(1-air)-.028*air,0,sign*(.045+.055*air));
     rot('forearm.'+side,.13+.055*(1-air),0,0);
    }
    rot('neck',.055*(1-late)-.04*late,0,0);
    rot('head',.09*(1-late)-.04*late,0,0);
   }
 }else if(name==='Victory'){
   const a=Math.min(1,ease(u*3)),pump=.15*Math.sin(u*Math.PI*5);
   rot('spine',-.13*a,0,0);rot('upper_arm.L',(-1.7+pump)*a,0,.28*a);rot('forearm.L',-.68*a,0,0);
   if(!model.hasBat){rot('upper_arm.R',(-1.48-pump)*a,0,-.27*a);rot('forearm.R',-.68*a,0,0);}else batCarry(.9*a,-.7);
 }else if(name==='Defeat'){
   crouch(.78*ready);rot('neck',.42*ready,0,0);rot('head',.22*ready,0,0);rot('upper_arm.L',.18*ready,0,.08*ready);batCarry(.4*ready);
 }
 if(hip){const lowest=Math.min(jointY('foot.L'),jointY('foot.R'));hip.translation=[hip.translation[0],hip.translation[1]+Math.max(-.5,Math.min(.35,floor-lowest)),hip.translation[2]];}
 return v;
}

// Review candidate: a compact, athletic soccer ready stance. Preserve the
// original boot locations and boot orientation using two-bone IK.
// Recover V3: original approved two-breath choreography, adapted to shared Meshy bones.
// No legacy vertex-index palm morphs are applied to a different mesh.
function recoverEquipmentHand(model){
 const sport=model.athlete?.sport;
 if(model.j.extras?.jayoFourRelease&&!model.hasBat)return null;
 if(model.hasBat||model.racket||['cricket','tennis','baseball','golf'].includes(sport))return 'R'; // canonical right grip; skeleton() mirrors left-handers
 return null;
}
function useRecoverEnergy(model){return !!model.j?.extras?.jayoRetarget&&!matchMedia('(prefers-reduced-motion: reduce)').matches;}
function recoverEnergyAmount(t,d){const u=Math.max(0,Math.min(1,t/d)),e=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};return e(u/.14)*(1-e((u-.86)/.14));}

function recoverEnergyPose(model,idle,t,duration){
 const amount=recoverEnergyAmount(t,duration);if(amount<1e-7)return idle;
 const values=poseRaw(model,model.clips.Idle,0).map(v=>({translation:[...v.translation],rotation:[...v.rotation],scale:[...v.scale]}));
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n,poseValues=values){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=poseValues[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}








 const rotate=(q,p)=>{const x=q.slice(0,3),v=cross(x,p);return add(p,add(scale(v,2*q[3]),scale(cross(x,v),2)));};
 function rot(n,x,y,z){const v=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mq(v.rotation,q);}}
 const u=t/duration,p=Math.max(0,Math.min(1,(u-.14)/.72)),air=Math.sin(2*Math.PI*p)**2;
 // Stand taller and expand through the chest on the breath. Resolve both
 // original foot anchors so the visual never moves the battle position.
 // Retargeted rigs have different leg and mesh proportions. Leave pelvis and both feet untouched.
 rot('spine',-.16-.035*air,0,0);rot('chest',-.10-.07*air,0,0);
 get('chest').translation[1]+=.12*air;
 rot('neck',-.045-.025*air,0,0);rot('head',-.045+.025*air,0,0);
 const head=world('head'),width=Math.hypot(...sub(world('upper_arm.L').p,world('upper_arm.R').p)),proportion=Math.max(.78,Math.min(1.28,width/.66)),point=p=>add(head.p,rotate(head.q,scale(p,proportion)));
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,upper='upper_arm.'+side,fore='forearm.'+side,hand='hand.'+side;
  // Keep the equipment-bearing hand down. Retargeted props are fused to the hand.
  if(recoverEquipmentHand(model)===side)continue;
  get(upper).translation[1]+=.018*air;
  // Each palm rests at the side/back of the skull; elbows point wide.
  const wrist=point([sign*.255,.15,-.12]),pole=point([sign*.90,-.10,.03]);
  // A mismatched bind skeleton can be unable to fold an arm toward the head
  // (e.g. an anomalously long upper-arm joint). Preserve its rest arm instead
  // of forcing an extreme elbow angle. The other arm and both breaths still run.
  const A=world(upper).p,B=world(fore).p,C=world(hand).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B)),reach=Math.hypot(...sub(wrist,A));
  if(Math.abs(L1-L2)>.55||reach<Math.abs(L1-L2)+.03){get(upper).translation[1]-=.018*air;continue;}
  solve(upper,fore,hand,wrist,pole);
  const axis=norm(sub(world(hand).p,world(fore).p)),ideal=norm(rotate(head.q,[-sign*.70,.53,-.25])),y=norm(add(scale(axis,.67),scale(ideal,.33)));
  const out=norm(rotate(head.q,[sign*.48,.24,-.84])),z=norm(sub(out,scale(y,dot(out,y))));
  let q=world(hand).q;q=mq(swing(rotate(q,[0,1,0]),y),q);
  const from=rotate(q,[sign,0,0]),roll=Math.atan2(dot(cross(from,z),y),Math.max(-1,Math.min(1,dot(from,z))));
  q=mq([...scale(y,Math.sin(roll/2)),Math.cos(roll/2)],q);
  const rest=model.j.nodes[ids.get(hand)].rotation||[0,0,0,1],desiredFore=mq(q,inv(rest));
  orient(fore,mq(swing(rotate(desiredFore,[0,1,0]),axis),desiredFore));orient(hand,q);
  const v=get(hand),deg=2*Math.acos(Math.min(1,Math.abs(dot(rest,v.rotation))))*180/Math.PI;
  if(deg>28){const r=dot(rest,v.rotation)<0?v.rotation.map(x=>-x):v.rotation;v.rotation=norm(rest.map((x,i)=>x+(r[i]-x)*28/deg));}
 }
 return blendPose(idle,values,amount);
}

function explosiveSidestep(model,values,t,dir){
 if(t<=0||t>=1)return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}

 // Step-touch: lead boot fires out, trailing boot pushes off and follows.
 // Preserve the original one-second duration and mid-dodge 0.57-unit hip offset.
 const ease=(a,b)=>{let q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q);};
 const arc=(a,b)=>t>a&&t<b?Math.sin(Math.PI*(t-a)/(b-a)):0;
 const anticipate=ease(0,.065)*(1-ease(.065,.16));
 const shifted=ease(.075,.29)*(1-ease(.65,.94));
 const leadOut=.77*ease(.07,.22)-.20*ease(.22,.40)-.57*ease(.78,.97);
 const trailOut=.57*ease(.19,.35)-.57*ease(.64,.80);
 const leadLift=.48*arc(.07,.22)+.42*arc(.78,.97);
 const trailLift=.40*arc(.19,.35)+.47*arc(.64,.80);
 const outEffort=arc(.065,.29),inEffort=arc(.64,.94),effort=Math.max(outEffort,inEffort),sink=.13*anticipate+.11*shifted+.115*effort;
 function rot(n,x,y,z){let v=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mq(v.rotation,q);}}
 const rest={};for(const n of ['foot.L','foot.R','shin.L','shin.R'])rest[n]=world(n);
 const hip=get('pelvis');hip.translation=add(hip.translation,[dir*(.57*shifted-.09*anticipate),-sink,.22*shifted]);
 const lean=shifted*.11+outEffort*.27-inEffort*.35-anticipate*.13;
 rot('pelvis',0,.12*dir*shifted,-.10*dir*(outEffort-inEffort));rot('spine',.11*shifted,0,-dir*lean);
 rot('chest',0,-.10*dir*shifted,-.07*dir*(outEffort-inEffort));rot('neck',-.06*shifted,0,.08*dir*lean);
 const lead=dir>0?'L':'R',trail=dir>0?'R':'L';
 for(const [sd,step,lift] of [[lead,leadOut,leadLift],[trail,trailOut,trailLift]]){
  const sign=sd==='L'?1:-1,foot='foot.'+sd,shin='shin.'+sd,thigh='thigh.'+sd,p=rest[foot].p;
  const goal=[p[0]+dir*step,p[1]+lift,p[2]+.22*Math.max(0,step/.57)];
  solve(thigh,shin,foot,goal,add(rest[shin].p,[sign*.03,0,.62]));
  const pitch=-.20*(lift/.48),q=[Math.sin(pitch/2),0,0,Math.cos(pitch/2)];orient(foot,mq(q,rest[foot].q));
 }
 rot('upper_arm.'+lead,-.50*outEffort+.37*inEffort,0,(lead==='L'?.24:-.24)*effort);
 rot('upper_arm.'+trail,.37*outEffort-.50*inEffort,0,(trail==='L'?.26:-.26)*effort);
 rot('forearm.'+lead,-.35*effort,0,0);rot('forearm.'+trail,-.28*effort,0,0);
 return values;
}

function brakeHeelPose(model,values,plant){
 if(!(model.athlete?.id===HAALAND||model.j.extras?.jayoRetarget)||plant<1e-7)return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}
 const rest={};for(const n of ['foot.L','foot.R','shin.L','shin.R'])rest[n]=world(n);
 const hip=get('pelvis');hip.translation=add(hip.translation,[0,-.025*plant,-.065*plant]);
 const lift=-.48*plant,q=[Math.sin(lift/2),0,0,Math.cos(lift/2)];
 for(const sd of ['L','R']){
  const sign=sd==='L'?1:-1,foot='foot.'+sd,shin='shin.'+sd,thigh='thigh.'+sd;
  const p=rest[foot].p,target=[p[0]+(sign*.22-p[0])*plant,p[1]+.055*plant,p[2]+.30*plant];
  solve(thigh,shin,foot,target,add(rest[shin].p,[sign*.02,0,.65]));
  orient(foot,mq(q,rest[foot].q));
 }
 return values;
}
function athleticIdleCandidate(model,values,t){
 if(model.j.extras?.jayoGolf||!(model.athlete?.id===HAALAND||model.j.extras?.jayoRetarget))return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}
 function rot(n,x,y,z){let v=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mq(v.rotation,q);}}
 const rest={};for(const n of ['foot.L','foot.R','shin.L','shin.R'])rest[n]=world(n);
 const beat=model.clips.Idle.idleBeat||model.clips.Idle.duration||1;
 const variation=model.clips.Idle.idleBeat ? .94+.06*Math.cos(Math.PI*2*t/(3*beat)) : 1;
 const breath=Math.sin(Math.PI*2*t/beat)*variation;
 const hip=get('pelvis');hip.translation=add(hip.translation,[0,-.115-.012*breath,-.045]);
 rot('pelvis',.035,0,0);rot('spine',.12+.015*breath,0,0);rot('chest',.065,0,0);rot('neck',-.065,0,0);rot('head',-.045,0,0);
 for(const sd of ['L','R']){
  const sign=sd==='L'?1:-1,foot='foot.'+sd,shin='shin.'+sd,thigh='thigh.'+sd;
  solve(thigh,shin,foot,rest[foot].p,add(rest[shin].p,[sign*.10,0,.53]));orient(foot,rest[foot].q);
  if(!model.hasBat){rot('upper_arm.'+sd,-.16,0,sign*.065);rot('forearm.'+sd,-.38-.018*breath,0,0);}
 }
 return values;
}
// V6 presentation choreography: a grounded asymmetric wicket celebration,
// bat-carry acknowledgements and receiver poses. No bone scaling, weapon transfer,
// or change to combat timings. Hands are baked sculpts; don't imply finger animation.
function featuredWinPose(model,c,t){
 const armed=model.hasBat,rest=model.j.nodes.map(n=>({translation:[...(n.translation||[0,0,0])],rotation:[...(n.rotation||[0,0,0,1])],scale:[...(n.scale||[1,1,1])]}));
 const idle=armed?poseRaw(model,model.clips.Idle,0):rest, v=idle.map(a=>({translation:[...a.translation],rotation:[...a.rotation],scale:[...a.scale]}));
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>v[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const x=v[k];m=mul(m,trs(x.translation,x.rotation,x.scale));q=mq(q,x.rotation);}return {p:[m[12],m[13],m[14]],q};}
 function swing(a,b){a=norm(a);b=norm(b);const d=Math.max(-1,Math.min(1,dot(a,b)));return d<-.999?[...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0]:norm([...cross(a,b),1+d]);}
 function orient(n,q){const p=model.j.nodes[parents.get(ids.get(n))]?.name;get(n).rotation=p?mq(inv(world(p).q),q):q;}
 function aim(n,child,target){const a=world(n),b=world(child);orient(n,mq(swing(sub(b.p,a.p),sub(target,a.p)),a.q));}
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},u=Math.max(0,Math.min(1,t/c.duration)),env=smooth(u/.18)*smooth((1-u)/.2);
 if(env<1e-7)return idle;
 const kind=c.featuredWin,side=armed?'L':kind==='bowler-response'?'L':'R',sign=side==='L'?1:-1;
 const pump=Math.sin(Math.PI*2*Math.max(0,Math.min(1,(u-.18)/.64))),shape=kind==='bowler-salute'?[.43,.53,.26]:kind==='bowler-response'?[.29,.04,.43]:kind==='judge-salute'?[.65,.38,.20]:kind==='betts-salute'?[.48,.17,.48]:kind==='receiver-flex'?[.54,.31,.12]:[.61,.03,.38];
 function rotate(n,x,y,z){for(const [i,k] of [[0,x],[1,y],[2,z]]){const q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);get(n).rotation=mq(get(n).rotation,q);}}
 rotate('chest',-.055*env,sign*(kind==='bowler-response'?.22:.13)*env,sign*.045*env);
 rotate('head',-.065*env,sign*.12*env,0);
 const A=world('upper_arm.'+side).p,B=world('forearm.'+side).p,C=world('hand.'+side).p,op=world('upper_arm.'+(side==='L'?'R':'L')).p;
 const width=Math.hypot(...sub(A,op)),arm='upper_arm.'+side,elbow='forearm.'+side,hand='hand.'+side,l1=Math.hypot(...sub(B,A)),l2=Math.hypot(...sub(C,B));
 const target=add(A,[sign*width*shape[0],width*(shape[1]+.09*pump),width*shape[2]]),delta=sub(target,A),d=Math.max(Math.abs(l1-l2)+.055,Math.min(l1+l2-.055,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,d));
 const pole=add(A,[sign*width*.8,-width*.45,width*.04]),pv=sub(pole,A),perp=norm(sub(pv,scale(axis,dot(axis,pv)))),along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));
 aim(arm,elbow,add(A,add(scale(axis,along),scale(perp,h))));aim(elbow,hand,goal);
 // The sculpt's palm stays attached to wrist; no invented finger closure.
 const mixed=blendPose(idle,v,env);if(armed&&idle.jayoDualGrip)mixed.jayoDualGrip=Math.max(0,1-env*4)*idle.jayoDualGrip;return mixed;
}

function poseRaw(model,sourceClip,t){if(sourceClip.approvedMotion)return approvedMotionPose(sourceClip,t);if(sourceClip.featuredWin)return featuredWinPose(model,sourceClip,t);if(sourceClip.headReach)return headReachPose(model,sourceClip,t);if(sourceClip.retargetRevision&&sourceClip.legacy&&!useRetargetMotion(model))return poseRaw(model,sourceClip.legacy,t/sourceClip.duration*sourceClip.legacy.duration);if(sourceClip.cosmetic&&sourceClip.retargetRevision&&['Victory','Arena_Entrance'].includes(sourceClip.base)&&sourceClip.legacy?.channels?.length)return poseRaw(model,sourceClip.legacy,t/sourceClip.duration*sourceClip.legacy.duration);if(sourceClip.choreo)return choreoPose(model,sourceClip,t);if(sourceClip.procedural)return evadePose(model,sourceClip.procedural,t);let j=model.j,values=j.nodes.map(n=>({translation:[...(n.translation||[0,0,0])],rotation:[...(n.rotation||[0,0,0,1])],scale:[...(n.scale||[1,1,1])]})),ids=new Map(j.nodes.map((n,i)=>[n.name,i]));const idleKeys=sourceClip===model.clips.Idle&&sourceClip.idleBeat?idleLoopKeys(model,t):null;for(let c of sourceClip.channels){let name=model.j.nodes[c.node].name,i=ids.get(name);if(i!==undefined){
 if(!idleKeys)values[i][c.path]=sample(c,t);
 else{const [a,b,w]=idleKeys,p=sample(c,a);if(w<=0)values[i][c.path]=p;else{let q=sample(c,b);if(c.path==='rotation'&&dot(p,q)<0)q=q.map(x=>-x);const v=p.map((x,k)=>x+(q[k]-x)*w);values[i][c.path]=c.path==='rotation'?norm(v):v;}}
 }}if(sourceClip===model.clips.Idle&&!model.j.extras?.jayoFourRelease)values=athleticIdleCandidate(model,values,t);const result=model.lefty?flip(model,values):values;if(sourceClip.dualGrip)result.jayoDualGrip=1;return result;}
// A rig-space head clutch with a free left hand. Start from the authored
// equipment-carry idle, orient the elbow outward, and target beside the head
// rather than through the skull. The right-hand equipment chain is untouched.
function headReachPose(model,c,t){
 const v=poseRaw(model,model.clips.Idle,0),ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>v[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const x=v[k];m=mul(m,trs(x.translation,x.rotation,x.scale));q=mq(q,x.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const d=Math.max(-1,Math.min(1,dot(a,b)));if(d<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+d]);};
 function aim(n,child,target){const a=world(n),b=world(child),p=model.j.nodes[parents.get(ids.get(n))]?.name,q=mq(swing(sub(b.p,a.p),sub(target,a.p)),a.q);get(n).rotation=p?mq(inv(world(p).q),q):q;}
 const s=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},u=Math.max(0,Math.min(1,t/c.duration)),env=s(u/.23)*s((1-u)/.25);
 if(env<=0)return v;
 if(v.jayoDualGrip)v.jayoDualGrip*=Math.max(0,1-env*4);
 function turn(n,x,y,z){for(const [i,k] of [[0,x],[1,y],[2,z]]){const q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);get(n).rotation=mq(get(n).rotation,q);}}
 turn('spine',.25*env,0,.06*env);turn('chest',.14*env,0,.05*env);turn('head',.10*env,0,-.08*env);
 const upper='upper_arm.L',lower='forearm.L',end='hand.L',A=world(upper).p,B=world(lower).p,C=world(end).p,R=world('upper_arm.R').p,H=world('head').p;
 const l1=Math.hypot(...sub(B,A)),l2=Math.hypot(...sub(C,B)),width=Math.hypot(...sub(A,R)),side=norm(sub(A,R));
 const near=add(H,add(scale(side,width*(c.tightGrip?.21:.27)),[0,width*(c.tightGrip?.085:.11),width*.035])),target=near,original=[...get(upper).rotation],originalElbow=[...get(lower).rotation];
 const delta=sub(target,A),dist=Math.max(Math.abs(l1-l2)+.015,Math.min(l1+l2-.015,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,dist));
 const pole=add(A,add(scale(side,width*.7),[0,-width*.28,-width*.08])),pv=sub(pole,A),perp=norm(sub(pv,scale(axis,dot(pv,axis))));
 const along=(l1*l1-l2*l2+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 aim(upper,lower,add(A,add(scale(axis,along),scale(perp,height))));aim(lower,end,goal);
 // Blend the solved rotations, not an underconstrained moving wrist target:
 // the elbow pole is stable even when a nearly straight arm begins the reach.
 for(const [n,rest] of [[upper,original],[lower,originalElbow]]){let q=get(n).rotation;if(dot(rest,q)<0)q=q.map(x=>-x);get(n).rotation=norm(rest.map((x,i)=>x+(q[i]-x)*env));}
 return v;
}
// Anatomical two-bone cradle: wrists land high across the torso, elbows
// point down/out instead of curling both fists toward the hips.
function chestCradle(model,values,idle,amount,kind='arm'){
 if(amount<=0)return;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parents.set(c,i)));
 const v=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,f)=>a.map(x=>x*f),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 const rotate=(q,p)=>{const u=q.slice(0,3),a=cross(u,p);return add(p,add(scale(a,2*q[3]),scale(cross(u,a),2)));};
 function world(n,arr=values){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const j of chain){const a=arr[j];m=mul(m,trs(a.translation,a.rotation,a.scale));q=mq(q,a.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const d=Math.max(-1,Math.min(1,dot(a,b)));if(d<-.999){let x=norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));return [...x,0];}return norm([...cross(a,b),1+d]);};
 const chest=world('chest'),point=p=>add(chest.p,rotate(chest.q,p));
 const names=['upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'];
 // Start arms from the relaxed bind-aligned idle rather than the curled
 // legacy clip. Use an eased mix of the new solution for every joint.
 const original=names.map(n=>[...v(n).rotation]);
 for(const n of names)v(n).rotation=[...idle[ids.get(n)].rotation];
 function aim(n,child,target){const a=world(n),b=world(child),parent=model.j.nodes[parents.get(ids.get(n))]?.name;const q=mq(swing(sub(b.p,a.p),sub(target,a.p)),a.q);v(n).rotation=parent?mq(inv(world(parent).q),q):q;}
 function arm(side,targetLocal,poleLocal){
  const upper='upper_arm.'+side,fore='forearm.'+side,hand='hand.'+side;
  const S=world(upper).p,E=world(fore).p,W=world(hand).p,L1=Math.hypot(...sub(E,S)),L2=Math.hypot(...sub(W,E)),target=point(targetLocal),delta=sub(target,S),d=Math.max(.08,Math.min(L1+L2-.025,Math.hypot(...delta))),axis=norm(delta);
  const D=add(S,scale(axis,d)),pole=sub(point(poleLocal),S),perp=norm(sub(pole,scale(axis,dot(pole,axis)))),a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a)),elbow=add(S,add(scale(axis,a),scale(perp,h)));
  aim(upper,fore,elbow);aim(fore,hand,D);
  // Align the fist with the forearm, without inheriting extreme wrist curl.
  const palm=world(hand),foreWorld=world(fore),direction=norm(sub(palm.p,foreWorld.p)),handQ=mq(swing(rotate(palm.q,[0,1,0]),direction),palm.q);
  const local=mq(inv(foreWorld.q),handQ),old=v(hand).rotation,q=dot(old,local)<0?local.map(x=>-x):local;v(hand).rotation=norm(old.map((x,i)=>x+(q[i]-x)*.65));
 }
 // Forward/outward elbow poles keep the entire joint clear of the vinyl torso.
 // Different wrist heights/depths keep the two fists apart at midline.
 arm('L',[-.10,.31,.45],[1.1,-.42,.65]);
 if(!model.hasBat)arm('R',[.06,.20,.50],[-1.1,-.46,.66]);
 else{const base=world('hand.R',idle),parent=world('forearm.R');v('hand.R').rotation=mq(inv(parent.q),base.q);}
 names.forEach((n,i)=>{const a=original[i],b=v(n).rotation,q=dot(a,b)<0?b.map(x=>-x):b;v(n).rotation=norm(a.map((x,k)=>x+(q[k]-x)*amount));});
}
// Anime accent poses: amplify the authored anticipation and follow-through,
 // but keep the exact release/contact keyframe, root position, timing and scale.
 const attackNames=['Cannon_Shot','Curve_Shot','Rocket_Header','Six_Smash','Cover_Drive','Sweep_Strike'];
 function animeAttackPose(model,sourceClip,raw,t){
 if(model.j.extras?.jayoGolf)return raw;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!attackNames.some(n=>sourceClip===model.clips[n]))return raw;
  const dur=sourceClip.duration||1,contact=15/24;
  const phase=t<=contact?t/contact:(t-contact)/Math.max(.001,dur-contact);
  const accent=Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,phase))),.72);
  if(accent<.00001)return raw;
  const neutral=poseRaw(model,sourceClip,0);
  for(let i=0;i<model.j.nodes.length;i++){
   const name=model.j.nodes[i].name||'',torso=/^(pelvis|spine|chest|neck)$/.test(name),limb=/^(upper_arm|forearm|thigh|shin)\.[LR]$/.test(name);
   if(!torso&&!limb)continue;
   let q=raw[i].rotation,b=neutral[i].rotation;
   if(dot(q,b)<0)b=b.map(x=>-x);
   const angle=2*Math.acos(Math.min(1,Math.abs(dot(q,b))));
   if(angle<.0001)continue;
   // 65% stronger torso shaping; 30% stronger limb follow-through, with modest anatomical limits.
   const extra=accent*Math.min(torso?.65:.30,(torso?.34:.22)/angle);
   raw[i].rotation=norm(q.map((v,k)=>v+(v-b[k])*extra));
  }
  return raw;
 }
 function pose(model,sourceClip,t,canonical=false){
 if(sourceClip.approvedMotion)return approvedMotionPose(sourceClip,t);
 if(sourceClip.part){const v=pose(model,sourceClip.part,model.athlete?.id==='women-tennis-coco-gauff'?Math.min(sourceClip.part.duration,t*Math.max(1,sourceClip.part.duration*.60/Math.max(.1,sourceClip.duration-.24))):t,canonical),k=Math.min(1,(sourceClip.duration-t)/.24);return k>=1?v:blendPose(poseRaw(model,model.clips.Idle,0),v,k<=0?0:k*k*(3-2*k));}
 let raw=poseRaw(model,sourceClip,t);
 if(model.athlete?.id==='men-baseball-mookie-betts'&&sourceClip===model.clips.Betts_Intro){
  // Separate Betts' free-arm salute from Judge's two-handed bat raise.
  const w=Math.sin(Math.PI*Math.max(0,Math.min(1,t/sourceClip.duration)))**2;
  for(const [name,axis,angle] of [['upper_arm.L',2,.42],['forearm.L',0,-.36]]){
   const bone=raw[model.j.nodes.findIndex(n=>n.name===name)],q=bone.rotation,r=[0,0,0,Math.cos(angle*w/2)];r[axis]=Math.sin(angle*w/2);
   bone.rotation=norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
  }
 }
 // One-shot showcase dances ease back to the declared loop frame instead
 // of snapping from a neutral final frame into a held salute.
 if(sourceClip.win&&sourceClip.loop>0&&(sourceClip.featuredWin||['Kelce_Chicken_Head','Kelce_Cha_Cha','Tiger_Fist_Pump_Win','Bolt_Lightning_Win','Richardson_Crown_Win'].includes(sourceClip.procedural)||['Serena_Win','Yao_Win'].includes(sourceClip.base))){
  const k=Math.max(0,Math.min(1,(t-sourceClip.duration+.40)/.40));
  if(k>0)raw=blendPose(raw,poseRaw(model,sourceClip,sourceClip.loop),k*k*(3-2*k));
 }
 if(model.j.extras?.jayoFourRelease&&!sourceClip.procedural&&!sourceClip.choreo){if(sourceClip.dualGrip)raw.jayoDualGrip=true;return raw;}
 const arm=sourceClip===model.clips.Arm_Grab,limp=sourceClip===model.clips.Limp;
 if(arm||limp){const f=Math.max(0,Math.min(1,t/(sourceClip.duration||1))),envelope=Math.min(1,f/.22,(1-f)/.22),idle=poseRaw(model,model.clips.Idle,0);chestCradle(model,raw,idle,envelope*envelope*(3-2*envelope),arm?'arm':'leg');}
 const values=animeAttackPose(model,sourceClip,raw,t);
 if(model.athlete?.id===KEEPER){for(const i of model.skin.joints){const name=model.j.nodes[i].name;if(!/^hand\.[LR]$/.test(name))continue;const base=model.j.nodes[i].scale||[1,1,1];values[i].scale=values[i].scale.map((v,k)=>Math.min(v,base[k]*1.65));}}
 if(sourceClip.hurdle){const i=model.j.nodes.findIndex(n=>n.name==='pelvis'),rest=model.j.nodes[i].translation[0],p=values[i].translation,high=model.j.nodes[i].translation[1],up=p[1]-high;values[i].translation=[rest+(p[0]-rest)*Math.min(1,Math.abs(model.evadeDir)),high+(up>0?up*(model.hurdleRise??1):up),p[2]];}
 const name=sourceClip.procedural||Object.keys(model.clips).find(n=>model.clips[n]===sourceClip);
 return !canonical&&mirrorClip(model,name)?(model.j.extras?.jayoRetarget?flip(model,values):window.JAYOSportMotion.mirrorPose(model.j.nodes,values)):values;
}
function blendPose(a,b,f){const result=b.map((v,i)=>{let u=a[i];let q=v.rotation;if(dot(u.rotation,q)<0)q=q.map(x=>-x);return{translation:u.translation.map((x,k)=>x+(v.translation[k]-x)*f),rotation:norm(u.rotation.map((x,k)=>x+(q[k]-x)*f)),scale:u.scale.map((x,k)=>x+(v.scale[k]-x)*f)}});const grip=(Number(a.jayoDualGrip)||0)*(1-f)+(Number(b.jayoDualGrip)||0)*f;if(grip>0)result.jayoDualGrip=grip;return result;}
// Sustained fatigue is presentation only: preserve the authored reactions and use a
// compact, grounded single-leg hop built on the same shared bone hierarchy.
// How much a fighter favours one leg, 0 to 1. A leg injury shows from the first hit; anyone low on health ends up on one leg,
// wherever they were hit, and still holds their arm, head or side.
const limpOf=(region,hp,floor=0)=>{const low=Math.min(1,Math.max(0,(48-hp)/16));return hp<=0?0:region==='leg'?Math.max(low,Math.min(1,Math.max(floor,(65-hp)/30))):low;};
function useRetargetMotion(model){return !!model.j?.extras?.jayoRetarget&&!matchMedia('(prefers-reduced-motion: reduce)').matches;}
function backwardSpringPose(model,values,t){
 if(t<=0||t>=1)return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}

 const ease=(a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
 const arc=(a,b)=>t>a&&t<b?Math.sin(Math.PI*(t-a)/(b-a)):0;
 const load=ease(0,.10)*(1-ease(.10,.21)),air=arc(.115,.84);
 const retreat=ease(.11,.45)*(1-ease(.76,1)),land=ease(.73,.87)*(1-ease(.87,1));
 const recoil=ease(.08,.25)*(1-ease(.68,.98));
 function rot(n,x,y,z){let v=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mq(v.rotation,q);}}
 const rest={};for(const n of ['foot.L','foot.R','shin.L','shin.R'])rest[n]=world(n);
 const hip=get('pelvis');hip.translation=add(hip.translation,[0,.24*air-.16*load-.16*land,-.46*retreat]);
 // Sharp head/neck recoil on the push-off; shoulders and torso follow.
 rot('spine',.22*load-.26*recoil+.13*land,0,0);
 rot('chest',-.23*recoil+.12*land,0,0);
 rot('neck',-.20*recoil,0,0);rot('head',-.25*recoil,0,0);
 for(const sd of ['L','R']){
   const sign=sd==='L'?1:-1,foot='foot.'+sd,shin='shin.'+sd,thigh='thigh.'+sd,p=rest[foot].p;
   const goal=[p[0]-.075*sign*air,p[1]+.40*air,p[2]-.46*retreat-.12*air];
   solve(thigh,shin,foot,goal,add(rest[shin].p,[sign*.08,0,.68]));
   const pitch=-.16*air,q=[Math.sin(pitch/2),0,0,Math.cos(pitch/2)];orient(foot,mq(q,rest[foot].q));
   if(recoverEquipmentHand(model)===sd)continue;
   rot('upper_arm.'+sd,-.72*recoil+.23*load,0,sign*.28*recoil);
   rot('forearm.'+sd,-.51*recoil-.16*land,0,0);
 }
 return values;
}
function plantedCaptureReady(model,values,t){
 if(t<=0)return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}


 const ease=(a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
 const rest={};for(const n of ['foot.L','foot.R','shin.L','shin.R'])rest[n]=world(n);
 const settle=ease(.04,.75),shift=ease(.02,.36)*(1-ease(.36,.70));
 const hip=get('pelvis');hip.translation=add(hip.translation,[.055*shift,-.245*settle,-.055*settle]);
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,foot='foot.'+side,shin='shin.'+side,thigh='thigh.'+side;
  // Rear boot sets first, then the lead boot steps forward. The non-moving
  // ankle stays locked, and both boots are planted before the ready hold.
  const step=side==='R'?ease(.015,.36):ease(.37,.71);
  const lift=.075*Math.sin(Math.PI*step);
  const target=add(rest[foot].p,[sign*.115*step,lift,(side==='L'?.245:-.275)*step]);
  solve(thigh,shin,foot,target,add(rest[shin].p,[sign*.14*settle,0,.56*settle]));
  orient(foot,rest[foot].q);
 }
 // Hands open down and out, rather than folding into a boxing guard.
 // No independent wrist rotation: retain the ready pose hand/forearm relation.
 const hipPosition=world('pelvis').p,armSet=ease(.02,.84);
 for(const side of ['L','R']){
  if(recoverEquipmentHand(model)===side)continue;
  const sign=side==='L'?1:-1,upper='upper_arm.'+side,fore='forearm.'+side,hand='hand.'+side;
  const from=world(hand).p,shoulder=world(upper).p;
  const target=add(hipPosition,[sign*.75,.075,.23]);
  const goal=from.map((v,i)=>v+(target[i]-v)*armSet);
  const pole=add(shoulder,[sign*.42,-.34,-.30]);
  solve(upper,fore,hand,goal,pole);
 }
 return values;
}
function plantedCaptureControl(model,values,t){
 if(t<=0)return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}



 const ease=(a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
 const impact=ease(0,.18)*(1-ease(.24,.76)),hold=ease(.28,1);
 const rest={};for(const n of ['foot.L','foot.R','shin.L','shin.R'])rest[n]=world(n);
 const hip=get('pelvis');hip.translation=add(hip.translation,[0,-.12*impact-.035*hold,-.13*impact+.025*hold]);
 function rot(n,x,y,z){let v=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mq(v.rotation,q);}}
 rot('spine',-.30*impact+.035*hold,0,0);rot('chest',-.25*impact,0,0);
 rot('neck',-.13*impact,0,0);rot('head',-.10*impact,0,0);
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,foot='foot.'+side,shin='shin.'+side,thigh='thigh.'+side;
  // Preserve both planted ankle targets throughout the impact and settled hold.
  solve(thigh,shin,foot,rest[foot].p,add(rest[shin].p,[sign*.08*impact,0,.45*impact+.12*hold]));
  orient(foot,rest[foot].q);
  // Hands counterbalance the impact, without independent wrist motion.
  if(recoverEquipmentHand(model)===side)continue;
  rot('upper_arm.'+side,-.24*impact-.10*hold,0,sign*.10*impact);
  rot('forearm.'+side,-.34*impact-.14*hold,0,0);
 }
 return values;
}
function desperateRallyReach(model,values,u){
 if(u<=0||u>=1)return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n,poseValues=values){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=poseValues[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}






 // Overreach with one small forward catch step, then bring the foot back.
 // The original .55-second reaction and combat position never change.
 const ease=(a,b)=>{const x=Math.max(0,Math.min(1,(u-a)/(b-a)));return x*x*(3-2*x);};
 const pulse=(a,b,c)=>ease(a,b)*(1-ease(b,c));
 const reach=pulse(.015,.34,.63),catchWeight=pulse(.19,.43,.76);
 // Small, purely sagittal step. Smooth return, no lateral travel or ankle twist.
 const lead=ease(.055,.30)*(1-ease(.54,.86));
 const liftArc=(a,b)=>{const x=Math.max(0,Math.min(1,(u-a)/(b-a)));return Math.sin(Math.PI*x)**2;};
 const lift=.085*liftArc(.055,.30)+.070*liftArc(.54,.86);
 const anchors={};for(const n of ['foot.L','foot.R','shin.L','shin.R','hand.L','hand.R','forearm.L','forearm.R'])anchors[n]=world(n);
 const hip=get('pelvis');hip.translation=add(hip.translation,[0,-.12*reach-.07*catchWeight,.275*reach+.055*catchWeight]);
 function rot(n,x,y,z){let v=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mq(v.rotation,q);}}
 rot('pelvis',.07*reach,0,0);
 rot('spine',.64*reach+.14*catchWeight,-.17*reach,-.14*reach);
 rot('chest',.19*reach,-.22*reach,-.10*reach);
 rot('neck',-.24*reach,0,0);rot('head',-.17*reach,0,0);
 for(const side of ['L','R']){
  const foot='foot.'+side,shin='shin.'+side,thigh='thigh.'+side;
  const p=anchors[foot];
  // Locked support foot; leading boot advances in depth only and returns
  // over the same path. No added foot pitch/roll or knee twisting.
  const target=side==='R'?add(p.p,[0,lift,.32*lead]):p.p;
  solve(thigh,shin,foot,target,add(anchors[shin].p,[0,0,.12*reach]));
  orient(foot,p.q);
 }
 // Right hand stretches urgently toward the ball; the other arm acts as
 // a counterweight. Preserve both local wrist rotations.
 if(reach>1e-7){
  const lead=recoverEquipmentHand(model)==='R'?'L':'R',other=lead==='R'?'L':'R',sign=lead==='L'?1:-1;
  rot('upper_arm.'+lead,-.93*reach,0,sign*.24*reach);rot('forearm.'+lead,.42*reach,0,0);
  if(recoverEquipmentHand(model)!==other){rot('upper_arm.'+other,.30*reach,0,-sign*.37*reach);rot('forearm.'+other,-.23*reach,0,0);}
 }
 // One understated left-right "no" after the miss, as he regains balance.
 const p=Math.max(0,Math.min(1,(u-.56)/.44)),shake=Math.sin(2*Math.PI*p)*Math.pow(Math.max(0,Math.sin(Math.PI*p)),.65);
 rot('neck',.04*catchWeight,.09*shake,0);rot('head',.03*catchWeight,.24*shake,0);
 return values;
}
function groundBodyHold(model,values,amount){
 if(amount<=0)return values;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n,poseValues=values){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=poseValues[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}








 const rotate=(q,p)=>{const x=q.slice(0,3),v=cross(x,p);return add(p,add(scale(v,2*q[3]),scale(cross(x,v),2)));};

 // Preserve both foot-contact anchors and natural foot orientation.
 // Breathing and crouch change the pelvis, not world/battle position.
 const neutral=poseRaw(model,model.clips.Idle,0);
 const hip=get('pelvis');hip.translation=[...hip.translation];hip.translation[1]-=.035*amount;
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,thigh='thigh.'+side,shin='shin.'+side,foot='foot.'+side;
  const anchor=world(foot,neutral),baseKnee=world(shin,neutral);
  solve(thigh,shin,foot,anchor.p,add(baseKnee.p,[sign*.06,0,.48*amount]));orient(foot,anchor.q);
 }
 return values;
}
function severeFatiguePose(model,idle,hp,now,reduced,gait=null){
 const base=fatiguePose(model,idle,'body',hp,now,reduced,0,gait);
 if(!useRetargetMotion(model)||reduced||hp>=65||hp<=0)return base;
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const amount=smooth((65-hp)/18)*(1-smooth((gait?.amount||0)/.20));
 if(amount<1e-7)return base;
 const values=poseRaw(model,model.clips.Idle,0);
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>values[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n,poseValues=values){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const v=poseValues[k];m=mul(m,trs(v.translation,v.rotation,v.scale));q=mq(q,v.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 function orient(name,q){const parent=model.j.nodes[parents.get(ids.get(name))]?.name;get(name).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const A=world(n),B=world(child);orient(n,mq(swing(sub(B.p,A.p),sub(target,A.p)),A.q));}
 function solve(upper,lower,end,target,pole){const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B));const delta=sub(target,A),distance=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),axis=norm(delta),goal=add(A,scale(axis,distance));const pp=sub(pole,A),perp=norm(sub(pp,scale(axis,dot(pp,axis)))),along=(L1*L1-L2*L2+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,L1*L1-along*along));aim(upper,lower,add(A,add(scale(axis,along),scale(perp,h))));aim(lower,end,goal);}








 const rotate=(q,p)=>{const x=q.slice(0,3),v=cross(x,p);return add(p,add(scale(v,2*q[3]),scale(cross(x,v),2)));};

 const t=(now%2000)/2000,air=.5-.5*Math.cos(2*Math.PI*t),late=.5-.5*Math.cos(2*Math.PI*(t-.12));
 function rot(n,x,y,z){const v=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mq(v.rotation,q);}}
 // A hip hinge, slight knee flex and planted feet sustain the pose.
 const hip=get('pelvis');hip.translation=add(hip.translation,[0,.055+.012*air,-.20]);
 rot('pelvis',.16,0,0);groundBodyHold(model,values,1);
 rot('spine',.72-.035*air,0,0);rot('chest',.29-.035*air,0,0);
 get('chest').translation[1]+=.055*air;
 // Raise the head relative to the folded torso, not a downward pain clutch.
 rot('neck',-.43-.025*late,0,0);rot('head',-.39-.04*late,0,0);
 for(const side of ['L','R']){
  if(recoverEquipmentHand(model)===side)continue;
  const sign=side==='L'?1:-1,upper='upper_arm.'+side,fore='forearm.'+side,hand='hand.'+side;
  get(upper).translation[1]+=.018*air;
  const knee=world('shin.'+side).p,grip=add(knee,[sign*.025,.20,.22]),ideal=norm([sign*.015,-.98,-.18]),L2=Math.hypot(...sub(world(hand).p,world(fore).p));
  const pole=add(scale(add(grip,scale(ideal,-L2)),.91),scale(add(world(upper).p,[sign*.42,-.26,.16]),.09));
  solve(upper,fore,hand,grip,pole);
  const axis=norm(sub(world(hand).p,world(fore).p)),aimY=norm(add(scale(axis,.78),scale(ideal,.22))),outward=norm([sign*.06,.22,1]),z=norm(sub(outward,scale(aimY,dot(outward,aimY))));
  let q=world(hand).q;q=mq(swing(rotate(q,[0,1,0]),aimY),q);
  const from=rotate(q,[sign,0,0]),roll=Math.atan2(dot(cross(from,z),aimY),Math.max(-1,Math.min(1,dot(from,z))));
  q=mq([...scale(aimY,Math.sin(roll/2)),Math.cos(roll/2)],q);
  const rest=model.j.nodes[ids.get(hand)].rotation||[0,0,0,1],desiredFore=mq(q,inv(rest));
  orient(fore,mq(swing(rotate(desiredFore,[0,1,0]),axis),desiredFore));orient(hand,q);
  const v=get(hand),deg=2*Math.acos(Math.min(1,Math.abs(dot(rest,v.rotation))))*180/Math.PI;
  if(deg>28){const r=dot(rest,v.rotation)<0?v.rotation.map(x=>-x):v.rotation;v.rotation=norm(rest.map((x,i)=>x+(r[i]-x)*28/deg));}
 }
 return {values:blendPose(base.values,values,amount),name:base.name,time:base.time,mix:base.mix*(1-amount),bodyPalmMix:(base.bodyPalmMix||0)*(1-amount),fatiguePalmMix:amount};
}
function emotionalDefeat(model,v,t,duration){
 t=Math.min(t,duration);
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>v[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const a=v[k];m=mul(m,trs(a.translation,a.rotation,a.scale));q=mq(q,a.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=sat(x);return x*x*(3-2*x);},span=(a,b)=>sat((t-a)/(b-a));
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 const axis=(a,k)=>[...a.map(x=>x*Math.sin(k/2)),Math.cos(k/2)];
 function orient(n,q){const parent=model.j.nodes[parents.get(ids.get(n))]?.name;get(n).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const a=world(n),b=world(child);orient(n,mq(swing(sub(b.p,a.p),sub(target,a.p)),a.q));}
 function solve(upper,lower,end,target,pole){
  const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B)),delta=sub(target,A);
  const d=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),ax=norm(delta),goal=add(A,scale(ax,d));
  const pp=sub(pole,A),perp=norm(sub(pp,scale(ax,dot(pp,ax)))),along=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-along*along));
  aim(upper,lower,add(A,add(scale(ax,along),scale(perp,h))));aim(lower,end,goal);
 }
 function rot(n,x,y,z){const a=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);a.rotation=mq(a.rotation,q);}}
 const feet={L:world('foot.L'),R:world('foot.R')},knees={L:world('shin.L'),R:world('shin.R')};
 const slump=ease(span(0,.48));
 // Exactly one deep inhale and a slower, resigned exhale.
 const breath=ease(span(.68,1.43))*(1-ease(span(1.43,2.28)));
 // Two unmistakable slow no gestures, centered on the hanging head, with a quiet end.
 const shakePhase=span(.48,2.28),shake=Math.sin(4*Math.PI*shakePhase)*ease(span(.48,.66))*(1-ease(span(2.12,2.28)));
 const hip=get('pelvis');hip.translation[1]+=-.048*slump+.012*breath;
 rot('spine',.26*slump-.075*breath,0,0);
 rot('chest',.21*slump-.13*breath,0,0);
 rot('neck',.19*slump-.035*breath,.17*shake,0);
 rot('head',.29*slump-.045*breath,.43*shake,.04*shake);
 for(const side of ['L','R']){
  if(recoverEquipmentHand(model)===side)continue;
  const sign=side==='L'?1:-1,arm=get('upper_arm.'+side);
  // Depressed shoulders, rising slightly on inhalation, then softening again.
  // Relax elbows and let gravity carry the hands; local wrists stay untouched.
  arm.translation=add(arm.translation,[-sign*.012*slump,-.060*slump+.061*breath,.025*slump]);
  rot('upper_arm.'+side,.15*slump-.07*breath,0,-sign*.075*slump);
  rot('forearm.'+side,.49*slump,0,0);
  const upper='upper_arm.'+side,A=world(upper),B=world('hand.'+side);
  const q=swing(sub(B.p,A.p),[sign*.16,-1,.055]);
  const mix=norm([q[0]*slump,q[1]*slump,q[2]*slump,1+(q[3]-1)*slump]);
  orient(upper,mq(mix,A.q));
 }
 // Keep both boots fixed throughout the visible weight drop and breath.
 for(const side of ['L','R']){
  solve('thigh.'+side,'shin.'+side,'foot.'+side,feet[side].p,knees[side].p);
  orient('foot.'+side,feet[side].q);
 }
 return v;
}
function explosiveVictory(model,v,t,duration){
 t=Math.min(t,duration);
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>v[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const a=v[k];m=mul(m,trs(a.translation,a.rotation,a.scale));q=mq(q,a.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=sat(x);return x*x*(3-2*x);},span=(a,b)=>sat((t-a)/(b-a));
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 const axis=(a,k)=>[...a.map(x=>x*Math.sin(k/2)),Math.cos(k/2)];
 function orient(n,q){const parent=model.j.nodes[parents.get(ids.get(n))]?.name;get(n).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const a=world(n),b=world(child);orient(n,mq(swing(sub(b.p,a.p),sub(target,a.p)),a.q));}
 function solve(upper,lower,end,target,pole){
  const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B)),delta=sub(target,A);
  const d=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),ax=norm(delta),goal=add(A,scale(ax,d));
  const pp=sub(pole,A),perp=norm(sub(pp,scale(ax,dot(pp,ax)))),along=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-along*along));
  aim(upper,lower,add(A,add(scale(ax,along),scale(perp,h))));aim(lower,end,goal);
 }
 function rot(n,x,y,z){const a=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);a.rotation=mq(a.rotation,q);}}
 const feet={L:world('foot.L'),R:world('foot.R')},knees={L:world('shin.L'),R:world('shin.R')};
 const load=ease(span(0,.17))*(1-ease(span(.17,.40)));
 const surge=ease(span(.17,.58));
 // A compact anticipation, sharp double upward punch and proud held finish.
 const dip=ease(span(.58,.86))*(1-ease(span(.86,1.08)));
 const lift=surge*(1-.36*dip);
 const breath=surge*.012*Math.sin((t-1.57)*Math.PI*2/1.5)*ease(span(1.57,1.9));
 const chest=surge*(1-.18*dip);
 const hip=get('pelvis');hip.translation[1]+=-.09*load+.043*chest+breath;
 rot('spine',.12*load-.19*chest,0,0);
 rot('chest',.10*load-.21*chest,0,0);
 rot('neck',.09*load-.12*chest,0,0);
 rot('head',.08*load-.29*chest,0,0);
 // Both fists stay in the natural approved closed-hand orientation. The lift
 // is driven from the shoulders; elbow and wrist locals are not animated.
 for(const side of ['L','R']){
  if(recoverEquipmentHand(model)===side)continue;
  const sign=side==='L'?1:-1,upper='upper_arm.'+side,hand='hand.'+side,arm=get(upper);
  arm.rotation=mq(axis([0,0,1],sign*(2.70*lift-.12*load)),arm.rotation);

 }
 // Keep both boots planted during the body lift; don't animate their roll.
 for(const side of ['L','R']){
  const pole=knees[side].p;
  solve('thigh.'+side,'shin.'+side,'foot.'+side,feet[side].p,pole);
  orient('foot.'+side,feet[side].q);
 }
 return v;
}
function confidentArenaEntrance(model,v,t,duration){
 if(t>=duration)return v;
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>v[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const a=v[k];m=mul(m,trs(a.translation,a.rotation,a.scale));q=mq(q,a.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=sat(x);return x*x*(3-2*x);},span=(a,b)=>sat((t-a)/(b-a));
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 const axis=(a,k)=>[...a.map(x=>x*Math.sin(k/2)),Math.cos(k/2)];
 function orient(n,q){const parent=model.j.nodes[parents.get(ids.get(n))]?.name;get(n).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const a=world(n),b=world(child);orient(n,mq(swing(sub(b.p,a.p),sub(target,a.p)),a.q));}
 function solve(upper,lower,end,target,pole){
  const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B)),delta=sub(target,A);
  const d=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),ax=norm(delta),goal=add(A,scale(ax,d));
  const pp=sub(pole,A),perp=norm(sub(pp,scale(ax,dot(pp,ax)))),along=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-along*along));
  aim(upper,lower,add(A,add(scale(ax,along),scale(perp,h))));aim(lower,end,goal);
 }
 function rot(n,x,y,z){const a=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);a.rotation=mq(a.rotation,q);}}
 const feet={L:world('foot.L'),R:world('foot.R')},knees={L:world('shin.L'),R:world('shin.R')};
 const stepL=span(.12,.79),stepR=span(.86,1.52),liftL=Math.sin(Math.PI*stepL)**2,liftR=Math.sin(Math.PI*stepR)**2;
 const track=-1.08+.50*ease(span(.10,.79))+.58*ease(span(.80,1.52));
 const ready=ease(span(2.10,2.55)),walking=1-ready;
 // Keep a tall, composed chest; counterbalance each step through the hips.
 const support=-.052*liftL+.052*liftR;
 const root=get('root');root.translation=add(root.translation,[support,0,track]);
 const hip=get('pelvis');
 hip.translation=add(hip.translation,[0,.065*walking-.115*(liftL+liftR)-.07*Math.sin(Math.PI*ease(span(.76,.96)))**2,0]);
 rot('pelvis',-.025*walking,.035*(liftL-liftR),.025*(liftL-liftR));
 rot('spine',-.10*walking, -.065*(liftL-liftR),-.02*(liftL-liftR));rot('chest',-.07*walking,-.055*(liftL-liftR),0);
 rot('neck',.035*walking,.025*(liftL-liftR),0);rot('head',.025*walking,0,0);
 // Deliberate reciprocal arm carry, not a sprint; the wrists never rotate.
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,carry=sign*(liftL-liftR);
  if(recoverEquipmentHand(model)===side)continue;
  rot('upper_arm.'+side,.15*walking+.24*carry,0,sign*.04*walking);
  rot('forearm.'+side,.25*walking-.07*carry,0,0);
 }
 // Chest opens as the shoulders circle backward: rise → retract → drop.
 // Slight offset between sides reads as a natural shoulder roll.
 const roll=side=>{const p=span(side==='L'?1.50:1.57,side==='L'?2.12:2.19),e=Math.sin(Math.PI*p)**2;return {lift:e,retract:e*Math.sin(2*Math.PI*(p-.25)),phase:p};};
 const l=roll('L'),r=roll('R'),rollBoth=(l.lift+r.lift)/2;
 rot('chest',-.16*rollBoth,.045*(l.lift-r.lift),0);
 rot('spine',-.055*rollBoth,0,0);
 rot('neck',.075*rollBoth,0,0);rot('head',-.04*rollBoth,0,0);
 for(const side of ['L','R']){
  if(recoverEquipmentHand(model)===side)continue;
  const sign=side==='L'?1:-1,k=side==='L'?l:r,arm=get('upper_arm.'+side);
  arm.translation=add(arm.translation,[sign*.033*k.lift,.075*k.lift,-.07*k.retract]);
  rot('upper_arm.'+side,.22*k.retract,0,sign*.14*k.lift);
  rot('forearm.'+side,-.08*k.lift,0,0);
 }
 // Keep the pelvis within both legs' reach during the wide double-support
 // plant. This prevents either of the planted feet being pulled off the ground.
 const targets={};
 let drop=0;
 for(const side of ['L','R']){
  const p=side==='L'?stepL:stepR,lift=side==='L'?liftL:liftR,start=side==='L'?-1.00:-1.22;
  const target=targets[side]=add(feet[side].p,[0,.155*lift,start*(1-ease(p))]);
  const A=world('thigh.'+side).p,B=world('shin.'+side).p,C=world('foot.'+side).p;
  const reach=Math.hypot(...sub(B,A))+Math.hypot(...sub(C,B))-.008;
  const horiz=(A[0]-target[0])**2+(A[2]-target[2])**2;
  drop=Math.max(drop,A[1]-target[1]-Math.sqrt(Math.max(.001,reach*reach-horiz)));
 }
 hip.translation[1]-=drop;
 // Real contact anchors. Each foot is lifted once and never slides in its
 // following support phase. A subtle airborne ankle pitch vanishes at contact.
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,p=side==='L'?stepL:stepR,lift=side==='L'?liftL:liftR,start=side==='L'?-1.00:-1.22;
  const target=targets[side];
  const pole=add(knees[side].p,[sign*.05*walking,-.05*walking,.48*walking+track]);
  solve('thigh.'+side,'shin.'+side,'foot.'+side,target,pole);
  const q=mq(axis([1,0,0],.17*lift*Math.cos(Math.PI*p)),feet[side].q);orient('foot.'+side,q);
 }
 // Resolve the authored battle-ready pose exactly, not just its silhouette.
 if(ready>0){
  const idle=poseRaw(model,model.clips.Idle,0);
  return blendPose(v,idle,ready);
 }
 return v;
}
function explosiveSwitchPose(model,v,t,duration,name){
 t=Math.min(t,duration);
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const get=n=>v[ids.get(n)],add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mq=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function world(n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let m=I(),q=[0,0,0,1];for(const k of chain){const a=v[k];m=mul(m,trs(a.translation,a.rotation,a.scale));q=mq(q,a.rotation);}return {p:[m[12],m[13],m[14]],q};}
 const sat=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=sat(x);return x*x*(3-2*x);},span=(a,b)=>sat((t-a)/(b-a));
 const swing=(a,b)=>{a=norm(a);b=norm(b);const z=Math.max(-1,Math.min(1,dot(a,b)));if(z<-.999)return [...norm(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0])),0];return norm([...cross(a,b),1+z]);};
 const axis=(a,k)=>[...a.map(x=>x*Math.sin(k/2)),Math.cos(k/2)];
 function orient(n,q){const parent=model.j.nodes[parents.get(ids.get(n))]?.name;get(n).rotation=parent?mq(inv(world(parent).q),q):q;}
 function aim(n,child,target){const a=world(n),b=world(child);orient(n,mq(swing(sub(b.p,a.p),sub(target,a.p)),a.q));}
 function solve(upper,lower,end,target,pole){
  const A=world(upper).p,B=world(lower).p,C=world(end).p,L1=Math.hypot(...sub(B,A)),L2=Math.hypot(...sub(C,B)),delta=sub(target,A);
  const d=Math.max(Math.abs(L1-L2)+.001,Math.min(L1+L2-.001,Math.hypot(...delta))),ax=norm(delta),goal=add(A,scale(ax,d));
  const pp=sub(pole,A),perp=norm(sub(pp,scale(ax,dot(pp,ax)))),along=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-along*along));
  aim(upper,lower,add(A,add(scale(ax,along),scale(perp,h))));aim(lower,end,goal);
 }
 function rot(n,x,y,z){const a=get(n);for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);a.rotation=mq(a.rotation,q);}}
 const feet={L:world('foot.L'),R:world('foot.R')},knees={L:world('shin.L'),R:world('shin.R')};
 const root=get('root'),hip=get('pelvis'),out=name==='Switch_Out';
 const qrot=(q,a)=>{const v=mqRaw(mqRaw(q,[...a,0]),inv(q));return v.slice(0,3);};
 const mqRaw=(q,r)=>[q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]];
 const yawOut=2.43,yawIn=yawOut-Math.PI,dir=[Math.sin(yawOut),0,Math.cos(yawOut)],startDist=3.85;
 const turn=out?ease(span(0,.30)):1-ease(span(.68,1.0)),
       yaw=out?yawOut*turn:yawIn*turn;
 const runAmount=out?ease(span(.25,.40)):1-ease(span(.64,.82));
 const phase=out?(t-.26)/.44:t/.44;
 const oscillation=Math.sin(phase*2*Math.PI),stride=.52,stance=.45;
 const impact=out?0:ease(span(1.0,1.065))*(1-ease(span(1.065,1.34)));
 const brace=out?0:ease(span(.68,.93))*(1-ease(span(1.04,1.34)));
 const pivot=out?Math.sin(Math.PI*turn):0;
 hip.translation[1]+=-.075*runAmount+.045*runAmount*Math.abs(oscillation)-.095*pivot-.14*impact-.045*brace;
 rot('spine',.35*runAmount+.09*pivot-.20*brace+.08*impact,0,0);
 rot('chest',.10*runAmount-.16*brace+.06*impact,.10*oscillation*runAmount,0);
 rot('neck',-.08*runAmount+.09*brace,0,0);rot('head',-.055*runAmount+.06*brace,0,0);
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,phaseShift=phase+(side==='R'?.5:0),p=phaseShift-Math.floor(phaseShift);
  const flight=p>stance?(p-stance)/(1-stance):0;
  const forward=p<=stance?stride*(1-2*p/stance):-stride+2*stride*ease(flight);
  const lift=p>stance?.52*Math.sin(Math.PI*flight)**1.1:0;
  const frame=feet[side],target=add(frame.p,[(-sign*.10)*runAmount,lift*runAmount+(out&&side==='R'?.24*pivot:0),forward*runAmount]);
  const pole=add(knees[side].p,[0,0,.4*runAmount+.1*pivot]);
  solve('thigh.'+side,'shin.'+side,'foot.'+side,target,pole);
  const ankle=runAmount*(p>stance?-.24*Math.sin(Math.PI*flight):.11*Math.sin(Math.PI*p/stance));
  orient('foot.'+side,mq(axis([1,0,0],ankle),frame.q));
  const swingPhase=Math.cos(phaseShift*2*Math.PI);
  if(recoverEquipmentHand(model)===side)continue;
  rot('upper_arm.'+side,.9*swingPhase*runAmount-.23*brace+sign*.12*pivot,0,sign*.10*runAmount+sign*.26*brace);
  rot('forearm.'+side,-.47*runAmount-.28*brace,0,0);
 }
 // Pivot around the planted left boot, then run down the authored exit line.
 // The arriving rig faces its travel direction until the little stop hop,
 // then rotates to the opponent and makes a simultaneous grounded plant.
 let offset=[0,0,0];
 if(out){
  const support=feet.L.p;
  offset=sub(support,qrot(axis([0,1,0],yaw),support));
  const p=span(.30,1.20),travel=3.80*(.28*p+.72*p*p);
  offset=add(offset,scale(dir,travel));
 }else{
  const startEnd=.69,remaining=startDist-4.63*startEnd;
  const dist=t<=startEnd?startDist-4.63*t:remaining*(1-span(startEnd,1.0))**2;
  const jump=t>=.69&&t<=1.0?.19*Math.sin(Math.PI*span(.69,1.0)):0;
  offset=add(scale(dir,dist),[0,jump,0]);
 }
 root.rotation=mq(axis([0,1,0],yaw),root.rotation);root.translation=add(root.translation,offset);
 // Exactly the approved idle endpoint after the dust-emitting plant.
 if(!out&&t>=1.34)return poseRaw(model,model.clips.Idle,0);
 return v;
}

function fatiguePose(model,idle,injury,hp,now,reduced,severityFloor=0,gait=null){
 const region=['arm','head','leg','body'].includes(injury)?injury:'body';
 const severity=Math.min(1,Math.max(severityFloor,0,(65-hp)/40)),limp=limpOf(region,hp,severityFloor);
 const wave=reduced?.5:.5+.5*Math.sin(now/490);
 const name=region==='arm'?'Arm_Grab':region==='head'?'Head_Clutch':'Limp';
 const phase=region==='arm'?.46+.09*wave:region==='head'?.30+.03*wave:.38+.18*wave;
 const time=model.clips[name].duration*phase;
 const mix=severity*(region==='head'?.95+.03*wave:region==='arm'?.84+.14*wave:.43+.35*wave);
 let values=blendPose(idle,poseRaw(model,model.clips[name],time),mix);
 const get=(v,n)=>v[model.j.nodes.findIndex(x=>x.name===n)];
 const mulQ=(q,r)=>norm([q[3]*r[0]+q[0]*r[3]+q[1]*r[2]-q[2]*r[1],q[3]*r[1]-q[0]*r[2]+q[1]*r[3]+q[2]*r[0],q[3]*r[2]+q[0]*r[1]-q[1]*r[0]+q[2]*r[3],q[3]*r[3]-q[0]*r[0]-q[1]*r[1]-q[2]*r[2]]);
 function rot(n,x,y,z){const v=get(values,n);if(!v)return;for(const [i,k] of [[0,x],[1,y],[2,z]]){let q=[0,0,0,Math.cos(k/2)];q[i]=Math.sin(k/2);v.rotation=mulQ(v.rotation,q);}}
 // World joint transform, shared by ground contact and the bat-hand constraint.
 const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i]));
 const parents=new Map();model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parents.set(c,i)));
 function jointTransform(v,n){let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}let world=I(),q=[0,0,0,1];for(const i of chain){let a=v[i];world=mul(world,trs(a.translation,a.rotation,a.scale));q=mulQ(q,a.rotation);}return {position:[world[12],world[13],world[14]],rotation:q};}
 const joint=(v,n)=>jointTransform(v,n).position;
 const copyBone=n=>{const k=ids.get(n);if(k!==undefined)values[k]={...idle[k],translation:[...idle[k].translation],rotation:[...idle[k].rotation],scale:[...idle[k].scale]};};
 const lowerBody=['pelvis','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R'];
 // One leg takes all the weight, straight under the body. The other is folded up behind, clear of the ground, and stays up
 // through every landing. Standing still they hop now and then to keep their balance; moving, they hop all the way.
 const go=gait&&!reduced?gait.amount:0,cycle=(now%2600)/1250,strength=Math.min(1,Math.max(0,(limp-.45)/.4));
 const still=cycle<.42?Math.sin(Math.PI*cycle/.42):0,stride=gait?Math.abs(Math.sin(gait.phase*.45)):0;
 const hop=reduced?0:strength*(.20*still*(1-go)+.34*stride*go);
 const land=reduced?0:strength*((1-go)*Math.max(0,1-Math.abs(cycle-.50)/.13)+go*Math.max(0,1-stride*2.6));
 function oneLeg(){
  if(!(limp>0))return;
  const base=joint(idle,'foot.L'),other=joint(idle,'foot.R'),pelvis=get(values,'pelvis');
  for(const n of lowerBody){const v=get(values,n),rest=model.j.nodes[ids.get(n)];if(!v)continue;let q=rest.rotation||[0,0,0,1];if(dot(v.rotation,q)<0)q=q.map(x=>-x);v.rotation=norm(v.rotation.map((x,k)=>x+(q[k]-x)*limp));}
  rot('thigh.R',-.64*limp-.10*hop,0,-.10*limp);rot('shin.R',(1.82+.25*land)*limp,0,0);rot('foot.R',.35*limp,0,0);
  const bend=.17*limp+.24*land;rot('thigh.L',-bend,0,.13*limp);rot('shin.L',2*bend,0,0);rot('foot.L',-bend,0,-.13*limp);
  rot('spine',.07*limp+.10*land,0,-.09*limp);rot('chest',.03*limp,0,.05*limp);
  // Put the standing foot flat on the ground between where the two feet were, and the body above it.
  // Local bind axes vary across athlete packs. Preserve bone lengths and bend
  // toward the existing knee pole, but keep the injured shoe off the ground.
  const A=joint(values,'thigh.R'),B=joint(values,'shin.R'),C=joint(values,'foot.R'),L=joint(values,'foot.L');
  const l1=Math.hypot(...sub(B,A)),l2=Math.hypot(...sub(C,B)),targetLift=.48*limp;
  const extra=Math.max(0,targetLift-(C[1]-L[1]));
  if(extra>0&&l1>.05&&l2>.05){
   const target=[C[0],C[1]+extra,C[2]],delta=sub(target,A),axis=norm(delta),d=Math.max(Math.abs(l1-l2)+.025,Math.min(l1+l2-.025,Math.hypot(...delta)));
   const pv=sub(B,A),pole=norm(sub(pv,axis.map(x=>x*dot(pv,axis)))),along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));
   const E=A.map((x,i)=>x+along*axis[i]+h*pole[i]),F=A.map((x,i)=>x+d*axis[i]);
   function aim(n,child,target){const a=joint(values,n),b=joint(values,child),f=norm(sub(b,a)),to=norm(sub(target,a)),q=norm([...cross(f,to),1+dot(f,to)]),parent=jointTransform(values,model.j.nodes[parents.get(ids.get(n))].name).rotation,inv=[-parent[0],-parent[1],-parent[2],parent[3]],bone=get(values,n);bone.rotation=mulQ(mulQ(mulQ(inv,q),parent),bone.rotation);}
   aim('thigh.R','shin.R',E);aim('shin.R','foot.R',F);
  }
  const foot=joint(values,'foot.L'),goal=[base[0]+(base[0]*.35+other[0]*.65-base[0])*.62*limp,base[1]+hop,base[2]+(other[2]-base[2])*.5*limp];
  for(let k=0;k<3;k++)pelvis.translation[k]+=goal[k]-foot[k];
 }
 // With a bat in hand the sway is smaller, to keep it off the lifted leg.
 // Worn out: slow, heavy breaths that lift the shoulders and drop them again, the head following late, and the whole upper
 // body swaying as if it is hard to stay up. A gulp of air in, a long breath out. It grows as health falls.
 const tired=Math.min(1,Math.max(0,(68-hp)/43)),BREATH=3100,SWAY=4700,gulp=t=>{t=((t%1)+1)%1;return t<.36?.5-.5*Math.cos(Math.PI*t/.36):.5+.5*Math.cos(Math.PI*(t-.36)/.64);};
 const air=reduced?.35:gulp(now/BREATH),late=reduced?.35:gulp(now/BREATH-.11),roll=reduced?0:model.hasBat?.6:1,side=roll*Math.sin(2*Math.PI*now/SWAY),lag=roll*Math.sin(2*Math.PI*now/SWAY-.7),drift=reduced?0:Math.sin(2*Math.PI*now/(SWAY*1.31)+1);
 function breathe(){
  if(!(tired>0))return;
  // Hands on the head move with the chest, so the head itself stays between them.
  const w=tired*(1-.35*go),h=(region==='head'?.25:region==='body'?1:1.35)*(model.athlete?.id===HAALAND?1.6:1),k=region==='body'?1:1.6,ch=get(values,'chest');
  rot('spine',.07*w*k,0,0);rot('chest',.05*w*k,0,0);
  rot('neck',(.04-.06*late)*w*h,0,0);rot('head',(.06-.09*late)*w*h,.02*lag*w*h,0);
  if(ch)ch.translation[1]+=(.075*air-.02)*w;
  // Standardize the breathing arc in world space: differing Meshy bind
  // axes otherwise turn the same local pitch into yaw on some figures.
  {
   const center=joint(values,'spine'),head=joint(values,'head'),from=norm(sub(head,center));
   const base=norm(sub(joint(idle,'head'),joint(idle,'spine'))),length=Math.hypot(...sub(head,center));
   // Aim the complete torso at a measured upright reference. A local pitch
   // alone could turn the head horizontal on a rotated bind; keep it above
   // the chest while allowing a measured forward breath and lateral sway.
   const x=base[0]+.22*side*w/length,z=Math.max(-.65,Math.min(.65,Math.max(-.18,Math.min(.18,base[2]))+.12*severity+.25*(1-2*air)*w/length));
   const target=norm([x,Math.sqrt(Math.max(.12,1-x*x-z*z)),z]),weight=Math.min(1,severity*2.5);
   const to=norm(from.map((v,i)=>v+(target[i]-v)*weight));
   const q=norm([...cross(from,to),1+dot(from,to)]),parent=jointTransform(values,model.j.nodes[parents.get(ids.get('spine'))].name).rotation,inv=[-parent[0],-parent[1],-parent[2],parent[3]],bone=get(values,'spine');
   bone.rotation=mulQ(mulQ(mulQ(inv,q),parent),bone.rotation);
  }
  if(region==='body'){for(const [s,x] of model.hasBat?[['L',1]]:[['L',1],['R',-1]]){rot('upper_arm.'+s,(.10*late-.03)*w,0,x*.11*air*w);rot('forearm.'+s,-.10*late*w,0,0);}}
 }
 if(region==='head'){if(['men-cricket-jasprit-bumrah','men-gridiron-travis-kelce','men-basketball-shaquille-oneal','men-gridiron-odell-beckham-jr'].includes(model.athlete?.id))values=blendPose(idle,headReachPose(model,{duration:1,tightGrip:true},.5),severity);oneLeg();breathe();holdBatLow(hop);return {values,name,time,mix};}
 // Keep Kohli's equipment hand in its familiar low carrying position instead
 // of letting a torso hunch swing the rigid bat up into his face.
 function holdBatLow(hop=0){
  if(!model.hasBat)return;
  for(const n of ['upper_arm.R','forearm.R','hand.R'])copyBone(n);
  const base=jointTransform(idle,'hand.R'),desiredY=base.position[1]+.045*severity+hop;
  if(model.athlete?.sport==='golf'){
   // The long club must stay outside the elevated knee, with the original
   // grip orientation. Swing the upper arm outward in world space.
   const a=joint(values,'upper_arm.R'),b=joint(values,'forearm.R'),from=norm(sub(b,a)),to=norm([b[0]-a[0]-.32*severity,b[1]-a[1],b[2]-a[2]]);
   const q=norm([...cross(from,to),1+dot(from,to)]),parent=jointTransform(values,model.j.nodes[parents.get(ids.get('upper_arm.R'))].name).rotation,inv=[-parent[0],-parent[1],-parent[2],parent[3]],bone=get(values,'upper_arm.R');bone.rotation=mulQ(mulQ(mulQ(inv,q),parent),bone.rotation);
  }
  const forearm=get(values,'forearm.R'),baseRotation=[...forearm.rotation];
  // A bounded elbow adjustment brings the grip back near its original height.
  let weight=0,weightedAngle=0;for(const angle of [-.72,-.48,-.24,0,.24,.48,.72]){
   forearm.rotation=[...baseRotation];rot('forearm.R',angle*severity,0,0);
   const p=joint(values,'hand.R'),cost=Math.abs(p[1]-desiredY)+.12*Math.abs(p[2]-base.position[2])+.035*Math.abs(angle);
   const w=Math.exp(-cost/.025);weightedAngle+=w*angle;weight+=w;
  }forearm.rotation=baseRotation;rot('forearm.R',weight?weightedAngle/weight*severity:0,0,0);
  // Counter-rotate only the hand so the bat retains the original carrying angle.
  const parent=jointTransform(values,'forearm.R').rotation,inv=[-parent[0],-parent[1],-parent[2],parent[3]];
  get(values,'hand.R').rotation=mulQ(inv,base.rotation);
 }
 if(region==='arm'){
  for(const n of ['upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'])copyBone(n);
  chestCradle(model,values,idle,severity*(.92+.08*wave),'arm');oneLeg();breathe();holdBatLow(hop);
  return {values,name,time,mix:mix*.20};
 }
 if(region==='body'){
  for(const n of [...lowerBody,'spine','chest','neck','head','upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'])copyBone(n);
  const bend=severity*.9;
  // Deepening crouch, shoulders roll forward, neck and head sag while breathing.
  for(const side of ['L','R']){rot('thigh.'+side,-.35*bend,0,0);rot('shin.'+side,.64*bend,0,0);rot('foot.'+side,-.25*bend,0,0);}
  rot('spine',.32*bend,0,-.035*bend);rot('chest',.21*bend,0,.025*bend);
  rot('neck',.18*bend,0,0);rot('head',.15*bend,0,0);
  rot('upper_arm.L',.12*bend,0,.12*bend);rot('forearm.L',-.12*bend,0,0);
  if(!model.hasBat){rot('upper_arm.R',.12*bend,0,-.12*bend);rot('forearm.R',-.12*bend,0,0);}
  const baseL=joint(idle,'foot.L'),baseR=joint(idle,'foot.R'),l=joint(values,'foot.L'),r=joint(values,'foot.R'),pelvis=get(values,'pelvis');
  pelvis.translation[1]+=Math.max(baseL[1]-l[1],baseR[1]-r[1]);
  pelvis.translation[2]-=.12*bend;
  oneLeg();breathe();holdBatLow(hop);
  return {values,name,time,mix:mix*.22};
 }
 // Use the idle lower-body baseline (not the previously authored two-foot limp).
 for(const n of [...lowerBody,'spine','chest'])copyBone(n);
 oneLeg();
 for(const n of ['upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'])copyBone(n);
 chestCradle(model,values,idle,severity*(.90+.1*wave),'leg');
 breathe();holdBatLow(hop);
 return {values,name,time,mix:mix*.30};
}
// Limit only anatomically excessive wrist flex and forearm roll on the bat/racket
// rigs. Work in the inverse-bind coordinate frame: preserve both arm lengths,
// elbow and hand centres, all authored timing, and the equipment shaft lock.
// The original baked poses and source hashes remain unchanged.
const armLimitCache=new WeakMap();
function limitEquipmentArms(model,values){
 const sport=model.athlete?.sport;if(sport!=='baseball'&&sport!=='tennis')return values;
 const mulq=(a,b)=>norm([a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]+a[1]*b[3]+a[2]*b[0]-a[0]*b[2],a[3]*b[2]+a[2]*b[3]+a[0]*b[1]-a[1]*b[0],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]);
 const invq=q=>[-q[0],-q[1],-q[2],q[3]],rotate=(q,v)=>{const u=q.slice(0,3),a=cross(u,v),b=cross(u,a);return v.map((x,i)=>x+2*(q[3]*a[i]+b[i]));};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),R=Math.PI/180,twist=(axis,angle)=>[...axis.map(x=>x*Math.sin(angle/2)),Math.cos(angle/2)];
 const split=(q,axis)=>{if(q[3]<0)q=q.map(x=>-x);const d=dot(q.slice(0,3),axis),angle=wrap(2*Math.atan2(d,q[3]));return {swing:mulq(q,invq(twist(axis,angle))),angle};};
 let info=armLimitCache.get(model);
 if(!info){
  const bindPoint=k=>{const m=model.ibm.slice(k*16,k*16+16);return [0,1,2].map(i=>-(m[i*4]*m[12]+m[i*4+1]*m[13]+m[i*4+2]*m[14]));};
  const bindRotation=k=>{const m=model.ibm.slice(k*16,k*16+16),r=[0,1,2].map(i=>norm([m[i],m[4+i],m[8+i]]));const w=Math.sqrt(Math.max(0,1+r[0][0]+r[1][1]+r[2][2]))/2;let q;
   if(w>.02)q=[(r[2][1]-r[1][2])/4/w,(r[0][2]-r[2][0])/4/w,(r[1][0]-r[0][1])/4/w,w];
   else{const i=[0,1,2].reduce((a,b)=>r[a][a]>r[b][b]?a:b),j=(i+1)%3,k=(i+2)%3;q=[0,0,0,0];q[i]=Math.sqrt(Math.max(0,1+r[i][i]-r[j][j]-r[k][k]))/2;if(q[i]<1e-6)return [0,0,0,1];q[j]=(r[i][j]+r[j][i])/(4*q[i]);q[k]=(r[i][k]+r[k][i])/(4*q[i]);q[3]=(r[k][j]-r[j][k])/(4*q[i]);}
   return invq(norm(q));};
  info=['L','R'].map(s=>{const [u,f,h]=['upper_arm.','forearm.','hand.'].map(n=>model.skin.joints.findIndex(i=>model.j.nodes[i].name===n+s));if(Math.min(u,f,h)<0)return null;const up=norm(sub(bindPoint(f),bindPoint(u))),axis=norm(sub(bindPoint(h),bindPoint(f))),z=norm([0,0,1].map((v,i)=>v-up[2]*up[i]));return {f:model.skin.joints[f],h:model.skin.joints[h],up,axis,z,bu:bindRotation(u),bf:bindRotation(f),bh:bindRotation(h)};}).filter(Boolean);
  armLimitCache.set(model,info);
 }
 let out=values;
 for(const j of info){const f=values[j.f],h=values[j.h],a=mulq(mulq(j.bu,f.rotation),invq(j.bf)),b=mulq(mulq(j.bf,h.rotation),invq(j.bh)),A=split(a,j.axis),B=split(b,j.axis);
  const to=rotate(a,j.axis),bend=Math.acos(clamp(dot(to,j.up),-1,1))/R,way=Math.atan2(dot(to,cross(j.up,j.z)),dot(to,j.z));
  let k=clamp((bend-15)/45,0,1);k=k*k*(3-2*k);
  const roll=wrap(A.angle+B.angle-way*k),ab=Math.abs(roll),swingAngle=2*Math.acos(clamp(Math.abs(B.swing[3]),0,1));
  if(ab<=92*R&&swingAngle<=51*R)continue;
  if(out===values){out=values.slice();out.jayoDualGrip=values.jayoDualGrip;}
  // Roll correction rotates around the forearm's own axis (the hand centre
  // is invariant); fade through the +/- pi boundary rather than snapping.
  const fade=clamp((Math.PI-ab)/(25*R),0,1),target=ab>92*R?clamp(roll,-88*R,88*R)*fade:roll;
  const nextA=mulq(A.swing,twist(j.axis,way*k-B.angle+target));
  let nextSwing=B.swing;
  if(swingAngle>51*R){let q=B.swing;if(q[3]<0)q=q.map(x=>-x);const v=norm(q.slice(0,3));nextSwing=twist(v,48*R);}
  const nextB=mulq(nextSwing,twist(j.axis,B.angle));
  out[j.f]={...f,rotation:mulq(mulq(invq(j.bu),nextA),j.bf)};
  out[j.h]={...h,rotation:mulq(mulq(invq(j.bf),nextB),j.bh)};
 }
 return out;
}
const fieldingBatHidden=(model,c)=>model.athlete?.id==='men-baseball-mookie-betts'&&['Betts_High_Catch','Betts_Quick_Throw'].includes(c?.approvedName);
function skeleton(model,values){const dualGrip=model.j.extras?.jayoGripLateralAxes?Math.max(0,Math.min(1,Number(values.jayoDualGrip)||0)):0;if(model.lefty)values=flip(model,values);values=limitEquipmentArms(model,values);let j=model.j;let matrices=[];function walk(i,p){let v=values[i],m=mul(p,trs(v.translation,v.rotation,v.scale));matrices[i]=m;for(let k of j.nodes[i].children||[])walk(k,m);}for(let root of j.scenes[j.scene||0].nodes)walk(root,I());
 // V5 baseball equipment-only shaft lock: retarget the right grip axis to
 // the two actual cavity centres after interpolation. No body skin weights
 // are bound to grip.R on these two assets. One-hand/catch poses stay authored.
 if(dualGrip){const a=matrices[13],b=matrices[9],d=sub([a[12],a[13],a[14]],[b[12],b[13],b[14]]);if(Math.hypot(...d)>1e-5){const target=norm(d),prior=norm([a[4],a[5],a[6]]),oldx=[a[0],a[1],a[2]],oldz=[a[8],a[9],a[10]],cos=Math.max(-1,Math.min(1,dot(prior,target))),angle=Math.acos(cos),toward=sub(target,prior.map(q=>q*cos)),tangent=Math.hypot(...toward)>1e-5?norm(toward):norm(oldx),y=dualGrip>=1?target:prior.map((q,i)=>q*Math.cos(angle*dualGrip)+tangent[i]*Math.sin(angle*dualGrip)),u=sub(oldx,y.map(q=>q*dot(oldx,y))),x=Math.hypot(...u)>.001?norm(u):norm(cross(y,oldz)),z=cross(x,y);a.set(x,0);a.set(y,4);a.set(z,8);}}
 let bones=new Float32Array(24*16);for(let k=0;k<24;k++)bones.set(k<model.skin.joints.length?mul(matrices[model.skin.joints[k]],model.ibm.slice(k*16,k*16+16)):I(),k*16);return bones;}

 // Approved anime brake V3. Pure particle sampling; the transparent underlay
 // never participates in hitboxes, distances, input, timing or game state.
// Deterministic cosmetic skid particles. Units relative to an emission point,
// in projected preview pixels at 110 px/unit. No gameplay state is affected.
function sampleBrakeDust(t) {
  const result=[];
  for(let i=0;i<24;i++){
    const emit=.055+(i%5)*.033,life=.34+(i%4)*.058,age=(t-emit)/life;
    if(age<=0||age>=1)continue;
    const speed=38+(i*19%78),lift=13+(i*13%45),r=8+(i%4)*3.1+age*20;
    result.push({x:-2-(i%3)*12-speed*age,y:-3-(i%3)*2-lift*Math.sin(age*Math.PI*.72),
      rx:r*1.62,ry:r*1.00,alpha:Math.min(1,age*9)*(1-age)**.65,seed:i});
  }
  return result;
}
 let brakeFXAt=-Infinity,brakeFXKind='',dustCanvas=null,dustContext=null;
 function clearBrakeDust(){brakeFXAt=-Infinity;brakeFXKind='';if(dustCanvas)dustCanvas.style.display='none';}
 function paintBrakeDust(now,vp,pad,w,h,dpr,unit){
  const elapsed=(now-brakeFXAt)/1000;
  if(elapsed<0||elapsed>.72||!(currentId===HAALAND||active?.j?.extras?.jayoRetarget)||healthHP<65||injurySeverity>0||matchMedia('(prefers-reduced-motion: reduce)').matches){clearBrakeDust();return;}
  if(!dustCanvas){
   dustCanvas=document.createElement('canvas');dustCanvas.setAttribute('aria-hidden','true');
   Object.assign(dustCanvas.style,{position:'absolute',pointerEvents:'none',zIndex:'1',display:'none'});
   host.insertBefore(dustCanvas,canvas);dustContext=dustCanvas.getContext('2d');
  }
  if(!dustContext)return;
  const extra=Math.ceil(unit*1.25),width=w+2*extra,height=h+extra*.40;
  Object.assign(dustCanvas.style,{left:(-pad.x-extra)+'px',top:-pad.t+'px',width:width+'px',height:height+'px',display:'block'});
  const dw=Math.round(width*dpr),dh=Math.round(height*dpr);
  if(dustCanvas.width!==dw||dustCanvas.height!==dh){dustCanvas.width=dw;dustCanvas.height=dh;}
  const ctx=dustContext;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const project=([x,y,z])=>{const q=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];if(q<=0)return null;return [extra+w*.5*(1+(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/q),h*.5*(1-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/q)];};
  const origin=project([0,.025,-.09]),back=project([0,.025,-.75]);if(!origin||!back)return;
  const dir=Math.abs(back[0]-origin[0])>unit*.025?Math.sign(back[0]-origin[0]):side==='p'?-1:1,scale=unit/110;
  ctx.save();ctx.translate(origin[0],origin[1]);ctx.scale(-dir*scale,scale);
  for(const p of sampleBrakeDust(elapsed)){
   ctx.beginPath();for(let i=0;i<=48;i++){const a=i*Math.PI*2/48,d=1+.12*Math.sin(a*5+p.seed)+.08*Math.cos(a*3),x=p.x+Math.cos(a)*p.rx*d,y=p.y+Math.sin(a)*p.ry*d;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
   ctx.closePath();ctx.globalAlpha=p.alpha*.94;ctx.fillStyle='#e8e4d3';ctx.fill();ctx.strokeStyle='#585654';ctx.lineWidth=1.5;ctx.stroke();
  }
  const age=(elapsed-.05)/.32;if(age>0&&age<1){ctx.globalAlpha=(1-age)*.75;ctx.strokeStyle='#e8e3d0';ctx.lineWidth=1.3;
   for(let j=0;j<9;j++){const y=(j*7)%13,x=-(j%3)*8-age*(28+j*4),len=13+j*3+age*18;ctx.beginPath();ctx.moveTo(x-len,y);ctx.lineTo(x,y);ctx.stroke();}
  }
  ctx.restore();ctx.globalAlpha=1;
 }
 const cache=new Map();let lastVP=null,lastBones=null,clock=null,healthHP=100,injuryRegion='body',injurySeverity=0;let canvasBox='',clipTime=0,active=null,currentId='',clip='Idle',start=performance.now(),hold=false,serial=0,ready=false,previousPose=null,shownPose=null,previousDelta=null,blendStart=0,blendDuration=130,cam={az:side==='p'?-.42:.35,zoom:1,y:0,pitch:neutralPitch},goal={az:side==='p'?-.42:.35,zoom:1,y:0,pitch:neutralPitch},cameraPhase="idle",pausedUntil=0,last=0;
 try{setup();}catch(error){console.error(error);return {set:()=>{},play:()=>{},reset:()=>{},camera:()=>{}};}
 // V106: high-knee lateral sprint cycle at 80% of V105 cadence. Direction and distance are read from the
 // existing engine; all motion below is pose-only, including the grounded gait.
 const RUN_RATE=.80;
 const gait=now=>({amount:Math.min(1,moveEnvelope(now)*1.2),phase:motion.phase+Math.min(80,Math.max(0,now-motion.changed))*.019});
 let motion={x:0,y:0,dx:0,dy:0,power:0,changed:-Infinity,phase:0,pivotAt:-Infinity};
 // Approved V2: one-shot neutral locomotion accents. No additional accepted travel,
 // time, invulnerability, attack state or action is introduced. Retain the original
 // full running gait between accents.
 const blankAccent=()=>({held:false,last:-Infinity,dx:0,dy:0,distance:0,pressure:0,step:null,brake:null,lastStep:-Infinity});
 let freeAccent=blankAccent(),accentSerial=0;
 function clearMotion(x=0,y=0){motion={x,y,dx:0,dy:0,power:0,changed:-Infinity,phase:0,pivotAt:-Infinity};freeAccent=blankAccent();if(brakeFXKind==='motion')clearBrakeDust();}
 function accentMove(now,dx,dy,travel,pressure){
  const prev=freeAccent,fresh=!prev.held||now-prev.last>180,lateral=Math.abs(dx)>.58;
  const entering=lateral&&(fresh||Math.abs(prev.dx)<=.58||dx*prev.dx+dy*prev.dy<.35);
  if(fresh){prev.distance=0;prev.pressure=0;prev.step=null;}
  if(prev.brake){prev.brake=null;if(brakeFXKind==='motion')clearBrakeDust();}
  // Deliberate lateral start or >~70 degree cut. Small analog jitter is ignored.
  if(entering&&pressure>=.35&&now-prev.lastStep>=110){
   prev.step={id:++accentSerial,at:now,dir:Math.sign(dx),from:shownPose};prev.lastStep=now;
  }else if(!lateral)prev.step=null;
  prev.held=true;prev.last=now;prev.dx=dx;prev.dy=dy;prev.distance+=travel;prev.pressure=Math.max(prev.pressure,pressure);
 }
 function accentHalt(now){
  const a=freeAccent;
  if(!a.held)return;
  a.held=false;a.step=null;
  // All directions, but only after intentional accepted motion (not joystick jitter).
  if(a.distance>=.08&&a.pressure>=.35){
   a.brake={id:++accentSerial,at:now,dx:a.dx,dy:a.dy,pressure:a.pressure,from:shownPose};
   if(a.pressure>=.70&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&healthHP>=65&&injurySeverity===0){
    brakeFXAt=now;brakeFXKind='motion';
   }
  }
 }
 function movementAccentPose(model,next,now,az,protective){
  if(!motion.free||protective||matchMedia('(prefers-reduced-motion: reduce)').matches)return {next};
  const brake=freeAccent.brake,step=freeAccent.step;
  if(brake&&model.clips.Brake_Stop){
   const age=now-brake.at,span=brake.pressure>=.70?460:360;
   if(age>=0&&age<span){
    const c=model.clips.Brake_Stop,t=age/span*c.duration,weight=smoothBlend(age/45)*(brake.pressure>=.70?1:.82);
    let value=pose(model,c,t);
    // Lateral running faces sideways; carry that heading into the skid and turn
    // back to battle stance during recovery, using only the rig's pelvis.
    const i=model.j.nodes.findIndex(n=>n.name==='pelvis');
    if(i>=0&&Math.abs(brake.dx)>.58){
     const raw=az+Math.sign(brake.dx)*Math.PI*.48;
     const yaw=Math.atan2(Math.sin(raw),Math.cos(raw))*(1-smoothBlend((age-130)/(span-130)));
     const q=value[i].rotation,s=Math.sin(yaw/2),w=Math.cos(yaw/2);
     value[i].rotation=norm([w*q[0]+s*q[2],w*q[1]+s*q[3],w*q[2]-s*q[0],w*q[3]-s*q[1]]);
    }
    next=blendPose(next,value,weight);
    if(brake.from&&age<80)next=blendPose(brake.from,next,smoothBlend(age/80));
    return {next,mode:'Brake_Stop',event:brake.id,dir:Math.abs(brake.dx)>.58?(brake.dx<0?'left':'right'):brake.dy<0?'forward':'backward'};
   }
  }
  if(step&&freeAccent.held&&model.clips.Sidestep_Dodge){
   const age=now-step.at,span=510;
   if(age>=0&&age<span){
    // The approved dodge contains an outward step and a return. Sample the
    // outward plant only, then blend into locomotion instead of walking back.
    const c=model.clips.Sidestep_Dodge,previous=model.evadeDir;
    let value;model.evadeDir=step.dir*(Math.cos(az)<0?-1:1)*(model.lefty?-1:1);
    try{value=pose(model,c,Math.min(.64,age/span*.72)*c.duration);}finally{model.evadeDir=previous;}
    const i=model.j.nodes.findIndex(n=>n.name==='pelvis'),root=model.j.nodes.findIndex(n=>n.name==='root');
    if(i>=0){const rest=pose(model,model.clips.Idle,0)[i].translation;for(const k of [0,2])value[i].translation[k]=rest[k]+(value[i].translation[k]-rest[k])*.55;}
    if(root>=0){value[root].translation[0]=next[root].translation[0];value[root].translation[2]=next[root].translation[2];}
    const weight=.96*smoothBlend(age/65)*(1-smoothBlend((age-310)/(span-310)));
    next=blendPose(next,value,weight);
    if(step.from&&age<75)next=blendPose(step.from,next,smoothBlend(age/75));
    return {next,mode:'Sidestep_Dodge',event:step.id,dir:step.dir<0?'left':'right'};
   }
  }
  return {next};
 }
 function moveTo(x,y){
  if(motion.tactical)clearMotion();
  const now=performance.now(),dx=x-motion.x,dy=y-motion.y,len=Math.hypot(dx,dy);motion.x=x;motion.y=y;
  if(len<=.0001)return;
  if(brakeFXKind==='motion')clearBrakeDust();
  const dt=now-motion.changed,reverse=dx*motion.dx+dy*motion.dy<0;
  // Start on an emphatic high-knee key pose instead of barely moving.
  if(dt>220)motion.phase=Math.PI*.5;
  else motion.phase+=(Math.max(0,Math.min(60,dt))*.019+len*2.2)*(Math.abs(dx/len)>.58?RUN_RATE:1);
  if(reverse){motion.phase+=Math.PI*.3;motion.pivotAt=now;}
  motion.dx=dx/len;motion.dy=dy/len;motion.power=Math.min(1,.84+len*7);motion.changed=now;
 }
 // Neutral locomotion is driven by accepted world travel, not screen displacement.
 // Camera-follow keeps the fighter fixed on screen, which must not suppress the gait.
 function freeLocomotion({dx,dy,travel,pressure,seconds}){
  if(![dx,dy,travel,pressure,seconds].every(Number.isFinite)||travel<=0)return;
  if(clip!=='Idle')reset();
  const now=performance.now(),n=Math.hypot(dx,dy)||1,reverse=motion.free&&dx*motion.dx+dy*motion.dy<0;
  accentMove(now,dx/n,dy/n,travel,pressure);
  const phase=motion.free&&now-motion.changed<300?motion.phase:Math.PI*.5;
  const stride=2.15; // one complete cycle per accepted distance in arena units
  motion={x:0,y:0,dx:dx/n,dy:dy/n,power:Math.min(1,.50+.50*pressure),changed:now,phase:(phase+Math.PI*2*travel/stride)%(Math.PI*2),pivotAt:reverse?now:(motion.pivotAt??-Infinity),free:true};
 }
 function haltFree(){if(motion.free){const now=performance.now();accentHalt(now);motion.changed=Math.min(motion.changed,now-80);}else clearMotion();}
 function positionMove({x,y,pace,mode,travel,progress}){
  const t=Math.max(0,Math.min(1,progress)),smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  const power=smooth(t/.16)*smooth((1-t)/.22),len=Math.hypot(x,y)||1;
  // One stride for a step; two for a full sprint, reduced for rim-clipped movement.
  const cycles=(pace===2?2:1)*Math.min(1,Math.max(.35,travel/(pace*1.35)));
  motion={x:0,y:0,dx:x/len,dy:y/len,power,changed:performance.now(),phase:Math.PI*2*(cycles*t+.04),pivotAt:-Infinity,tactical:{pace,mode,progress:t}};
 }
 function moveEnvelope(now){return motion.power*Math.max(0,1-Math.max(0,now-motion.changed-80)/150);}
 function motionPose(model,values,now,az){
  const limp=limpOf(injuryRegion,healthHP,injurySeverity),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,amp=moveEnvelope(now)*(motion.free&&reduced?.65:1);if(!amp||(reduced&&!motion.free))return values;
  const legHurt=limp>.2,armHurt=injuryRegion==='arm'&&(injurySeverity>0||healthHP<65);
  const ids=new Map(model.j.nodes.map((n,i)=>[n.name,i])),parents=new Map();
  model.j.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parents.set(c,i)));
  const byName=n=>values[ids.get(n)];
  const mulQ=(a,b)=>norm([a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]);
  function rot(n,x,y,z){const v=byName(n);if(!v)return;for(const [axis,angle] of [[0,x],[1,y],[2,z]]){const q=[0,0,0,Math.cos(angle/2)];q[axis]=Math.sin(angle/2);v.rotation=mulQ(v.rotation,q);}}
  function jointY(n){
   let i=ids.get(n),chain=[];while(i!==undefined){chain.unshift(i);i=parents.get(i);}
   let m=I();for(const k of chain){const v=values[k];m=mul(m,trs(v.translation,v.rotation,v.scale));}return m[13];
  }
  const sideSign=(Math.cos(az)<0?-1:1)*(model.lefty?-1:1),dx=motion.dx*sideSign,dy=motion.dy;
  const lateral=Math.abs(motion.dx)>.58;
  if(model.athlete?.role==='Quarterback'&&!legHurt){
   const n=lateral?(dx<0?'QB_Pocket_Right':'QB_Pocket_Left'):dy*(side==='p'?1:-1)<0?'QB_Pocket_Forward':'QB_Pocket_Back',c=model.clips[n];
   if(c?.approvedMotion){const cycle=((motion.phase/(2*Math.PI))%1+1)%1,step=pose(model,c,cycle*c.duration),root=ids.get('root');if(root!==undefined)step[root].translation=values[root].translation.slice();let blended=blendPose(values,step,.9*amp);if(armHurt)for(const n of ['upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'])blended[ids.get(n)]=values[ids.get(n)];return blended;}
  }
  if(motion.tactical&&!legHurt){
   const {pace,mode,progress}=motion.tactical,sprint=pace===2,back=mode==='retreat',strafe=mode==='side';
   const hips=byName('pelvis'),ground=Math.min(jointY('foot.L'),jointY('foot.R'));
   const w=Math.sin(motion.phase),twist=Math.cos(motion.phase),stride=(sprint?1:.56)*(back?.72:1),a=amp;
   // Backpedal holds its chest toward the opponent, with short quick steps.
   // Advance/strafe only yaw partially, preserving the collectible face framing.
   const yaw=(back?.13:strafe?(sprint?.66:.42):(sprint?.38:.22))*dx*a;
   if(hips)hips.rotation=mulQ([0,Math.sin(yaw/2),0,Math.cos(yaw/2)],hips.rotation);
   const lean=back?-.12:strafe?.13:sprint?.32:.13;
   rot('pelvis',.08*stride*a,.055*w*a,-.05*dx*a);
   rot('spine',lean*a,.09*w*stride*a,-.065*dx*a);
   rot('chest',.035*a,-.12*w*stride*a,0);rot('neck',-lean*.6*a,0,0);
   // Plant into the final stance; amplitude goes smoothly to zero at both ends.
   const plant=Math.sin(Math.PI*Math.max(0,Math.min(1,(progress-.76)/.24)))*.18*a;
   for(const [limb,k] of [['L',w],['R',-w]]){
    const front=Math.max(0,k),rear=Math.max(0,-k),s=limb==='L'?1:-1;
    const thigh=back?.55*front-.66*rear:-1.14*front+.64*rear;
    rot('thigh.'+limb,thigh*stride*a-.10*plant,0,(strafe?.18*dx*k:.04*s)*a);
    rot('shin.'+limb,(.11+.92*front+.35*rear)*stride*a+plant,0,0);
    rot('foot.'+limb,(-.21*front-.12*rear)*stride*a,0,0);
    if(!armHurt&&(limb==='L'||!model.hasBat)){
     rot('upper_arm.'+limb,(back?-.42:.67)*k*stride*a,0,s*.12*a);
     rot('forearm.'+limb,-(.32+.24*rear)*stride*a,0,0);
    }
   }
   // Fix the foot support height and allow just a small sprint spring.
   if(hips){const low=Math.min(jointY('foot.L'),jointY('foot.R')),correction=Math.max(-.48,Math.min(.30,ground-low));hips.translation=[hips.translation[0],hips.translation[1]+correction+(sprint?.035:0)*Math.abs(twist)*a,hips.translation[2]];}
   return values;
  }
  if(!legHurt&&!lateral){
   const name=dy*(side==='p'?1:-1)<0?'Forward_Run':'Backpedal',period=2*Math.PI,cycle=((motion.phase+Math.min(80,now-motion.changed)*.019)%period+period)%period/period;
   const depth=choreoPose(model,model.clips[name],cycle*(model.clips[name]?.duration||1));
   // Blend from the existing idle/injury pose; no simulated distance changes.
   let blended=blendPose(values,depth,.83*amp);
   if(armHurt)for(const n of ['upper_arm.L','forearm.L','hand.L','upper_arm.R','forearm.R','hand.R'])blended[ids.get(n)]=values[ids.get(n)];
   return blended;
  }
  if(legHurt){
   // Respect the sustained limp and arm hold. Non-lateral moves keep an agile dodge.
   const a=amp*.30;
   rot('pelvis',.04*dy*a,.16*dx*a,-.12*dx*a);
   rot('spine',.28*dy*a,.22*dx*a,-.40*dx*a);
   rot('chest',.10*dy*a,-.16*dx*a,-.13*dx*a);
   rot('neck',-.12*dy*a,0,.12*dx*a);
   if(!legHurt){
    const stride=Math.sin(motion.phase+Math.min(80,now-motion.changed)*.019)*amp;
    rot('thigh.L',-.32*stride-.14*amp,0,.11*dx*amp);rot('thigh.R',.32*stride-.14*amp,0,.11*dx*amp);
    rot('shin.L',.19*amp+.25*Math.max(0,stride),0,0);rot('shin.R',.19*amp+.25*Math.max(0,-stride),0,0);
   }
   if(!armHurt&&!model.hasBat){rot('upper_arm.L',-.26*amp,0,.19*amp);rot('upper_arm.R',.27*amp,0,-.19*amp);}
   return values;
  }
  const hips=byName('pelvis'),ground=Math.min(jointY('foot.L'),jointY('foot.R'));
  const phase=motion.phase+Math.min(80,Math.max(0,now-motion.changed))*.019*RUN_RATE;
  const wave=Math.sin(phase),twist=Math.cos(phase),run=amp;
  // The goalkeeper and the defender wait in a crouch. The stride is authored for straight legs, so stand him up first.
  if(model.keeper)for(const n of ['pelvis','spine','chest','thigh.L','shin.L','foot.L','thigh.R','shin.R','foot.R']){
   const v=byName(n),rest=model.j.nodes[ids.get(n)];if(!v||!rest)continue;
   let q=rest.rotation||[0,0,0,1];if(dot(v.rotation,q)<0)q=q.map(x=>-x);
   v.rotation=norm(v.rotation.map((x,k)=>x+(q[k]-x)*run));
   if(n==='pelvis'&&rest.translation)v.translation=v.translation.map((x,k)=>x+(rest.translation[k]-x)*run);
  }
  // Face the direction of screen travel, rather than sliding while facing
  // forward. World-up yaw uses the same camera azimuth as the renderer.
  const rawYaw=az+Math.sign(motion.dx)*Math.PI*.48;
  const yaw=Math.atan2(Math.sin(rawYaw),Math.cos(rawYaw))*run;
  if(hips){const q=[0,Math.sin(yaw/2),0,Math.cos(yaw/2)];hips.rotation=mulQ(q,hips.rotation);}
  rot('pelvis',.11*run,.11*wave*run,0);
  rot('spine',.40*run,-.17*wave*run,.045*twist*run);
  rot('chest',.15*run,.24*wave*run,-.055*twist*run);
  rot('neck',-.25*run,0,0);
  const pivot=Math.max(0,1-(now-motion.pivotAt)/150)*run,brake=Math.max(0,Math.min(1,(now-motion.changed-80)/60))*run;
  rot('pelvis',0,.20*dx*pivot,-.10*dx*pivot);rot('chest',-.18*brake,-.24*dx*pivot,.12*dx*pivot);
  // Above-hip anime front knee (longer apex), unchanged rear extension, folded recovery leg, and
  // reciprocal arm pumps. No root x/z displacement: actual clearance is unchanged.
  for(const [side,w] of [['L',wave],['R',-wave]]){
   const front=Math.pow(Math.max(0,w),.78),back=Math.max(0,-w);
   rot('thigh.'+side,(-1.88*front+.84*back)*run-.12*(brake+pivot),0,.065*(side==='L'?1:-1)*run);
   rot('shin.'+side,(.12+1.60*front+.44*back)*run+.20*(brake+pivot),0,0);
   rot('foot.'+side,(-.22*front-.30*back)*run,0,0);
   if(!armHurt&&(side==='L'||!model.hasBat)){
    rot('upper_arm.'+side,(.72*front-.88*back)*run,0,(side==='L'?.12:-.12)*run);
    rot('forearm.'+side,-(.65+.34*back)*run,0,0);
   }else if(!armHurt&&model.hasBat&&side==='R'){
    // V107: a pronounced left/right bat sweep in the side-on running view.
    // Shoulder, elbow and wrist move together; the bat remains in the grip.
    rot('upper_arm.R',(.55-.48*w)*run,0,-.65*run);
    rot('forearm.R',(-.20+.10*w)*run,0,0);
    rot('hand.R',(.35-.27*w)*run,0,-.70*run);
   }
  }
  // Match the original support ankle height and add a tiny airborne beat.
  // This keeps the extended stride from sinking into the painted floor.
  if(hips){const displaced=Math.min(jointY('foot.L'),jointY('foot.R'));const correction=Math.max(-.68,Math.min(.24,ground-displaced));hips.translation=[hips.translation[0],hips.translation[1]+correction+.055*Math.pow(Math.abs(twist),2)*run,hips.translation[2]];}
  return values;
 }
 const injuryBlendMs=460;
 const smoothBlend=t=>{const k=Math.min(1,Math.max(0,t));return k*k*(3-2*k);};
 function health(hp,injury='body',severity=0){
  const nextHP=Math.max(0,Math.min(100,Number.isFinite(hp)?hp:100)),nextRegion=injury||'body';
  if(nextHP===healthHP&&nextRegion===injuryRegion&&severity===injurySeverity)return;
  // Preserve the last rendered pose when injury or severity changes in idle.
  // A real attack/guard returns via reset's existing clip transition instead.
  if(clip==='Idle'&&shownPose&&(healthHP<65||nextHP<65||injurySeverity>0||severity>0)){previousPose=shownPose;previousDelta=active?.primitives[0]?.delta.slice()||null;blendStart=performance.now();blendDuration=injuryBlendMs;}
  healthHP=nextHP;injuryRegion=nextRegion;injurySeverity=severity;
 }
 let captureCue=false,cueMix=0,pendingCosmetic=null;function cue(activeCue){captureCue=!!activeCue;}
 function reset(){captureCue=false;cueMix=0;pendingCosmetic=null;clock=null;pausedUntil=0;if(clip!=='Idle'&&shownPose){previousPose=shownPose;previousDelta=active?.primitives[0]?.delta.slice()||null;blendStart=performance.now();blendDuration=healthHP>0&&(healthHP<65||injurySeverity>0)?330:165;}clip='Idle';start=performance.now();hold=false;}
 // The winner: full body first, then a push in to the face and raised arms.
 const PUSH=[{zoom:1.12,y:.30},{zoom:.64,y:1.22}],PUSH_MS=1700;let pushAt=0;
 // Full body, close up, and beside the XP. A celebration that reaches higher brings its own three.
 const winShots=()=>active?.clips[clip]?.camera||[...PUSH,{zoom:.86,y:.88}];
 function camera(phase){const sign=side==='p'?-1:1,old=cameraPhase;cameraPhase=phase;
 const ha=frontal(currentId),base=battleBase(side,currentId);
 const face=(ha?(side==='p'?-.09:.30):.66)-base;
 pushAt=phase==='victory'?performance.now():0;goal=phase==='victory'?{az:face,...winShots()[0]}:phase==='victory-xp'?{az:face,...winShots()[2]}:phase==='portrait'?{az:(ha?(side==='p'?-.09:.30):.66)-base,zoom:.40,y:1.02}:phase==='windup'?{az:.26*sign,zoom:.96,y:.035}:phase==='release'?{az:0,zoom:1,y:0}:phase==='impact'?{az:.12*sign,zoom:.93,y:.05}:{az:phase==='idle'?neutralOffset(side,currentId):0,zoom:1,y:0};
 if(!phase.startsWith('victory')&&matchMedia('(prefers-reduced-motion: reduce)').matches)goal={az:phase==='idle'?neutralOffset(side,currentId):0,zoom:1,y:0};
 goal.pitch=phase==='idle'?neutralPitch:0;
 // Cuts are deliberate; return to the wide shot before a projectile is created.
 if(phase==='portrait'||old==='portrait'||phase==='victory'||old==='victory'||phase==='release'){cam={...goal};if(ready&&active)draw(performance.now());}
 }
 function hitStop(ms){if(!ready||!active)return;pausedUntil=performance.now()+ms;start+=ms;}
 async function set(id){if(currentId===id)return;clearBrakeDust();clearMotion();currentId=id;let key=++serial;active=null;ready=false;previousPose=null;shownPose=null;previousDelta=null;host.classList.remove('rig-ready','rig-loading');reset();if(!manifest[id])return;host.classList.add('rig-loading');
 try{if(!cache.has(id))cache.set(id,getModel(manifest[id],typeof ROSTER!=='undefined'?ROSTER.find(a=>a.id===id):null).catch(e=>{cache.delete(id);throw e;}));const m=await cache.get(id);if(key!==serial)return;active=m;ready=true;if(cameraPhase==='idle'){goal.az=neutralOffset(side,id);goal.pitch=neutralPitch;cam={...goal};}host.classList.remove('rig-loading');host.classList.add('rig-ready');const pending=pendingCosmetic;pendingCosmetic=null;if(pending&&pending.id===id&&performance.now()-pending.time<450)play(pending.name);}catch(e){if(key===serial){host.classList.remove('rig-loading');currentId=null;}console.warn('JAYO rig fallback:',e);}
 }
 // screenSide: -1 or 1 leans that way on screen, whichever way the camera faces; 0 keeps the default.
 function play(name,freeze=false,timing=null,screenSide=0){if(active)active.evadeDir=screenSide?screenSide*(Math.cos(shownAz)<0?-1:1):side==='p'?-1:1;if(active?.lefty)active.evadeDir*=-1;
 if(active?.j.extras?.jayoTightEnd&&name==='Sidestep_Dodge')name='TE_Spin_Dodge';
 if(active?.clips.Hurdle_Dodge&&/^(Sidestep|Duck|Jump|Backward)_Dodge$/.test(name))name=active.evadeDir<0?'Hurdle_Dodge_R':'Hurdle_Dodge';
 if(!active||!active.clips[name]){
  pendingCosmetic=['Arena_Entrance','Switch_In'].includes(name)||window.JAYOSportMotion?.isIntro(name)?{name,id:currentId,time:performance.now()}:null;return false;
 }pendingCosmetic=null;captureCue=false;cueMix=0;clearMotion();previousPose=shownPose;previousDelta=active?.primitives[0]?.delta.slice()||null;blendStart=performance.now();const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const hit=/^(Head_Clutch|Arm_Grab|Limp|Body_Recoil|Deflect_|Failed_Rally_|Glancing_Deflect|Knockdown)/.test(name);
 const fresh=name==='Capture_Control'||name==='Capture_Ready'||active.clips[name].sportSpec?.phase==='control'||active.clips[name].sportSpec?.phase==='ready';
 blendDuration=reduced?(active.clips[name].procedural?65:120):hit?34:fresh?46:active.clips[name].procedural?72:92;if((name==="Rally_Return"||active.clips[name].sportSpec?.phase==="return")&&timing?.[0]?.[1]===15/24){previousPose=null;previousDelta=null;}clip=name;start=performance.now();pausedUntil=0;hold=freeze;clock=timing;if(active.clips[name].hurdle)active.hurdleRise=hurdleRoom();clearBrakeDust();if(name==='Brake_Stop'&&currentId===HAALAND&&!reduced&&healthHP>=65&&injurySeverity===0){brakeFXAt=start;brakeFXKind='clip';}return true;}
 // How much of the hurdle's height fits under the health bars: 1 is all of it, 0 keeps his hips at standing height with his legs still off the floor.
 function hurdleRoom(){
  const stage=document.getElementById('stage'),top=stage.getBoundingClientRect().top,bars=[...stage.querySelectorAll('.hud')].map(h=>h.getBoundingClientRect()).filter(b=>b.width);
  const left=stage.getBoundingClientRect().left,home=Math.max(0,parseFloat(host.style.getPropertyValue('--evade-y'))||0);// he drifts back to his mark in the air
  // A bar he can't get under even at his lowest, as on a laptop, doesn't hold him down.
  let room=1;
  for(const at of [.48,.70]){
   active.hurdleRise=0;const low=anchor('head',at);active.hurdleRise=.2;const some=anchor('head',at);if(!low||!some)return 0; // already off the top
   const lift=(low.y-some.y)*5,crown=lift*.6,floor=Math.max(0,...bars.filter(b=>b.left-left<low.x+crown&&b.right-left>low.x-crown&&b.bottom-top<low.y-home+crown).map(b=>b.bottom-top))+4;
   if(lift>1)room=Math.min(room,(low.y-home-crown-floor)/lift);
  }
  return Math.max(0,room);
 }
 // Laptops draw every action frame at up to 60 a second and breathing at 30; phones keep the lighter pace.
 const laptop=!!window.JAYOKeys?.on;
 let lastFrame=0,testing=false,shownAz=0;function frame(now){requestAnimationFrame(frame);if(testing||document.getElementById('battle-root')?.inert||document.getElementById('boxDialog')?.open||document.getElementById('pilotDialog')?.open||!active||!ready||now-lastFrame<(clip==='Idle'&&moveEnvelope(now)<=0&&!(healthHP>0&&healthHP<65)?(laptop?30:70):(laptop?14:33)))return;lastFrame=now;draw(now);}
 // Release-frame override samples the live full-resolution renderer, not QA.
 function contact(){if(!ready||!active||clip==='Idle')return false;previousPose=null;previousDelta=null;return draw(performance.now(),null,null,15/24);}
 function draw(now,testTime=null,injurySample=null,forcedTime=null){if(!active||!ready)return false;const roomy=custom(currentId)||active.hasBat&&!!(active.clips[clip]?.intro||active.clips[clip]?.celebration),own=roomy||canvasBox,ow=own?host.clientWidth:canvas.clientWidth,oh=own?host.clientHeight:canvas.clientHeight;if(!ow||!oh)return;
 // Dives, raised gloves and Kohli's raised bat leave the normal frame, so they get a larger canvas around the
 // same fighter box. His on-screen size and the box used by the game are unchanged.
 const unit=oh/2/((side==='p'?5.55:5.85)*Math.max(1,.61*oh/ow)*Math.tan(.33)),pad=roomy?{x:Math.max(0,Math.ceil(3.1*unit-ow/2)),t:Math.ceil(unit),b:Math.ceil(.45*unit)}:{x:0,t:0,b:0};
 const w=ow+2*pad.x,h=oh+pad.t+pad.b,box=[-pad.x,-pad.t,w,h].join();if(own&&box!==canvasBox){canvasBox=box;Object.assign(canvas.style,{left:-pad.x+'px',top:-pad.t+'px',right:'auto',bottom:'auto',width:w+'px',height:h+'px'});}let dpr=Math.min(devicePixelRatio||1,matchMedia('(max-width: 760px)').matches?1.5:2,(testTime===null?(roomy?1700:960):injurySample?300:180)/Math.max(w,h));let cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}gl.viewport(0,0,cw,ch);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(pg);// Both V16 baked UV masters disable legacy procedural overlays.
 gl.uniform1i(locHaalandFace,0);gl.uniform1i(locMasterKind,0);gl.uniform1i(locCharacterStyle,active.painted?0:active.hasBat?2:1);
 let c=presentationClip(clip),dur=c.duration||1,t=Math.max(0,((pausedUntil>now?pausedUntil:now)-start)/1000);
 if(testTime===null&&clock&&clip!=='Idle'){const wall=t,keys=clock;let i=0;while(i<keys.length-2&&wall>=keys[i+1][0])i++;const a=keys[i],b=keys[i+1],f=Math.min(1,Math.max(0,(wall-a[0])/(b[0]-a[0])));t=wall>=keys[keys.length-1][0]?dur:a[1]+(b[1]-a[1])*f;}
 if(forcedTime!==null)t=Math.min(dur,Math.max(0,forcedTime));else if(testTime!==null)t=Math.min(dur,Math.max(0,testTime));else if(clip==='Idle')t%=dur;else if(t>=dur-1e-6){if(c.loop)t=c.loop+(t-c.loop)%(dur-c.loop);else if(hold)t=dur;else{reset();c=active.clips.Idle;t=0;}}
 clipTime=t;let delta=Math.max(0,Math.min(1,(now-last)/150));last=now;if(pushAt&&testTime===null){const f=smoothBlend((now-pushAt)/PUSH_MS),[from,to]=winShots();for(const k of ['zoom','y'])cam[k]=goal[k]=from[k]+(to[k]-from[k])*f;}for(const k of ['az','zoom','y','pitch'])cam[k]=(cam[k]??0)+((goal[k]??0)-(cam[k]??0))*delta;let x=active.center[0]+(cameraPhase==='portrait'&&currentId==='men-cricket-virat-kohli'?.12:0),y=1.65+cam.y,az=battleBase(side,currentId)+cam.az,ar=ow/oh,dist=(side==='p'?5.55:5.85)*Math.max(1,.61/ar)*cam.zoom;
 const baseEye=[x+dist*Math.sin(az),y+.17,dist*Math.cos(az)],pitch=testTime===null&&rigOverhead===0?cam.pitch:0;
 let eye=[baseEye[0],baseEye[1]+dist*pitch,baseEye[2]],vp=mul(persp(.66,ar,.05,100),view(eye,[x,y,0]));
 if(pitch){
  // Preserve the projected floor anchor exactly when elevating the camera.
  const baseVP=mul(persp(.66,ar,.05,100),view(baseEye,[x,y,0])),at=(m,i)=>m[i]*x+m[12+i],dy=at(baseVP,1)/at(baseVP,3)-at(vp,1)/at(vp,3);
  for(let k=0;k<4;k++)vp[k*4+1]+=dy*vp[k*4+3];
 }
 if(rigOverhead>0&&testTime===null){
  // Turn this fighter's camera around their feet with the arena's. It also backs away, or the head would look far too big from above.
  const a=1.28*rigOverhead,far=1+1.6*rigOverhead,ca=Math.cos(a),sa=Math.sin(a),fx=Math.sin(az),fz=Math.cos(az),turn=(o,y)=>[x+(o*ca-y*sa)*fx,o*sa+y*ca,(o*ca-y*sa)*fz];
  const e2=turn(dist,eye[1]),t2=turn(0,y),e3=e2.map((v,i)=>t2[i]+(v-t2[i])*far),q=mul(persp(.66,ar,.05,100),view(e3,t2)),at=(m,i)=>m[i]*x+m[12+i],w0=at(vp,3),w1=at(q,3),s=w1/w0;
  const ox=at(vp,0)/w0-s*at(q,0)/w1,oy=at(vp,1)/w0-s*at(q,1)/w1;for(let k=0;k<4;k++){q[k*4]=q[k*4]*s+ox*q[k*4+3];q[k*4+1]=q[k*4+1]*s+oy*q[k*4+3];}
  vp=q;eye=e3;
 }
 for(let k=0;k<4;k++){vp[k*4]*=ow/w;vp[k*4+1]=vp[k*4+1]*oh/h+vp[k*4+3]*(pad.b-pad.t)/h;}
 // The camera and his place both move while he is in the air, so keep measuring.
 if(c.hurdle&&testTime===null){lastVP=vp;const was=active.hurdleRise??1,room=hurdleRoom();active.hurdleRise=was+(room-was)*(room<was?.6:.15);}
 shownAz=az;let next=pose(active,c,t),blendFactor=1,fatigueMix=0,fatigueTime=0,fatigueName='Limp';
 // Only the idle pose is affected. Attacks, defense, dodges, KO and clip QA stay unchanged.
 if(injurySample){const f=fatiguePose(active,next,injurySample.region,20,injurySample.phase,false);next=blendPose(next,f.values,smoothBlend(injurySample.blend));fatigueMix=f.mix*smoothBlend(injurySample.blend);fatigueTime=f.time;fatigueName=f.name;}
 else if(testTime===null&&clip==='Idle'&&healthHP>0&&(healthHP<65||injurySeverity>0)&&active.clips.Limp){
   const f=injurySeverity===0?severeFatiguePose(active,next,healthHP,now,matchMedia('(prefers-reduced-motion: reduce)').matches,gait(now)):fatiguePose(active,next,injuryRegion,healthHP,now,matchMedia('(prefers-reduced-motion: reduce)').matches,injurySeverity,gait(now));
   next=f.values;fatigueMix=f.mix;fatigueTime=f.time;fatigueName=f.name;
 }
 // Do not let cosmetic non-combat poses override an active injured limb.
 // Damaging return variants use the regional reaction, not a cosmetic override.
 const protective=healthHP>0&&(injurySeverity>0||healthHP<65);
 if(testTime===null&&protective&&!c.win&&!c.celebration&&(c.cosmetic||c.choreo&&!c.base)){
  const f=fatiguePose(active,pose(active,active.clips.Idle,0),injuryRegion,healthHP,now,matchMedia('(prefers-reduced-motion: reduce)').matches,injurySeverity,gait(now));
  // A hurt athlete can lift the free arm in a modest victory gesture
  // while the injured leg, bat carry, and protected arm remain intact.
  if(clip==='Victory'&&injuryRegion==='leg'){
   const celebration=next;for(const name of ['upper_arm.L','forearm.L','hand.L']){const i=active.j.nodes.findIndex(n=>n.name===name);f.values[i]=blendPose([f.values[i]],[celebration[i]],.42)[0];}
  }
  next=f.values;fatigueMix=f.mix;fatigueTime=f.time;fatigueName=f.name;
 }else if(testTime===null&&clip==='Idle'&&healthHP>=65&&healthHP<88&&injurySeverity===0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  next=blendPose(next,pose(active,active.clips.Light_Fatigue,(now%1400)/1000),.55);
 }
 if(testTime===null&&clip==='Idle'){
  const stance=active.athlete?.role==='Bowler'?'Bowler_Ready':active.athlete?.sport==='golf'?'Golf_Address':null;
  if(stance&&active.clips[stance]?.approvedMotion&&!protective&&!captureCue&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const amount=.78*(1-Math.min(1,moveEnvelope(now)*3));
   if(amount>0){const st=active.clips[stance];next=blendPose(next,pose(active,st,Math.min(st.duration,.45+.05*Math.sin(now/380))),amount);}
  }
  next=motionPose(active,next,now,az);
  const brakeAge=now-motion.changed-80;
  const forwardBrake=!motion.free&&(currentId===HAALAND||active?.j?.extras?.jayoRetarget)&&!protective&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&motion.power>0&&Math.abs(motion.dx)<=.58&&motion.dy*(side==='p'?1:-1)<0&&brakeAge>=0&&brakeAge<360;
  if(forwardBrake){
   const t=brakeAge/1000,poseBrake=pose(active,active.clips.Brake_Stop,t);
   next=blendPose(next,poseBrake,smoothBlend(brakeAge/55));
   if(brakeFXKind!=='motion'||brakeFXAt!==motion.changed+80){brakeFXAt=motion.changed+80;brakeFXKind='motion';}
  }
  const accent=movementAccentPose(active,next,now,az,protective);next=accent.next;
  const allowCue=!protective&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wantCue=allowCue&&captureCue&&moveEnvelope(now)<.20?1:0;
  // Ease into and out of the ready stance, without overriding a hurt limb or
  // delaying the actionable green window. Delta refers only to renderer time.
  cueMix=allowCue?cueMix+(wantCue-cueMix)*Math.min(1,delta*1.7):0;
  if(cueMix>.005){const readyName=active.keeper?'Capture_Ready':active.athlete?.role==='Bowler'?'Bowling_Rally_Ready':active.athlete?.sport==='cricket'&&active.athlete?.role==='Batter'?'Batter_Ready':window.JAYOSportMotion?.rally(active.athlete?.sport||(active.hasBat?'cricket':'soccer'),'ready')||'Capture_Ready';const ready=pose(active,active.clips[readyName]||active.clips.Capture_Ready,.35);next=blendPose(next,ready,.70*cueMix);}
 }if(!previousPose)previousDelta=null;if(previousPose){let f=smoothBlend((now-blendStart)/blendDuration);blendFactor=f;next=blendPose(previousPose,next,f);if(f>=1){previousPose=null;previousDelta=null;}}shownPose=next;lastVP=vp;lastBones=skeleton(active,next);gl.uniformMatrix4fv(locVP,false,vp);gl.uniform3fv(locEye,eye);setBones(active,lastBones);for(let p of active.primitives){
 if(p.equipment&&fieldingBatHidden(active,c))continue;
 const hasCorrection=!!active.corrections?.clips?.[c.base||(c.procedural?'Idle':clip)];
 if(p.golfHead){const w=golfHeadWeight(c,t);if(w||p.dirty){for(let i=0;i<p.delta.length;i++)p.delta[i]=p.golfHead[i]*w;gl.bindBuffer(gl.ARRAY_BUFFER,p.correctionBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,p.delta);p.dirty=w>0;}}
 if(!p.equipment&&!p.golfHead&&(hasCorrection||fatigueMix>0||p.dirty||previousDelta)){
  sampleCorrectives(active,clip,t,p.delta);if(!active.j.extras?.jayoFourRelease&&['Arm_Grab','Limp'].includes(c.base||clip))for(let i=0;i<p.delta.length;i++)p.delta[i]*=.25;
  if(fatigueMix>0){if(!p.fatigueDelta||p.fatigueDelta.length!==p.delta.length)p.fatigueDelta=new Float32Array(p.delta.length);sampleCorrectives(active,fatigueName,fatigueTime,p.fatigueDelta);for(let i=0;i<p.delta.length;i++)p.delta[i]=p.delta[i]*(1-fatigueMix)+p.fatigueDelta[i]*fatigueMix;}
  if(previousDelta&&previousDelta.length===p.delta.length&&blendFactor<1)for(let i=0;i<p.delta.length;i++)p.delta[i]=previousDelta[i]*(1-blendFactor)+p.delta[i]*blendFactor;
  gl.bindBuffer(gl.ARRAY_BUFFER,p.correctionBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,p.delta);p.dirty=hasCorrection||fatigueMix>0||!!previousDelta;
 }
 gl.bindVertexArray(p.vao);gl.uniformMatrix4fv(locVP,false,vp);gl.uniform4fv(locColor,p.color);gl.uniform1i(locBase,0);gl.uniform1i(locRough,1);gl.uniform1i(locHasBase,!!p.base);gl.uniform1i(locHasRough,!!p.rough);gl.uniform1f(locRoughness,p.roughness);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.base);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.rough);gl.drawElements(gl.TRIANGLES,p.count,p.type,0);}
 if(testTime===null&&brakeFXKind)paintBrakeDust(now,vp,pad,w,h,dpr,unit);
 return true;
 }
 function anchor(key,at=null){
   if(!active||!ready||!lastVP||!lastBones)return null;
   const ha=currentId===HAALAND||custom(currentId);
   if(key==='mitts'){const a=anchor('gloveL',at),b=anchor('glove',at);return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:null;}
   const pts=ha?{glove:['hand.R',[-.56,1.47,.20]],gloveL:['hand.L',[.56,1.47,.20]],foot:['foot.R',[-.555,.061,.281]],footL:['foot.L',[.555,.061,.281]],bat:['hand.R',[-.64,1.50,.04]],racket:['hand.R',RACKET_HEAD],head:['head',[-.008,3.052,.173]],brow:['head',[-.008,3.13,.33]],arm:['upper_arm.R',[-.46,2.28,.03]],leg:['shin.R',[-.39,.71,.10]],body:['chest',[0,2.4,.19]]}:{foot:['foot.R',[-.272,.049,.31]],bat:['hand.R',[-.483,.569,.371]],head:['head',[.189,3.079,.169]],arm:['upper_arm.R',[-.36,2.28,.0]],leg:['shin.R',[-.177,.70,.13]],body:['chest',[.03,2.46,.18]]};
   Object.assign(pts,MESH_CONTACT[currentId]||{},active.j.extras?.jayoAnchors||{});if(active.j.extras?.jayoGolf)pts.golf=["golf_club",[-.0448,-1.5132,.0249]];let item=pts[key];if(!item)return null;
   // Anchor the projectile and charge to the actual striking foot. Body,
   // injury, header and cricket anchors keep their anatomical geometry.
   if(key==='foot'&&ha&&window.JAYOSportMotion?.preferredSide(active.athlete)==='left')item=['foot.L',[-item[1][0],item[1][1],item[1][2]]];
   if(key==='racket'&&!meshContact(active,key)&&!active.j.extras?.jayoFourRelease)item=[item[0],[item[1][0]+gripShift(active),item[1][1],item[1][2]]];
   if(key==='racket'&&!meshContact(active,key)&&active.lefty)item=['hand.L',[-item[1][0],item[1][1],item[1][2]]];
   const i=active.skin.joints.findIndex(j=>active.j.nodes[j].name===item[0]);if(i<0)return null;
   const bones=at!==null&&active.clips[clip]?skeleton(active,pose(active,active.clips[clip],Math.min(at,active.clips[clip].duration))):lastBones;
   const b=bones.slice(i*16,i*16+16),[x,y,z]=item[1];
   const wx=b[0]*x+b[4]*y+b[8]*z+b[12],wy=b[1]*x+b[5]*y+b[9]*z+b[13],wz=b[2]*x+b[6]*y+b[10]*z+b[14];
   const v=lastVP,sx=v[0]*wx+v[4]*wy+v[8]*wz+v[12],sy=v[1]*wx+v[5]*wy+v[9]*wz+v[13],w=v[3]*wx+v[7]*wy+v[11]*wz+v[15];
   if(!Number.isFinite(w)||w<=0)return null;
   const r=canvas.getBoundingClientRect(),stage=document.getElementById('stage').getBoundingClientRect();
   const X=r.left-stage.left+(sx/w+1)*r.width*.5-(window.JAYORanges?.dodgePan||0),Y=r.top-stage.top+(1-sy/w)*r.height*.5;
   if(!Number.isFinite(X)||!Number.isFinite(Y)||X< -20||X>stage.width+20||Y< -20||Y>stage.height+20)return null;
   return {x:X,y:Y};
 }
 function presentationClip(name){const c=active?.clips[name]||active?.clips.Idle;if(c?.retargetRevision&&c.legacy&&(!useRetargetMotion(active)||(healthHP>0&&(healthHP<65||injurySeverity>0)&&['Victory','Defeat','Switch_In','Switch_Out','Arena_Entrance'].includes(name))))return c.legacy;return c;}
 function presentationDuration(name){return presentationClip(name)?.duration||0;}
 function recoveryDuration(){return active&&clip==='Recover_Energy'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&healthHP>=65&&injurySeverity===0?active.clips[clip].duration:0;}
 function status(){return {ready:ready&&!!active,clip,time:clipTime,duration:presentationDuration(clip),clips:active?Object.keys(active.clips):[],approvedClips:active?Object.keys(active.clips).filter(n=>active.clips[n].approvedMotion):[],correctives:!!active?.corrections,retargeted:!!active?.j?.extras?.jayoRetarget,foot:active?.athlete?.dominantFoot,battingHand:active?.athlete?.battingHand,bowlingArm:active?.athlete?.bowlingArm,mirrorCoverage:active?.mirrorMap?active.mirrorMap.reduce((n,i)=>n+(i>=0),0)/active.mirrorMap.length:null};}
 // Exercise the exact loaded renderer: sample the entire clip at 13 times and issue a real GPU draw at mid-pose.
 function verifyOne(name){
  if(!ready||!active?.clips[name])return {name,ok:false,error:'Model or clip unavailable'};
  if(!active.corrections&&!active.j.extras?.jayoRetarget)return {name,ok:false,error:'Corrective asset unavailable'};
  const c=active.clips[name];testing=true;const before=clip;let draws=0;
  try{
   let scratch=new Float32Array(active.primitives[0].vertexCount*3);
   for(let i=0;i<13;i++){let t=c.duration*i/12;let bone=skeleton(active,pose(active,c,t));if(!bone.every(Number.isFinite))throw Error('Non-finite bone transform');sampleCorrectives(active,name,t,scratch);if(!scratch.every(Number.isFinite))throw Error('Non-finite vertex correction');}
   previousPose=null;previousDelta=null;clip=name;hold=true;start=performance.now();if(!draw(start,c.duration*.5))throw Error('No render');draws++;let error=gl.getError();if(error!==gl.NO_ERROR)throw Error('WebGL error '+error);
   return {name,ok:true,samples:13,draws,corrective:!!active.corrections?.clips?.[name],procedural:!!c.procedural};
  }catch(e){return {name,ok:false,error:String(e),draws};}
  finally{clip=before;reset();testing=false;}
 }
 // Capture a small contact sheet with actual GPU-drawn poses. The injury input is
 // sampled with the same easing and corrective blend as live gameplay.
 function verifyInjury(region){
  if(!ready||!active?.clips.Limp)return {ok:false,error:'Rig unavailable'};
  const before={clip,hold,start,clock,previousPose,previousDelta,shownPose,blendStart,blendDuration,cam:{...cam},goal:{...goal},last,pausedUntil};
  const steps=[['Ready',0,0],['Transition',.5,180],['Injury',1,80],...(region==='leg'?[['Hop apex',1,520]]:[]),['Recovery',.5,850],['Ready again',0,1100]];
  const images=[];let samples=0,maxStep=0;
  try{testing=true;clip='Idle';hold=false;previousPose=null;previousDelta=null;cam={az:0,zoom:1,y:0};goal={...cam};
   const base=pose(active,active.clips.Idle,0),f=fatiguePose(active,base,region,20,80,false);
   let prev=null;
   for(let i=0;i<=12;i++){const z=blendPose(base,f.values,smoothBlend(i/12)),bones=skeleton(active,z);if(!bones.every(Number.isFinite))throw Error('Non-finite joint transform');if(prev){for(let k=0;k<z.length;k++){const a=prev[k].rotation,b=z[k].rotation;maxStep=Math.max(maxStep,2*Math.acos(Math.min(1,Math.abs(dot(a,b)))));}}prev=z;samples++;}
   for(const [label,blend,phase] of steps){if(!draw(performance.now(),0,{region,blend,phase}))throw Error('No GPU draw');const err=gl.getError();if(err!==gl.NO_ERROR)throw Error('WebGL '+err);images.push({label,src:canvas.toDataURL('image/png')});}
   return {ok:true,region,samples,draws:images.length,maxStepDegrees:Math.round(maxStep*180/Math.PI*10)/10,images};
  }catch(e){return {ok:false,region,error:String(e),samples,draws:images.length,images};}
  finally{({clip,hold,start,clock,previousPose,previousDelta,shownPose,blendStart,blendDuration,cam,goal,last,pausedUntil}=before);testing=false;}
 }
 // Opponent screen: several fighters in one picture, each with its own camera aimed at the top of a pedestal.
 // item: {id, x, y, unit, az, time, dim}. x,y is where the fighter stands in CSS pixels; unit is pixels per model unit.
 const lineupModels=new Map();
 function lineupLoad(id){if(!lineupModels.has(id))lineupModels.set(id,getModel(manifest[id],ROSTER.find(a=>a.id===id)).catch(e=>{lineupModels.delete(id);throw e;}));return lineupModels.get(id);}
 // Someone far down the row gives their memory back. The browser still has their files if they come around again.
 function lineupDrop(id,keepFiles){const m=lineupModels.get(id);if(!m)return;lineupModels.delete(id);trimCaches();m.then(x=>x.free(),()=>{});}
 function lineupView(item,w,h){
  const d=15,el=.085,eye=[d*Math.sin(item.az)*Math.cos(el),d*Math.sin(el),d*Math.cos(item.az)*Math.cos(el)],s=item.unit*d,n=5,far=30;
  const p=new Float32Array([2*s/w,0,0,0,0,2*s/h,0,0,1-2*item.x/w,2*item.y/h-1,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]);
  return {eye,vp:mul(p,view(eye,[0,0,0]))};
 }
 function lineupDraw(items,w,h,dpr,before){
  const cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  gl.viewport(0,0,cw,ch);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  for(const item of items){
   const model=item.model,{eye,vp}=lineupView(item,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);before?.(gl,item,lineupView({...item,az:0},w,h).vp);if(!model)continue;
   gl.useProgram(pg);gl.uniform1i(locHaalandFace,0);gl.uniform1i(locMasterKind,0);gl.uniform1i(locCharacterStyle,model.painted?0:model.hasBat?2:1);gl.uniform1f(gl.getUniformLocation(pg,'dim'),item.dim||0);gl.uniform1f(gl.getUniformLocation(pg,'topFlash'),item.flash||0);
   const c=item.center||[0,0,0],shift=I();shift[12]=-c[0];shift[13]=-c[1];shift[14]=-c[2];const m=mul(vp,shift);
   gl.uniformMatrix4fv(locVP,false,m);gl.uniform3fv(locEye,[eye[0]+c[0],eye[1]+c[1],eye[2]+c[2]]);setBones(model,skeleton(model,item.pose(model)));
   for(const p of model.primitives){
    if(p.equipment&&fieldingBatHidden(model,model.clips[item.clip]))continue;
    if(item.clip&&model.corrections&&!p.equipment){sampleCorrectives(model,item.clip,item.clipTime||0,p.delta);
     if(item.mix?.w>0){const d=p.fatigueDelta?.length===p.delta.length?p.fatigueDelta:p.fatigueDelta=new Float32Array(p.delta.length);sampleCorrectives(model,item.mix.clip,item.mix.time,d);for(let i=0;i<d.length;i++)p.delta[i]+=(d[i]-p.delta[i])*item.mix.w;}
     gl.bindBuffer(gl.ARRAY_BUFFER,p.correctionBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,p.delta);}
    gl.bindVertexArray(p.vao);gl.uniform4fv(locColor,p.color);gl.uniform1i(locBase,0);gl.uniform1i(locRough,1);gl.uniform1i(locHasBase,!!p.base);gl.uniform1i(locHasRough,!!p.rough);gl.uniform1f(locRoughness,p.roughness);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,p.base);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,p.rough);gl.drawElements(gl.TRIANGLES,p.count,p.type,0);}
  }
 }
 const lineup={gl,canvas,load:lineupLoad,drop:lineupDrop,draw:lineupDraw,pose,blendPose,skeleton,meshContact,choreoPose,severeFatiguePose,fatiguePose,free(){canvas.remove();gl.getExtension('WEBGL_lose_context')?.loseContext();}};
 if(side==='lineup')return lineup;
 requestAnimationFrame(frame);return {set,play,reset,camera,status,recoveryDuration,presentationDuration,verifyOne,verifyInjury,anchor,hitStop,health,moveTo,freeLocomotion,haltFree,positionMove,clearMotion,cue,contact};
}
const views={p:makeRenderer(document.querySelector('#pFighter'),'p'),e:makeRenderer(document.querySelector('#eFighter'),'e')};
return {lift:l=>{rigOverhead=l;},preload,keepOnly,cacheStats,lineup:host=>{const v=makeRenderer(host,'lineup');return v.draw?v:null;},contact:side=>views[side].contact?.()||false,cue:(side,on)=>views[side].cue?.(on),move:(side,x,y)=>views[side].moveTo?.(x,y),freeLocomotion:(side,params)=>views[side].freeLocomotion?.(params),haltFree:side=>views[side].haltFree?.(),positionMove:(side,params)=>views[side].positionMove?.(params),clearMotion:(side,x=0,y=0)=>views[side].clearMotion?.(x,y),verifyInjury:(side,region)=>views[side].verifyInjury?.(region)||{ok:false,error:'WebGL unavailable'},health:(side,hp,injury,severity)=>views[side].health?.(hp,injury,severity),hitStop:(side,ms)=>views[side].hitStop?.(ms),recoveryDuration:side=>views[side].recoveryDuration?.()||0,presentationDuration:(side,name)=>views[side].presentationDuration?.(name)||0,status:side=>views[side].status?.()||{ready:false,clips:[]},verifyOne:(side,name)=>views[side].verifyOne?.(name)||{name,ok:false,error:'WebGL unavailable'},set:(side,id)=>views[side].set(id),play:(side,clip,freeze,timing,screenSide)=>views[side].play(clip,freeze,timing,screenSide),anchor:(side,key,at)=>views[side].anchor?.(key,at)||null,camera:(side,phase)=>Object.entries(views).forEach(([k,v])=>v.camera(k===side?phase:'idle')),reset:()=>Object.values(views).forEach(v=>{v.clearMotion?.();v.reset();v.camera('idle');})};
})();





