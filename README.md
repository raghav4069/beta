# One UI Glass Launcher · v3

A glass-style Android launcher built with React + Vite + Tailwind, packaged as an APK with Capacitor.

## What's in v3
- Liquid-glass look on the search bar, dock, app drawer, sheets, quick panel and the whole Settings app
- Move apps and widgets on the home screen, dock **and** in the app drawer (long-press + drag)
- **Three app-drawer layouts:** vertical scroll · horizontal pages · horizontal scroll (free-flowing strip)
- Long-press empty home space → **Add widgets**, wallpaper, home settings, drawer layout
- Phone-style Credits (Contacts look)
- Bug fixes (see CHANGELOG below)

## Get the APK link (no Android Studio needed)
1. Copy everything from this project into your repo `raghav4069/beta` (keep the folder structure).
   Important new files: `.github/workflows/build-apk.yml`, `capacitor.config.json`, `scripts/patch-android.mjs`,
   `.gitignore`, `package.json`, `package-lock.json`, `src/`, `index.html`.
2. Commit and push to the `main` branch.
3. Repo → **Settings → Actions → General → Workflow permissions → "Read and write permissions"** → Save.
4. Repo → **Actions** tab → "Build Android APK" runs automatically (~5 min). You can also press **Run workflow**.
5. When it's green, download the APK from either place:
   - **Releases** (right side of the repo page) → latest release → `OneUI-Glass-v3.apk`
   - Permanent latest link: `https://github.com/raghav4069/beta/releases/latest/download/OneUI-Glass-v3.apk`
6. Install on your phone (allow "install unknown apps"), press Home, choose **One UI Glass** → *Always*.

## Run locally
```
npm install
npm run dev
```

## CHANGELOG (bugs fixed)
- Dropping a dragged icon also triggered a swipe: it opened the notification panel (drop downwards), the drawer (drop upwards) or flipped the home page (drop sideways).
- Empty-category message showed `No apps found for ""`.
- Text inputs could not be focused on some Android/iOS WebViews because of `user-select: none` on the screen.
- Hardware/gesture Back button closed the whole launcher instead of closing sheets/apps/drawer.
- Corrupted saved settings (bad layout / columns / blur values) could break the UI on load; they are now validated.
- Mobile viewport: pinch-zoom and notch handling (`viewport-fit=cover`), proper page title and theme colour.
- Drag auto-scroll now also works horizontally in the new scroll layout.
