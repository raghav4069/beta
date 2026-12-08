import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

export function CalendarApp() {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today.getDate());
  const y = cursor.getFullYear();
  const m = cursor.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7;
  const total = new Date(y, m + 1, 0).getDate();
  const cells = Array.from({ length: first + total }, (_, i) => (i < first ? 0 : i - first + 1));
  const isThisMonth = today.getFullYear() === y && today.getMonth() === m;
  const move = (d: number) => {
    setCursor(new Date(y, m + d, 1));
    setSelected(1);
  };
  const events = [
    { t: "9:00 AM", n: "Stand-up", c: "#3e91ff" },
    { t: "4:30 PM", n: "Design review", c: "#ff5f9e" },
    { t: "8:00 PM", n: "Dinner with family", c: "#2fd6a1" },
  ];
  return (
    <div className="flex h-full flex-col pt-11">
      <div className="flex items-center justify-between px-5 pb-4">
        <div>
          <div className="text-[30px] font-light leading-tight">{cursor.toLocaleDateString("en-GB", { month: "long" })}</div>
          <div className="text-[13px] text-white/55">{y}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => move(-1)} aria-label="Previous month" className="glass glass-btn grid h-10 w-10 place-items-center rounded-full">
            <ChevronLeft size={20} />
          </button>
          <button onClick={() => move(1)} aria-label="Next month" className="glass glass-btn grid h-10 w-10 place-items-center rounded-full">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="glass mx-4 rounded-[28px] p-3">
        <div className="grid grid-cols-7 pb-1 text-center text-[12px] text-white/50">
          {DAYS.map((d, i) => (
            <div key={i} className="py-1.5">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((d, i) =>
            d === 0 ? (
              <div key={i} />
            ) : (
              <button
                key={i}
                onClick={() => setSelected(d)}
                className={`mx-auto grid h-10 w-10 place-items-center rounded-full text-[15px] transition-colors ${
                  selected === d ? "bg-[var(--accent)] font-medium text-white" : isThisMonth && d === today.getDate() ? "ring-1 ring-[var(--accent)]" : "hover:bg-white/10"
                }`}
              >
                {d}
              </button>
            ),
          )}
        </div>
      </div>
      <div className="mt-4 min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 pb-10 no-scrollbar" style={{ touchAction: "pan-y" }}>
        <div className="px-1 text-[13px] text-white/60">
          {new Date(y, m, selected).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </div>
        {events.map((e) => (
          <div key={e.n} className="glass flex items-center gap-3 rounded-[22px] px-4 py-3">
            <span className="h-9 w-1 rounded-full" style={{ background: e.c }} />
            <div>
              <div className="text-[14.5px] font-medium">{e.n}</div>
              <div className="text-[12px] text-white/55">{e.t}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
