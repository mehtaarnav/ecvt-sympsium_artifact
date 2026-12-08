const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../race2/model.js');
const S = require('../strategy/model.js');
const finish = (config,course,surface) => S.simulate(config,course,surface).map(x=>x.finish);
const near = (a,b,tolerance=1e-9) => assert(Math.abs(a-b)<tolerance, `${a} != ${b}`);
let count=0;
for(const course of Object.keys(S.COURSES)){
  for(const surface of Object.keys(S.SURFACES)){
    const baseline=finish(S.PRESETS.balanced,course,surface);
    near(baseline[0],baseline[1]);
    for(const preset of Object.values(S.PRESETS)){
      const result=finish(preset,course,surface);
      assert(result.every(t=>Number.isFinite(t)&&t>0&&t<65));
      near(result[1],baseline[1]);
      count++;
    }
  }
}
const base=S.PRESETS.balanced;
const champ=S.championship(base);
assert.equal(champ.rounds.length,3);
near(champ.totals[0],champ.totals[1]);
assert(champ.rounds[1].times[0]>champ.rounds[0].times[0]);
assert(champ.rounds[2].times[0]>champ.rounds[0].times[0]);
console.log('Championship reference totals',champ.totals,'rounds',champ.rounds.map(r=>r.times[0]));
for(const surface of S.CHAMPIONSHIP){
  const a=S.createCars(base,1,surface,S.PRESETS.sprint);
  assert.equal(a[1].tune.rpm,S.PRESETS.sprint.rpm);
  assert.equal(a[0].tune.rpm,base.rpm);
}

const baseline=finish(base,'circuit','dry')[0];
for(const delta of [{launch:2600},{rpm:3400},{shift:.35},{deadband:250},{anticipate:true}]){
  const time=finish({...base,...delta},'circuit','dry')[0];
  assert(Math.abs(time-baseline)>1e-5,JSON.stringify(delta));
}
assert(finish(S.PRESETS.traction,'sprint','dry')[0]<finish(base,'sprint','dry')[1]);
assert(finish(S.PRESETS.traction,'climb','dry')[0]>finish(base,'climb','dry')[1]);
assert(finish({...base,launch:1800},'circuit','dry')[0]<baseline);
console.log(count+' strategy races; equal baseline, independent reference, effective controls and real wins/losses.');
for(const kind of ['electronic','mechanical']){
  const q=M.init(kind,1);
  q.tune=kind==='electronic'?{rpm:3000}:{mass:.72,spring:79.89,helix:40};
  let end=null;
  while(end===null&&q.t<65){
    const old=q.total;M.state(q,.001);
    assert(Number.isFinite(q.v)&&Number.isFinite(q.R)&&q.R>=M.P.ratioMin&&q.R<=M.P.ratioMax);
    assert(q.x>=0&&q.x<=M.stroke);
    assert(Math.abs(q.read.inputPower-q.read.outputPower-q.read.slipPower)<1e-7);
    if(q.total>=M.L)end=S.finishTime(q,old,M.L,.001);
  }
  assert(end!==null);
  near(end,kind==='electronic'?35.12845382913404:35.078907,1e-5);
  console.log(kind,end);
}
for(const file of ['index.html','strategy/model.js','strategy/app.js','strategy/leaderboard.js','strategy/style.css','race2/model.js','race2/render.js','race2/index.html','race2/navigation.js','race2/exhibit.css']){
  assert(!/\.SLDASM|\.SLDPRT|github\.com\/repos/.test(fs.readFileSync(path.join(__dirname,'..',file),'utf8')),file);
}
if(process.argv.includes('--endurance')){
  const q=M.init();
  let maxError=0;
  for(let i=0;i<3600000;i++){
    M.state(q,.001);
    assert(Number.isFinite(q.v)&&Number.isFinite(q.R));
    if(i%100===0){
      const {r1,r2}=q.read,d=r2-r1,c=M.P.center;
      const L=2*Math.sqrt(c*c-d*d)+Math.PI*(r1+r2)+2*d*Math.asin(d/c);
      maxError=Math.max(maxError,Math.abs(L-M.P.beltLength));
    }
  }
  assert(maxError<1e-6);
  console.log('One simulated hour',q.stats.laps,'laps; max belt error',maxError);
}
