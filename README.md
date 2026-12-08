# DR27 eCVT symposium exhibit

A dependency-free browser demonstration of transmission control for Baja SAE. Open `index.html` in Chrome or Edge after extracting the entire folder. The website also works on GitHub Pages without a build step.

## Experiences

**Race 1 — strategy challenge.** Select terrain and a driving strategy. Run the 12-second control exercise, then compare the three strategies by when drive begins and how long the ratio changes. The pulley drawing has constant geometric belt length. Engineering settings and assumptions are expandable, not required to understand the exercise.

**Race 2 — DR27 versus MOODOO.** Select Race 2 to open the head-to-head simulated race. It includes a countdown, terrain-dependent views, sector times, a finish replay and automatic return to the drivetrain display. Exit race or Escape returns early; Strategy returns to Race 1. The drivetrain has an exposed representative two-stage gearbox.

## Source map

| File | Responsibility |
| --- | --- |
| index.html | Strategy challenge markup |
| strategy/model.js | Control equations, example settings, belt geometry and summaries |
| strategy/app.js | Animation, interaction and comparison |
| strategy/style.css | Strategy layout |
| race2/index.html | Drivetrain and race markup |
| race2/model.js | Longitudinal vehicle and CVT calculations |
| race2/render.js | Course, vehicle, exposed gearbox and race rendering |
| race2/exhibit.css | Exhibit layout |
| race2/navigation.js | Entry, exit and return |
| tests/smoke.js | Numerical and disclosure-pattern regression |
| tests/browser.py | Multi-page browser regression |

No backend, telemetry collection or runtime packages. For local development, run `python -m http.server 8000` and open http://localhost:8000. Use `node tests/smoke.js` with Node 22 for numerical checks; add `--endurance` for a simulated hour. Browser tests require Python Playwright and a Chromium installation; these are development-only dependencies.

## Model scope

Race 1 is a first-order engine-speed response with bounded ratio commands. Target speed, allowed variation and rate are retained from the earlier demonstration. Engagement thresholds are illustrative, not measured calibration. The prescribed response profiles do not predict vehicle speed, fuel use or lap time. Comparison values report the simulated engagement threshold and actual duration of ratio movement, not an overall winner.

Race 2 preserves the corrected exposed-gearbox candidate's longitudinal model and rendering. Both competitors use representative vehicle, engine and course parameters with different CVT actuation laws. The mechanical CVT is GX9-inspired, not experimentally validated. MOODOO is a stylized homage, not verified CAD. Race outcomes cannot establish real-world superiority. Tooth counts and illustrated geometry are representative. The public source must not contain actual design tooth counts or private CAD.

Reference: Sean Skinner, WVU (2020), https://researchrepository.wvu.edu/etd/7590/ . This reference does not validate this implementation.

## Verification and release

The final strategy source was matched to the committed Git blob hashes. Nine numerical strategy cases (2,169 belt geometry samples) passed. A reconstructed inline Chromium check exercised all nine strategy interactions at each of 1920×1080, 1366×768 and 390×844. It also verified countdown, finish, replay, automatic return, button exit and Escape on the matching Race 2 sources; no page errors occurred. The dry-race finish times were 35.128454 s (DR27) and 35.078907 s (MOODOO). These differences are below the model's uncertainty.

The local test browser blocks file and HTTP navigation by administrator policy. Relative links were checked, but true multi-page navigation requires the browser CI job or a normal presentation machine. A full one-hour real-time laptop test and team approval of the embedded public parameters remain separate release checks. The automated disclosure-pattern scan is not a comprehensive IP clearance.

Deployment is separate from source review. The repository is public; do not commit confidential engineering values, even on a branch.
