const assert = require('node:assert/strict');
const strategy = require('../strategy/model.js');
const race = require('../race2/model.js');
for (const course of Object.keys(strategy.COURSES)) {
  for (const mode of Object.keys(strategy.MODES)) {
    const result = strategy.simulate(course,mode);
    assert.equal(result.samples.length,241);
    assert.deepEqual(result,strategy.simulate(course,mode));
    for (const s of result.samples) {
      assert(Number.isFinite(s.rpm) && Number.isFinite(s.ratio));
      assert(s.ratio >= strategy.LIMITS.min && s.ratio <= strategy.LIMITS.max);
      assert(Math.abs(s.command) <= result.mode.rate);
      if (!s.engaged) assert.equal(s.command,0);
    }
  }
}
for (const kind of ['electronic','mechanical']) {
  const state = race.init(kind,1);
  for (let i=0;i<5000;i++) race.state(state,0.001);
  assert(Number.isFinite(state.v) && Number.isFinite(state.R));
  assert(state.R >= race.P.ratioMin-1e-6 && state.R <= race.P.ratioMax+1e-6);
}
console.log('Strategy cases and race-model smoke checks passed.');
