import { useEffect, useRef, useState, type ReactNode, type PointerEvent as PE } from "react";
import { BatteryLow, BellOff, Bluetooth, ChevronUp, Flashlight, MapPin, Minus, Nfc, Pencil, Plane, Play, Plus, RotateCw, Settings, SkipBack, SkipForward, Sun, Volume2, Wifi, ArrowUpDown } from "lucide-react";
import { Native } from "../native";
import { setQuick, useStore } from "../store";
import { fmtDate, fmtTime, useNow } from "../hooks";

interface Props { open: boolean; onClose: () => void; onSettings: () => void; onOpenApp: (id: string) => void }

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
const SECTIONS = ["connect", "brightness", "volume", "toggles", "media"];
const KEY = "panel-layout";
const ORDER85 = ["connect", "toggles", "brightness", "volume", "media"];
const read = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || ""); if (Array.isArray(v)) return v; } catch { /* first run */ }
  return [...SECTIONS, ...TOGGLES.map((t) => t[0])];
};
const run = (p: Promise<unknown>) => void p.catch(() => {});

export function QuickPanel({ open, onClose, onSettings }: Props) {
  const { quick: q, settings } = useStore();
  const is85 = settings.theme === "oneui85";
  const now = useNow(1000);
  const [items, setItems] = useState(read);
  const [edit, setEdit] = useState(false);
  const [vol, setVol] = useState(50);
  const [dy, setDy] = useState(0);
  const [dragging, setDragging] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>(() => { try { return JSON.parse(localStorage.getItem("panel-item-sizes") || "{}"); } catch { return {}; } });
  const resizeItem = (id: string, patch: Partial<{w:number;h:number}>) => { const next = {...sizes, [id]: {...(sizes[id] || {w:100,h:100}), ...patch}}; setSizes(next); try { localStorage.setItem("panel-item-sizes", JSON.stringify(next)); } catch { /* ignore */ } };
  const start = useRef<{ y: number; x: number; t: number } | null>(null);
  const moved = useRef(false);

  const save = (v: string[]) => { setItems(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };

  /* quiet refresh every 5s while open; skipped when the phone is struggling */
  const [live, setLive] = useState<{ wifi?: boolean; airplane?: boolean; location?: boolean }>({});
  useEffect(() => {
    if (!open) return;
    let last = performance.now();
    const refresh = () => run(Native.status().then((r) => { setLive(r); setVol(10 + r.volume * 90); }));
    refresh();
    const t = window.setInterval(() => {
      const late = performance.now() - last - 5000;
      last = performance.now();
      if (document.hidden || late > 500 || start.current) return;
      requestAnimationFrame((a) => requestAnimationFrame((b) => { if (b - a < 50) refresh(); }));
    }, 5000);
    return () => window.clearInterval(t);
  }, [open]);

  /* drag up anywhere: the panel follows the finger */
  const down = (e: PE) => {
    moved.current = false;
    if ((e.target as HTMLElement).tagName !== "INPUT") start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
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
      if (d > 80 || d / (performance.now() - s.t) > 0.3) { setEdit(false); onClose(); }
    }
    setDy(0);
  };

  const circle = (on: boolean) => `grid h-12 w-12 place-items-center rounded-full ${on ? "bg-white text-neutral-900" : "bg-white/15"}`;
  const slider = (icon: ReactNode, value: number, set: (n: number) => void, label: string) => (
    <div className="glass flex items-center gap-3 rounded-full px-4 py-2">
      {icon}
      <input type="range" min={10} max={100} value={value} aria-label={label} onChange={(e) => set(+e.target.value)} className="glass-range" style={{ ["--fill" as string]: `${((value - 10) / 90) * 100}%` }} />
    </div>
  );

  const section: Record<string, ReactNode> = {
    connect: (
      <div className="grid grid-cols-2 gap-3">
        {([["Wi-Fi", Wifi, "WIFI_SETTINGS"], ["Bluetooth", Bluetooth, "BLUETOOTH_SETTINGS"]] as const).map(([label, Icon, name]) => (
          <button key={name} onClick={() => run(Native.panel({ name }))} className="glass press flex items-center gap-3 rounded-full p-2 text-[13px]">
            <span className={circle(name !== "WIFI_SETTINGS" || live.wifi !== false)}><Icon size={22} /></span>{label}
          </button>
        ))}
      </div>
    ),
    brightness: slider(<Sun size={20} />, q.brightness, (n) => setQuick({ brightness: n }), "Brightness"),
    volume: slider(<Volume2 size={20} />, vol, (n) => { setVol(n); run(Native.volume({ level: (n - 10) / 90 })); }, "Media volume"),
    toggles: (
      <div className="toggle-card glass grid grid-cols-4 gap-3 rounded-[32px] p-4">
        {TOGGLES.filter((t) => items.includes(t[0])).map(([id, label, Icon, name]) => (
          <button
            key={id}
            aria-label={label}
            onClick={() => {
              if (edit) return save(items.filter((x) => x !== id));
              if (name) return run(Native.panel({ name }));
              run(Native.torch({ on: !q.flash }));
              setQuick({ flash: !q.flash });
            }}
            className="press flex flex-col items-center gap-1 text-[10px]"
          >
            <span className={circle((id === "flash" && q.flash) || (id === "airplane" && !!live.airplane) || (id === "location" && !!live.location))}>{edit ? <Minus size={20} /> : <Icon size={20} />}</span>
            {label}
          </button>
        ))}
      </div>
    ),
    media: (
      <div className="glass flex items-center justify-around rounded-[32px] p-4">
        <span className="text-[12px]">Music</span>
        {([["previous", SkipBack], ["toggle", Play], ["next", SkipForward]] as const).map(([key, Icon]) => (
          <button key={key} aria-label={key} onClick={() => run(Native.media({ key }))} className="press grid h-12 w-16 place-items-center">
            <Icon size={24} fill="currentColor" />
          </button>
        ))}
        <button onClick={() => run(Native.panel({ name: "SOUND_SETTINGS" }))} className="glass-soft rounded-full px-3 py-2 text-[11px]">Media output</button>
      </div>
    ),
  };

  const shown = items.filter((x) => SECTIONS.includes(x));
  const customised = localStorage.getItem(KEY) !== null;
  if (is85 && !customised) shown.sort((a, b) => ORDER85.indexOf(a) - ORDER85.indexOf(b));
  const hidden = [...SECTIONS, ...TOGGLES.map((t) => t[0])].filter((x) => !items.includes(x));

  return (
    <div className="absolute inset-0 z-50" style={{ visibility: open ? "visible" : "hidden", transition: `visibility 0s ${open ? "0s" : "0.25s"}` }} aria-hidden={!open}>
      <div
        className="glass-strong no-scrollbar absolute inset-0 flex touch-none flex-col gap-3 px-4 pb-10 pt-11"
        style={{ transform: open ? `translateY(${dy}px)` : "translateY(-100%)", transition: dy ? "none" : "transform 0.25s ease-out" }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); moved.current = false; } }}
      >
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <span className="text-[24px]">{fmtTime(now)}</span>
            <span className="ml-2 text-[13px] text-white/70">{fmtDate(now)}</span>
          </div>
          <button onClick={() => setEdit(!edit)} aria-label="Edit panel" className="glass-soft grid h-10 min-w-10 place-items-center rounded-full px-3 text-[13px]">{edit ? "Done" : <Pencil size={18} />}</button>
          <button onClick={onSettings} aria-label="Settings" className="glass-soft grid h-10 w-10 place-items-center rounded-full"><Settings size={18} /></button>
        </div>

        {shown.map((id, i) => (
          <div
            key={id}
            draggable={edit}
            onDragStart={() => setDragging(id)}
            onDragOver={(e) => { if (edit) e.preventDefault(); }}
            onDrop={(e) => { e.preventDefault(); if (!edit || !dragging || dragging === id) return; const v=[...items]; const a=v.indexOf(dragging), b=v.indexOf(id); if(a>=0&&b>=0){v.splice(a,1);v.splice(b,0,dragging);save(v);} setDragging(null); }}
            onDragEnd={() => setDragging(null)}
            className="relative mx-auto transition-all duration-200"
            style={{ width: `${sizes[id]?.w ?? 100}%`, minHeight: `${sizes[id]?.h ?? 100}px`, opacity: dragging === id ? 0.55 : 1 }}
          >
            {section[id]}
            {edit && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <span className="grid h-8 w-8 cursor-grab place-items-center rounded-full bg-white/15" aria-label="Drag to move"><span className="text-[18px] leading-none">⠿</span></span>
                <button className="glass-soft rounded-full px-3 py-1.5 text-[12px]" onClick={() => setSelectedSize(selectedSize === id ? null : id)}>Edit size</button>
                <button className="glass-soft rounded-full px-3 py-1.5 text-[12px]" onClick={() => save(items.filter((x) => x !== id))}>Delete</button>
              </div>
            )}
            {edit && selectedSize === id && (
              <div className="glass-soft mt-2 rounded-2xl p-3">
                <label className="flex items-center gap-3 text-[12px]">Width <input className="min-w-0 flex-1" type="range" min="45" max="100" value={sizes[id]?.w ?? 100} onChange={(e) => resizeItem(id,{w:+e.target.value})} /></label>
                <label className="mt-2 flex items-center gap-3 text-[12px]">Height <input className="min-w-0 flex-1" type="range" min="80" max="260" value={sizes[id]?.h ?? 100} onChange={(e) => resizeItem(id,{h:+e.target.value})} /></label>
              </div>
            )}
          </div>
        ))}

        {edit && (
          <div className="flex flex-wrap justify-center gap-2">
            {hidden.map((id) => (
              <button key={id} onClick={() => save([...items, id])} className="glass-soft flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] capitalize"><Plus size={13} />{TOGGLES.find((t) => t[0] === id)?.[1] ?? id}</button>
            ))}
          </div>
        )}
        {edit && <button onClick={() => { setEdit(false); setSelectedSize(null); }} className="glass-soft mx-auto rounded-full px-10 py-2 text-[13px]">Done</button>}
        <div className="mx-auto mt-auto h-1 w-10 rounded-full bg-white/50" />
      </div>
    </div>
  );
}
