'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const site=path.resolve(process.argv[2]||'site');
for(const name of ['master','golf']){
 const r=spawnSync(process.execPath,[path.join(__dirname,'master','camera-clearance.cjs'),path.join(site,name)],{stdio:'inherit'});
 assert.equal(r.status,0,name+' camera clearance failed');
}
