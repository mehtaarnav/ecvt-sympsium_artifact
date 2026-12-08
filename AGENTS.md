# Development guide

Read README.md before changing anything. Keep the two simulations separate, because the strategy exercise uses a prescribed response while Race 2 uses a longitudinal vehicle model.

- Use plain JavaScript and descriptive functions. Keep markup, style, simulation and presentation separate. No new runtime dependencies.
- Preserve the exposed gearbox, visible belt, race timing, replay and return. Do not publish actual tooth counts or private CAD.
- Report only calculated outputs. Never script a preferred winner or label the simulation as measured performance.
- Keep visitor-facing language short. Put engineering assumptions and parameter details in the expandable notes.
- Run `node tests/smoke.js` and the browser test before changes are reviewed; `--endurance` runs the long numerical gate.
- Record what actually passed. Do not infer a browser or experimental validation result from a numerical test.
- Keep the repository public-safe. Publication and disclosure approval are separate from code completion.
