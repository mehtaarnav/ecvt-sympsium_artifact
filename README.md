# DR27 eCVT symposium exhibit

A browser project explaining how transmission software changes the behavior of a Baja SAE vehicle. No backend, build process, telemetry collection or external runtime dependencies.

Open `index.html` in Chrome or Edge. Race 1 is an educational strategy exercise: pick terrain, pick a strategy and watch the pulley response. Race 2 starts the DR27/MOODOO race and returns to the full drivetrain exhibit after replay. Exit race or Escape returns early; Strategy goes home.

## Source map

- `index.html`: challenge markup
- `strategy/model.js`: control equations and example settings
- `strategy/app.js`: interaction and animation
- `strategy/style.css`: challenge layout
- `race2/index.html`: drivetrain and race markup
- `race2/model.js`: longitudinal vehicle and CVT calculations
- `race2/render.js`: course, car, exposed gearbox and race rendering
- `race2/exhibit.css`: exhibit layout
- `race2/navigation.js`: entry, exit and return
- `tests/smoke.js`: model sanity checks

Run `node tests/smoke.js` using Node 22 or later. A local server is optional: `python -m http.server 8000`.

## Model scope

Race 1 is a first-order engine-speed response with bounded ratio commands. Target, allowed variation and command rate are retained from the earlier demo. Engagement thresholds are new illustrative values, not measured calibration. Race 1 is not a vehicle-performance race and has no validated winner, fuel consumption or elapsed lap time.

Race 2 preserves the corrected exposed-gearbox candidate's physics and rendering. It uses a common representative vehicle, engine and course, with different CVT actuation models. The mechanical CVT is GX9-inspired, not experimentally validated. MOODOO is a stylized homage, not verified CAD. Gear tooth geometry is representative; actual design tooth counts are not included. Outcomes are illustrative.

References: Sean Skinner, WVU (2020), https://researchrepository.wvu.edu/etd/7590/ ; Chludzinski and Solomon (2025), https://doi.org/10.18260/1-2--54682 . These references do not validate this implementation.

## Release status

Integration branch for review; no Pages deployment. Before release, review all publicly embedded engineering values, run browser regression across desktop and mobile sizes, and test the presentation laptop. Browser source is public to visitors.

### Integration checks (8 December 2026)

Committed source was read back and parsed. All nine strategy combinations and both five-second race-model smoke cases passed. Whitespace formatting of the race model was checked by comparing identical full states after 50,000 steps for each vehicle. A locally reconstructed, inline Chromium version of the Race 2 page passed Exit race and Escape checks at 1920×1080, 1366×768 and 390×844 without header overflow or page errors. Direct local HTTP navigation was blocked by the test environment; full multi-page navigation and strategy UI still require browser regression. No claim of a complete release test.
