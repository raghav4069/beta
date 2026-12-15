import { useEffect, useRef, useState, type ReactNode, type PointerEvent as PE } from "react";
import { BatteryLow, Bell, BellOff, Bluetooth, ChevronUp, Flashlight, MapPin, Minus, Nfc, Pencil, Plane, Play, Plus, RotateCw, Settings, SkipBack, SkipForward, Sun, Volume2, Wifi, ArrowUpDown, CheckCircle2 } from "lucide-react";
import { Native } from "../native";
import { setQuick, useStore } from "../store";
import { fmtDate, fmtTime, useNow } from "../hooks";


interface Props { open: boolean; mode: "controls" | "notifications"; onClose: () => void; onSettings: () => void; onOpenApp: (id: string) => void }

const TOGGLES: [string, string, typeof Wifi, string?][] = [
  ["flash", "Torch", Flashlight],
  ["airplane", "Flight mode", Plane, "AIRPLANE_MODE_SETTINGS"],
  ["data", "Mobile data", ArrowUpDown, "DATA_USAGE_SETTINGS"],
  ["location", "Location", MapPin, "LOCATION_SOURCE_SETTINGS"],
  ["dnd", "Do not disturb", BellOff, "NOTIFICATION_POLICY_ACCESS_SETTINGS"],
  ["rotate", "Rotate", RotateCw, "DISPLAY_SETTINGS"],
  ["saver", "Power saving", BatteryLow, "BATTERY_SAVER_SETTINGS"],
  ["nfc", "NFC", Nfc, "NFC_SETTINGS"],
];
const SECTIONS = ["media", "brightness", "volume", "wifi", "sound", "bluetooth", ...TOGGLES.map((t) => t[0])];
const KEY = "panel-layout-os16";
const ORDER85 = ["media", "brightness", "volume", "wifi", "sound", ...TOGGLES.map((t) => t[0]), "bluetooth"];
const read = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || ""); if (Array.isArray(v)) return [...new Set(v.flatMap((x) => x === "connect" ? ["wifi", "bluetooth"] : x === "toggles" ? TOGGLES.map((t) => t[0]) : [x]).filter((x) => SECTIONS.includes(x)))]; } catch { /* first run */ }
  return [...SECTIONS];
};
const run = (p: Promise<unknown>) => void p.catch(() => {});

export function QuickPanel({ open, mode, onClose, onSettings }: Props) {
  const { quick: q, settings } = useStore();
  const is85 = settings.theme === "oneui85";
  const now = useNow(30000);
  const [items, setItems] = useState(read);
  const [sizes, setSizes] = useState<Record<string, number>>(() => { try { const v = JSON.parse(localStorage.getItem("panel-item-sizes") || "{}"); return Object.fromEntries(Object.entries(v).map(([k,n]) => [k, typeof n === "number" && n > 5 ? 1 : n])); } catch { return {}; } });
  const dragged = useRef<string | null>(null);
  const fingerDrag = useRef<{ id: string; x: number; y: number; mode: "move" | "resize" } | null>(null);
  const [tileRows, setTileRows] = useState<Record<string, number>>(() => { try { return JSON.parse(localStorage.getItem("panel-item-rows") || "{}"); } catch { return {}; } });
  const longPressTimer = useRef<number>(0);
  const saveSize = (id: string, value: number) => { const next = { ...sizes, [id]: Math.max(1, Math.min(5, value)) }; setSizes(next); try { localStorage.setItem("panel-item-sizes", JSON.stringify(next)); } catch { /* ignore */ } };
  const saveRows = (id: string, value: number) => { const next = { ...tileRows, [id]: Math.max(1, Math.min(6, value)) }; setTileRows(next); try { localStorage.setItem("panel-item-rows", JSON.stringify(next)); } catch { /* ignore */ } };
  const reorderFinger = (from: string, to: string) => { if (from === to) return; const v = [...items]; const a = v.indexOf(from), b = v.indexOf(to); if (a >= 0 && b >= 0) { v.splice(a, 1); v.splice(b, 0, from); save(v); } };
  const [edit, setEdit] = useState(false);
  const [vol, setVol] = useState(50);
  const [dy, setDy] = useState(0);
  const start = useRef<{ y: number; x: number; t: number } | null>(null);
  const moved = useRef(false);
  const save = (v: string[]) => { setItems(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };

  const [live, setLive] = useState<{ wifi?: boolean; airplane?: boolean; location?: boolean }>({});
  const [notifications, setNotifications] = useState<{ id: string; app: string; title: string; body: string; time: string; packageName: string }[]>([]);
  const [notificationAccess, setNotificationAccess] = useState(false);
  const [notifError, setNotifError] = useState("");
  useEffect(() => {
    if (!open) return;
    const refresh = () => run(Native.status().then((r) => { setLive(r); setVol(10 + r.volume * 90); }));
    refresh();
    const t = window.setInterval(() => { if (!document.hidden && !start.current) refresh(); }, 15000);
    return () => window.clearInterval(t);
  }, [open]);

  useEffect(() => {
    if (!open || mode !== "notifications") return;
    let alive = true;
    const refresh = () => Native.notifications().then((r) => {
      if (!alive) return;
      setNotificationAccess(!!r.granted);
      setNotifications(Array.isArray(r.notifications) ? r.notifications : []);
      setNotifError("");
    }).catch(() => { if (alive) setNotifError("Notification reader is unavailable in this build."); });
    refresh();
    const timer = window.setInterval(refresh, 4000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [open, mode]);

  const down = (e: PE) => {
    moved.current = false;
    const target = e.target as HTMLElement;
    if (!target.closest("[data-panel-handle]")) return;
    if (target.tagName !== "INPUT") start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
  };
  const move = (e: PE) => {
    const s = start.current;
    if (!s) return;
    const d = e.clientY - s.y;
    if (!moved.current && d < -8 && -d > Math.abs(e.clientX - s.x)) {
      moved.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (moved.current) setDy(Math.min(0, d));
  };
  const up = (e: PE) => {
    const s = start.current;
    start.current = null;
    if (s && moved.current) {
      const d = s.y - e.clientY;
      if (d > 110 || d / (performance.now() - s.t) > 0.45) { setEdit(false); onClose(); }
    }
    setDy(0);
  };

  const circle = (on: boolean) => `grid h-10 w-10 shrink-0 place-items-center rounded-full ${on ? "hyperos-toggle-on bg-white text-neutral-900" : "bg-white/15 text-white"}`;
  const slider = (icon: ReactNode, value: number, set: (n: number) => void, label: string) => (
    <div className="glass oneplus-control-slider oneplus-vertical-slider flex flex-col items-center justify-between rounded-[22px] px-2.5 py-3">
      <span className="oneplus-slider-icon">{icon}</span>
      <input type="range" min={10} max={100} value={value} aria-label={label} onChange={(e) => set(+e.target.value)} className="glass-range oneplus-range-vertical" style={{ ["--fill" as string]: `${((value - 10) / 90) * 100}%` }} />
      <span className="text-[9px] text-white/75">{label === "Brightness" ? "Bright" : "Volume"}</span>
    </div>
  );

  const section: Record<string, ReactNode> = {
    wifi: (
      <button onClick={() => { if (!edit) run(Native.panel({ name: "WIFI_SETTINGS" })); }} className={`glass quick-tile oneplus-pill-tile press flex w-full min-w-0 items-center gap-2 rounded-full px-3 py-2 text-left text-[11px] ${live.wifi === false ? "oneplus-connect-off" : "oneplus-connect-on"}`}>
        <span className={circle(live.wifi !== false)}><Wifi size={17} /></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">Wi-Fi</span><span className="block truncate text-[9px] text-current/65">{live.wifi === false ? "Off" : "Connected"}</span></span>
      </button>
    ),
    sound: (
      <button onClick={() => { if (!edit) run(Native.panel({ name: "SOUND_SETTINGS" })); }} className="glass quick-tile oneplus-pill-tile press flex w-full min-w-0 items-center gap-2 rounded-full px-3 py-2 text-left text-[11px]">
        <span className={circle(false)}><Volume2 size={17} /></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">Sound mode</span><span className="block text-[9px] text-white/60">Ringtone & vibration</span></span>
      </button>
    ),
    bluetooth: (
      <button onClick={() => { if (!edit) run(Native.panel({ name: "BLUETOOTH_SETTINGS" })); }} className="glass quick-tile press flex w-full min-w-0 items-center gap-2 rounded-full px-3 py-2 text-left text-[11px]">
        <span className={circle(false)}><Bluetooth size={17} /></span><span className="font-medium">Bluetooth settings</span>
      </button>
    ),
    brightness: slider(<Sun size={17} />, q.brightness, (n) => { setQuick({ brightness: n }); run(Native.brightness({ level: n / 100 })); }, "Brightness"),
    volume: slider(<Volume2 size={17} />, vol, (n) => { setVol(n); run(Native.volume({ level: (n - 10) / 90 })); }, "Media volume"),
    media: (
      <div className="glass oneplus-media-card flex min-h-[112px] items-center gap-3 rounded-[24px] p-3">
        <div className="oneplus-album-art grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[17px]"><Play size={26} fill="currentColor" /></div>
        <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch">
          <div className="min-w-0">
            <div className="text-[9px] text-white/60">NOW PLAYING</div>
            <div className="mt-1 truncate text-[13px] font-semibold">Media session</div>
            <div className="truncate text-[10px] text-white/65">Connect a music app</div>
          </div>
          <div className="flex items-center gap-1">
            {([[ "previous", SkipBack ], [ "toggle", Play ], [ "next", SkipForward ]] as const).map(([key, Icon]) => (
              <button key={key} aria-label={key} onClick={() => run(Native.media({ key }))} className="press grid h-8 w-8 place-items-center rounded-full bg-white/10">
                <Icon size={15} fill="currentColor" />
              </button>
            ))}
            <button onClick={() => run(Native.panel({ name: "SOUND_SETTINGS" }))} aria-label="Audio output" className="ml-auto grid h-8 w-8 place-items-center rounded-full bg-white/10"><Volume2 size={14}/></button>
          </div>
        </div>
      </div>
    ),
  };
  for (const [id, label, Icon, name] of TOGGLES) {
    section[id] = (
      <button onClick={() => {
        if (edit) return;
        if (name) return run(Native.panel({ name }));
        run(Native.torch({ on: !q.flash }));
        setQuick({ flash: !q.flash });
      }} className={`glass quick-tile press flex w-full min-w-0 items-center gap-2 rounded-[18px] p-3 text-left text-[10px] ${((id === "flash" && q.flash) || (id === "airplane" && !!live.airplane) || (id === "location" && !!live.location)) ? "oneplus-tile-on" : "oneplus-tile-off"}`}>
        <span className={circle((id === "flash" && q.flash) || (id === "airplane" && !!live.airplane) || (id === "location" && !!live.location))}><Icon size={17} /></span>
        <span className="min-w-0 truncate">{label}</span>
      </button>
    );
  }

  const shown = items.filter((x) => SECTIONS.includes(x));
  const customised = localStorage.getItem(KEY) !== null;
  if (!customised) shown.sort((a, b) => ORDER85.indexOf(a) - ORDER85.indexOf(b));
  const hidden = SECTIONS.filter((x) => !items.includes(x));

  return (
    <div className="absolute inset-0 z-50" style={{ visibility: open ? "visible" : "hidden", transition: `visibility 0s ${open ? "0s" : "0.25s"}` }} aria-hidden={!open}>
      <div className="absolute inset-0 bg-black/25" onClick={onClose} />
      <div
        className="quick-panel-shell oneplus-control-center glass-strong absolute inset-0 flex touch-pan-y"
        style={{ transform: open ? `translateY(${dy}px)` : "translateY(-100%)", transition: dy ? "none" : "transform 0.25s ease-out" }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); moved.current = false; } }}
      >
        <section className="quick-controls-pane flex h-full w-full min-w-0 flex-col px-4 pb-5 pt-9" style={{ display: mode === "controls" ? "flex" : "none" }}>
          <div data-panel-handle className="mb-3 flex items-center gap-1">
            <div className="min-w-0 flex-1">
              <div className="text-[22px] font-light leading-tight">{fmtTime(now)}</div>
              <div className="truncate text-[10px] text-white/65">{fmtDate(now)}</div>
            </div>
            <button onClick={() => setEdit(!edit)} aria-label="Edit controls" className="glass-soft grid h-8 w-8 place-items-center rounded-full">{edit ? <CheckCircle2 size={15} /> : <Pencil size={15} />}</button>
            <button onClick={onSettings} aria-label="Settings" className="glass-soft grid h-8 w-8 place-items-center rounded-full"><Settings size={15} /></button>
          </div>
          <div data-panel-scroll className="no-scrollbar oneplus-control-grid min-h-0 flex-1 grid grid-cols-4 content-start gap-2 overflow-y-auto pb-3" style={{ touchAction: edit ? "none" : "pan-y", gridAutoRows: "minmax(58px, auto)", gridAutoFlow: "row dense" }}>
            {shown.map((id, i) => (
              <div
                key={id}
                data-tile-id={id}
                className={`relative min-w-0 min-h-0 ${((sizes[id] ?? 1) === 1 && (tileRows[id] ?? 1) === 1 && !["brightness", "volume", "media", "wifi", "sound"].includes(id)) ? "quick-item-compact" : ""}`}
                style={{ gridColumn: id === "media" ? "span 4" : ["brightness", "volume"].includes(id) ? "span 2" : ["wifi", "sound"].includes(id) ? "span 2" : `span ${Math.max(1, Math.min(4, sizes[id] ?? 1))}`, gridRow: ["brightness", "volume"].includes(id) ? "span 2" : id === "media" ? "span 2" : `span ${Math.max(1, Math.min(6, tileRows[id] ?? 1))}`, minWidth: 0 }}
                draggable={edit}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).tagName === "INPUT") return;
                  if (edit) fingerDrag.current = { id, x: e.clientX, y: e.clientY, mode: "move" };
                  else { window.clearTimeout(longPressTimer.current); longPressTimer.current = window.setTimeout(() => setEdit(true), 520); }
                }}
                onPointerMove={(e) => {
                  const p = fingerDrag.current;
                  if (!edit || !p || p.id !== id) return;
                  const dx = e.clientX - p.x, dy = e.clientY - p.y;
                  if (Math.abs(dx) + Math.abs(dy) < 22) return;
                  if (p.mode === "resize") {
                    if (Math.abs(dx) > 28) { saveSize(id, (sizes[id] ?? 1) + (dx > 0 ? 1 : -1)); p.x = e.clientX; }
                    if (Math.abs(dy) > 32) { saveRows(id, (tileRows[id] ?? 1) + (dy > 0 ? 1 : -1)); p.y = e.clientY; }
                  } else {
                    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-tile-id]");
                    if (over?.dataset.tileId) reorderFinger(id, over.dataset.tileId);
                    p.x = e.clientX; p.y = e.clientY;
                  }
                }}
                onPointerUp={() => { fingerDrag.current = null; window.clearTimeout(longPressTimer.current); }}
                onPointerCancel={() => { fingerDrag.current = null; window.clearTimeout(longPressTimer.current); }}
                onContextMenu={(e) => { e.preventDefault(); setEdit(true); }}
                onDragStart={() => { dragged.current = id; }}
                onDragOver={(e) => { if (edit) e.preventDefault(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = dragged.current;
                  dragged.current = null;
                  if (!from || from === id) return;
                  const v = [...items];
                  const a = v.indexOf(from), b = v.indexOf(id);
                  if (a >= 0 && b >= 0) { v.splice(a, 1); v.splice(b, 0, from); save(v); }
                }}
              >
                {section[id]}
                {edit && (
                  <>
                  <div className="absolute -top-2 right-0 z-10 flex items-center gap-1 rounded-xl bg-black/65 p-1">
                    <button aria-label="Narrower" className="grid h-6 w-6 place-items-center rounded-full bg-white text-black" onClick={() => saveSize(id, (sizes[id] ?? 1) - 1)}><Minus size={12} /></button><button aria-label="Wider" className="grid h-6 w-6 place-items-center rounded-full bg-white text-black" onClick={() => saveSize(id, (sizes[id] ?? 1) + 1)}><Plus size={12} /></button><button aria-label="Shorter" className="grid h-6 w-6 place-items-center rounded-full bg-white text-black" onClick={() => saveRows(id, (tileRows[id] ?? 1) - 1)}><ChevronUp size={12} className="rotate-180" /></button><button aria-label="Taller" className="grid h-6 w-6 place-items-center rounded-full bg-white text-black" onClick={() => saveRows(id, (tileRows[id] ?? 1) + 1)}><ChevronUp size={12} /></button>
                    {i > 0 && <button aria-label="Move up" className="grid h-6 w-6 place-items-center rounded-full bg-white text-black" onClick={() => { const v = [...items]; const a = v.indexOf(id), b = v.indexOf(shown[i - 1]); [v[a], v[b]] = [v[b], v[a]]; save(v); }}><ChevronUp size={14} /></button>}
                    {i < shown.length - 1 && <button aria-label="Move down" className="grid h-6 w-6 place-items-center rounded-full bg-white text-black" onClick={() => { const v = [...items]; const a = v.indexOf(id), b = v.indexOf(shown[i + 1]); [v[a], v[b]] = [v[b], v[a]]; save(v); }}><ChevronUp size={14} className="rotate-180" /></button>}
                    <button aria-label="Remove" className="grid h-6 w-6 place-items-center rounded-full bg-white text-black" onClick={() => save(items.filter((x) => x !== id))}><Minus size={14} /></button>
                  </div>
                  <div className="panel-resize-handle" data-nodrag title="Drag to resize" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); fingerDrag.current = { id, x: e.clientX, y: e.clientY, mode: "resize" }; }} />
                  </>
                )}
              </div>
            ))}
            {edit && <div className="flex flex-wrap gap-1.5">{hidden.map((id) => <button key={id} onClick={() => save([...items, id])} className="glass-soft flex items-center gap-1 rounded-full px-2 py-1.5 text-[9px]"><Plus size={11} />{TOGGLES.find((t) => t[0] === id)?.[1] ?? id}</button>)}</div>}
          </div>
        </section>

        <section className="quick-notifications-pane flex h-full w-full min-w-0 flex-col px-4 pb-5 pt-9" style={{ display: mode === "notifications" ? "flex" : "none" }}>
          <div data-panel-handle className="mb-3 flex items-center justify-between gap-1">
            <div className="text-[16px] font-medium">Notifications</div>
            <Bell size={17} className="text-white/75" />
          </div>
          <div className="mb-3 text-[10px] text-white/55">{fmtDate(now)}</div>
          {!notificationAccess ? (
            <div className="notification-empty flex flex-1 flex-col items-center justify-center rounded-[22px] px-4 py-5 text-center">
              <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/10"><Bell size={22} className="text-white/75" /></span>
              <div className="text-[13px] font-medium">Allow notification access</div>
              <div className="mt-2 text-[11px] leading-relaxed text-white/60">Android requires you to enable notification access for HyperOS Beta. New notifications will appear here after permission is enabled.</div>
              <button onClick={() => Native.notificationAccess().catch(() => setNotifError("Could not open notification access settings."))} className="mt-4 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[12px] font-semibold text-white">Enable notification access</button>
            </div>
          ) : notifications.length ? (
            <div data-panel-scroll className="no-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto" style={{ touchAction: "pan-y" }}>
              {notifications.map((n) => (
                <button key={n.id} onClick={() => n.packageName && Native.open({ id: n.packageName }).catch(() => {})} className="notification-empty block w-full rounded-[18px] p-3 text-left">
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold"><span className="truncate">{n.app}</span><span className="shrink-0 text-white/50">{n.time}</span></div>
                  <div className="text-[12px] font-medium">{n.title}</div>
                  {n.body && <div className="mt-1 line-clamp-3 text-[11px] text-white/65">{n.body}</div>}
                </button>
              ))}
            </div>
          ) : (
            <div className="notification-empty flex flex-1 flex-col items-center justify-center rounded-[22px] px-2 py-5 text-center">
              <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/10"><Bell size={22} className="text-white/75" /></span>
              <div className="text-[12px] font-medium">No notifications</div>
              <div className="mt-1 text-[10px] leading-relaxed text-white/55">New Android notifications will appear here.</div>
            </div>
          )}
          {notifError && <div className="mt-2 text-center text-[10px] text-red-300">{notifError}</div>}
          <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-white/50">
            <span>{notifications.length} active</span>
            <button onClick={() => Native.notificationAccess().catch(() => {})} className="rounded-full bg-white/10 px-3 py-1.5">Notification settings</button>
          </div>
        </section>
      </div>
    </div>
  );
}
