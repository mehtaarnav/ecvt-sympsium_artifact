# DR27 eCVT symposium exhibit

A single browser application for Baja SAE. Open the extracted folder's `index.html` in Chrome or Edge for a fully offline exhibit. No runtime libraries or installation are required for offline use.

## Visitor experience

Race 1 starts at the grid. Pick a sprint, hill climb, full circuit or all-terrain championship. Select a quick setup or expand the controller adjustments. Race live, at 4× speed, or immediately calculate the result. Dry dirt, loose gravel and wet mud use the same course and different illustrative traction and rolling-resistance parameters; mud pockets are on flatter terrain, and the steep ramp is wet compacted ground. Additional gravel stones are fixed in world coordinates and used in the visual wheel-contact calculation. These are reduced models, not validated terramechanics or measured traction.

The championship uses one unchanged setup across three full laps; the sum of finishing times determines the ranking. If any round fails to finish, no championship time is ranked. Race against the reference, try the leaderboard leader's saved setup, or challenge that configuration in a head-to-head. Champion exhibition races are not ranked. Save a score using a nickname only. Offline rankings stay in the current browser and are versioned by model, course and surface. Spectator mode cycles through standings, the drivetrain and a leading saved strategy race (or Race 2 if no scores are available). Race 2 retains its original mechanical-versus-electronic simulation, countdown, replay and automatic return.

## Optional shared server and QR access

The static version cannot share rankings between devices. The optional Node 22 server supplies the same static application, calculates submitted results independently using the same solver, and persists the best score per nickname/category in a JSON file. No full names, accounts or analytics are requested. Names are not authenticated; anyone can use the same nickname. This is a casual competition, not secure sporting accreditation.

```sh
npm install --ignore-scripts
npm start
```

Open http://127.0.0.1:8000. For a real deployment, use one instance with persistent storage, HTTPS and a stable public URL. Set `HOST=0.0.0.0`, `PORT`, `SCORE_FILE` (persistent path) and `PUBLIC_URL` (the real externally reachable root URL). The leaderboard then shows a server-generated QR code for that URL. Verify it from a phone on a different network before printing. Without PUBLIC_URL no QR is shown. GitHub Pages alone cannot run the shared score server. Do not expose a local port or publish without team approval.

## Source map

- `index.html`: unified exhibit markup.
- `race2/model.js`: shared physics, terrain and controller.
- `race2/render.js`: track, vehicle, exposed drivetrain, race lifecycle.
- `race2/exhibit.css`: original exhibit layout.
- `strategy/model.js`: player settings, courses, surfaces and championship calculation.
- `strategy/app.js`: setup, rounds, results and spectator mode.
- `strategy/leaderboard.js`: local ranking and optional shared API client.
- `strategy/style.css`: visitor controls and leaderboard layout.
- `server/index.js`: optional shared score/QR server; no backend required offline.
- `tests/smoke.js`, `tests/server.js`, `tests/browser.py`: regression checks.

Run `node tests/smoke.js --endurance` for numerical checks and one simulated hour. With npm dependencies installed, `node tests/server.js` tests score verification, persistence and QR generation. Run the optional server then `python tests/browser.py` with Playwright installed for end-to-end browser tests; the test expects a configured QR URL. CI does these automatically using a non-public example URL for QR testing.

## Scope and publication

The reference is the original representative fixed 3,000 rpm full-throttle tune, not a proven optimum. The mechanical CVT is GX9-inspired; MOODOO styling is illustrative. Results do not establish real-world superiority. Terrain coefficients, rolling losses and simplified control laws are educational assumptions. Reference: Sean Skinner, WVU (2020), https://researchrepository.wvu.edu/etd/7590/ .

Do not publish or deploy before team approval of embedded engineering values and resolution of an earlier superseded commit that contained sensitive values in a test denylist. That commit was removed from the current branch history but remote caching cannot be ruled out. The public source must not contain actual gear counts or private CAD. A presentation-machine test and actual network/QR check are still required.
