import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { Native } from "./native";
import { Welcome } from "./components/Welcome";
import { DragProvider, useDrag } from "./drag";
import { Home } from "./components/Home";
import { Drawer } from "./components/Drawer";
import { QuickPanel } from "./components/QuickPanel";
import { StatusBar } from "./components/StatusBar";
import { AppIcon } from "./components/AppIcon";
import { AppInfoSheet, ContextMenuLayer, HomeEditMenu, PinPad, Sheet, Toast, WidgetPicker } from "./components/Overlays";
import { APP_MAP } from "./data/apps";
import { ACCENTS, getWallpaper } from "./data/wallpapers";
import { noteRecent, setPin, toggleLock, unhide, useStore } from "./store";
import { BackContext, useSwipe, type BackApi } from "./hooks";
import { Calculator } from "./apps/Calculator";
import { ClockApp } from "./apps/ClockApp";
import { CalendarApp } from "./apps/CalendarApp";
import { Credits } from "./apps/Credits";
import { Generic } from "./apps/Generic";
import { SettingsApp, type SettingsPage } from "./apps/Settings";

type Win = { id: string; ox: number; oy: number; closing: boolean; settingsPage?: SettingsPage };
type PinDialog = { mode: "create" | "verify"; title?: string; fixedPin?: string; onSuccess: (pin: string) => void };

export default function App() {
  const s = useStore();
  const pageRef = useRef(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);

  const showToast = useCallback((m: string) => {
    setToast(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  // theme variables
  useEffect(() => {
    const r = document.documentElement.style;
    document.documentElement.dataset.theme = s.settings.theme;
    document.documentElement.toggleAttribute("data-low", s.settings.lowEnd);
    document.documentElement.toggleAttribute("data-game", s.settings.gameMode);
    document.documentElement.dataset.mode = s.settings.mode;
    r.setProperty("--blur", `${s.settings.blur}px`);
    r.setProperty("--tint", String(s.settings.tint));
    r.setProperty("--accent", ACCENTS.find((a) => a.id === s.settings.accent)?.color ?? "#3e91ff");
  }, [s.settings.mode, s.settings.theme, s.settings.lowEnd, s.settings.gameMode, s.settings.blur, s.settings.tint, s.settings.accent]);

  const wp = getWallpaper(s.settings.wallpaper);

  return (
    <div className="relative grid h-dvh w-full place-items-center overflow-hidden bg-[#07080c] sm:p-4">
      {/* desktop ambience */}
      <div className="pointer-events-none absolute inset-0 hidden opacity-60 sm:block" style={{ background: s.settings.customWallpaper ? `center / cover no-repeat url("${s.settings.customWallpaper}")` : wp.css, filter: "blur(80px) saturate(1.4)", transform: "scale(1.4)" }} />
      <div className="pointer-events-none absolute inset-0 hidden bg-black/50 sm:block" />

      <div className="relative h-full w-full sm:h-[min(852px,calc(100dvh-32px))] sm:min-h-[600px] sm:w-[392px] sm:rounded-[56px] sm:bg-[#14161c] sm:p-2 sm:shadow-[0_30px_80px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.12)]">
        <DragProvider
          lockLayout={s.settings.lockLayout}
          vibrate={s.settings.vibrate}
          getPage={() => pageRef.current}
          onToast={showToast}
          className="noselect relative h-full w-full overflow-hidden bg-black sm:rounded-[48px]"
        >
          <Launcher pageRef={pageRef} toast={showToast} />
          <Welcome />
          <Toast msg={toast} />
          {/* brightness dimmer */}
          <div className="pointer-events-none absolute inset-0 z-[100] bg-black transition-opacity" style={{ opacity: ((100 - s.quick.brightness) / 100) * 0.5 }} />
          {/* punch-hole camera */}
          <div className="pointer-events-none absolute left-1/2 top-3 z-[101] hidden h-[11px] w-[11px] -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10 sm:block" />
        </DragProvider>
      </div>
    </div>
  );
}

/* ====================================================================== */

function Launcher({ pageRef, toast }: { pageRef: React.MutableRefObject<number>; toast: (m: string) => void }) {
  const s = useStore();
  const drag = useDrag();
  const wp = getWallpaper(s.settings.wallpaper);

  const [page, setPageState] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelMode, setPanelMode] = useState<"control" | "notifications">("control");
  const [win, setWin] = useState<Win | null>(null);
  const [overlay, setOverlay] = useState<null | "edit" | "widgets" | "recents" | "hidden">(null);
  const [pinDialog, setPinDialog] = useState<PinDialog | null>(null);
  const [infoId, setInfoId] = useState<string | null>(null);

  const setPage = useCallback(
    (p: number) => {
      pageRef.current = p;
      setPageState(p);
    },
    [pageRef],
  );

  /* ---- back stack ---- */
  const handlers = useRef<(() => boolean | void)[]>([]);
  const backApi = useMemo<BackApi>(
    () => ({
      push: (h) => {
        handlers.current.push(h);
        return () => {
          handlers.current = handlers.current.filter((x) => x !== h);
        };
      },
    }),
    [],
  );

  /* ---- app launching ---- */
  const screenOrigin = (rect?: DOMRect) => {
    const sc = drag.screenRef.current?.getBoundingClientRect();
    if (!sc || !rect) return { ox: (sc?.width ?? 390) / 2, oy: (sc?.height ?? 800) / 2 };
    return { ox: rect.left - sc.left + rect.width / 2, oy: rect.top - sc.top + rect.height / 2 };
  };

  const launch = useCallback(
    (id: string, rect?: DOMRect, settingsPage?: SettingsPage) => {
      const { ox, oy } = screenOrigin(rect);
      noteRecent(id);
      drag.closeMenu();
      setOverlay(null);
      setPanelOpen(false);
      setDrawerOpen(false);
      setInfoId(null);
      if (id.includes(".")) {
        setWin(null);
        Native.open({ id }).catch(() => toast("Can't open this app"));
      } else setWin({ id, ox, oy, closing: false, settingsPage });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drag, toast],
  );

  const openApp = useCallback(
    (key: string, rect?: DOMRect) => {
      const id = APP_MAP[key] ? key : Object.keys(APP_MAP).find((k) => k.includes(key));
      if (!id) return toast("App not found on this phone");
      const st = s;
      if (st.pin && st.locked.includes(id)) {
        drag.closeMenu();
        setPinDialog({ mode: "verify", title: `Unlock ${APP_MAP[id].name}`, onSuccess: () => (setPinDialog(null), launch(id, rect)) });
      } else launch(id, rect);
    },
    [s, drag, launch, toast],
  );

  const closeApp = useCallback(() => {
    setWin((w) => (w && !w.closing ? { ...w, closing: true } : w));
    window.setTimeout(() => setWin((w) => (w?.closing ? null : w)), 260);
  }, []);

  const openDrawer = useCallback((focus = false) => {
    setDrawerOpen(true);
    if (focus) setFocusToken((t) => t + 1);
  }, []);

  const goBack = useCallback(() => {
    if (pinDialog) return setPinDialog(null);
    if (drag.menu) return drag.closeMenu();
    if (infoId) return setInfoId(null);
    if (overlay) return setOverlay(null);
    if (panelOpen) return setPanelOpen(false);
    for (let i = handlers.current.length - 1; i >= 0; i--) if (handlers.current[i]()) return;
    if (win) return closeApp();
    if (drawerOpen) return setDrawerOpen(false);
    if (page > 0) setPage(0);
  }, [pinDialog, drag, infoId, overlay, panelOpen, win, drawerOpen, page, closeApp, setPage]);

  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") goBackRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---- two-finger swipe down: hidden apps (PIN protected when a PIN exists) ---- */
  const two = useRef<number | null>(null);
  const showHidden = () => {
    drag.closeMenu();
    setPanelOpen(false);
    setDrawerOpen(false);
    setPinDialog({ mode: "verify", title: "Hidden apps", fixedPin: "090807", onSuccess: () => (setPinDialog(null), setOverlay("hidden")) });
  };
  const showRef = useRef(showHidden);
  showRef.current = showHidden;
  useEffect(() => {
    const y = (e: TouchEvent) => (e.touches[0].clientY + e.touches[1].clientY) / 2;
    const start = (e: TouchEvent) => { if (e.touches.length === 2) two.current = y(e); };
    const move = (e: TouchEvent) => {
      if (two.current === null || e.touches.length !== 2 || y(e) - two.current < 70) return;
      two.current = null;
      window.addEventListener("touchend", () => window.setTimeout(() => showRef.current(), 60), { once: true });
    };
    window.addEventListener("touchstart", start, { passive: true, capture: true });
    window.addEventListener("touchmove", move, { passive: true, capture: true });
    return () => {
      window.removeEventListener("touchstart", start, true);
      window.removeEventListener("touchmove", move, true);
    };
  }, []);

  /* ---- lock / unlock ---- */
  const requestLock = useCallback(
    (id: string) => {
      const locked = s.locked.includes(id);
      if (locked) {
        setPinDialog({
          mode: "verify",
          title: `Unlock ${APP_MAP[id].name}`,
          onSuccess: () => {
            toggleLock(id);
            setPinDialog(null);
            toast(`${APP_MAP[id].name} unlocked`);
          },
        });
      } else if (!s.pin) {
        setPinDialog({
          mode: "create",
          onSuccess: (pin) => {
            setPin(pin);
            toggleLock(id);
            setPinDialog(null);
            toast(`${APP_MAP[id].name} is locked`);
          },
        });
      } else {
        toggleLock(id);
        toast(`${APP_MAP[id].name} is locked`);
      }
    },
    [s.locked, s.pin, toast],
  );

  const createPin = useCallback(
    (done: () => void) =>
      setPinDialog({
        mode: "create",
        onSuccess: (pin) => {
          setPin(pin);
          setPinDialog(null);
          done();
        },
      }),
    [],
  );

  /* ---- navigation ---- */
  const edgeBack = useSwipe({ onRight: goBack, threshold: 50 });
  const controlSwipe = useSwipe({ onDown: () => { setPanelMode("control"); setPanelOpen(true); }, threshold: 20 });
  const notificationSwipe = useSwipe({ onDown: () => { setPanelMode("notifications"); setPanelOpen(true); }, threshold: 20 });
  const navPad = 10;
  const widgetCtx = useMemo(() => ({ openPanel: () => setPanelOpen(true), openApp: (id: string) => openApp(id) }), [openApp]);
  const busy = drawerOpen || panelOpen || !!win || !!overlay || !!pinDialog || !!infoId;

  const wpBlur = drawerOpen || !!win || overlay === "edit" || overlay === "widgets";

  return (
    <BackContext.Provider value={backApi}>
      {/* wallpaper */}
      <div
        className="absolute inset-0 transition-transform duration-300"
        style={s.settings.customWallpaper ? { backgroundImage:`url("${s.settings.customWallpaper}")`, backgroundSize:"cover", backgroundPosition:"center", transform: wpBlur ? "scale(1.08)" : "scale(1.0)" } : { background: wp.css, transform: wpBlur ? "scale(1.08)" : "scale(1.0)" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/30" />

      {/* home */}
      <div
        className="absolute inset-0 transition-[transform,opacity] duration-300"
        style={{ transform: drawerOpen ? "scale(0.94)" : "scale(1)", opacity: drawerOpen ? 0 : 1 }}
      >
        <Home
          page={page}
          setPage={setPage}
          navPad={navPad}
          ctx={widgetCtx}
          onOpenApp={openApp}
          onOpenDrawer={openDrawer}
          onOpenPanel={() => setPanelOpen(true)}
          onLongPressEmpty={() => setOverlay("edit")}
          blocked={busy}
        />
      </div>

      <Drawer open={drawerOpen} focusToken={focusToken} onClose={() => setDrawerOpen(false)} onOpenApp={openApp} />

      {/* app window */}
      {win && (
        <div
          key={win.id}
          className={`absolute inset-0 z-[45] overflow-hidden ${win.closing ? "anim-win-close" : "anim-win-open"}`}
          style={{ transformOrigin: `${win.ox}px ${win.oy}px` }}
        >
          <div className="absolute inset-0" style={{ background: wp.css, filter: "brightness(0.55)" }} />
          <div className="absolute inset-0 bg-[rgba(8,10,16,0.22)]" />
          <div className="relative h-full w-full">
            <AppBody id={win.id} settingsPage={win.settingsPage} onCreatePin={createPin} toast={toast} />
          </div>
        </div>
      )}

      <QuickPanel
        open={panelOpen}
        mode={panelMode}
        onClose={() => setPanelOpen(false)}
        onSettings={() => launch("settings")}
        onOpenApp={(id) => openApp(id)}
      />

      {/* status bar (always on top, pull down for panel) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[60] h-20"><StatusBar /></div>
      <div className="absolute left-0 top-0 z-[61] h-12 w-1/2 touch-none" {...controlSwipe} aria-label="Swipe down for Control Centre" />
      <div className="absolute right-0 top-0 z-[61] h-12 w-1/2 touch-none" {...notificationSwipe} aria-label="Swipe down for notifications" />

      {/* menus / sheets */}
      <ContextMenuLayer onOpen={openApp} onInfo={(id) => (drag.closeMenu(), setInfoId(id))} onLockRequest={requestLock} getPage={() => pageRef.current} toast={toast} />
      {overlay === "edit" && (
        <HomeEditMenu
          onClose={() => setOverlay(null)}
          onWidgets={() => setOverlay("widgets")}
          onWallpaper={() => launch("settings", undefined, "wallpaper")}
          onSettings={() => launch("settings", undefined, "homescreen")}
        />
      )}
      {overlay === "widgets" && <WidgetPicker onClose={() => setOverlay(null)} page={page} toast={toast} />}
      {overlay === "recents" && <RecentsSheet onClose={() => setOverlay(null)} onOpen={(id) => openApp(id)} />}
      {overlay === "hidden" && (
        <div className="absolute inset-0 z-[82] flex flex-col anim-page bg-black text-white">
          <div className="flex shrink-0 items-center gap-3 px-5 pb-4 pt-14">
            <button onClick={() => setOverlay(null)} className="glass-soft grid h-11 w-11 place-items-center rounded-full" aria-label="Back"><X size={20} /></button>
            <div><div className="text-[24px] font-semibold">Hidden folder</div><div className="text-[12px] text-white/55">Private space · PIN verified</div></div>
          </div>
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-10" style={{touchAction:"pan-y"}}>
            <div className="grid grid-cols-3 gap-4">
              <button onClick={() => toast("Dikshu Sharma")} className="flex flex-col items-center gap-2 rounded-3xl bg-white/[0.07] p-4">
                <div className="grid h-16 w-16 place-items-center rounded-[22px] bg-gradient-to-br from-pink-300/40 to-violet-400/30 text-2xl">D</div>
                <span className="text-center text-[12px]">Dikshu Sharma</span>
              </button>
              {s.hidden.filter((id) => APP_MAP[id]).map((id) => (
                <div key={id} className="flex flex-col items-center gap-2 rounded-3xl bg-white/[0.07] p-3">
                  <button onClick={() => openApp(id)} className="flex flex-col items-center gap-2">
                    <AppIcon app={APP_MAP[id]} size={56} />
                    <span className="text-center text-[12px]">{APP_MAP[id].name}</span>
                  </button>
                  <button onClick={() => unhide(id)} className="text-[11px] text-white/50">Unhide</button>
                </div>
              ))}
            </div>
            {s.hidden.length === 0 && <div className="mt-8 text-center text-[13px] text-white/45">Long-press an app and choose Hide app.</div>}
          </div>
        </div>
      )}
      {infoId && APP_MAP[infoId] && <AppInfoSheet app={APP_MAP[infoId]} onClose={() => setInfoId(null)} onOpen={() => openApp(infoId)} />}
      {pinDialog && <PinPad mode={pinDialog.mode} title={pinDialog.title} fixedPin={pinDialog.fixedPin} onSuccess={pinDialog.onSuccess} onCancel={() => setPinDialog(null)} />}

      {/* no nav bar: swipe from the left edge, or use the phone's own Back */}
      <div className="absolute inset-y-24 left-0 z-[64] w-4 touch-none" {...edgeBack} />
    </BackContext.Provider>
  );
}

/* ---------------------------------------------------------------- bodies */

function AppBody({ id, settingsPage, onCreatePin, toast }: { id: string; settingsPage?: SettingsPage; onCreatePin: (d: () => void) => void; toast: (m: string) => void }) {
  switch (id) {
    case "calculator":
      return <Calculator />;
    case "clock":
      return <ClockApp />;
    case "calendar":
      return <CalendarApp />;
    case "settings":
      return (
        <div className="settings-root relative h-full">
          <SettingsApp initial={settingsPage} onCreatePin={onCreatePin} toast={toast} />
        </div>
      );
    case "credits":
      return <Credits />;
    default:
      return <Generic app={APP_MAP[id]} />;
  }
}

function RecentsSheet({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const s = useStore();
  const ids = s.recents.filter((id) => APP_MAP[id] && !s.hidden.includes(id));
  return (
    <Sheet onClose={onClose}>
      <div className="px-5 pb-7 pt-4">
        <div className="mb-3 text-[18px] font-medium">Recent apps</div>
        {ids.length === 0 ? (
          <div className="py-8 text-center text-[14px] text-white/55">No recent apps</div>
        ) : (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1" style={{ touchAction: "pan-x" }}>
            {ids.map((id) => (
              <button key={id} onClick={() => onOpen(id)} className="glass-soft glass-btn flex w-[104px] shrink-0 flex-col items-center gap-2 rounded-3xl px-2 py-4">
                <AppIcon app={APP_MAP[id]} size={52} />
                <span className="w-full truncate text-center text-[12px]">{APP_MAP[id].name}</span>
              </button>
            ))}
          </div>
        )}
        <button onClick={onClose} className="glass-soft glass-btn mx-auto mt-4 flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px]">
          <X size={14} /> Close
        </button>
      </div>
    </Sheet>
  );
}
