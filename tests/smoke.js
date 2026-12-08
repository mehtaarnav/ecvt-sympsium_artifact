const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const strategy = require('../strategy/model.js');
const race = require('../race2/model.js');

let samples = 0;
for (const course of Object.keys(strategy.COURSES)) {
  for (const mode of Object.keys(strategy.MODES)) {
    const result = strategy.simulate(course, mode);
    assert.equal(result.samples.length, 241);
    assert.deepEqual(result, strategy.simulate(course, mode));
    assert(strategy.summarize(result).shiftingTime <= strategy.DURATION + 1e-9);
    for (const s of result.samples) {
      assert(Number.isFinite(s.rpm) && Number.isFinite(s.ratio));
      assert(s.ratio >= strategy.LIMITS.min && s.ratio <= strategy.LIMITS.max);
      assert(Math.abs(s.command) <= result.mode.rate);
      if (!s.engaged) assert.equal(s.command, 0);
      const {r1,r2,center,length} = strategy.pulleyGeometry(s.ratio);
      const d = r2-r1;
      const reconstructed = 2*Math.sqrt(center*center-d*d) +
        Math.PI*(r1+r2)+2*d*Math.asin(d/center);
      assert(Math.abs(reconstructed-length)<1e-8);
      assert(Math.abs(r2/r1-s.ratio)<1e-12);
      samples++;
    }
  }
}
console.log('9 strategy cases; '+samples+' belt geometries passed.');

for (const condition of [1,.96,1.04]) {
  for (const kind of ['electronic','mechanical']) {
    const q = race.init(kind, condition);
    q.tune = kind === 'electronic' ? {rpm:3000} : {mass:.72,spring:79.89,helix:40};
    while (q.total < race.L && q.t < 65) {
      race.state(q,.001);
      assert(Number.isFinite(q.R) && Number.isFinite(q.v) && q.v>=0);
      assert(q.R>=race.P.ratioMin && q.R<=race.P.ratioMax);
      assert(q.x>=0 && q.x<=race.stroke);
      assert(Math.abs(q.read.inputPower-q.read.outputPower-q.read.slipPower)<1e-7);
    }
    assert(q.total>=race.L);
    console.log(condition,kind,q.t.toFixed(3)+' s');
  }
}
const root = path.join(__dirname,'..');
for (const file of ['index.html','strategy/model.js','strategy/app.js','strategy/style.css','race2/index.html','race2/model.js','race2/render.js','race2/exhibit.css','race2/navigation.js']) {
  const s = fs.readFileSync(path.join(root,file),'utf8');
  assert(!/\.SLDASM|\.SLDPRT|github\.com\/repos/.test(s),file);
}
console.log('Six complete race runs and public file-format and API-reference scan passed.');

if (process.argv.includes('--endurance')) {
  const q = race.init();
  let maxError = 0;
  for (let i=0;i<3600000;i++) {
    race.state(q,.001);
    assert(Number.isFinite(q.R) && Number.isFinite(q.v));
    if (i%100===0) {
      const r=q.read, d=r.r2-r.r1, c=race.P.center;
      const L=2*Math.sqrt(c*c-d*d)+Math.PI*(r.r1+r.r2)+2*d*Math.asin(d/c);
      maxError=Math.max(maxError,Math.abs(L-race.P.beltLength));
    }
  }
  assert(maxError<1e-6);
  console.log('3600 s numerical endurance:',q.stats.laps,'laps; maximum belt error',maxError);
}
