import { useSyncExternalStore } from "react";
import { APP_MAP, DEFAULT_ALPHA_ORDER, DEFAULT_DOCK } from "./data/apps";

/* ------------------------------------------------------------------ types */

export type WidgetType = "clock" | "status" | "analog" | "weather" | "weatherWide" | "calendar" | "battery" | "music" | "notes" | "brief" | "google";

export const WIDGET_META: Record<WidgetType, { label: string; full: boolean; rows: number; desc: string }> = {
  clock: { label: "Clock & date", full: true, rows: 2, desc: "Large digital clock" },
  status: { label: "Status card", full: true, rows: 1, desc: "Battery · notifications" },
  analog: { label: "Analog clock", full: false, rows: 2, desc: "Classic round clock" },
  weather: { label: "Weather", full: false, rows: 2, desc: "Current conditions" },
  weatherWide: { label: "Weather forecast", full: true, rows: 2, desc: "5-hour forecast" },
  calendar: { label: "Calendar", full: false, rows: 2, desc: "Today at a glance" },
  battery: { label: "Battery", full: false, rows: 2, desc: "Charge ring" },
  music: { label: "Music player", full: true, rows: 2, desc: "Now playing" },
  brief: { label: "Greeting card", full: true, rows: 2, desc: "One UI 8.5 style" },
  google: { label: "Weather & search", full: true, rows: 2, desc: "One UI 8.5 style" },
  notes: { label: "Quick note", full: false, rows: 2, desc: "Editable sticky note" },
};

export type HomeItem = { k: string; t: "app"; id: string } | { k: string; t: "widget"; w: WidgetType };

/** vertical = one long list · horizontal = snapping pages · scroll = free-flowing horizontal strip */
export type DrawerLayout = "vertical" | "horizontal" | "scroll";
export const DRAWER_LAYOUTS: DrawerLayout[] = ["vertical", "horizontal", "scroll"];

export type Theme = "iphone" | "oneui" | "classic" | "oneui85" | "hyperos";

export interface Settings {
  theme: Theme;
  lowEnd: boolean;
  mode: "light" | "dark";
  phoneName: string;
  wallpaper: string;
  accent: string;
  blur: number;
  tint: number;
  glassTint: string;
  drawerLayout: DrawerLayout;
  cols: 4 | 5;
  labels: boolean;
  iconScale: number;
  nav: "gesture" | "buttons";
  lockLayout: boolean;
  vibrate: boolean;
}

export interface Quick {
  wifi: boolean;
  bt: boolean;
  airplane: boolean;
  flash: boolean;
  dnd: boolean;
  rotate: boolean;
  location: boolean;
  saver: boolean;
  brightness: number;
}

export interface State {
  home: HomeItem[][];
  dock: string[];
  drawerOrder: string[];
  locked: string[];
  pin: string | null;
  hidden: string[];
  recents: string[];
  note: string;
  dismissed: string[];
  settings: Settings;
  quick: Quick;
}

export const ROWS = 6;
export const DOCK_MAX = 4;
export const MAX_PAGES = 5;

/* --------------------------------------------------------------- defaults */

const appItem = (id: string): HomeItem => ({ k: `a:${id}`, t: "app", id });
const widgetItem = (w: WidgetType, uid: string = w): HomeItem => ({ k: `w:${uid}`, t: "widget", w });

export const defaultState = (): State => ({
  home: [[widgetItem("clock"), widgetItem("status"), appItem("gallery"), appItem("calendar"), appItem("weather"), appItem("settings")]],
  dock: [...DEFAULT_DOCK],
  drawerOrder: [...DEFAULT_ALPHA_ORDER],
  locked: [],
  pin: null,
  hidden: [],
  recents: [],
  note: "Tap to edit this note\n\nLong-press & drag me around!",
  dismissed: [],
  settings: {
    theme: "hyperos",
    lowEnd: false,
    mode: "dark",
    phoneName: "Raghav’s phone",
    wallpaper: "bear",
    accent: "blue",
    blur: 24,
    tint: 0.38,
    glassTint: "16,18,28",
    drawerLayout: "vertical",
    cols: 4,
    labels: true,
    iconScale: 1,
    nav: "gesture",
    lockLayout: false,
    vibrate: true,
  },
  quick: { wifi: true, bt: true, airplane: false, flash: false, dnd: false, rotate: true, location: true, saver: false, brightness: 100 },
});

/* ------------------------------------------------------------ persistence */

const KEY = "oneui-glass-v3";

function load(): State {
  const d = defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    const p = JSON.parse(raw || "{}") as Partial<State>;
    const s: State = {
      ...d,
      ...p,
      settings: { ...d.settings, ...(p.settings ?? {}) },
      quick: { ...d.quick, ...(p.quick ?? {}) },
    };
    // Existing beta installs inherited low-end mode before the HyperOS blur pass.
    // Migrate that old default once, while keeping the user's later choice intact.
    if (s.settings.theme === "hyperos" && localStorage.getItem("hyperos-blur-migrated") !== "1") {
      s.settings.lowEnd = false;
      localStorage.setItem("hyperos-blur-migrated", "1");
    }
    // sanity-check saved settings so a corrupted value can never break the UI
    if (!DRAWER_LAYOUTS.includes(s.settings.drawerLayout)) s.settings.drawerLayout = d.settings.drawerLayout;
    if (s.settings.cols !== 4 && s.settings.cols !== 5) s.settings.cols = 4;
    s.settings.blur = Math.min(48, Math.max(0, Number(s.settings.blur) || 0));
    s.settings.tint = Math.min(0.75, Math.max(0.05, Number(s.settings.tint) || d.settings.tint));\n    if (!/^\\d{1,3},\\d{1,3},\\d{1,3}$/.test(s.settings.glassTint) || s.settings.glassTint.split(",").some((v) => Number(v) > 255)) s.settings.glassTint = d.settings.glassTint;
    s.settings.iconScale = Math.min(1.15, Math.max(0.8, Number(s.settings.iconScale) || 1));
    s.pin = typeof s.pin === "string" ? s.pin : null;
    s.dismissed = Array.isArray(s.dismissed) ? s.dismissed : [];
    s.note = typeof s.note === "string" ? s.note : d.note;
    // sanity: remove unknown apps, make sure every app exists in drawer order
    s.home = (Array.isArray(s.home) && s.home.length ? s.home : d.home).map((pg) =>
      (Array.isArray(pg) ? pg : []).filter((i) => i && (i.t === "widget" ? i.w in WIDGET_META : !!APP_MAP[i.id])),
    );
    s.dock = (Array.isArray(s.dock) ? s.dock : d.dock).filter((id) => !!APP_MAP[id]).slice(0, DOCK_MAX);
    const order = (Array.isArray(s.drawerOrder) ? s.drawerOrder : []).filter((id) => !!APP_MAP[id]);
    for (const id of DEFAULT_ALPHA_ORDER) if (!order.includes(id)) order.push(id);
    s.drawerOrder = order;
    s.locked = (s.locked ?? []).filter((id) => !!APP_MAP[id]);
    s.hidden = (s.hidden ?? []).filter((id) => !!APP_MAP[id]);
    s.recents = (s.recents ?? []).filter((id) => !!APP_MAP[id]);
    return normalize(s);
  } catch {
    return d;
  }
}

/* ------------------------------------------------------------------ store */

let state: State = load();
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage may be unavailable – the launcher still works in memory */
  }
  listeners.forEach((l) => l());
}

export const getState = () => state;
export const useStore = (): State =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getState,
    getState,
  );

/** update using a draft function that returns a new State */
export function update(fn: (s: State) => State) {
  commit(normalize(fn(state)));
}

/* -------------------------------------------------------------- normalize */

export const cellCost = (it: HomeItem, cols: number) =>
  it.t === "app" ? 1 : (WIDGET_META[it.w].full ? cols : 2) * WIDGET_META[it.w].rows;

/** Spill items that don't fit on a page to the next one, drop empty pages, remove hidden / duplicate apps. */
export function normalize(s: State): State {
  const cols = s.settings.cols;
  const cap = cols * ROWS;
  const seen = new Set<string>();
  const dock = s.dock.filter((id) => !s.hidden.includes(id) && !seen.has(id) && seen.add(id)).slice(0, DOCK_MAX);
  // 1) remove hidden + duplicate apps
  const src = (s.home.length ? s.home : [[]]).map((pg) =>
    pg.filter((it) => {
      if (it.t === "widget") return true;
      if (s.hidden.includes(it.id) || seen.has(it.id)) return false;
      seen.add(it.id);
      return true;
    }),
  );
  // 2) spill overflow to following pages
  let carry: HomeItem[] = [];
  const out: HomeItem[][] = [];
  for (let p = 0; (p < src.length || carry.length) && out.length < 12; p++) {
    const items = [...carry, ...(src[p] ?? [])];
    carry = [];
    const page: HomeItem[] = [];
    let used = 0;
    for (const it of items) {
      const c = cellCost(it, cols);
      if (used + c <= cap || page.length === 0) {
        page.push(it);
        used += c;
      } else carry.push(it);
    }
    out.push(page);
  }
  // 3) drop empty pages (keep the first)
  const pages = out.filter((pg, i) => pg.length > 0 || i === 0);
  return { ...s, home: pages.length ? pages : [[]], dock };
}

/* --------------------------------------------------------------- helpers */

export const cid = {
  home: (p: number) => `home:${p}`,
  dock: "dock",
  drawer: "drawer",
};
export const isHome = (c: string) => c.startsWith("home:");
export const homePage = (c: string) => Number(c.split(":")[1]);

export const hashPin = (pin: string) => {
  let h = 5381;
  const str = `oneui-glass:${pin}`;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return String(h);
};

/** where is this app pinned right now? */
export function pinnedLocation(s: State, id: string): "home" | "dock" | null {
  if (s.dock.includes(id)) return "dock";
  if (s.home.some((pg) => pg.some((i) => i.t === "app" && i.id === id))) return "home";
  return null;
}

/* --------------------------------------------------------------- actions */

export function reorder(container: string, fromKey: string, toKey: string) {
  update((s) => {
    if (container === cid.dock) {
      const ids = [...s.dock];
      const a = ids.findIndex((id) => `a:${id}` === fromKey);
      const b = ids.findIndex((id) => `a:${id}` === toKey);
      if (a < 0 || b < 0 || a === b) return s;
      const [m] = ids.splice(a, 1);
      ids.splice(b, 0, m);
      return { ...s, dock: ids };
    }
    if (container === cid.drawer) {
      const ids = [...s.drawerOrder];
      const a = ids.findIndex((id) => `a:${id}` === fromKey);
      const b = ids.findIndex((id) => `a:${id}` === toKey);
      if (a < 0 || b < 0 || a === b) return s;
      const [m] = ids.splice(a, 1);
      ids.splice(b, 0, m);
      return { ...s, drawerOrder: ids };
    }
    const p = homePage(container);
    const pg = [...(s.home[p] ?? [])];
    const a = pg.findIndex((i) => i.k === fromKey);
    const b = pg.findIndex((i) => i.k === toKey);
    if (a < 0 || b < 0 || a === b) return s;
    const [m] = pg.splice(a, 1);
    pg.splice(b, 0, m);
    const home = s.home.map((x, i) => (i === p ? pg : x));
    return { ...s, home };
  });
}

/** Move an item between containers (home page ⇄ other home page ⇄ dock). Drawer items are pinned (copied). */
export function moveItem(from: string, to: string, key: string, toIndex: number | null): boolean {
  if (from === to) return false;
  let ok = false;
  update((s) => {
    let item: HomeItem | null = null;
    let home = s.home.map((pg) => [...pg]);
    let dock = [...s.dock];

    if (isHome(from)) {
      const pg = home[homePage(from)] ?? [];
      const i = pg.findIndex((x) => x.k === key);
      if (i < 0) return s;
      item = pg[i];
      if (to !== cid.drawer) pg.splice(i, 1);
    } else if (from === cid.dock) {
      const i = dock.findIndex((id) => `a:${id}` === key);
      if (i < 0) return s;
      item = appItem(dock[i]);
      if (to !== cid.drawer) dock.splice(i, 1);
    } else {
      const id = key.slice(2);
      if (!APP_MAP[id]) return s;
      item = appItem(id);
      const loc = pinnedLocation(s, id);
      if (loc) return s; // already pinned somewhere
    }
    if (!item || to === cid.drawer) return s;

    if (to === cid.dock) {
      if (item.t !== "app") return s;
      const idx = toIndex == null ? dock.length : Math.min(toIndex, dock.length);
      dock.splice(idx, 0, item.id);
      if (dock.length > DOCK_MAX) {
        const moved = item.id;
        for (let i = dock.length - 1; i >= 0; i--) {
          if (dock[i] !== moved) {
            const [spill] = dock.splice(i, 1);
            home[0] = [...(home[0] ?? []), appItem(spill)];
            break;
          }
        }
      }
    } else {
      const p = homePage(to);
      while (home.length <= p) home.push([]);
      const pg = home[p];
      const idx = toIndex == null ? pg.length : Math.min(toIndex, pg.length);
      pg.splice(idx, 0, item);
    }
    ok = true;
    return { ...s, home, dock };
  });
  return ok;
}

export function pinApp(id: string, page = 0): "ok" | "exists" {
  const s = getState();
  if (pinnedLocation(s, id)) return "exists";
  update((st) => {
    const home = st.home.map((pg) => [...pg]);
    const p = Math.min(page, home.length - 1);
    home[p].push(appItem(id));
    return { ...st, home };
  });
  return "ok";
}

export function unpin(key: string) {
  update((s) => ({
    ...s,
    home: s.home.map((pg) => pg.filter((i) => i.k !== key)),
    dock: s.dock.filter((id) => `a:${id}` !== key),
  }));
}

export function addWidget(w: WidgetType, page = 0) {
  update((s) => {
    const home = s.home.map((pg) => [...pg]);
    const p = Math.min(page, home.length - 1);
    const uid = `${w}-${Date.now().toString(36)}`;
    // insert before the first app so widgets stay on top
    const pg = home[p];
    const firstApp = pg.findIndex((i) => i.t === "app");
    pg.splice(firstApp < 0 ? pg.length : firstApp, 0, widgetItem(w, uid));
    return { ...s, home };
  });
}

export function addPage() {
  update((s) => (s.home.length >= MAX_PAGES ? s : { ...s, home: [...s.home, []] }));
}

export function noteRecent(id: string) {
  update((s) => ({ ...s, recents: [id, ...s.recents.filter((x) => x !== id)].slice(0, 12) }));
}

export function toggleLock(id: string) {
  update((s) => ({ ...s, locked: s.locked.includes(id) ? s.locked.filter((x) => x !== id) : [...s.locked, id] }));
}

export function setPin(pin: string | null) {
  update((s) => ({ ...s, pin: pin ? hashPin(pin) : null, locked: pin ? s.locked : [] }));
}

export function uninstall(id: string) {
  update((s) => ({
    ...s,
    hidden: [...s.hidden, id],
    locked: s.locked.filter((x) => x !== id),
    dock: s.dock.filter((x) => x !== id),
    recents: s.recents.filter((x) => x !== id),
  }));
}

export function unhide(id: string) {
  update((s) => ({ ...s, hidden: s.hidden.filter((x) => x !== id) }));
}

export function restoreApps() {
  update((s) => ({ ...s, hidden: [] }));
}

export function setSettings(p: Partial<Settings>) {
  update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
}

export function setQuick(p: Partial<Quick>) {
  update((s) => ({ ...s, quick: { ...s.quick, ...p } }));
}

export function setNote(note: string) {
  update((s) => ({ ...s, note }));
}

export function dismissNotif(id: string | "all", all: string[] = []) {
  update((s) => ({ ...s, dismissed: id === "all" ? [...new Set([...s.dismissed, ...all])] : [...s.dismissed, id] }));
}

export function resetLayout() {
  const d = defaultState();
  update((s) => ({ ...s, home: d.home, dock: d.dock, drawerOrder: d.drawerOrder, hidden: [] }));
}

export function resetAll() {
  commit(defaultState());
}

/** re-read saved layout once the phone's real apps are known */
export function reloadStore() {
  state = load();
  listeners.forEach((l) => l());
}

/** swap the first page's top widgets when entering or leaving the One UI 8.5 look */
export function styleHome(on: boolean) {
  update((s) => {
    const mine: WidgetType[] = on ? ["clock", "status"] : ["brief", "google"];
    const add: WidgetType[] = on ? ["brief", "google"] : ["clock", "status"];
    const first = s.home[0] ?? [];
    const rest = first.filter((i) => i.t !== "widget" || (!mine.includes(i.w) && !add.includes(i.w)));
    return { ...s, home: [[...add.map((w) => widgetItem(w)), ...rest], ...s.home.slice(1)] };
  });
}
