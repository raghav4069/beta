# One UI 8 Replica — branch plan

This branch is an isolated implementation track for the Samsung Galaxy J8 (SM-J810G, Android 10). The existing `main` branch and One UI Glass experience are left unchanged.

## Product target

Create a third-party launcher and companion interface inspired by Samsung One UI 8. It must remain usable on Android 10 and on the Galaxy J8's older hardware. Prioritize responsive touch targets, low memory use, and reduced-motion/low-end settings.

## Interface areas

1. **Launcher / home** — home pages, dock, Samsung-like icon scale and labels, widgets, folders, wallpaper, grid settings, page indicators, gestures.
2. **App drawer** — installed-app discovery, search, alphabetical sorting, folders/categories, hidden-app list, and PIN-protected in-launcher privacy features.
3. **Quick panel** — One UI 8-inspired Wi-Fi/Bluetooth header, large brightness control, volume control, configurable tiles, edit/reorder mode, expanded and compact states.
4. **Notifications** — real notifications surfaced through an explicitly enabled Android Notification Listener, grouped where possible, with dismiss/open actions. The app must explain the permission before asking for it.
5. **Settings experience** — a One UI-inspired settings hub for launcher settings and supported device shortcuts. It cannot replace Android's protected system Settings app.
6. **Native integration** — Capacitor bridge for launching installed apps, reading app icons/labels, opening Android settings screens, torch/brightness/volume where supported, and notification access.

## Android 10 capability boundaries

- A normal third-party launcher can replace the home screen; Android's compatibility definition explicitly supports third-party launchers.
- A normal app cannot silently replace Samsung's privileged system notification shade or Quick Settings implementation. This project can provide an overlay-style companion panel and launch supported system controls. A true system-wide replacement would require privileged/system-image integration and is outside a normal APK's permissions.
- Notification content requires the user to explicitly grant Notification Listener access. The app must not collect or transmit notification contents.
- Some controls (for example mobile data, protected radios, lock-screen UI, and system-wide Settings pages) are restricted by Android or OEM permissions. Where direct control is blocked, show the relevant Android settings page rather than pretending the toggle changed.
- “Hidden apps” in this launcher hides apps from this launcher's drawer only; it does not uninstall apps or hide them from Android Settings.

## Visual reference research

Use official Samsung documentation as the primary source for interaction patterns and screenshots. Device/software variations are expected; One UI 8 screens on newer Samsung hardware are visual references, not a guarantee that their native behavior can be reproduced on Android 10.

- Samsung India — home screen, app/widget style, separate notification and quick panel gestures, and enlarged folders: https://www.samsung.com/in/support/mobile-devices/changes-to-the-home-screen-on-the-samsung-galaxy-devices/
- Samsung — One UI features including separated quick panel/notifications and notification card behavior: https://www.samsung.com/in/one-ui/features/
- Samsung support — quick panel layout and editing behavior: https://www.samsung.com/ca/support/mobile-devices/customize-the-quick-settings-panel-on-your-samsung-galaxy/
- Android 10 Compatibility Definition — third-party launcher support: https://source.android.com/docs/compatibility/10/android-10-cdd

## Implementation sequence

- [ ] Audit existing One UI Glass components and preserve working gestures, drag/drop, app launch, hidden-app and settings behavior.
- [ ] Add a separate One UI 8 visual theme and screen layouts without changing the existing Glass theme.
- [ ] Refine home screen, dock, app drawer and icon grid for the J8 display/performance profile.
- [ ] Rebuild the quick panel layout with large, readable controls and configurable tiles.
- [ ] Add a permission-gated notification-listener companion view.
- [ ] Add settings pages for launcher controls and safe Android settings shortcuts.
- [ ] Verify the React/Vite build and Android 10 compatibility; keep Java 21 in the APK workflow if required by the current Capacitor toolchain.
- [ ] Produce a debug APK through GitHub Actions and test on the physical Galaxy J8 before calling it ready.

## Important

This is an independent branch and is not yet a finished APK. Do not advertise exact pixel parity with Samsung's proprietary One UI 8 firmware. The goal is a close, polished, functional third-party recreation within Android 10's supported APIs.


## Version 0.1 implementation status

- Added the first One UI 8-inspired visual pass for the existing launcher theme: rounded icon treatment, a more restrained dock/search surface, and a refined drawer surface with light-mode handling.
- Updated the Android APK workflow so pushes to `one-ui-8-replica` can build an APK independently of `main`.
- APK artifact name: `OneUI8-Launcher-v0.1.apk`.
- This is a first visual milestone, not a complete system replacement. Hidden apps, app drawer search, home gestures, folders/widgets, and the in-app quick panel are inherited from the existing launcher codebase. The real Samsung system notification shade cannot be replaced by an ordinary Android 10 launcher APK.
- Build status must be confirmed in GitHub Actions before distributing an APK. No APK should be considered tested on the Galaxy J8 until installed and checked on-device.


### Build troubleshooting
The first CI attempt failed during Gradle dependency resolution because Maven Central returned HTTP 429 (rate limiting), before APK compilation. The workflow now retries Gradle dependency resolution and uses the correct APK filename for both artifact upload and release publishing.
