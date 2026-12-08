# Working on this project

Read README.md first. Keep the two experiences distinct: the strategy exercise uses a simple educational controller; the race has its own longitudinal model.

- Keep markup, styling, simulation and rendering separate. Prefer descriptive functions and plain JavaScript.
- Preserve the exposed gearbox, visible belt, race timing, finish replay and automatic return. Never add actual gear tooth counts, private CAD or confidential calibration.
- Do not script a preferred winner. Label all simulated outputs; do not call them measurements.
- Use plain visitor language. Keep units, equations and assumptions in expandable details or documentation.
- Run node tests/smoke.js and check browser layout, keyboard controls, race entry, exit, replay and return.
- Do not merge or deploy until the owner approves. Record tests actually run and outstanding limitations.
