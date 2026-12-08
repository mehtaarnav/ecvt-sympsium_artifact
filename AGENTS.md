# Development guide

Read README.md. Use the shared DR27 solver for every experience; do not introduce a toy strategy simulation. Keep the player configuration separate from the physics and rendering. Use plain JavaScript, descriptive functions and no runtime dependencies.

- Preserve the exposed gearbox, visible belt, Race 2 behavior and automatic return.
- Keep player/reference hardware and driver identical; do not script winners. Compare actual threshold crossing times.
- Use short visitor language; move detailed assumptions into expandable notes or documentation.
- Run numerical and browser regression. Verify no change to legacy Race 2 physics when changing player settings.
- Never commit confidential gear counts, private CAD or calibration, including in disclosure-test patterns. Use a private, out-of-repository audit for sensitive literal checks.
- Do not deploy until the owner clears the confidentiality issue. Record actual test results, not inferred results.

- Keep offline rankings independent of the optional online server. Server scores must be recomputed from bounded settings; never trust a posted time. Version rankings when physics changes. Never put an actual deployment URL in the application until confirmed.
