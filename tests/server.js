'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createServer}=require('../server/index.js');
const S=require('../strategy/model.js');
async function main(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dr27-')),dataFile=path.join(dir,'scores.json');
  const start=async()=>{
    const server=createServer({dataFile,publicUrl:'https://example.org/dr27/'});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    return {server,base:'http://127.0.0.1:'+server.address().port};
  };
  let {server,base}=await start();
  try{
    const api=async(p,opts)=>fetch(base+'/api/'+p,opts);
    const info=await (await api('info')).json();
    assert.equal(info.publicUrl,'https://example.org/dr27/');
    const qr=await api('qr');assert.equal(qr.status,200);assert.match(await qr.text(),/<svg/);
    const post=entry=>api('scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(entry)});
    const entry={name:'Badger27',course:'sprint',surface:'dry',settings:S.PRESETS.traction,time:0.001};
    let response=await post(entry);assert.equal(response.status,201);
    const {time}=await response.json();
    assert(Math.abs(time-S.simulate(entry.settings,'sprint','dry')[0].finish)<1e-9);
    assert(time>3); // forged client time was ignored
    response=await post({...entry,name:'badger27',settings:S.PRESETS.sprint});assert.equal(response.status,201);
    let rows=await(await api('scores?course=sprint&surface=dry')).json();
    assert.equal(rows.length,1);assert.equal(rows[0].time,time);
    assert.equal((await post({...entry,name:'<script>'})).status,400);
    assert.equal((await post({...entry,settings:{...entry.settings,rpm:9000}})).status,400);
    assert.equal((await post({...entry,course:'unknown'})).status,400);
    response=await post({...entry,name:'Champion',course:'championship',surface:'dry',settings:S.PRESETS.balanced});
    assert.equal(response.status,201);
    const champ=await response.json();assert(Math.abs(champ.time-S.championship(S.PRESETS.balanced).totals[0])<1e-9);
    assert.equal((await fetch(base+'/data/scores.json')).status,404);
    assert.equal((await fetch(base+'/server/index.js')).status,404);
    await new Promise(resolve=>server.close(resolve));
    ({server,base}=await start());
    rows=await(await api('scores?course=sprint&surface=dry')).json();
    assert.equal(rows.length,1);assert.equal(rows[0].time,time);
    assert.equal((await(await api('scores?course=sprint&surface=mud')).json()).length,0);
    console.log('Shared server: validated QR, recomputation, invalid entries, deduplication, categories and restart persistence.');
  }finally{await new Promise(resolve=>server.close(resolve));fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
