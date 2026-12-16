# Grand Treat Auto 7 — Android prototype

Branch: `gta7-dev` in `raghav4069/beta`.

## Current alpha features
- Android landscape app, minimum Android 6 (API 23), target API 28.
- Expanded OpenGL ES 2.0 procedural city grid with broad multi-lane avenues, dashed centre markings, edge lines, junction crosswalk bars, raised sidewalks/curbs, streetlights, traffic-signal props, roadside trees, varied mid-rise/high-rise blocks, roof service rooms and parked vehicle stand-ins.
- Building-footprint collision recalculated for the expanded 20-metre city blocks; vertical camera-look input is applied, and the draw loop reuses matrix storage to reduce per-frame allocations.
- Low-poly procedural human stand-ins made from geometric parts (not scanned or photorealistic character assets).
- Touch joystick movement, right-side camera-look drag, jump button, vehicle enter/exit proximity check, and first-/third-person camera toggle.
- Basic axis-aligned building collision and world boundaries.
- Health bar and a GTA-inspired generic **WASTED / MISSION FAILED** screen with restart.
- GitHub Actions builds a debug APK artifact on pushes to `gta7-dev`.

## Build
Open Actions → **Build Grand Treat Auto 7 APK**. Download the APK from the run's Artifacts section after the job succeeds.

## Important status
This is an early playable prototype, not a finished 3 GB open-world game. The people are simple low-poly placeholders, and the collision system is basic; photorealistic human models, animation, full vehicle physics, pedestrian AI, mission progression, map streaming, audio, save games, graphics presets and delta asset updates remain future development. This city is an original procedural layout, not a recreation of GTA V's proprietary map or buildings. Use original or properly licensed assets; GTA V and Liberty City content is not included.
