'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(path.join(process.argv[2]||'site','latest-main')),read=f=>fs.readFileSync(path.join(root,f)),m=JSON.parse(read('runtime-manifest.json')).selectionMobile.fallbackPreviews,html=read('index.html').toString(),select=read('select.js').toString();
assert.equal(m.version,'posed-idle-6');assert.equal(m.assets.length,26);assert.equal(m.faces.length,7);
const ids=[...html.matchAll(/class="sel-card[^>]*data-id="([^"]+)"/g)].map(x=>x[1]).sort();assert.deepEqual(m.assets.map(a=>a.id).sort(),ids);
function verify(a,w,h){const b=read(a.file);assert.equal(b.length,a.bytes,a.file);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256,a.file);assert.equal(b.subarray(8,12).toString(),'WEBP');assert.equal(b.subarray(12,16).toString(),'VP8X','expected alpha WebP '+a.file);assert(b[20]&16,'transparent image required');assert.equal(b.readUIntLE(24,3)+1,w);assert.equal(b.readUIntLE(27,3)+1,h);}
for(const a of m.assets){verify(a,a.width||512,a.height||512);assert(a.bytes<40000,'mobile preview budget');assert(html.includes(a.file+'?v='+(a.version||m.version)));assert(a.bounds[0]>0&&a.bounds[1]>0&&a.bounds[2]<(a.width||512)&&a.bounds[3]<(a.height||512),'portrait must fit');}
for(const a of m.faces){verify(a,a.width||180,a.height||180);assert(select.includes(a.id));}
assert(select.includes('meshy26-face-1'));
assert(m.assets.reduce((s,a)=>s+a.bytes,0)<600000,'whole roster static preview budget');
console.log('PASS: 26 transparent fallback assets, 7 replacement head portraits, cache keys, exact file hashes and mobile budget.');
