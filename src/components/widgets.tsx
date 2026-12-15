import { useEffect, useRef, useState, type ReactNode } from "react";
import { Battery, BatteryCharging, Bell, ChevronRight, Cloud, CloudRain, CloudSun, Pause, Play, SkipBack, SkipForward, Sun } from "lucide-react";
import { WIDGET_META, setNote, useStore, type WidgetType } from "../store";
import { fmtDate, useBattery, useNow } from "../hooks";
import { NOTIFS } from "../data/notifs";
import { useDrag } from "../drag";

export interface WidgetCtx {
  openPanel: () => void;
  openApp: (id: string) => void;
}

/* ------------------------------------------------------------- the cell */

export function WidgetCell({
  k,
  w,
  container,
  index,
  cols,
  ctx,
}: {
  k: string;
  w: WidgetType;
  container: string;
  index: number;
  cols: number;
  ctx: WidgetCtx;
}) {
  const drag = useDrag();
  const meta = WIDGET_META[w];
  const readSize = () => { try { const all = JSON.parse(localStorage.getItem("home-widget-sizes") || "{}"); return all[k] ?? { cols: meta.full ? cols : 2, rows: meta.rows }; } catch { return { cols: meta.full ? cols : 2, rows: meta.rows }; } };
  const [size, setSize] = useState(readSize);
  const resizeRef = useRef<{ x: number; y: number; cols: number; rows: number; unitW: number } | null>(null);
  const applySize = (nextCols: number, nextRows: number) => {
    const next = { cols: Math.max(1, Math.min(cols, nextCols)), rows: Math.max(1, Math.min(4, nextRows)) };
    setSize(next);
    try {
      const all = JSON.parse(localStorage.getItem("home-widget-sizes") || "{}");
      all[k] = next;
      localStorage.setItem("home-widget-sizes", JSON.stringify(all));
    } catch { /* storage unavailable */ }
    window.dispatchEvent(new CustomEvent("home-widget-size", { detail: { key: k, ...next } }));
  };
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const start = resizeRef.current;
      if (!start) return;
      applySize(start.cols + Math.round((event.clientX - start.x) / start.unitW), start.rows + Math.round((event.clientY - start.y) / 88));
    };
    const up = () => { resizeRef.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [cols, k]);
  useEffect(() => { const update = (event: Event) => { const detail = (event as CustomEvent).detail; if (detail?.key === k) setSize({ cols: detail.cols, rows: detail.rows }); }; window.addEventListener("home-widget-size", update); return () => window.removeEventListener("home-widget-size", update); }, [k]);
  const lifted = drag.dragKey === k;
  return (
    <div
      data-key={k}
      data-cid={container}
      data-index={index}
      className="noselect relative p-1.5"
      style={{
        gridColumn: `span ${Math.max(1, Math.min(cols, size.cols))}`,
        gridRow: `span ${Math.max(1, Math.min(4, size.rows))}`,
        opacity: lifted && drag.dragMoved ? 0.25 : 1,
        transition: "opacity 0.15s",
      }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("[data-nodrag]")) return;
        drag.begin(e, {
          key: k,
          type: "widget",
          container,
          label: meta.label,
          ghost: (
            <div className="glass grid h-full w-full place-items-center rounded-[28px] text-sm font-medium text-white/90">
              {meta.label}
            </div>
          ),
        });
      }}
    >
      <WidgetBody w={w} ctx={ctx} />
      <div
        data-nodrag
        role="slider"
        aria-label="Resize widget"
        title="Drag to resize"
        className="widget-resize-handle"
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          const grid = event.currentTarget.parentElement?.parentElement;
          const gridWidth = grid?.getBoundingClientRect().width ?? window.innerWidth;
          resizeRef.current = { x: event.clientX, y: event.clientY, cols: size.cols, rows: size.rows, unitW: gridWidth / cols };
        }}
      />
    </div>
  );
}

export function WidgetBody({ w, ctx }: { w: WidgetType; ctx: WidgetCtx }) {
  switch (w) {
    case "brief":
      return <BriefWidget ctx={ctx} />;
    case "google":
      return <GoogleWidget ctx={ctx} />;
    case "clock":
      return <ClockWidget ctx={ctx} />;
    case "status":
      return <StatusWidget ctx={ctx} />;
    case "analog":
      return <AnalogWidget ctx={ctx} />;
    case "weather":
      return <WeatherWidget ctx={ctx} />;
    case "weatherWide":
      return <WeatherWide ctx={ctx} />;
    case "calendar":
      return <CalendarWidget ctx={ctx} />;
    case "battery":
      return <BatteryWidget />;
    case "music":
      return <MusicWidget />;
    case "notes":
      return <NotesWidget />;
  }
}

const shadow = { textShadow: "0 2px 14px rgba(0,0,0,0.45)" };

/* ---------------------------------------------------------------- clock */

function ClockWidget({ ctx }: { ctx: WidgetCtx }) {
  const now = useNow(1000);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return (
    <button onClick={() => ctx.openApp("clock")} className="flex h-full w-full flex-col items-center justify-center text-white">
      <div className="flex items-center font-thin leading-none tracking-tight" style={{ fontSize: 84, fontWeight: 100, ...shadow }}>
        <span>{hh}</span>
        <span className="mx-0.5 -translate-y-1 opacity-90">:</span>
        <span>{mm}</span>
      </div>
      <div className="mt-2 text-[17px] font-medium" style={shadow}>
        {fmtDate(now)}
      </div>
    </button>
  );
}

/* --------------------------------------------------------------- status */

function StatusWidget({ ctx }: { ctx: WidgetCtx }) {
  const bat = useBattery();
  const { dismissed } = useStore();
  const count = NOTIFS.filter((n) => !dismissed.includes(n.id)).length;
  return (
    <button
      onClick={ctx.openPanel}
      className="glass flex h-full w-full flex-col justify-center gap-2 rounded-[26px] px-5 text-left text-white press"
    >
      <div className="flex items-center gap-3">
        {bat.charging ? <BatteryCharging size={20} className="text-[var(--accent)]" /> : <Battery size={20} className="text-[var(--accent)]" />}
        <span className="text-[15px] font-medium">Battery {bat.level}%</span>
      </div>
      <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${bat.level}%` }} />
      </div>
      <div className="flex items-center gap-3">
        <Bell size={19} className="text-[var(--accent)]" fill="currentColor" />
        <span className="flex-1 text-[15px] font-medium">{count ? `${count} notification${count > 1 ? "s" : ""}` : "No notifications"}</span>
        <ChevronRight size={18} className="opacity-80" />
      </div>
    </button>
  );
}

/* --------------------------------------------------------------- analog */

function AnalogWidget({ ctx }: { ctx: WidgetCtx }) {
  const now = useNow(1000);
  const s = now.getSeconds();
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  const hand = (deg: number, len: number, w: number, color: string) => (
    <line
      x1="50"
      y1="50"
      x2="50"
      y2={50 - len}
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
      transform={`rotate(${deg} 50 50)`}
    />
  );
  return (
    <button onClick={() => ctx.openApp("clock")} className="glass grid h-full w-full place-items-center rounded-[28px] press">
      <svg viewBox="0 0 100 100" className="h-[88%] w-[88%]">
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={i}
            x1="50"
            y1="8"
            x2="50"
            y2={i % 3 === 0 ? 15 : 12}
            stroke="rgba(255,255,255,0.75)"
            strokeWidth={i % 3 === 0 ? 2 : 1}
            strokeLinecap="round"
            transform={`rotate(${i * 30} 50 50)`}
          />
        ))}
        {hand(h * 30, 24, 3.4, "#fff")}
        {hand(m * 6, 34, 2.4, "#fff")}
        {hand(s * 6, 38, 1.2, "var(--accent)")}
        <circle cx="50" cy="50" r="2.6" fill="var(--accent)" />
      </svg>
    </button>
  );
}

/* -------------------------------------------------------------- weather */

function WeatherWidget({ ctx }: { ctx: WidgetCtx }) {
  return (
    <button
      onClick={() => ctx.openApp("weather")}
      className="flex h-full w-full flex-col justify-between rounded-[28px] p-4 text-left text-white press"
      style={{ background: "linear-gradient(160deg, rgba(74,168,255,0.85), rgba(36,103,216,0.8))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), 0 8px 24px rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.25)" }}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[12px] font-medium opacity-90">New Delhi</div>
          <div className="text-[40px] font-light leading-none">27°</div>
        </div>
        <CloudSun size={34} />
      </div>
      <div>
        <div className="text-[13px] font-medium">Partly sunny</div>
        <div className="text-[11px] opacity-80">H 31° · L 22°</div>
      </div>
    </button>
  );
}

function WeatherWide({ ctx }: { ctx: WidgetCtx }) {
  const hours: { t: string; icon: ReactNode; d: string }[] = [
    { t: "Now", icon: <CloudSun size={22} />, d: "27°" },
    { t: "1 PM", icon: <Sun size={22} />, d: "29°" },
    { t: "2 PM", icon: <Sun size={22} />, d: "31°" },
    { t: "3 PM", icon: <Cloud size={22} />, d: "30°" },
    { t: "4 PM", icon: <CloudRain size={22} />, d: "26°" },
  ];
  return (
    <button
      onClick={() => ctx.openApp("weather")}
      className="flex h-full w-full flex-col justify-between rounded-[28px] p-4 text-left text-white press"
      style={{ background: "linear-gradient(160deg, rgba(74,168,255,0.8), rgba(36,103,216,0.75))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.35), 0 8px 24px rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.25)" }}
    >
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[12px] font-medium opacity-90">New Delhi</div>
          <div className="text-[40px] font-light leading-none">27°</div>
        </div>
        <div className="text-right text-[12px] opacity-90">
          <div className="font-medium">Partly sunny</div>
          <div>H 31° · L 22°</div>
        </div>
      </div>
      <div className="flex justify-between">
        {hours.map((h) => (
          <div key={h.t} className="flex flex-col items-center gap-1 text-[11px]">
            <span className="opacity-80">{h.t}</span>
            {h.icon}
            <span className="font-medium">{h.d}</span>
          </div>
        ))}
      </div>
    </button>
  );
}

/* ------------------------------------------------------------- calendar */

function CalendarWidget({ ctx }: { ctx: WidgetCtx }) {
  const now = useNow(60000);
  return (
    <button onClick={() => ctx.openApp("calendar")} className="glass flex h-full w-full flex-col justify-between rounded-[28px] p-4 text-left text-white press">
      <div className="text-[12px] font-semibold uppercase tracking-wider text-[var(--accent)]">
        {now.toLocaleDateString("en-GB", { weekday: "long" })}
      </div>
      <div>
        <div className="text-[52px] font-light leading-none">{now.getDate()}</div>
        <div className="mt-1 text-[12px] opacity-75">{now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</div>
      </div>
      <div className="rounded-full bg-white/10 px-2.5 py-1 text-[11px]">4:30 PM · Design review</div>
    </button>
  );
}

/* -------------------------------------------------------------- battery */

function BatteryWidget() {
  const b = useBattery();
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="glass grid h-full w-full place-items-center rounded-[28px] text-white">
      <div className="relative h-[84%] w-[84%]">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="9" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - b.level / 100)}
            style={{ transition: "stroke-dashoffset 0.6s" }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-[26px] font-light leading-none">{b.level}%</div>
            <div className="mt-0.5 text-[10px] opacity-70">{b.charging ? "Charging" : "Battery"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- music */

function MusicWidget() {
  const [playing, setPlaying] = useState(true);
  return (
    <div className="glass flex h-full w-full items-center gap-4 rounded-[28px] p-4 text-white">
      <div
        className={`h-[84px] w-[84px] shrink-0 rounded-2xl ${playing ? "" : "grayscale-[40%]"}`}
        style={{ background: "conic-gradient(from 200deg, #ff5a7a, #9b7bff, #3e91ff, #2fd6a1, #ff5a7a)", boxShadow: "0 8px 20px rgba(0,0,0,0.35)" }}
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-medium">Glass Hours</div>
        <div className="truncate text-[12px] opacity-70">Raghav · One UI Sessions</div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/20">
          <div className="h-full w-1/3 rounded-full bg-white" />
        </div>
        <div className="mt-2.5 flex items-center justify-between px-2" data-nodrag>
          <button className="press p-1" aria-label="Previous">
            <SkipBack size={20} fill="currentColor" />
          </button>
          <button
            onClick={() => setPlaying((p) => !p)}
            className="press grid h-10 w-10 place-items-center rounded-full bg-white text-black"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
          </button>
          <button className="press p-1" aria-label="Next">
            <SkipForward size={20} fill="currentColor" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- notes */

function NotesWidget() {
  const { note } = useStore();
  const [editing, setEditing] = useState(false);
  return (
    <div
      className="h-full w-full overflow-hidden rounded-[28px] p-3.5 text-[13px] leading-snug text-amber-950"
      style={{ background: "linear-gradient(160deg, rgba(255,226,120,0.92), rgba(255,200,70,0.9))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.5), 0 8px 24px rgba(0,0,0,0.25)" }}
      onClick={() => !editing && setEditing(true)}
    >
      <div className="mb-1 text-[11px] font-bold uppercase tracking-wider opacity-60">Note</div>
      {editing ? (
        <textarea
          data-nodrag
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => setEditing(false)}
          className="h-[calc(100%-18px)] w-full resize-none bg-transparent outline-none"
        />
      ) : (
        <div className="whitespace-pre-wrap">{note || "Tap to write…"}</div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- One UI 8.5 */

function BriefWidget({ ctx }: { ctx: WidgetCtx }) {
  const h = useNow(60000).getHours();
  const part = h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
  return (
    <div className="glass flex h-full w-full flex-col justify-center rounded-[30px] px-5 text-left text-white">
      <div className="text-[22px] font-medium">Good {part}</div>
      <div className="text-[12.5px] text-white/80">{fmtDate(new Date())}</div>
      <button onClick={() => ctx.openApp("calendar")} className="press mt-2 self-start rounded-full bg-black/30 px-4 py-1.5 text-[12px]">See your day</button>
    </div>
  );
}

function GoogleWidget({ ctx }: { ctx: WidgetCtx }) {
  return (
    <div className="flex h-full w-full flex-col justify-around">
      <button onClick={() => ctx.openApp("weather")} className="press flex items-center gap-2 self-start rounded-full bg-[#2f6fd6] px-5 py-3 text-[14px] text-white">
        <CloudSun size={22} color="#ffd54a" /> Weather
      </button>
      <button onClick={() => ctx.openApp("googlequicksearchbox")} className="press flex h-12 w-full items-center rounded-full bg-white/70 px-5 text-[22px] font-bold text-[#4285f4]">
        G
      </button>
    </div>
  );
}
