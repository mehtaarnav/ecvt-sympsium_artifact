/* Educational control model. Seconds, rpm and dimensionless ratio.
   Target, band and rate are retained from the earlier control demo.
   Engagement thresholds are illustrative, not measured settings. */
(function (root) {
  'use strict';
  const DT = 0.05, DURATION = 12;
  const LIMITS = { min: 0.65, max: 3.30 };
  const MODES = {
    acc: { name: 'Acceleration', target: 3000, band: 75, rate: 0.85, engage: 2200,
      intent: 'Let the engine build speed before driving, then respond quickly.' },
    hill: { name: 'Hill climb', target: 2850, band: 150, rate: 0.48, engage: 2000,
      intent: 'Favor pulling power when the engine slows under load.' },
    end: { name: 'Endurance', target: 2600, band: 250, rate: 0.22, engage: 1800,
      intent: 'Start driving earlier and make gentler corrections.' }
  };
  const COURSES = {
    straight: { name: 'Starting line', profile: [[0,1500],[2,2400],[4,3100],[8,3300],[12,3100]] },
    hill: { name: 'Steep hill', profile: [[0,1500],[2,2600],[4,2850],[5,1850],[9,1950],[12,2800]] },
    rough: { name: 'Long rough stretch', profile: [[0,1500],[2,2750],[4,3100],[6,2300],[8,3100],[10,2300],[12,2900]] }
  };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  function interpolate(points, t) {
    for (let i = 1; i < points.length; i++) {
      const [a, x] = points[i-1], [b, y] = points[i];
      if (t <= b) return x + (y-x)*(t-a)/(b-a);
    }
    return points[points.length-1][1];
  }
  function simulate(courseKey, modeKey) {
    const mode = MODES[modeKey], course = COURSES[courseKey];
    if (!mode || !course) throw new Error('Unknown course or strategy');
    let rpm = 1500, ratio = LIMITS.max, engaged = false;
    let engagementTime = null, totalMovement = 0;
    const samples = [];
    for (let i = 0; i <= Math.round(DURATION/DT); i++) {
      const time = i*DT;
      if (!engaged && rpm >= mode.engage) {
        engaged = true;
        engagementTime = time;
      }
      const error = rpm-mode.target;
      let command = 0;
      if (engaged && error > mode.band) command = -mode.rate;
      if (engaged && error < -mode.band) command = mode.rate;
      if ((ratio <= LIMITS.min && command < 0) ||
          (ratio >= LIMITS.max && command > 0)) command = 0;
      samples.push({ time, rpm, ratio, engaged, command, totalMovement });
      if (i === Math.round(DURATION/DT)) break;
      const nextRatio = clamp(ratio + DT*command, LIMITS.min, LIMITS.max);
      const base = interpolate(course.profile, time);
      // First-order feedback acts only after the illustrative engagement threshold.
      const equilibrium = base + (engaged ? 650*(ratio-2) : 0);
      rpm = clamp(rpm + DT*(equilibrium-rpm)/0.8, 1200, 3800);
      totalMovement += Math.abs(nextRatio-ratio);
      ratio = nextRatio;
    }
    return { samples, engagementTime, totalMovement, mode, course };
  }
  const api = { DT, DURATION, LIMITS, MODES, COURSES, simulate };
  if (typeof module !== 'undefined') module.exports = api;
  else root.StrategyModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
