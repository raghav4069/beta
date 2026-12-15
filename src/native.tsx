import { Capacitor, registerPlugin } from "@capacitor/core";
import { APPS, APP_MAP, DEFAULT_ALPHA_ORDER, DEFAULT_DOCK, type AppDef } from "./data/apps";

export const Native = registerPlugin<{
  apps(): Promise<{ apps: { id: string; name: string; icon: string }[] }>;
  open(o: { id: string }): Promise<void>;
  torch(o: { on: boolean }): Promise<void>;
  permissions(): Promise<void>;
  panel(o: { name: string }): Promise<void>;
  volume(o: { level: number }): Promise<void>;
  brightness(o: { level: number }): Promise<void>;
  media(o: { key: string }): Promise<void>;
  keepAlive(): Promise<void>;
  status(): Promise<{ volume: number; wifi: boolean; airplane: boolean; location: boolean }>;
  notificationAccess(): Promise<void>;
  notifications(): Promise<{ granted: boolean; notifications: { id: string; app: string; title: string; body: string; time: string; packageName: string }[] }>;
}>("Launcher");

type Raw = { id: string; name: string; icon: string };
const CACHE = "app-cache";

async function fetchApps() {
  const { apps } = await Native.apps();
  const json = JSON.stringify(apps);
  const changed = json !== localStorage.getItem(CACHE);
  try { localStorage.setItem(CACHE, json); } catch { /* cache is optional */ }
  return { apps, changed };
}

/** start from the cached list so the launcher appears at once, then refresh quietly */
export async function loadRealApps(onChange: () => void) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const cached: Raw[] | null = JSON.parse(localStorage.getItem(CACHE) || "null");
    if (!cached) return apply((await fetchApps()).apps);
    apply(cached);
    fetchApps().then((r) => { if (r.changed) { apply(r.apps); onChange(); } }).catch(() => {});
  } catch (e) {
    console.error(e);
  }
}

/** replace the demo apps with the phone's installed apps */
function apply(apps: Raw[]) {
    const real: AppDef[] = apps.map((a) => {
      const src = `data:image/png;base64,${a.icon}`;
      return { id: a.id, name: a.name, cat: "Tools", bg: "transparent", node: (s) => (
        <span className="app-img" style={{ width: s, height: s }}>
          <img src={src} alt="" decoding="async" draggable={false} />
        </span>
      ) };
    });
    const all = [...APPS.filter((a) => a.id === "settings" || a.id === "credits"), ...real];
    APPS.splice(0, APPS.length, ...all);
    for (const k of Object.keys(APP_MAP)) delete APP_MAP[k];
    for (const a of all) APP_MAP[a.id] = a;
    DEFAULT_ALPHA_ORDER.splice(0, DEFAULT_ALPHA_ORDER.length, ...[...all].sort((a, b) => a.name.localeCompare(b.name)).map((a) => a.id));
    const find = (re: RegExp) => real.find((a) => re.test(a.id))?.id;
    const dock = [/dialer/, /messag|mms/, /chrome|browser/, /camera/].map(find).filter((x): x is string => !!x);
    DEFAULT_DOCK.splice(0, DEFAULT_DOCK.length, ...dock);
}
