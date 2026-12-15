import { useEffect, useRef, useState, type ReactNode } from "react";
import { Delete, GalleryHorizontal, Info, Lock, LayoutGrid, LayoutDashboard, Columns3, Palette, PackageX, Pin, PinOff, Play, Settings as SettingsIcon, ShieldCheck, Trash2, Unlock } from "lucide-react";
import { APP_MAP, type AppDef } from "../data/apps";
import { AppIcon } from "./AppIcon";
import { WidgetBody } from "./widgets";
import { cid, hashPin, type DrawerLayout, isHome, pinApp, pinnedLocation, setSettings, uninstall, unpin, useStore, addWidget, WIDGET_META, type WidgetType } from "../store";
import { useDrag } from "../drag";

/* ------------------------------------------------------------ context menu */

interface MenuProps {
  onOpen: (id: string, rect: DOMRect) => void;
  onInfo: (id: string) => void;
  onLockRequest: (id: string) => void;
  getPage: () => number;
  toast: (m: string) => void;
}

export function ContextMenuLayer({ onOpen, onInfo, onLockRequest, getPage, toast }: MenuProps) {
  const drag = useDrag();
  const s = useStore();
  const m = drag.menu;
  if (!m) return null;

  const screen = drag.screenRef.current?.getBoundingClientRect();
  const sw = screen?.width ?? 390;
  const sh = screen?.height ?? 800;
  const sx = screen?.left ?? 0;
  const sy = screen?.top ?? 0;

  const items: { icon: ReactNode; label: string; danger?: boolean; run: () => void }[] = [];
  const resizeWidget = (axis: "cols" | "rows", delta: number) => {
    const key = m.key;
    const widgetType = (Object.keys(WIDGET_META) as WidgetType[]).find((type) => WIDGET_META[type].label === m.label);
    let current = { cols: widgetType && WIDGET_META[widgetType].full ? s.settings.cols : 2, rows: widgetType ? WIDGET_META[widgetType].rows : 2 };
    try { current = { ...current, ...(JSON.parse(localStorage.getItem("home-widget-sizes") || "{}")[key] || {}) }; } catch { /* use defaults */ }
    const next = {
      cols: Math.max(1, Math.min(s.settings.cols, current.cols + (axis === "cols" ? delta : 0))),
      rows: Math.max(1, Math.min(4, current.rows + (axis === "rows" ? delta : 0))),
    };
    try {
      const all = JSON.parse(localStorage.getItem("home-widget-sizes") || "{}");
      all[key] = next;
      localStorage.setItem("home-widget-sizes", JSON.stringify(all));
    } catch { /* local storage unavailable */ }
    window.dispatchEvent(new CustomEvent("home-widget-size", { detail: { key, ...next } }));
  };
  const close = drag.closeMenu;
  if (m.type === "widget") {
    items.push({
      icon: <Trash2 size={18} />,
      label: "Remove widget",
      danger: true,
      run: () => {
        unpin(m.key);
        toast("Widget removed");
      },
    });
    items.push({ icon: <Columns3 size={18} />, label: "Width −", run: () => resizeWidget("cols", -1) });
    items.push({ icon: <Columns3 size={18} />, label: "Width +", run: () => resizeWidget("cols", 1) });
    items.push({ icon: <LayoutGrid size={18} />, label: "Height −", run: () => resizeWidget("rows", -1) });
    items.push({ icon: <LayoutGrid size={18} />, label: "Height +", run: () => resizeWidget("rows", 1) });
    items.push({ icon: <Pin size={18} />, label: "Position (drag)", run: () => toast("Long-press and drag the widget to reposition it") });
  } else {
    const id = m.appId!;
    const app = APP_MAP[id];
    const loc = pinnedLocation(s, id);
    items.push({ icon: <Play size={18} />, label: "Open", run: () => onOpen(id, m.rect) });
    if (isHome(m.container) || m.container === cid.dock) {
      items.push({
        icon: <PinOff size={18} />,
        label: "Remove from home",
        run: () => {
          unpin(m.key);
          toast(`${app.name} removed from home`);
        },
      });
    } else if (!loc) {
      items.push({
        icon: <Pin size={18} />,
        label: "Pin to home",
        run: () => {
          pinApp(id, getPage());
          toast(`${app.name} pinned to home`);
        },
      });
    } else {
      items.push({
        icon: <PinOff size={18} />,
        label: "Unpin from home",
        run: () => {
          unpin(`a:${id}`);
          toast(`${app.name} removed from home`);
        },
      });
    }
    const locked = s.locked.includes(id);
    items.push({
      icon: locked ? <Unlock size={18} /> : <Lock size={18} />,
      label: locked ? "Unlock app" : "Lock app",
      run: () => onLockRequest(id),
    });
    items.push({ icon: <Info size={18} />, label: "App info", run: () => onInfo(id) });
    items.push({
      icon: <PackageX size={18} />,
      label: "Hide app",
      danger: true,
      run: () => {
        uninstall(id);
        toast(`${app.name} hidden. Two-finger swipe down to see it`);
      },
    });
  }

  const W = 214;
  const H = items.length * 46 + 14;
  let left = m.rect.left - sx + m.rect.width / 2 - W / 2;
  left = Math.max(10, Math.min(sw - W - 10, left));
  let top = m.rect.bottom - sy + 10;
  if (top + H > sh - 70) top = Math.max(50, m.rect.top - sy - H - 10);

  return (
    <div className="absolute inset-0 z-[80]" onPointerDown={close}>
      <div className="absolute inset-0 bg-black/20 anim-fade" />
      <div
        className="glass-strong anim-pop absolute overflow-hidden rounded-[24px] p-1.5"
        style={{ left, top, width: W, transformOrigin: "top center" }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {items.map((it, i) => (
          <button
            key={i}
            onClick={() => {
              close();
              it.run();
            }}
            className={`glass-btn flex h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-[15px] ${it.danger ? "text-red-300" : "text-white"}`}
          >
            {it.icon}
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- sheet primitive */

export function Sheet({ onClose, children, tall }: { onClose: () => void; children: ReactNode; tall?: boolean }) {
  return (
    <div className="absolute inset-0 z-[75]">
      <div className="absolute inset-0 bg-black/45 anim-fade" onClick={onClose} />
      <div
        className="glass-strong anim-slide-up absolute inset-x-0 bottom-0 flex flex-col rounded-t-[34px]"
        style={{ height: tall ? "78%" : undefined, maxHeight: "88%" }}
      >
        <div className="mx-auto mt-3 h-1 w-9 shrink-0 rounded-full bg-white/40" />
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- home edit menu */

export function HomeEditMenu({
  onClose,
  onWidgets,
  onWallpaper,
  onSettings,
}: {
  onClose: () => void;
  onWidgets: () => void;
  onWallpaper: () => void;
  onSettings: () => void;
}) {
  const { settings } = useStore();
  const Big = ({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) => (
    <button onClick={onClick} className="glass-soft glass-btn flex flex-1 flex-col items-center gap-2 rounded-3xl py-4 text-[13px] font-medium">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15">{icon}</span>
      {label}
    </button>
  );
  const seg = (v: DrawerLayout, label: string, icon: ReactNode) => (
    <button
      onClick={() => setSettings({ drawerLayout: v })}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[12.5px] font-medium transition-all duration-200 ${
        settings.drawerLayout === v ? "bg-white text-black shadow-md" : "text-white/85"
      }`}
    >
      {icon}
      {label}
    </button>
  );
  return (
    <Sheet onClose={onClose}>
      <div className="px-5 pb-6 pt-4">
        <div className="mb-4 text-center text-[17px] font-medium">Edit home screen</div>
        <button
          onClick={onWidgets}
          className="press mb-3 flex w-full items-center gap-4 rounded-3xl px-4 py-3.5 text-left"
          style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--accent) 85%, white), var(--accent))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.4), 0 8px 24px rgba(0,0,0,0.25)" }}
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/25">
            <LayoutDashboard size={22} />
          </span>
          <span className="flex-1">
            <span className="block text-[16px] font-medium">Add widgets</span>
            <span className="block text-[12px] text-white/80">Clock, weather, music, notes and more</span>
          </span>
        </button>
        <div className="flex gap-3">
          <Big icon={<Palette size={22} />} label="Wallpaper" onClick={onWallpaper} />
          <Big icon={<SettingsIcon size={22} />} label="Home settings" onClick={onSettings} />
        </div>
        <div className="mb-2 mt-5 text-[12px] font-medium uppercase tracking-wider text-white/60">App drawer layout</div>
        <div className="glass-soft flex gap-1 rounded-full p-1">
          {seg("vertical", "Vertical", <LayoutGrid size={15} />)}
          {seg("horizontal", "Pages", <Columns3 size={15} />)}
          {seg("scroll", "Scroll", <GalleryHorizontal size={15} />)}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/[0.07] px-4 py-3">
          <div>
            <div className="text-[14px] font-medium">Lock home layout</div>
            <div className="text-[12px] text-white/60">Prevent moving apps by accident</div>
          </div>
          <Toggle on={settings.lockLayout} onChange={(v) => setSettings({ lockLayout: v })} />
        </div>
      </div>
    </Sheet>
  );
}

/* --------------------------------------------------------------- toggle */

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="relative h-[28px] w-[50px] shrink-0 rounded-full transition-colors duration-200"
      style={{ background: on ? "var(--accent)" : "rgba(255,255,255,0.22)" }}
    >
      <span
        className="absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white shadow transition-all duration-200"
        style={{ left: on ? 25 : 3 }}
      />
    </button>
  );
}

/* -------------------------------------------------------- widget picker */

const noopCtx = { openPanel: () => {}, openApp: () => {} };

export function WidgetPicker({ onClose, page, toast }: { onClose: () => void; page: number; toast: (m: string) => void }) {
  const types = Object.keys(WIDGET_META) as WidgetType[];
  return (
    <Sheet onClose={onClose} tall>
      <div className="px-5 pb-2 pt-4">
        <div className="text-[20px] font-medium">Widgets</div>
        <div className="text-[12.5px] text-white/60">Tap a widget to add it to page {page + 1}</div>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-2" style={{ touchAction: "pan-y" }}>
        <div className="grid grid-cols-2 gap-3">
          {types.map((w) => {
            const meta = WIDGET_META[w];
            const natW = meta.full ? 362 : 181;
            const natH = meta.rows * 88;
            const scale = meta.full ? 0.88 : 0.82;
            return (
              <button
                key={w}
                onClick={() => {
                  addWidget(w, page);
                  toast(`${meta.label} added`);
                  onClose();
                }}
                className={`glass-soft glass-btn flex flex-col items-center gap-2 rounded-3xl p-3 text-center ${meta.full ? "col-span-2" : ""}`}
              >
                <div className="pointer-events-none relative overflow-hidden" style={{ width: natW * scale, height: natH * scale }}>
                  <div style={{ width: natW, height: natH, transform: `scale(${scale})`, transformOrigin: "top left", padding: 6 }}>
                    <WidgetBody w={w} ctx={noopCtx} />
                  </div>
                </div>
                <div>
                  <div className="text-[13.5px] font-medium">{meta.label}</div>
                  <div className="text-[11.5px] text-white/55">
                    {meta.desc} · {meta.full ? 4 : 2}×{meta.rows}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}

/* --------------------------------------------------------------- pin pad */

export function PinPad({
  mode,
  title,
  onSuccess,
  onCancel,
}: {
  mode: "create" | "verify";
  title?: string;
  onSuccess: (pin: string) => void;
  onCancel: () => void;
}) {
  const { pin } = useStore();
  const [val, setVal] = useState("");
  const [first, setFirst] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [hint, setHint] = useState("");
  const done = useRef(false);

  const fail = (msg: string) => {
    setShake(true);
    setHint(msg);
    navigator.vibrate?.(40);
    setTimeout(() => {
      setShake(false);
      setVal("");
    }, 420);
  };

  useEffect(() => {
    if (val.length < 4 || done.current) return;
    if (mode === "verify") {
      if (pin && hashPin(val) === pin) {
        done.current = true;
        onSuccess(val);
      } else fail("Wrong PIN, try again");
    } else if (first === null) {
      setTimeout(() => {
        setFirst(val);
        setVal("");
        setHint("");
      }, 160);
    } else if (first === val) {
      done.current = true;
      onSuccess(val);
    } else {
      setFirst(null);
      fail("PINs didn't match — start again");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [val]);

  const press = (d: string) => setVal((v) => (v.length < 4 ? v + d : v));
  const heading =
    title ?? (mode === "verify" ? "Enter PIN" : first === null ? "Create a 4-digit PIN" : "Confirm your PIN");

  return (
    <div className="absolute inset-0 z-[90] flex flex-col items-center justify-center anim-fade" style={{ background: "rgba(5,6,10,0.55)", backdropFilter: "blur(22px)", WebkitBackdropFilter: "blur(22px)" }}>
      <div className="mb-2 grid h-14 w-14 place-items-center rounded-full bg-white/15">
        <ShieldCheck size={26} />
      </div>
      <div className="text-[18px] font-medium">{heading}</div>
      <div className="mt-1 h-5 text-[12.5px] text-red-300">{hint}</div>
      <div className="my-5 flex gap-4" style={{ animation: shake ? "shake 0.4s" : undefined }}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="h-3.5 w-3.5 rounded-full border border-white/70 transition-all"
            style={{ background: i < val.length ? "#fff" : "transparent", transform: i < val.length ? "scale(1.1)" : "scale(1)" }}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-x-5 gap-y-3.5">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} onClick={() => press(d)} className="glass-soft glass-btn grid h-[68px] w-[68px] place-items-center rounded-full text-[28px] font-light">
            {d}
          </button>
        ))}
        <button onClick={onCancel} className="grid h-[68px] w-[68px] place-items-center rounded-full text-[14px] text-white/80 press">
          Cancel
        </button>
        <button onClick={() => press("0")} className="glass-soft glass-btn grid h-[68px] w-[68px] place-items-center rounded-full text-[28px] font-light">
          0
        </button>
        <button onClick={() => setVal((v) => v.slice(0, -1))} aria-label="Delete" className="grid h-[68px] w-[68px] place-items-center rounded-full press">
          <Delete size={24} />
        </button>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- app info */

export function AppInfoSheet({ app, onClose, onOpen }: { app: AppDef; onClose: () => void; onOpen: () => void }) {
  const s = useStore();
  const loc = pinnedLocation(s, app.id);
  const size = 24 + ((app.id.length * 37) % 180);
  return (
    <Sheet onClose={onClose}>
      <div className="px-5 pb-7 pt-5">
        <div className="flex items-center gap-4">
          <AppIcon app={app} size={64} locked={s.locked.includes(app.id)} />
          <div>
            <div className="text-[20px] font-medium">{app.name}</div>
            <div className="text-[12.5px] text-white/60">Version 3.0 · {app.cat}</div>
          </div>
        </div>
        <div className="mt-5 divide-y divide-white/10 rounded-2xl bg-white/[0.07] text-[14px]">
          {[
            ["Storage", `${size} MB`],
            ["On home screen", loc === "dock" ? "Yes · dock" : loc === "home" ? "Yes" : "No"],
            ["App lock", s.locked.includes(app.id) ? "On" : "Off"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between px-4 py-3">
              <span className="text-white/70">{k}</span>
              <span>{v}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-3">
          <button onClick={onOpen} className="press flex-1 rounded-full bg-[var(--accent)] py-3 text-[15px] font-medium">
            Open
          </button>
          <button
            onClick={() => {
              uninstall(app.id);
              onClose();
            }}
            className="glass-soft glass-btn flex-1 rounded-full py-3 text-[15px] font-medium text-red-300"
          >
            Hide app
          </button>
        </div>
      </div>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ toast */

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-36 z-[95] flex justify-center px-6">
      <div key={msg} className="glass-strong anim-pop rounded-full px-5 py-2.5 text-[13.5px] text-white">
        {msg}
      </div>
    </div>
  );
}
