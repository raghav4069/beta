import { useEffect, useRef, useState, type ReactNode, type PointerEvent as PE } from "react";
import { BatteryLow, Bell, BellOff, Bluetooth, Flashlight, MapPin, Minus, Nfc, Pencil, Plane, Play, Plus, RotateCw, Settings, SkipBack, SkipForward, Sun, Volume2, Wifi, ArrowUpDown } from "lucide-react";
import { Native } from "../native";
import { setQuick, useStore } from "../store";
import { fmtDate, fmtTime, useNow } from "../hooks";

interface Props { open: boolean; mode: "control" | "notifications"; onClose: () => void; onSettings: () => void; onOpenApp: (id: string) => void }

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

export function QuickPanel({ open, mode, onClose, onSettings }: Props) {
  const { quick: q, settings } = useStore();
  const is85 = settings.theme === "oneui85";
  const now = useNow(1000);
  const [items, setItems] = useState(read);
  const [edit, setEdit] = useState(false);
  const [vol, setVol] = useState(50);
  const [dy, setDy] = useState(0);
  const [dragging, setDragging] = useState<string | null>(null);
  const [tileOrder, setTileOrder] = useState<string[]>(() => { try { const v=JSON.parse(localStorage.getItem("panel-tile-order")||"[]"); return Array.isArray(v)?v:TOGGLES.map(t=>t[0]); } catch { return TOGGLES.map(t=>t[0]); } });
  const [tileSizes, setTileSizes] = useState<Record<string,number>>(() => { try { return JSON.parse(localStorage.getItem("panel-tile-sizes")||"{}"); } catch { return {}; } });
  const [selectedTile, setSelectedTile] = useState<string|null>(null);
  const [notifications, setNotifications] = useState<{id:string;app:string;title:string;text:string;time:number}[]>([]);
  const [notificationReady, setNotificationReady] = useState(false);
  const [notificationError, setNotificationError] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>(() => { try { return JSON.parse(localStorage.getItem("panel-item-sizes") || "{}"); } catch { return {}; } });
  const resizeItem = (id: string, patch: Partial<{w:number;h:number}>) => { const next = {...sizes, [id]: {...(sizes[id] || {w:100,h:100}), ...patch}}; setSizes(next); try { localStorage.setItem("panel-item-sizes", JSON.stringify(next)); } catch { /* ignore */ } };
  const saveTileOrder = (v:string[]) => { setTileOrder(v); try { localStorage.setItem("panel-tile-order",JSON.stringify(v)); } catch {} };
  const resizeTile = (id:string,v:number) => { const next={...tileSizes,[id]:v}; setTileSizes(next); try { localStorage.setItem("panel-tile-sizes",JSON.stringify(next)); } catch {} };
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
    const loadNotifications = () => Native.notifications().then(r => { setNotifications(r.notifications || []); setNotificationReady(true); setNotificationError(false); }).catch(() => setNotificationError(true));
    loadNotifications();
    const n = window.setInterval(loadNotifications, 5000);
    const t = window.setInterval(() => {
      const late = performance.now() - last - 5000;
      last = performance.now();
      if (document.hidden || late > 500 || start.current) return;
      requestAnimationFrame((a) => requestAnimationFrame((b) => { if (b - a < 50) refresh(); }));
    }, 5000);
    return () => { window.clearInterval(t); window.clearInterval(n); };
  }, [open]);

  /* drag up anywhere: the panel follows the finger */
  const down = (e: PE) => {
    moved.current = false;
    if ((e.target as HTMLElement).closest("[data-panel-handle]")) start.current = { x: e.clientX, y: e.clientY, t: performance.now() };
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

  const circle = (on: boolean) => `oxygen-tile-icon grid h-12 w-12 shrink-0 place-items-center rounded-full ${on ? "is-active" : "is-inactive"}`;
  const slider = (icon: ReactNode, value: number, set: (n: number) => void, label: string) => (
    <div className="oxygen-slider-card flex min-h-[68px] items-center gap-4 rounded-[26px] px-4 py-3">
      {icon}
      <input type="range" min={10} max={100} value={value} aria-label={label} onChange={(e) => set(+e.target.value)} className="glass-range oxygen-range" style={{ ["--fill" as string]: `${((value - 10) / 90) * 100}%` }} />
      <span className="min-w-9 text-right text-[13px] font-semibold tabular-nums">{Math.round(value)}%</span>
    </div>
  );

  const section: Record<string, ReactNode> = {
    connect: (
      <div className="oxygen-connect-grid grid grid-cols-2 gap-3">
        {([["Wi-Fi", Wifi, "WIFI_SETTINGS"], ["Bluetooth", Bluetooth, "BLUETOOTH_SETTINGS"]] as const).map(([label, Icon, name]) => (
          <button key={name} onClick={() => run(Native.panel({ name }))} className="oxygen-connect-tile glass press flex min-h-[78px] items-center gap-3 rounded-[25px] p-3 text-[14px] font-medium">
            <span className={circle(name === "WIFI_SETTINGS" ? live.wifi !== false : true)}><Icon size={22} /></span><span className="text-left leading-tight">{label}</span>
          </button>
        ))}
      </div>
    ),
    brightness: slider(<Sun size={20} />, q.brightness, (n) => setQuick({ brightness: n }), "Brightness"),
    volume: slider(<Volume2 size={20} />, vol, (n) => { setVol(n); run(Native.volume({ level: (n - 10) / 90 })); }, "Media volume"),
    toggles: (
      <div className="toggle-card oxygen-toggle-grid glass grid grid-cols-2 gap-3 rounded-[30px] p-3">
        {tileOrder.filter(id => items.includes(id)).map(id => TOGGLES.find(t => t[0] === id)).filter((t): t is (typeof TOGGLES)[number] => !!t).map(([id, label, Icon, name]) => (
          <button
            key={id}
            data-tile-id={id}
            draggable={edit}
            onTouchStart={() => { if(edit) setDragging(id); }}
            onTouchEnd={(e) => { if(!edit || !dragging) return; const t=e.changedTouches[0]; const target=document.elementFromPoint(t.clientX,t.clientY)?.closest("[data-tile-id]") as HTMLElement | null; const dest=target?.dataset.tileId; if(dest && dest!==dragging){const v=[...tileOrder];const a=v.indexOf(dragging),b=v.indexOf(dest);if(a>=0&&b>=0){v.splice(a,1);v.splice(b,0,dragging);saveTileOrder(v);}} setDragging(null); }}
            onDragStart={() => setDragging(id)}
            onDragOver={(e) => { if(edit) e.preventDefault(); }}
            onDrop={(e) => { e.preventDefault(); if(!edit || !dragging || dragging===id) return; const v=[...tileOrder]; const a=v.indexOf(dragging),b=v.indexOf(id); if(a>=0&&b>=0){v.splice(a,1);v.splice(b,0,dragging);saveTileOrder(v);} setDragging(null); }}
            onDragEnd={() => setDragging(null)}
            aria-label={label}
            onClick={() => {
              if (edit) return;
              if (name) return run(Native.panel({ name }));
              run(Native.torch({ on: !q.flash }));
              setQuick({ flash: !q.flash });
            }}
            className="oxygen-toggle-tile press flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-[21px] px-1.5 py-2 text-center text-[11px] font-medium"
            style={{ transform: `scale(${(tileSizes[id] ?? 100)/100})`, opacity: dragging===id ? .45 : 1 }}
          >
            <span className={circle((id === "flash" && q.flash) || (id === "airplane" && !!live.airplane) || (id === "location" && !!live.location))}>{edit ? <span className="text-[17px]">⠿</span> : <Icon size={20} />}</span>
            {label}
            {edit && <span className="mt-1 flex gap-1"><span onClick={(e)=>{e.stopPropagation();setSelectedTile(selectedTile===id?null:id);}} className="rounded-full bg-white/15 px-2 py-1">Edit</span><span onClick={(e)=>{e.stopPropagation();save(items.filter(x=>x!==id));}} className="rounded-full bg-white/15 px-2 py-1">Delete</span></span>}
            {edit && selectedTile===id && <span className="w-20" onClick={e=>e.stopPropagation()}><input aria-label={`${label} size`} type="range" min="70" max="130" value={tileSizes[id]??100} onChange={e=>resizeTile(id,+e.target.value)} /></span>}
          </button>
        ))}
      </div>
    ),
    media: (
      <div className="oxygen-media-card glass flex items-center justify-around rounded-[28px] p-4">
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
    <div className="absolute z-50" style={{ width:`${settings.panelWidth}%`, height:`${settings.panelHeight}%`, left:`${(100-settings.panelWidth)/2}%`, top:`${settings.panelTop}%`, visibility: open ? "visible" : "hidden", transition: `visibility 0s ${open ? "0s" : "0.25s"}` }} aria-hidden={!open}>
      <div
        className="quick-panel oxygen-panel glass-strong no-scrollbar absolute inset-0 flex flex-col gap-3 overflow-hidden px-4 pb-6 pt-11"
        style={{ transform: open ? `translateY(${dy}px)` : "translateY(-100%)", transition: dy ? "none" : "transform 0.25s ease-out" }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); moved.current = false; } }}
      >
        <div data-panel-handle className="flex items-center gap-2">
          <div className="flex-1 leading-none">
            <div className="text-[29px] font-semibold tracking-tight">{fmtTime(now)}</div>
            <div className="mt-2 text-[12px] text-white/65">{fmtDate(now)}</div>
          </div>
          <button onClick={() => setEdit(!edit)} aria-label="Edit panel" className="glass-soft grid h-10 min-w-10 place-items-center rounded-full px-3 text-[13px]">{edit ? "Done" : <Pencil size={18} />}</button>
          <button onClick={onSettings} aria-label="Settings" className="glass-soft grid h-10 w-10 place-items-center rounded-full"><Settings size={18} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {mode === "control" && <section className="no-scrollbar h-full min-h-0 overflow-y-auto pr-1" style={{touchAction:"pan-y"}}>
            <div className="mb-3 flex items-center justify-between"><span className="text-[12px] font-semibold tracking-wide opacity-70">Quick Settings</span><span className="text-[11px] opacity-55">OxygenOS 16</span></div>
            {shown.map((id) => (
              <div key={id} data-section-id={id} draggable={edit}
                onDragStart={() => setDragging(id)}
                onDragOver={(e) => { if(edit) e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); if(!edit || !dragging || dragging===id) return; const v=[...items]; const a=v.indexOf(dragging),b=v.indexOf(id); if(a>=0&&b>=0){v.splice(a,1);v.splice(b,0,dragging);save(v);} setDragging(null); }}
                onTouchStart={() => { if(edit) setDragging(id); else { const timer=window.setTimeout(()=>{setEdit(true);setSelectedSize(id);},550); (window as any).__panelLongPress=timer; } }}
                onTouchEnd={(e) => { window.clearTimeout((window as any).__panelLongPress); if(!edit || !dragging) return; const t=e.changedTouches[0]; const dest=(document.elementFromPoint(t.clientX,t.clientY)?.closest("[data-section-id]") as HTMLElement|null)?.dataset.sectionId; if(dest&&dest!==dragging){const v=[...items];const a=v.indexOf(dragging),b=v.indexOf(dest);if(a>=0&&b>=0){v.splice(a,1);v.splice(b,0,dragging);save(v);}} setDragging(null); }}
                onTouchMove={() => window.clearTimeout((window as any).__panelLongPress)}
                onContextMenu={(e)=>{e.preventDefault();setEdit(true);setSelectedSize(id);}}
                className="mb-3 mx-auto transition-all duration-200" style={{width:`${sizes[id]?.w??100}%`,minHeight:`${sizes[id]?.h??100}px`,opacity:dragging===id ? 0.5 : 1}}>
                {section[id]}
                {edit && <div className="mt-2 flex items-center justify-center gap-2"><span className="rounded-full bg-white/15 px-2 py-1 text-[15px]">⠿</span><button className="glass-soft rounded-full px-3 py-1.5 text-[11px]" onClick={() => setSelectedSize(selectedSize===id?null:id)}>Edit</button><button className="glass-soft rounded-full px-3 py-1.5 text-[11px]" onClick={() => save(items.filter(x=>x!==id))}>Delete</button></div>}
                {edit && selectedSize===id && <div className="glass-soft mt-2 rounded-2xl p-2"><label className="block text-[11px]">Width <input className="w-full" type="range" min="45" max="100" value={sizes[id]?.w??100} onChange={e=>resizeItem(id,{w:+e.target.value})}/></label><label className="block text-[11px]">Height <input className="w-full" type="range" min="80" max="260" value={sizes[id]?.h??100} onChange={e=>resizeItem(id,{h:+e.target.value})}/></label></div>}
              </div>
            ))}
            {edit && <div className="flex flex-wrap justify-center gap-2 pb-2">{hidden.map(id=><button key={id} onClick={()=>save([...items,id])} className="glass-soft flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] capitalize"><Plus size={13}/>{TOGGLES.find(t=>t[0]===id)?.[1]??id}</button>)}</div>}
            {edit && <button onClick={()=>{setEdit(false);setSelectedSize(null);}} className="glass-soft mx-auto mb-3 block rounded-full px-10 py-2 text-[13px]">Done</button>}
          </section>}
          {mode === "notifications" && <section className="no-scrollbar h-full min-h-0 overflow-y-auto" style={{touchAction:"pan-y"}}>
            <div className="mb-3 flex items-center gap-2 text-[14px] font-semibold"><Bell size={17}/> Notifications</div>
            {!notificationReady && !notificationError && <div className="rounded-2xl bg-white/[0.06] p-3 text-[12px] text-white/60">Checking notification access…</div>}
            {notificationError && <div className="rounded-2xl bg-white/[0.06] p-3 text-[12px] text-white/60">Notification access is not available yet.</div>}
            {notificationReady && notifications.length===0 && <div className="rounded-2xl bg-white/[0.06] p-3 text-[12px] text-white/60">No recent notifications.</div>}
            {notifications.map(n=><div key={n.id} className="oxygen-notification-card mb-2 rounded-[22px] p-3"><div className="truncate text-[10px] text-white/50">{n.app.split(".").pop()}</div><div className="mt-1 text-[12px] font-semibold leading-snug">{n.title || "Notification"}</div>{n.text && <div className="mt-1 line-clamp-3 text-[11px] leading-snug text-white/70">{n.text}</div>}</div>)}
            <button onClick={() => void Native.notificationAccess().catch(()=>setNotificationError(true))} className="glass-soft mt-2 w-full rounded-2xl px-2 py-3 text-[11px]">Enable notification access</button>
            <button onClick={() => void Native.panel({name:"NOTIFICATION_SETTINGS"})} className="mt-2 w-full rounded-2xl bg-white/[0.06] px-2 py-2 text-[11px] text-white/60">Notification settings</button>
          </section>}
        </div>
        {edit && (
          <div className="flex flex-wrap justify-center gap-2">
            {hidden.map((id) => (
              <button key={id} onClick={() => save([...items, id])} className="glass-soft flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] capitalize"><Plus size={13} />{TOGGLES.find((t) => t[0] === id)?.[1] ?? id}</button>
            ))}
          </div>
        )}

        <div className="mx-auto mt-auto h-1 w-10 rounded-full bg-white/50" />
      </div>
    </div>
  );
}
