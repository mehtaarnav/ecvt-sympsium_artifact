/* DOM and presentation only. The equations live in model.js. */
'use strict';
const model = window.StrategyModel;
const byId = id => document.getElementById(id);
const selection = name => document.querySelector('input[name="' + name + '"]:checked').value;
let runId = 0;

function drawPulleys(ratio) {
  const r1 = 90/(1+ratio), r2 = 90-r1;
  byId('primary').setAttribute('r',r1);
  byId('secondary').setAttribute('r',r2);
  const angle = Math.asin((r2-r1)/232);
  const s = Math.sin(angle), c = Math.cos(angle);
  const a = [104-r1*s,85-r1*c], b = [336-r2*s,85-r2*c];
  const d = [104-r1*s,85+r1*c], e = [336-r2*s,85+r2*c];
  byId('belt').setAttribute('d','M'+a+' L'+b+' A'+r2+','+r2+' 0 1 1 '+e+' L'+d+' A'+r1+','+r1+' 0 0 1 '+a);
}
const x = t => 38+t/model.DURATION*450;
const y = rpm => 119-(rpm-1200)/2600*109;

function render(result,index) {
  const sample = result.samples[index];
  byId('course-name').textContent = result.course.name;
  byId('mode-name').textContent = result.mode.name;
  byId('intent').textContent = result.mode.intent;
  byId('time').textContent = sample.time.toFixed(1)+' s';
  byId('rpm').textContent = Math.round(sample.rpm).toLocaleString('en-US')+' rpm';
  byId('ratio').textContent = sample.ratio.toFixed(2)+' : 1';
  drawPulleys(sample.ratio);
  byId('target-line').setAttribute('d','M38 '+y(result.mode.target)+' H488');
  byId('trace').setAttribute('d',result.samples.slice(0,index+1).map((p,i)=>(i?'L':'M')+x(p.time)+' '+y(p.rpm)).join(' '));
  byId('state').textContent = !sample.engaged ? 'Engine building speed before driving.' :
    sample.command > 0 ? 'More pulling power.' :
    sample.command < 0 ? 'Less reduction as engine speed rises.' : 'Hold the current gear reduction.';
}
function prepare() {
  runId++;
  byId('run').disabled = false;
  render(model.simulate(selection('course'),selection('mode')),0);
  byId('summary').textContent = 'Ready. Run this strategy, then try another on the same terrain.';
}
function run() {
  const id = ++runId, result = model.simulate(selection('course'),selection('mode'));
  byId('run').disabled = true;
  byId('summary').textContent = 'Challenge in progress.';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = performance.now();
  function frame(now) {
    if (id !== runId) return;
    const time = reducedMotion ? model.DURATION : (now-start)/1000;
    const index = Math.min(result.samples.length-1,Math.floor(time/model.DT));
    render(result,index);
    if (index < result.samples.length-1) requestAnimationFrame(frame);
    else {
      byId('run').disabled = false;
      const engagement = result.engagementTime === null ? 'Did not engage' : 'Drive began at '+result.engagementTime.toFixed(1)+' s';
      const adjusting = result.samples.slice(0,-1).filter(s => s.command !== 0).length * model.DT;
      byId('summary').textContent = engagement+'. The controller requested adjustments for '+adjusting.toFixed(1)+' s. Try another strategy on the same terrain.';
    }
  }
  requestAnimationFrame(frame);
}
document.querySelectorAll('input[type=radio]').forEach(input => input.addEventListener('change',prepare));
byId('run').addEventListener('click',run);
for (const mode of Object.values(model.MODES)) {
  const row = document.createElement('tr');
  for (const value of [mode.name,mode.engage,mode.target,'±'+mode.band,mode.rate]) {
    const cell = document.createElement('td');
    cell.textContent = value;
    row.appendChild(cell);
  }
  byId('settings').appendChild(row);
}
prepare();
