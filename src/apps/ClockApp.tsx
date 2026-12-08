import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Flag } from "lucide-react";
import { useNow } from "../hooks";

const CITIES = [
  { name: "New Delhi", tz: "Asia/Kolkata" },
  { name: "London", tz: "Europe/London" },
  { name: "New York", tz: "America/New_York" },
  { name: "Tokyo", tz: "Asia/Tokyo" },
  { name: "Sydney", tz: "Australia/Sydney" },
];

export function ClockApp() {
  const [tab, setTab] = useState<"clock" | "stopwatch">("clock");
  return (
    <div className="flex h-full flex-col pt-11">
      <div className="px-5 pb-3 text-[30px] font-light">Clock</div>
      <div className="glass-soft mx-5 flex gap-1 rounded-full p-1">
        {(["clock", "stopwatch"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-full py-2 text-[14px] font-medium capitalize transition-colors ${tab === t ? "bg-white text-black" : "text-white/85"}`}
          >
            {t === "clock" ? "World clock" : "Stopwatch"}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-10 pt-5 no-scrollbar" style={{ touchAction: "pan-y" }}>
        {tab === "clock" ? <World /> : <Stopwatch />}
      </div>
    </div>
  );
}

function World() {
  const now = useNow(1000);
  const s = now.getSeconds();
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  return (
    <div className="anim-page">
      <div className="glass mx-auto mb-5 grid h-56 w-56 place-items-center rounded-full">
        <svg viewBox="0 0 100 100" className="h-[92%] w-[92%]">
          {Array.from({ length: 60 }).map((_, i) => (
            <line key={i} x1="50" y1="5" x2="50" y2={i % 5 === 0 ? 11 : 8} stroke={i % 5 === 0 ? "#fff" : "rgba(255,255,255,0.4)"} strokeWidth={i % 5 === 0 ? 1.6 : 0.8} transform={`rotate(${i * 6} 50 50)`} />
          ))}
          <line x1="50" y1="50" x2="50" y2="26" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" transform={`rotate(${h * 30} 50 50)`} />
          <line x1="50" y1="50" x2="50" y2="15" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${m * 6} 50 50)`} />
          <line x1="50" y1="56" x2="50" y2="12" stroke="var(--accent)" strokeWidth="1.1" strokeLinecap="round" transform={`rotate(${s * 6} 50 50)`} />
          <circle cx="50" cy="50" r="2.6" fill="var(--accent)" />
        </svg>
      </div>
      <div className="space-y-2.5">
        {CITIES.map((c) => (
          <div key={c.tz} className="glass flex items-center justify-between rounded-[22px] px-5 py-3.5">
            <div>
              <div className="text-[15px] font-medium">{c.name}</div>
              <div className="text-[12px] text-white/55">{c.tz.split("/")[0]}</div>
            </div>
            <div className="text-[26px] font-light">{now.toLocaleTimeString("en-GB", { timeZone: c.tz, hour: "2-digit", minute: "2-digit" })}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stopwatch() {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const base = useRef(0);
  useEffect(() => {
    if (!running) return;
    const t0 = performance.now() - base.current;
    const id = setInterval(() => {
      base.current = performance.now() - t0;
      setMs(base.current);
    }, 33);
    return () => clearInterval(id);
  }, [running]);
  const f = (n: number) => {
    const m = Math.floor(n / 60000);
    const s = Math.floor((n % 60000) / 1000);
    const c = Math.floor((n % 1000) / 10);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
  };
  return (
    <div className="anim-page flex flex-col items-center">
      <div className="mt-6 text-[64px] font-extralight tabular-nums">{f(ms)}</div>
      <div className="mt-6 flex gap-5">
        <button
          onClick={() => {
            if (running) setLaps((l) => [ms, ...l]);
            else {
              base.current = 0;
              setMs(0);
              setLaps([]);
            }
          }}
          className="glass glass-btn grid h-16 w-16 place-items-center rounded-full"
          aria-label={running ? "Lap" : "Reset"}
        >
          {running ? <Flag size={22} /> : <RotateCcw size={22} />}
        </button>
        <button
          onClick={() => setRunning((r) => !r)}
          className="press grid h-16 w-16 place-items-center rounded-full bg-[var(--accent)]"
          aria-label={running ? "Pause" : "Start"}
        >
          {running ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-0.5" />}
        </button>
      </div>
      <div className="mt-8 w-full space-y-2">
        {laps.map((l, i) => (
          <div key={i} className="glass-soft flex justify-between rounded-2xl px-4 py-2.5 text-[14px] tabular-nums">
            <span className="text-white/60">Lap {laps.length - i}</span>
            <span>{f(l)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
