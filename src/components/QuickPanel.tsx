import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { Airplay, BatteryLow, Bell, BellOff, Bluetooth, Flashlight, MapPin, Nfc, Pencil, Plane, Play, RotateCw, Settings, SkipBack, SkipForward, Sun, Volume2, Wifi, ArrowUpDown } from "lucide-react";
import { Native } from "../native";
import { setQuick, useStore } from "../store";
import { fmtDate, fmtTime, useNow } from "../hooks";

interface Props { open: boolean; mode: "control" | "notifications"; onClose: () => void; onSettings: () => void; onOpenApp: (id: string) => void }
const run = (p: Promise<unknown>) => void p.catch(() => {});
type Toggle = { id: string; label: string; Icon: typeof Wifi; panel?: string };
const SMALL: Toggle[] = [
  { id: "airplane", label: "Airplane mode", Icon: Plane, panel: "AIRPLANE_MODE_SETTINGS" },
  { id: "location", label: "Location", Icon: MapPin, panel: "LOCATION_SOURCE_SETTINGS" },
  { id: "dnd", label: "Do not disturb", Icon: BellOff, panel: "NOTIFICATION_POLICY_ACCESS_SETTINGS" },
  { id: "rotate", label: "Auto rotate", Icon: RotateCw, panel: "DISPLAY_SETTINGS" },
  { id: "saver", label: "Power saving", Icon: BatteryLow, panel: "BATTERY_SAVER_SETTINGS" },
  { id: "nfc", label: "NFC", Icon: Nfc, panel: "NFC_SETTINGS" },
  { id: "sound", label: "Sound", Icon: Volume2, panel: "SOUND_SETTINGS" },
  { id: "battery", label: "Battery", Icon: BatteryLow, panel: "BATTERY_SAVER_SETTINGS" },
  { id: "flash", label: "Flashlight", Icon: Flashlight },
  { id: "mobile-data", label: "Mobile data", Icon: ArrowUpDown, panel: "DATA_USAGE_SETTINGS" },
];

export function QuickPanel({ open, mode, onClose, onSettings }: Props) {
  const { quick: q, settings } = useStore();
  const now = useNow(1000);
  const [edit, setEdit] = useState(false);
  const [vol, setVol] = useState(50);
  const [live, setLive] = useState<{ wifi?: boolean; airplane?: boolean; location?: boolean }>({});
  const [notifications, setNotifications] = useState<{id:string;app:string;title:string;text:string;time:number}[]>([]);
  const [notificationReady, setNotificationReady] = useState(false);
  const [notificationError, setNotificationError] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [positioning, setPositioning] = useState<string | null>(null);
  const [tileOrder, setTileOrder] = useState<string[]>(SMALL.map(t=>t.id));
  const holdTimer = useRef<number | null>(null);
  const quickColours: Record<string,string> = { blue:"#3e91ff",mint:"#2fd6a1",pink:"#ff5f9e",amber:"#ffb02e",violet:"#9b7bff",red:"#ff5252" };
  const quickAccent = quickColours[settings.quickAccent || "blue"] || "#398cff";
  const tileDrag = useRef<{id:string;x:number;y:number;fromExpanded:boolean}|null>(null);
  const tileMoved = useRef(false);
  const [dy, setDy] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const start = useRef<{ y: number; x: number } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!open) return;
    const refresh = () => run(Native.status().then(r => { setLive(r); setVol(10 + r.volume * 90); }));
    const loadNotifications = () => Native.notifications().then(r => { setNotifications(r.notifications || []); setNotificationReady(true); setNotificationError(false); }).catch(() => setNotificationError(true));
    refresh(); loadNotifications();
    const n = window.setInterval(loadNotifications, 5000);
    const t = window.setInterval(() => { if (!document.hidden && !start.current) refresh(); }, 5000);
    return () => { window.clearInterval(n); window.clearInterval(t); };
  }, [open]);

  const down = (e: PE) => { const r=panelRef.current?.getBoundingClientRect(); if (!r || e.clientY < r.bottom-r.height*0.28) { start.current=null; return; } moved.current=false; start.current={x:e.clientX,y:e.clientY}; };
  const move = (e: PE) => { const s=start.current; if (!s) return; const d=e.clientY-s.y; if (!moved.current && d < -8 && -d > Math.abs(e.clientX-s.x)) { moved.current=true; e.currentTarget.setPointerCapture(e.pointerId); } if (moved.current) setDy(Math.min(0,d)); };
  const up = (e: PE) => { const s=start.current; start.current=null; if (s && moved.current) { const d=s.y-e.clientY; if (d>=window.innerHeight*0.5) { setEdit(false); onClose(); } } setDy(0); };
  const circle = (active:boolean) => "oxygen-round-icon " + (active ? "is-active" : "is-inactive");
  const openPanel = (name:string) => run(Native.panel({name}));
  const wideTile = (id:string,label:string,Icon:typeof Wifi,active:boolean,onClick:()=>void,sub:string) => (
    <button key={id} onClick={onClick} className={"oxygen-wide-tile " + (active ? "is-active" : "")}>
      <span className={circle(active)}><Icon size={22}/></span>
      <span className="min-w-0 text-left"><span className="block text-[14px] font-semibold">{label}</span><span className="mt-1 block truncate text-[10px] opacity-65">{sub}</span></span>
    </button>
  );
  const verticalSlider = (value:number,set:(n:number)=>void,Icon:typeof Sun,label:string) => (
    <div className="oxygen-vertical-slider">
      <span className="oxygen-slider-icon"><Icon size={20}/></span>
      <div className="oxygen-vertical-range-wrap"><input aria-label={label} type="range" min="10" max="100" value={value} onChange={e=>set(+e.target.value)} className="oxygen-vertical-range" style={{"--fill":((value-10)/90*100)+"%","--quick-accent":quickAccent} as React.CSSProperties}/></div>
      <span className="oxygen-slider-percent">{Math.round(value)}%</span>
    </div>
  );
  const toggleAction = (id:string,panel?:string) => {
    if (edit) return;
    if (id==="flash") { run(Native.torch({on:!q.flash})); setQuick({flash:!q.flash}); return; }
    if (panel) openPanel(panel);
  };
  const finishTileDrag = (id:string, e:PE, fromExpanded=false) => {
    const d=tileDrag.current; tileDrag.current=null;
    if (!d || d.id!==id || Math.hypot(e.clientX-d.x,e.clientY-d.y)<=14) return;
    tileMoved.current=true;
    const target=document.elementFromPoint(e.clientX,e.clientY);
    const inTray=!!target?.closest(".oxygen-small-grid");
    if (fromExpanded && inTray) setExpanded(v=>v.filter(x=>x!==id));
    else if (!fromExpanded && !inTray) setExpanded(v=>v.includes(id)?v:[...v,id]);
  };
  const renderSmall = (t:Toggle) => (
    <div key={t.id} className="oxygen-tile-wrap">
      <button
        onContextMenu={e=>{if(edit){e.preventDefault();setActionMenu(t.id);}}}
        onPointerDown={e=>{if(edit){tileDrag.current={id:t.id,x:e.clientX,y:e.clientY,fromExpanded:false};holdTimer.current=window.setTimeout(()=>setActionMenu(t.id),520);}}}
        onPointerUp={e=>{if(holdTimer.current)window.clearTimeout(holdTimer.current);finishTileDrag(t.id,e);}}
        onPointerCancel={()=>{if(holdTimer.current)window.clearTimeout(holdTimer.current);}}
        onClick={()=>{if(actionMenu===t.id){setActionMenu(null);return;}if(tileMoved.current){tileMoved.current=false;return;}toggleAction(t.id,t.panel);}}
        className="oxygen-small-toggle">
        <span className={circle((t.id==="airplane" && !!live.airplane)||(t.id==="location" && !!live.location)||(t.id==="flash" && q.flash))}><t.Icon size={19}/></span>
        <span>{t.label}</span>
      </button>
      {edit && actionMenu===t.id && <div className="oxygen-tile-actions">
        <button onClick={()=>{setHidden(v=>[...v,t.id]);setActionMenu(null);}}>Remove</button>
        <button onClick={()=>{setExpanded(v=>v.includes(t.id)?v:[...v,t.id]);setActionMenu(null);}}>Move out</button>
        <button onClick={()=>{setPositioning(t.id);setActionMenu(null);}}>Position</button>
      </div>}
    </div>
  );

  return (
    <div className="absolute z-50" style={{width:settings.panelWidth+"%",height:settings.panelHeight+"%",left:(100-settings.panelWidth)/2+"%",top:settings.panelTop+"%",visibility:open?"visible":"hidden","--quick-accent":quickAccent,transition:"visibility 0s "+(open?"0s":"0.25s")}} aria-hidden={!open}>
      <div ref={panelRef} className="quick-panel oxygen-panel glass-strong no-scrollbar absolute inset-0 flex flex-col overflow-hidden px-4 pb-5 pt-10" style={{transform:open?"translateY("+dy+"px)":"translateY(-100%)",transition:dy?"none":"transform .25s ease-out","--quick-accent":quickAccent} as React.CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={e=>{if(moved.current){e.stopPropagation();moved.current=false;}}}>
        <div data-panel-handle className="mb-4 flex shrink-0 items-center gap-2">
          <div className="min-w-0 flex-1 leading-none"><div className="text-[30px] font-semibold tracking-tight">{fmtTime(now)}</div><div className="mt-2 text-[12px] text-white/60">{fmtDate(now)}</div></div>
          <button onClick={()=>setEdit(v=>!v)} aria-label="Edit panel" className="glass-soft grid h-10 min-w-10 place-items-center rounded-full px-3 text-[13px]">{edit?"Done":<Pencil size={17}/>}</button>
          <button onClick={onSettings} aria-label="Settings" className="glass-soft grid h-10 w-10 place-items-center rounded-full"><Settings size={18}/></button>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          {mode==="control" ? <section className="no-scrollbar h-full overflow-y-auto pr-1" style={{touchAction:"pan-y"}}>
            <div className="mb-3 flex items-center justify-between"><span className="text-[12px] font-semibold tracking-wide opacity-70">Quick Settings</span><span className="text-[10px] opacity-50">OxygenOS 16 style</span></div>
            <div className="oxygen-control-layout">
              <div className="oxygen-connect-row">
                {wideTile("wifi","Wi-Fi",Wifi,live.wifi!==false,()=>openPanel("WIFI_SETTINGS"),live.wifi===false?"Tap to connect":"Connected")}
                {wideTile("bluetooth","Bluetooth",Bluetooth,true,()=>openPanel("BLUETOOTH_SETTINGS"),"Available devices")}
              </div>
              <div className="oxygen-feature-row">
                <div className="oxygen-media-feature">
                  <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold opacity-65"><Airplay size={15}/> MEDIA PLAYER</div>
                  <div className="flex min-h-0 flex-1 flex-col justify-between">
                    <div><div className="text-[16px] font-semibold">Now playing</div><div className="mt-1 text-[11px] opacity-60">No media session active</div></div>
                    <div className="mt-4 flex items-center justify-between">
                      <button aria-label="Previous" onClick={()=>run(Native.media({key:"previous"}))} className="grid h-10 w-10 place-items-center rounded-full bg-white/10"><SkipBack size={18}/></button>
                      <button aria-label="Play or pause" onClick={()=>run(Native.media({key:"toggle"}))} className="grid h-12 w-12 place-items-center rounded-full bg-white/20"><Play size={21} fill="currentColor"/></button>
                      <button aria-label="Next" onClick={()=>run(Native.media({key:"next"}))} className="grid h-10 w-10 place-items-center rounded-full bg-white/10"><SkipForward size={18}/></button>
                    </div>
                    <button onClick={()=>openPanel("SOUND_SETTINGS")} className="mt-3 self-start rounded-full bg-white/10 px-3 py-2 text-[10px]">Media output</button>
                  </div>
                </div>
                <div className="oxygen-slider-pair">
                  {verticalSlider(q.brightness,n=>setQuick({brightness:n}),Sun,"Brightness")}
                  {verticalSlider(vol,n=>{setVol(n);run(Native.volume({level:(n-10)/90}));},Volume2,"Volume")}
                </div>
              </div>
              {expanded.length>0 && <div className="oxygen-expanded-controls"><div className="mb-2 text-[11px] font-semibold opacity-65">Expanded controls</div><div className="grid grid-cols-2 gap-2">{expanded.map(id=>{const t=SMALL.find(x=>x.id===id);return t?<div key={id} className="oxygen-tile-wrap"><button onContextMenu={e=>{if(edit){e.preventDefault();setActionMenu(id);}}} onPointerDown={e=>{if(edit){tileDrag.current={id,x:e.clientX,y:e.clientY,fromExpanded:true};holdTimer.current=window.setTimeout(()=>setActionMenu(id),520);}}} onPointerUp={e=>{if(holdTimer.current)window.clearTimeout(holdTimer.current);finishTileDrag(id,e,true);}} onPointerCancel={()=>{if(holdTimer.current)window.clearTimeout(holdTimer.current);}} onClick={()=>{if(actionMenu===id){setActionMenu(null);return;}if(tileMoved.current){tileMoved.current=false;return;}toggleAction(id,t.panel);}} className="oxygen-expanded-tile"><span className={circle(false)}><t.Icon size={20}/></span><span className="text-left"><span className="block text-[12px] font-semibold">{t.label}</span><span className="text-[10px] opacity-60">Tap to open settings</span></span></button>{edit&&actionMenu===id&&<div className="oxygen-tile-actions"><button onClick={()=>{setExpanded(v=>v.filter(x=>x!==id));setActionMenu(null);}}>Move in</button><button onClick={()=>{setHidden(v=>[...v,id]);setExpanded(v=>v.filter(x=>x!==id));setActionMenu(null);}}>Remove</button><button onClick={()=>{setPositioning(id);setActionMenu(null);}}>Position</button></div>}</div>:null;})}</div></div>}
                <div className="oxygen-small-grid">
                {SMALL.filter(t=>!hidden.includes(t.id)&&!expanded.includes(t.id)).sort((a,b)=>tileOrder.indexOf(a.id)-tileOrder.indexOf(b.id)).map(t=><div key={t.id} style={{order:tileOrder.indexOf(t.id)}}>{renderSmall(t)}</div>)}
              </div>
            </div>
            {edit && positioning && <div className="oxygen-position-dock">
              <div className="text-center text-[11px] font-semibold opacity-70">Move {SMALL.find(t=>t.id===positioning)?.label}</div>
              <div className="oxygen-position-arrows">
                <button aria-label="Move up" onClick={()=>setTileOrder(v=>{const a=[...v],i=a.indexOf(positioning);if(i>=4){[a[i],a[i-4]]=[a[i-4],a[i]];}return a;})}>↑</button>
                <button aria-label="Move left" onClick={()=>setTileOrder(v=>{const a=[...v],i=a.indexOf(positioning);if(i>0&&i%4!==0){[a[i],a[i-1]]=[a[i-1],a[i]];}return a;})}>←</button>
                <button aria-label="Move down" onClick={()=>setTileOrder(v=>{const a=[...v],i=a.indexOf(positioning);if(i>=0&&i+4<a.length){[a[i],a[i+4]]=[a[i+4],a[i]];}return a;})}>↓</button>
                <button aria-label="Move right" onClick={()=>setTileOrder(v=>{const a=[...v],i=a.indexOf(positioning);if(i>=0&&i%4!==3&&i+1<a.length){[a[i],a[i+1]]=[a[i+1],a[i]];}return a;})}>→</button>
              </div>
              <button className="oxygen-position-done" onClick={()=>setPositioning(null)}>Done</button>
            </div>}
            {edit && <div className="glass-soft mt-4 rounded-2xl p-3"><div className="mb-2 text-[12px] font-semibold">Hidden quick settings</div>{hidden.length===0?<div className="text-[11px] opacity-60">No hidden tiles</div>:hidden.map(id=>{const t=SMALL.find(x=>x.id===id);return t?<button key={id} onClick={()=>setHidden(v=>v.filter(x=>x!==id))} className="mr-2 mb-2 rounded-full bg-white/10 px-3 py-2 text-[11px]">+ {t.label}</button>:null;})}</div>}
          </section> : <section className="no-scrollbar h-full overflow-y-auto" style={{touchAction:"pan-y"}}>
            <div className="mb-3 flex items-center gap-2 text-[14px] font-semibold"><Bell size={17}/> Notifications</div>
            {!notificationReady&&!notificationError&&<div className="rounded-2xl bg-white/[.06] p-3 text-[12px] text-white/60">Checking notification access…</div>}
            {notificationError&&<div className="rounded-2xl bg-white/[.06] p-3 text-[12px] text-white/60">Notification access is not available yet.</div>}
            {notificationReady&&notifications.length===0&&<div className="rounded-2xl bg-white/[.06] p-3 text-[12px] text-white/60">No recent notifications.</div>}
            {notifications.map(n=><div key={n.id} className="oxygen-notification-card mb-2 rounded-[22px] p-3"><div className="truncate text-[10px] text-white/50">{n.app.split(".").pop()}</div><div className="mt-1 text-[12px] font-semibold">{n.title||"Notification"}</div>{n.text&&<div className="mt-1 line-clamp-3 text-[11px] text-white/70">{n.text}</div>}</div>)}
            <button onClick={()=>void Native.notificationAccess().catch(()=>setNotificationError(true))} className="glass-soft mt-2 w-full rounded-2xl px-2 py-3 text-[11px]">Enable notification access</button>
            <button onClick={()=>openPanel("NOTIFICATION_SETTINGS")} className="mt-2 w-full rounded-2xl bg-white/[.06] px-2 py-2 text-[11px] text-white/60">Notification settings</button>
          </section>}
        </div>
        <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-white/50"/>
      </div>
    </div>
  );
}
