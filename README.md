# DR27 eCVT symposium exhibit

An interactive Baja SAE demonstration with one shared vehicle model and no runtime packages. Open the entire extracted folder's `index.html` in Chrome or Edge. Start on the track with Race 1; Race 2 and Drivetrain are one click away.

## Race 1: Beat our eCVT

The visitor is the race engineer. Both cars have identical simulated vehicle, engine, course, driver and actuator hardware. Choose a sprint, hill climb or full circuit, a surface, and a quick setup or custom controller. Launch speed, target RPM, shifting speed, reaction threshold and look-ahead all enter the solver. Race now starts immediately; 4× speed and instant result use the same fixed-step solver. A rematch keeps the settings. Finish times and sector differences come from interpolated distance crossings. The browser stores only a personal best for each course/surface locally, with no server or identity collection.

The reference uses the original fixed 3,000 rpm full-throttle tune. The reference preset ties it exactly; alternative settings can beat it or lose. The reference is a fixed baseline, not a proven globally optimal controller.

## Race 2: DR27 vs. MOODOO

The original illustrative electronic-versus-mechanical CVT race: countdown, timed splits, finish replay and automatic return to the exposed drivetrain. The mechanical model is GX9-inspired, not validated against the actual GX9 or MOODOO. The vehicles share representative hardware and driver assumptions. Results are illustrative, not measured performance.

## Files

- `index.html`: unified visitor experience and controls
- `race2/model.js`: shared longitudinal solver, track, belt geometry, actuator and controller
- `race2/render.js`: shared car, terrain, drivetrain, race and lifecycle
- `race2/exhibit.css`: exhibit layout
- `strategy/model.js`: player configuration, presets, course distances and finish-time helper
- `strategy/app.js`: setup, transitions and result presentation
- `strategy/style.css`: track-side panel and Race 1 styles
- `race2/index.html`: legacy standalone race entry
- `tests/smoke.js`, `tests/browser.py`: regression checks

Run `node tests/smoke.js` (Node 22); add `--endurance` for one simulated hour. For browser regression, run `python -m http.server 8000`, install Python Playwright and Chromium, then run `python tests/browser.py`. GitHub Actions includes both checks.

## Scope and release

The 18 m sprint and 36 m climb are prefixes of the original circuit; no new course geometry was invented. Surface changes apply the same traction factor to both cars. The shifting slider scales requested actuator velocity; actual force/velocity limits still apply. Reaction threshold changes RPM feedback only; look-ahead uses the common driver speed profile ahead of the car. The modeled controller is educational and not a measured installed calibration. Representative gear geometry is intentionally not the actual tooth-count design. Do not infer real-world superiority from simulated time differences.

Reference: Sean Skinner, WVU (2020), https://researchrepository.wvu.edu/etd/7590/ . The reference does not validate this implementation.

The source is public. A superseded commit once included sensitive numbers in a test denylist; the current branch history no longer references that commit, but remote caching cannot be ruled out. Do not deploy before disclosure review and removal of the superseded object as appropriate. A real presentation-machine test is also necessary.
