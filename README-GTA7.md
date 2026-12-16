# Grand Treat Auto 7 — Android prototype

This is the initial original 3D mobile prototype on branch `gta7-dev` in the existing `raghav4069/beta` repository.

## Current prototype
- Android landscape app, minimum Android 6 (API 23), target API 28.
- OpenGL ES 2.0 procedural city block scene.
- Touch-drag movement, simple vehicle toggle, first-/third-person camera toggle.
- HUD with a starter exploration mission.
- GitHub Actions workflow builds a debug APK and uploads it as an artifact.

## Build
Open the Actions tab and run **Build Grand Treat Auto 7 APK**, or push changes to `gta7-dev`. Download the generated APK from the workflow run's Artifacts section.

## Roadmap
This is a playable technical foundation, not a finished 3 GB open-world game. Next milestones: real character/vehicle models, collision and physics, pedestrians and traffic AI, mission scripting, map streaming, save system, audio, settings, and asset versioning with delta downloads. Large licensed game assets are not included; all final content must be original or properly licensed.
