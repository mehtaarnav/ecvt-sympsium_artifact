# Working on this project

Read README.md first. Keep the two experiences distinct: the strategy exercise uses a simple educational controller; the race has its own longitudinal model.

- Keep markup, styling, simulation and rendering separate. Prefer descriptive functions and plain JavaScript.
- Preserve the exposed gearbox, visible belt, race timing, finish replay and automatic return. Never add actual gear tooth counts, private CAD or confidential calibration.
- Do not script a preferred winner. Label all simulated outputs; do not call them measurements.
- Use plain visitor language. Keep units, equations and assumptions in expandable details or documentation.
- Run node tests/smoke.js and check browser layout, keyboard controls, race entry, exit, replay and return.
- Do not merge or deploy until the owner approves. Record tests actually run and outstanding limitations.

## Next (final) pass

1. Inspect the strategy experience at presentation resolution and on a narrow phone; ensure the user can understand the outcome without reading engineering notes. Check accessible labels and reduced-motion behavior.
2. Run the actual two-page site in a real browser, including Race 2 direct entry, Exit race, automatic replay and return, and the Strategy link. Re-run the inherited race solver and visual regressions, including the exposed gearbox.
3. Keep only approved public engineering values; do not introduce private CAD or parameters. Confirm presentation-laptop operation and prepare an offline download and Pages deployment only after approval.
