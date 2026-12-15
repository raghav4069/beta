import { useState, type ReactNode } from "react";
import { Native } from "../native";
import {
  AppWindow,
  BatteryMedium,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Heart,
  Home,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Lock,
  Navigation,
  Palette,
  RotateCcw,
  Search,
  Shield,
  Smartphone,
  Wifi,
  Zap,
} from "lucide-react";
import { Look } from "../components/Look";
import { ACCENTS, WALLPAPERS } from "../data/wallpapers";
import { APP_MAP } from "../data/apps";
import { AppIcon } from "../components/AppIcon";
import { Toggle } from "../components/Overlays";
import { Credits } from "./Credits";
import { resetAll, resetLayout, restoreApps, setPin, setQuick, setSettings, toggleLock, useStore, type Settings as S } from "../store";
import { useBack, useBattery } from "../hooks";

export type SettingsPage =
  | "home"
  | "connections"
  | "display"
  | "wallpaper"
  | "homescreen"
  | "drawer"
  | "navigation"
  | "privacy"
  | "battery"
  | "apps"
  | "about"
  | "credits";

const TITLES: Record<SettingsPage, string> = {
  home: "Settings",
  connections: "Connections",
  display: "Display & glass",
  wallpaper: "Wallpaper",
  homescreen: "Home screen",
  drawer: "App drawer",
  navigation: "Panel & feedback",
  privacy: "Privacy & app lock",
  battery: "Battery",
  apps: "Apps",
  about: "About phone",
  credits: "Credits",
};

interface Props {
  initial?: SettingsPage;
  onCreatePin: (done: () => void) => void;
  toast: (m: string) => void;
}

export function SettingsApp({ initial = "home", onCreatePin, toast }: Props) {
  const [stack, setStack] = useState<SettingsPage[]>([initial]);
  const page = stack[stack.length - 1];
  const go = (p: SettingsPage) => setStack((s) => [...s, p]);
  const back = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  useBack(stack.length > 1 ? () => (back(), true) : null);

  if (page === "credits") return <Credits onBack={back} />;

  return (
    <div className="flex h-full flex-col pt-11">
      <div className="flex items-center gap-1 px-3 pb-2">
        {page !== "home" && (
          <button onClick={back} aria-label="Back" className="glass-soft glass-btn mr-1 grid h-10 w-10 place-items-center rounded-full">
            <ChevronLeft size={22} />
          </button>
        )}
        <h1 className={page === "home" ? "set-title px-2 pt-2 text-[34px] font-light" : "text-[22px] font-normal"}>{TITLES[page]}</h1>
      </div>
      <div key={page} className="no-scrollbar anim-page min-h-0 flex-1 overflow-y-auto px-4 pb-16 pt-2" style={{ touchAction: "pan-y" }}>
        <Page page={page} go={go} onCreatePin={onCreatePin} toast={toast} />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- primitives */

const Group = ({ children, title }: { children: ReactNode; title?: string }) => (
  <div className="mb-4">
    {title && <div className="mb-2 px-3 text-[12px] font-medium uppercase tracking-wider text-white/50">{title}</div>}
    <div className="glass divide-y divide-white/[0.08] overflow-hidden rounded-[26px]">{children}</div>
  </div>
);

function Row({
  icon,
  color,
  title,
  sub,
  right,
  onClick,
}: {
  icon?: ReactNode;
  color?: string;
  title: string;
  sub?: string;
  right?: ReactNode;
  onClick?: () => void;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className={`flex w-full items-center gap-3.5 px-4 py-3.5 text-left ${onClick ? "glass-btn" : ""}`}>
      {icon && (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: color ?? "rgba(255,255,255,0.15)" }}>
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px]">{title}</span>
        {sub && <span className="block truncate text-[12.5px] text-white/55">{sub}</span>}
      </span>
      {right ?? (onClick && <ChevronRight size={18} className="text-white/40" />)}
    </Tag>
  );
}

function Slider({ label, value, min, max, step = 1, onChange, fmt }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <div className="px-4 py-3.5">
      <div className="mb-0.5 flex justify-between text-[15px]">
        <span>{label}</span>
        <span className="text-white/60">{fmt ? fmt(value) : value}</span>
      </div>
      <input
        type="range"
        className="glass-range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ["--fill" as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
    </div>
  );
}

function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="glass-soft m-4 flex gap-1 rounded-full p-1">
      {options.map((o) => (
        <button
          key={String(o.v)}
          onClick={() => onChange(o.v)}
          className={`flex-1 rounded-full py-2 text-[14px] font-medium transition-colors ${value === o.v ? "bg-white text-black" : "text-white/85"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- pages */

function Page({ page, go, onCreatePin, toast }: { page: SettingsPage; go: (p: SettingsPage) => void; onCreatePin: (d: () => void) => void; toast: (m: string) => void }) {
  const s = useStore();
  const st = s.settings;
  const bat = useBattery();
  const set = (p: Partial<S>) => setSettings(p);

  switch (page) {
    case "home":
      return <HomePage go={go} />;

    case "connections":
      return (
        <Group>
          <Row icon={<Wifi size={18} />} color="#2a7be0" title="Wi-Fi" sub={s.quick.wifi ? "Connected · Home_5G" : "Off"} right={<Toggle on={s.quick.wifi} onChange={(v) => setQuick({ wifi: v })} />} />
          <Row title="Bluetooth" sub={s.quick.bt ? "On" : "Off"} icon={<span className="text-[13px] font-bold">B</span>} color="#3b5bdb" right={<Toggle on={s.quick.bt} onChange={(v) => setQuick({ bt: v })} />} />
          <Row title="Flight mode" sub="Turns off wireless connections" icon={<Smartphone size={18} />} color="#e8590c" right={<Toggle on={s.quick.airplane} onChange={(v) => setQuick({ airplane: v })} />} />
          <Row title="Location" sub={s.quick.location ? "On" : "Off"} icon={<Navigation size={18} />} color="#2f9e44" right={<Toggle on={s.quick.location} onChange={(v) => setQuick({ location: v })} />} />
        </Group>
      );

    case "display":
      return (
        <>
          <div className="glass-strong mb-4 rounded-[28px] p-5">
            <div className="text-[12px] uppercase tracking-wider text-white/55">Preview</div>
            <div className="mt-2 text-[18px] font-medium">Frosted glass</div>
            <div className="text-[13px] text-white/65">Search bar · app drawer · dock · panel · settings</div>\n            <div className="mt-2 text-[12px] text-white/55">Quick control colour is adjustable separately below.</div>
          </div>
          <Group title="Glass">
            <Slider label="Blur" value={st.blur} min={0} max={48} onChange={(v) => set({ blur: v })} fmt={(v) => `${v}px`} />
            <Slider label="Tint" value={Math.round(st.tint * 100)} min={5} max={75} onChange={(v) => set({ tint: v / 100 })} fmt={(v) => `${v}%`} />
          </Group>
          <Group title="Quick control colour">\n            <div className="flex flex-wrap gap-3.5 p-4">\n              {ACCENTS.map((a) => (\n                <button key={a.id} onClick={() => set({ quickAccent: a.id })} aria-label={`Quick controls ${a.name}`} className="press grid h-11 w-11 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-transparent" style={{ background:a.color, ["--tw-ring-color" as string]:st.quickAccent===a.id?"#fff":"transparent" }}>{st.quickAccent===a.id&&<Check size={18} color="#fff" strokeWidth={3}/>}</button>\n              ))}\n            </div>\n          </Group>\n          <Group title="Accent colour">
            <div className="flex flex-wrap gap-3.5 p-4">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => set({ accent: a.id })}
                  aria-label={a.name}
                  className="press grid h-11 w-11 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-transparent transition-all"
                  style={{ background: a.color, ["--tw-ring-color" as string]: st.accent === a.id ? "#fff" : "transparent" }}
                >
                  {st.accent === a.id && <Check size={18} color="#fff" strokeWidth={3} />}
                </button>
              ))}
            </div>
          </Group>
          <button onClick={() => set({ blur: 24, tint: 0.38 })} className="glass-soft glass-btn mx-auto flex items-center gap-2 rounded-full px-5 py-2.5 text-[13.5px]">
            <RotateCcw size={15} /> Reset glass
          </button>
        </>
      );

    case "wallpaper":
      return (
        <div className="space-y-4">
          <Group title="Custom wallpaper">
            <div className="p-3">
              <label className="glass-soft flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-4 text-[14px]">
                <ImageIcon size={18} /> Choose from Gallery
                <input className="hidden" type="file" accept="image/*" onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  if (!file) return;
                  if (file.size > 3 * 1024 * 1024) { toast("Choose an image smaller than 3 MB"); e.currentTarget.value = ""; return; }
                  const reader = new FileReader();
                  reader.onload = () => { if (typeof reader.result === "string") { set({ customWallpaper: reader.result }); toast("Custom wallpaper applied"); } };
                  reader.onerror = () => toast("Could not read this image");
                  reader.readAsDataURL(file);
                }} />
              </label>
              {st.customWallpaper && (
                <div className="mt-3 flex items-center gap-3">
                  <img src={st.customWallpaper} alt="Custom wallpaper preview" className="h-24 w-16 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1 text-[12px] text-white/65">Your photo is saved on this device.</div>
                  <button className="glass-soft rounded-full px-3 py-2 text-[12px]" onClick={() => set({ customWallpaper: null })}>Remove</button>
                </div>
              )}
            </div>
          </Group>
          <div className="grid grid-cols-3 gap-3">
            <Look />
            {WALLPAPERS.map((w) => (
              <button key={w.id} onClick={() => set({ wallpaper: w.id, customWallpaper: null })} className="press relative aspect-[9/16] overflow-hidden rounded-[20px]" style={{ background: w.css, boxShadow: st.wallpaper === w.id && !st.customWallpaper ? "0 0 0 3px #fff" : "0 0 0 1px rgba(255,255,255,0.15)" }}>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-6 text-left text-[11px]">{w.name}</span>
                {st.wallpaper === w.id && !st.customWallpaper && <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white text-black"><Check size={14} strokeWidth={3} /></span>}
              </button>
            ))}
          </div>
        </div>
      );

    case "homescreen":
      return (
        <>
          <Group title="Grid">
            <div className="px-4 pt-3.5 text-[15px]">Columns</div>
            <Segmented value={st.cols} onChange={(v) => set({ cols: v })} options={[{ v: 4, label: "4 columns" }, { v: 5, label: "5 columns" }]} />
            <Slider label="Icon size" value={Math.round(st.iconScale * 100)} min={80} max={115} onChange={(v) => set({ iconScale: v / 100 })} fmt={(v) => `${v}%`} />
            <Row title="Show app names" right={<Toggle on={st.labels} onChange={(v) => set({ labels: v })} />} />
          </Group>
          <Group title="Layout">
            <Row title="Lock home layout" sub="Prevent moving apps by accident" right={<Toggle on={st.lockLayout} onChange={(v) => set({ lockLayout: v })} />} />
            <Row
              icon={<RotateCcw size={17} />}
              title="Reset layout"
              sub="Restore default home, dock and drawer order"
              onClick={() => {
                resetLayout();
                toast("Layout reset");
              }}
            />
          </Group>
          <div className="px-3 text-[12.5px] leading-relaxed text-white/50">
            Tip: long-press an app and drag it to move it. Drag to the screen edge to switch pages. Long-press empty space to add widgets.
          </div>
        </>
      );

    case "drawer": {
      const Opt = ({ v, label, sub, diagram }: { v: S["drawerLayout"]; label: string; sub: string; diagram: ReactNode }) => (
        <button
          onClick={() => set({ drawerLayout: v })}
          className="glass-btn flex w-full items-center gap-4 px-4 py-4 text-left"
        >
          <div className="glass-soft grid h-[74px] w-[54px] shrink-0 place-items-center overflow-hidden rounded-xl">{diagram}</div>
          <div className="flex-1">
            <div className="text-[15.5px]">{label}</div>
            <div className="text-[12.5px] text-white/55">{sub}</div>
          </div>
          <span className="grid h-6 w-6 place-items-center rounded-full border border-white/40" style={st.drawerLayout === v ? { background: "var(--accent)", borderColor: "transparent" } : {}}>
            {st.drawerLayout === v && <Check size={14} strokeWidth={3} />}
          </span>
        </button>
      );
      const dots = (n: number) => (
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: n }).map((_, i) => (
            <span key={i} className="h-2.5 w-2.5 rounded-[4px] bg-white/70" />
          ))}
        </div>
      );
      return (
        <>
          <Group title="Layout">
            <Opt v="vertical" label="Vertical scroll" sub="One long list, scroll up and down" diagram={dots(12)} />
            <Opt
              v="horizontal"
              label="Horizontal pages"
              sub="Swipe left and right, snaps page by page"
              diagram={
                <div className="flex items-center gap-1.5">
                  {dots(6)}
                  <div className="opacity-40">{dots(6)}</div>
                </div>
              }
            />
            <Opt
              v="scroll"
              label="Horizontal scroll"
              sub="Free-flowing strip, glide through every app"
              diagram={
                <div className="flex items-center gap-1" style={{ transform: "translateX(6px)" }}>
                  <div className="grid grid-flow-col grid-rows-4 gap-1">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <span key={i} className="h-2.5 w-2.5 rounded-[4px] bg-white/70" style={{ opacity: i > 8 ? 0.35 : 0.75 }} />
                    ))}
                  </div>
                </div>
              }
            />
          </Group>
          <Group title="Size">
            <Slider label="Drawer width" value={st.drawerWidth} min={70} max={100} onChange={(v) => set({ drawerWidth: v })} fmt={(v) => `${v}%`} />
            <Slider label="Drawer height" value={st.drawerHeight} min={70} max={100} onChange={(v) => set({ drawerHeight: v })} fmt={(v) => `${v}%`} />
          </Group>
          <Group title="Behaviour">
            <Row icon={<LayoutGrid size={17} />} title="Columns" sub={`${st.cols} per row (change in Home screen)`} onClick={() => go("homescreen")} />
          </Group>
          <div className="px-3 text-[12.5px] leading-relaxed text-white/50">
            In every layout you can long-press an app and drag it to a new position. Pages flip when you drag to the screen edge; the scroll layout glides automatically.
          </div>
        </>
      );
    }

    case "navigation":
      return (
        <>
          <Group title="Control centre size and position">
            <Slider label="Panel width" value={st.panelWidth} min={70} max={100} onChange={(v) => set({ panelWidth: v })} fmt={(v) => `${v}%`} />
            <Slider label="Panel height" value={st.panelHeight} min={65} max={100} onChange={(v) => set({ panelHeight: v })} fmt={(v) => `${v}%`} />
            <Slider label="Panel top position" value={st.panelTop} min={0} max={25} onChange={(v) => set({ panelTop: v })} fmt={(v) => `${v}%`} />
          </Group>
          <Group title="Performance">
            <Row title="Low-end mode" sub="Disable expensive blur effects" right={<Toggle on={st.lowEnd} onChange={(v) => set({ lowEnd: v })} />} />
            <Row title="Gaming mode" sub="Black surfaces, no blur and shorter animations" right={<Toggle on={st.gameMode} onChange={(v) => set({ gameMode: v })} />} />
          </Group>
          <Group title="Android permissions">
            <Row title="Accessibility settings" sub="Open Android accessibility settings" onClick={() => void Native.panel({ name: "ACCESSIBILITY_SETTINGS" })} />
            <Row title="Notification access" sub="Allow this launcher to read notifications locally" onClick={() => void Native.notificationAccess()} />
          </Group>
          <Group title="Feedback">
            <Row title="Haptic feedback" sub="Vibrate on long-press (where supported)" right={<Toggle on={st.vibrate} onChange={(v) => set({ vibrate: v })} />} />
          </Group>
          <div className="px-3 text-[12.5px] leading-relaxed text-white/50">Swipe down on the home screen or the status bar to open the glass quick panel.</div>
        </>
      );

    case "privacy":
      return (
        <>
          <Group title="App lock">
            <Row
              icon={<Shield size={18} />}
              color="#2f9e44"
              title={s.pin ? "Change PIN" : "Create PIN"}
              sub={s.pin ? "4-digit PIN is set" : "Needed to lock apps"}
              onClick={() => onCreatePin(() => toast("PIN saved"))}
            />
            {s.pin && (
              <Row
                icon={<Lock size={17} />}
                color="#c92a2a"
                title="Remove PIN"
                sub="Also unlocks every app"
                onClick={() => {
                  setPin(null);
                  toast("PIN removed");
                }}
              />
            )}
          </Group>
          <Group title={`Locked apps (${s.locked.length})`}>
            {s.locked.length === 0 && <div className="px-4 py-5 text-[13.5px] text-white/55">No locked apps. Long-press an app and choose “Lock app”.</div>}
            {s.locked.map((id) => (
              <Row key={id} icon={<AppIcon app={APP_MAP[id]} size={36} />} color="transparent" title={APP_MAP[id].name} right={<Toggle on onChange={() => toggleLock(id)} />} />
            ))}
          </Group>
          <div className="px-3 text-[12.5px] leading-relaxed text-white/50">The PIN is stored only as a salted hash on this device.</div>
        </>
      );

    case "battery":
      return (
        <>
          <div className="glass mb-4 flex flex-col items-center rounded-[28px] p-6">
            <div className="text-[56px] font-extralight leading-none">{bat.level}%</div>
            <div className="mt-1 text-[13px] text-white/60">{bat.charging ? "Charging" : "Not charging"}</div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${bat.level}%` }} />
            </div>
          </div>
          <Group>
            <Row icon={<Zap size={18} />} color="#e8a317" title="Power saving" sub="Reduce background activity" right={<Toggle on={s.quick.saver} onChange={(v) => setQuick({ saver: v })} />} />
          </Group>
        </>
      );

    case "apps":
      return (
        <>
          <Group title={`Uninstalled (${s.hidden.length})`}>
            {s.hidden.length === 0 && <div className="px-4 py-5 text-[13.5px] text-white/55">Nothing uninstalled.</div>}
            {s.hidden.map((id) => (
              <Row key={id} icon={<AppIcon app={APP_MAP[id]} size={36} />} color="transparent" title={APP_MAP[id].name} sub={APP_MAP[id].cat} />
            ))}
          </Group>
          {s.hidden.length > 0 && (
            <button
              onClick={() => {
                restoreApps();
                toast("Apps restored");
              }}
              className="press w-full rounded-full bg-[var(--accent)] py-3 text-[15px] font-medium"
            >
              Restore all apps
            </button>
          )}
        </>
      );

    case "about":
      return (
        <>
          <div className="glass mb-4 flex flex-col items-center rounded-[28px] p-6">
            <div className="grid h-16 w-16 place-items-center rounded-3xl text-[22px] font-bold" style={{ background: "linear-gradient(145deg, var(--accent), #8a6bff)" }}>
              RG
            </div>
            <div className="mt-3 text-[18px] font-medium">Raghav’s phone</div>
            <div className="text-[12.5px] text-white/55">One UI Glass v3</div>
          </div>
          <Group>
            <Row title="Launcher" right={<span className="text-white/60">One UI Glass 3.0</span>} />
            <Row title="Build" right={<span className="text-white/60">Legacy Edition</span>} />
            <Row title="Pages" right={<span className="text-white/60">{s.home.length}</span>} />
            <Row title="Pinned apps" right={<span className="text-white/60">{s.dock.length + s.home.reduce((n, p) => n + p.filter((i) => i.t === "app").length, 0)}</span>} />
            <Row icon={<Heart size={17} />} color="#c2255c" title="Credits" onClick={() => go("credits")} />
          </Group>
          <button
            onClick={() => {
              resetAll();
              toast("Everything reset");
            }}
            className="glass-soft glass-btn w-full rounded-full py-3 text-[15px] text-red-300"
          >
            Reset all settings & layout
          </button>
        </>
      );
  }
  return null;
}

function HomePage({ go }: { go: (p: SettingsPage) => void }) {
  const s = useStore();
  const [q, setQ] = useState("");
  const accent = ACCENTS.find((a) => a.id === s.settings.accent)?.name ?? "Blue";
  const items: { p: SettingsPage; icon: ReactNode; color: string; title: string; sub: string }[] = [
    { p: "connections", icon: <Wifi size={18} />, color: "#2a7be0", title: "Connections", sub: "Wi-Fi · Bluetooth · Flight mode" },
    { p: "display", icon: <Palette size={18} />, color: "#9b4dff", title: "Display & glass", sub: `Blur ${s.settings.blur}px · ${accent} accent` },
    { p: "wallpaper", icon: <ImageIcon size={18} />, color: "#e64980", title: "Wallpaper & theme", sub: WALLPAPERS.find((w) => w.id === s.settings.wallpaper)?.name ?? "My photo" },
    { p: "homescreen", icon: <Home size={18} />, color: "#f08c00", title: "Home screen", sub: `${s.settings.cols} columns · ${s.home.length} page${s.home.length > 1 ? "s" : ""}` },
    { p: "drawer", icon: <Columns3 size={18} />, color: "#12b886", title: "App drawer", sub: s.settings.drawerLayout === "vertical" ? "Vertical scroll" : s.settings.drawerLayout === "horizontal" ? "Horizontal pages" : "Horizontal scroll" },
    { p: "navigation", icon: <Navigation size={18} />, color: "#4263eb", title: "Panel & feedback", sub: "Glass panel · haptics" },
    { p: "privacy", icon: <Shield size={18} />, color: "#2f9e44", title: "Privacy & app lock", sub: s.pin ? `${s.locked.length} locked app${s.locked.length === 1 ? "" : "s"}` : "PIN not set" },
    { p: "battery", icon: <BatteryMedium size={18} />, color: "#e8590c", title: "Battery", sub: s.quick.saver ? "Power saving on" : "Normal" },
    { p: "apps", icon: <AppWindow size={18} />, color: "#868e96", title: "Apps", sub: s.hidden.length ? `${s.hidden.length} uninstalled` : "All apps installed" },
    { p: "about", icon: <Info size={18} />, color: "#1c7ed6", title: "About phone", sub: "One UI Glass 3.0" },
    { p: "credits", icon: <Heart size={18} />, color: "#d6336c", title: "Credits", sub: "The people behind it" },
  ];
  const f = items.filter((i) => (i.title + i.sub).toLowerCase().includes(q.trim().toLowerCase()));
  const is85 = s.settings.theme === "oneui85";
  const name = s.settings.phoneName;
  const search = (
    <label className="set-search glass-soft mb-4 flex h-12 items-center gap-3 rounded-full px-4">
        <Search size={19} className="text-white/80" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search settings" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-white/60" />
      </label>
  );
  return (
    <>
      {!is85 && search}
      <div className="glass mb-4 flex w-full items-center gap-4 rounded-[26px] p-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-[19px] font-bold text-white" style={{ background: "var(--accent)" }}>
          {name.trim().slice(0, 2).toUpperCase() || "?"}
        </div>
        <label className="min-w-0 flex-1">
          <input value={name} maxLength={30} onChange={(e) => setSettings({ phoneName: e.target.value })} aria-label="Phone name" className="w-full bg-transparent text-[17px] font-medium outline-none" />
          <span className="text-[12.5px] opacity-60">Tap the name to change it</span>
        </label>
      </div>
      <Group>
        {f.map((i) => (
          <Row key={i.p} icon={i.icon} color={i.color} title={i.title} sub={i.sub} onClick={() => go(i.p)} />
        ))}
        {f.length === 0 && <div className="px-4 py-6 text-center text-[14px] text-white/55">No results for “{q}”</div>}
      </Group>
      {is85 && <div className="sticky -bottom-14">{search}</div>}
    </>
  );
}
