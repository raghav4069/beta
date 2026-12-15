import { useState } from "react";
import { ChevronLeft, ExternalLink, Heart, Code2, Palette, Lightbulb, Star } from "lucide-react";

/* Credits, styled like a phone's Contacts app: a "my card" header, alphabetical
   sections, round initial avatars and tappable rows that expand into a mini card. */

interface Person {
  name: string;
  role: string;
  note: string;
  color: string;
}

const FAMILY: Person[] = [
  { name: "Abhijeet Gaur", role: "Brother", note: "Family", color: "#5ee0a8" },
  { name: "Aditi Gaur", role: "Sister", note: "Family", color: "#7cc4ff" },
  { name: "Bhavya Gaur", role: "Brother", note: "Family", color: "#ff7a90" },
  { name: "Achint Gaur", role: "Family", note: "With thanks", color: "#8ec5fc" },
  { name: "Dev Sharma", role: "Brother", note: "Family", color: "#ffb86b" },
  { name: "Divansh Gaur", role: "Family", note: "With thanks", color: "#f6a6c1" },
  { name: "Pihu Gaur", role: "Sister", note: "Family", color: "#c4a8ff" },
  { name: "Shatakshi Gaur", role: "Sister", note: "Family", color: "#ffd166" },
  { name: "Chacha Vishnu Gaur", role: "Chacha", note: "With thanks", color: "#7bdcb5" },
  { name: "Chachi Neetu Gaur", role: "Chachi", note: "With thanks", color: "#ff9fba" },
  { name: "Mama Anil Gaur", role: "Mama", note: "With thanks", color: "#8aa4ff" },
  { name: "Mami Hii", role: "Mami", note: "With thanks", color: "#c4a8ff" },
  { name: "Sheetal Gaur", role: "Mother", note: "With love", color: "#ff8fb8" },
  { name: "Shyam Gaur", role: "Father", note: "With love", color: "#5eead4" },
];

const BUILT_WITH = ["React 19", "Vite 7", "Tailwind CSS 4", "Lucide icons", "Capacitor"];

const initials = (n: string) =>
  n
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");

const REPO = "https://github.com/raghav4069/beta";

function Avatar({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        color: "#fff",
        background: `linear-gradient(145deg, ${color}, color-mix(in srgb, ${color} 55%, #000))`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45), 0 4px 12px rgba(0,0,0,0.25)",
      }}
    >
      {initials(name)}
    </div>
  );
}

function RoundAction({ icon, label, onClick, href }: { icon: React.ReactNode; label: string; onClick?: () => void; href?: string }) {
  const inner = (
    <>
      <span className="glass-soft grid h-12 w-12 place-items-center rounded-full">{icon}</span>
      <span className="text-[11.5px] text-white/80">{label}</span>
    </>
  );
  const cls = "press flex flex-col items-center gap-1.5";
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <button onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function Credits({ onBack }: { onBack?: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [loved, setLoved] = useState(false);

  const sections = FAMILY.reduce<Record<string, Person[]>>((acc, p) => {
    (acc[p.name[0]] ||= []).push(p);
    return acc;
  }, {});

  return (
    <div className="flex h-full flex-col pt-11">
      <div className="flex items-center gap-1 px-3 pb-1">
        {onBack && (
          <button onClick={onBack} aria-label="Back" className="glass-soft glass-btn mr-1 grid h-10 w-10 place-items-center rounded-full">
            <ChevronLeft size={22} />
          </button>
        )}
        <h1 className={`text-[30px] font-light ${onBack ? "" : "pl-2"}`}>Credits</h1>
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-16 pt-2" style={{ touchAction: "pan-y" }}>
        {/* ---- my card ---- */}
        <div className="glass anim-page relative overflow-hidden rounded-[30px] px-5 pb-5 pt-6 text-center">
          <div className="pointer-events-none absolute -top-16 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full opacity-40 blur-3xl" style={{ background: "var(--accent)" }} />
          <div className="relative mx-auto w-fit">
            <Avatar name="Raghav Gaur" color="#8aa4ff" size={92} />
            <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-[var(--accent)] ring-2 ring-white/40">
              <Star size={14} fill="currentColor" />
            </span>
          </div>
          <div className="relative mt-3 text-[24px] font-medium leading-tight">Raghav Gaur</div>
          <div className="relative text-[13px] text-white/60">Creator · One UI Glass Launcher</div>

          <div className="relative mt-5 flex justify-center gap-6">
            <RoundAction icon={<Lightbulb size={20} />} label="Idea" onClick={() => setOpen("idea")} />
            <RoundAction icon={<Palette size={20} />} label="Design" onClick={() => setOpen("design")} />
            <RoundAction icon={<Code2 size={20} />} label="Code" href={REPO} />
            <RoundAction
              icon={<Heart size={20} className={loved ? "text-pink-400" : ""} fill={loved ? "currentColor" : "none"} />}
              label={loved ? "Thanks!" : "Like"}
              onClick={() => setLoved((v) => !v)}
            />
          </div>
          {(open === "idea" || open === "design") && (
            <div className="anim-pop relative mt-4 rounded-2xl bg-white/10 px-4 py-2.5 text-[12.5px] text-white/80">
              {open === "idea" ? "Idea, concept and every wild feature request — Raghav." : "Glass look, layouts and the whole interface — Raghav."}
            </div>
          )}
        </div>

        {/* ---- about the app ---- */}
        <div className="glass anim-page mt-3 rounded-[26px] p-4" style={{ animationDelay: "60ms" }}>
          <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/50">About</div>
          <div className="mt-1.5 text-[17px] font-medium">One UI Glass · v3</div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/65">
            A glass-style Android launcher: movable apps and widgets, three app-drawer layouts, widgets on long-press and a
            frosted settings app.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {BUILT_WITH.map((b) => (
              <span key={b} className="glass-soft rounded-full px-3 py-1 text-[11.5px] text-white/85">
                {b}
              </span>
            ))}
          </div>
          <a href={REPO} target="_blank" rel="noreferrer" className="glass-soft glass-btn mt-3.5 flex items-center justify-between rounded-2xl px-4 py-3 text-[14px]">
            <span>github.com/raghav4069/beta</span>
            <ExternalLink size={16} className="text-white/60" />
          </a>
        </div>

        {/* ---- family, contacts style ---- */}
        <div className="mb-2 mt-5 px-3 text-[12px] font-medium uppercase tracking-wider text-white/50">Special thanks · Family</div>
        <div className="glass anim-page overflow-hidden rounded-[26px]" style={{ animationDelay: "120ms" }}>
          {Object.entries(sections).map(([letter, people], si) => (
            <div key={letter} className={si > 0 ? "border-t border-white/[0.08]" : ""}>
              <div className="px-5 pb-0.5 pt-2.5 text-[12px] font-semibold text-[var(--accent)]">{letter}</div>
              {people.map((p) => {
                const isOpen = open === p.name;
                return (
                  <button
                    key={p.name}
                    onClick={() => setOpen(isOpen ? null : p.name)}
                    className="glass-btn block w-full px-4 py-2 text-left"
                  >
                    <div className="flex items-center gap-3.5">
                      <Avatar name={p.name} color={p.color} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15.5px]">{p.name}</div>
                        <div className="text-[12.5px] text-white/55">{p.role}</div>
                      </div>
                      <Heart size={15} className="text-white/30" />
                    </div>
                    {isOpen && (
                      <div className="anim-pop mb-1 ml-[58px] mt-2 flex items-center gap-2 text-[12.5px] text-white/75">
                        <span className="rounded-full px-2.5 py-1" style={{ background: `${p.color}2e`, color: p.color }}>
                          {p.role}
                        </span>
                        <span>{p.note}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="glass anim-page mt-4 rounded-[26px] p-4 text-center">
          <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/50">A special mention</div>
          <div className="mt-2 text-[18px] font-medium">Dikshu Sharma</div>
          <div className="mt-1 text-[12.5px] text-white/60">Crush</div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[12px] text-white/45">
          Made with <Heart size={12} className="text-pink-400" fill="currentColor" /> by Raghav Gaur
        </div>
      </div>
    </div>
  );
}
