import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Trash2, Pin, PackageX } from "lucide-react";
import { cid, moveItem, pinApp, reorder, uninstall, unpin } from "./store";
import { APP_MAP } from "./data/apps";

export interface DragInfo {
  key: string;
  type: "app" | "widget";
  appId?: string;
  container: string;
  label: string;
  ghost: ReactNode;
}

export interface MenuState extends DragInfo {
  rect: DOMRect;
}

type EdgeHandler = (dir: "left" | "right", info: { container: string; key: string }) => string | void;

interface DragApi {
  begin: (e: React.PointerEvent, info: DragInfo) => void;
  dragKey: string | null;
  dragMoved: boolean;
  menu: MenuState | null;
  closeMenu: () => void;
  wasDragged: () => boolean;
  busy: () => boolean;
  registerEdge: (name: "home" | "drawer", fn: EdgeHandler) => () => void;
  screenRef: React.RefObject<HTMLDivElement | null>;
}

const Ctx = createContext<DragApi | null>(null);
export const useDrag = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDrag outside provider");
  return c;
};

interface Session {
  info: DragInfo;
  container: string;
  started: boolean;
  moved: boolean;
  noDrag: boolean;
  x: number;
  y: number;
  sx: number;
  sy: number;
  w: number;
  h: number;
  rect: DOMRect;
  pid: number;
  timer: number;
  edgeTimer: number;
  edgeDir: string | null;
  lastTarget: string | null;
  hoverC: string | null;
  hoverIdx: number | null;
  zone: string | null;
  raf: number;
}

interface Props {
  lockLayout: boolean;
  vibrate: boolean;
  getPage: () => number;
  onToast: (msg: string) => void;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

const LONG_PRESS = 380;

export function DragProvider({ lockLayout, vibrate, getPage, onToast, className, style, children }: Props) {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const sess = useRef<Session | null>(null);
  const lastDrag = useRef(0);
  const edges = useRef<Partial<Record<"home" | "drawer", EdgeHandler>>>({});
  const [drag, setDrag] = useState<{ info: DragInfo; w: number; h: number } | null>(null);
  const [moved, setMoved] = useState(false);
  const [zone, setZone] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);

  const onMoveRef = useRef<(e: PointerEvent) => void>(() => {});
  const onUpRef = useRef<(e: PointerEvent) => void>(() => {});
  const onCancelRef = useRef<(e: PointerEvent) => void>(() => {});
  const stableMove = useRef((e: PointerEvent) => onMoveRef.current(e)).current;
  const stableUp = useRef((e: PointerEvent) => onUpRef.current(e)).current;
  const stableCancel = useRef((e: PointerEvent) => onCancelRef.current(e)).current;

  // keep latest props accessible from window listeners
  const props = useRef({ lockLayout, vibrate, getPage, onToast });
  props.current = { lockLayout, vibrate, getPage, onToast };

  const place = useCallback(() => {
    const s = sess.current;
    const g = ghostRef.current;
    if (!s || !g) return;
    g.style.transform = `translate3d(${s.x - s.w / 2}px, ${s.y - s.h / 2 - 14}px, 0) scale(1.14)`;
  }, []);

  useLayoutEffect(() => {
    place();
  }, [drag, place]);

  const blockTouch = useCallback((e: TouchEvent) => {
    if (sess.current?.started && e.cancelable) e.preventDefault();
  }, []);

  const hitTest = useCallback(() => {
    const s = sess.current;
    if (!s) return;
    const els = document.elementsFromPoint(s.x, s.y) as HTMLElement[];
    const z = els.find((e) => e.dataset?.dropzone);
    const nextZone = z?.dataset.dropzone ?? null;
    if (nextZone !== s.zone) {
      s.zone = nextZone;
      setZone(nextZone);
    }
    if (nextZone) return;

    const cell = els.find((e) => e.dataset?.key && e.dataset?.cid);
    const cont = els.find((e) => e.dataset?.container);
    const cur = s.container;

    if (cell && cell.dataset.cid === cur) {
      if (cell.dataset.key === s.info.key) {
        s.lastTarget = null;
      } else if (s.lastTarget !== cell.dataset.key) {
        s.lastTarget = cell.dataset.key!;
        reorder(cur, s.info.key, cell.dataset.key!);
      }
      s.hoverC = null;
      return;
    }
    s.lastTarget = null;
    if (cur === cid.drawer) {
      s.hoverC = null;
      return;
    }
    if (cell && cell.dataset.cid) {
      s.hoverC = cell.dataset.cid;
      s.hoverIdx = Number(cell.dataset.index ?? 0);
    } else if (cont) {
      s.hoverC = cont.dataset.container ?? null;
      s.hoverIdx = null;
    } else {
      s.hoverC = null;
    }
  }, []);

  const frame = useCallback(() => {
    const s = sess.current;
    if (!s || !s.moved) return;
    // auto-scroll the drawer while dragging (vertical list = up/down, horizontal strip = left/right)
    if (s.container === cid.drawer) {
      const sc = document.querySelector<HTMLElement>('[data-scroller="drawer"][data-autoscroll]');
      if (sc) {
        const r = sc.getBoundingClientRect();
        let d = 0;
        if (sc.dataset.axis === "x") {
          if (s.x < r.left + 56) d = -Math.min(16, (r.left + 56 - s.x) / 3);
          else if (s.x > r.right - 56) d = Math.min(16, (s.x - (r.right - 56)) / 3);
          if (d) {
            sc.scrollLeft += d;
            hitTest();
          }
        } else {
          if (s.y < r.top + 70) d = -Math.min(14, (r.top + 70 - s.y) / 5);
          else if (s.y > r.bottom - 70) d = Math.min(14, (s.y - (r.bottom - 70)) / 5);
          if (d) {
            sc.scrollTop += d;
            hitTest();
          }
        }
      }
    }
    s.raf = requestAnimationFrame(frame);
  }, [hitTest]);

  const endSession = useCallback(
    (drop: boolean) => {
      const s = sess.current;
      if (!s) return;
      window.clearTimeout(s.timer);
      window.clearTimeout(s.edgeTimer);
      cancelAnimationFrame(s.raf);
      window.removeEventListener("pointermove", stableMove);
      window.removeEventListener("pointerup", stableUp);
      window.removeEventListener("pointercancel", stableCancel);
      window.removeEventListener("touchmove", blockTouch);
      sess.current = null;
      if (s.started) lastDrag.current = performance.now();

      if (drop && s.moved && !s.noDrag) {
        const { key, type } = s.info;
        const appId = s.info.appId;
        if (s.zone === "remove") {
          unpin(key);
          props.current.onToast(type === "app" ? `${APP_MAP[appId!]?.name} removed from home` : "Widget removed");
        } else if (s.zone === "uninstall" && appId) {
          uninstall(appId);
          props.current.onToast(`${APP_MAP[appId]?.name} uninstalled`);
        } else if (s.zone === "pin" && appId) {
          const r = pinApp(appId, props.current.getPage());
          props.current.onToast(r === "ok" ? `${APP_MAP[appId]?.name} pinned to home` : "Already on your home screen");
        } else if (s.hoverC && s.hoverC !== s.container) {
          const ok = moveItem(s.container, s.hoverC, key, s.hoverIdx);
          if (!ok && s.container === cid.drawer) props.current.onToast("Already on your home screen");
        }
      }
      setDrag(null);
      setMoved(false);
      setZone(null);
    },
    [blockTouch, stableMove, stableUp, stableCancel],
  );

  const onMove = useCallback(
    (ev: PointerEvent) => {
      const s = sess.current;
      if (!s || ev.pointerId !== s.pid) return;
      s.x = ev.clientX;
      s.y = ev.clientY;
      const dist = Math.hypot(s.x - s.sx, s.y - s.sy);
      if (!s.started) {
        if (dist > 10) endSession(false); // it's a scroll / swipe, not a long-press
        return;
      }
      if (s.noDrag) return;
      if (ev.cancelable) ev.preventDefault();
      if (!s.moved && dist > 10) {
        s.moved = true;
        setMoved(true);
        setMenu(null);
        s.raf = requestAnimationFrame(frame);
      }
      place();
      if (!s.moved) return;
      hitTest();

      // edge hover → flip page
      const sc = screenRef.current?.getBoundingClientRect();
      if (sc) {
        const dir = s.x < sc.left + 34 ? "left" : s.x > sc.right - 34 ? "right" : null;
        if (dir !== s.edgeDir) {
          window.clearTimeout(s.edgeTimer);
          s.edgeDir = dir;
          if (dir) {
            s.edgeTimer = window.setTimeout(() => {
              const cur = sess.current;
              if (!cur) return;
              const name = cur.container === cid.drawer ? "drawer" : "home";
              const next = edges.current[name]?.(dir, { container: cur.container, key: cur.info.key });
              if (typeof next === "string") cur.container = next;
              cur.edgeDir = null; // allow repeated flips
              cur.edgeTimer = window.setTimeout(() => {
                if (sess.current === cur) {
                  cur.edgeDir = null;
                  onMoveRef.current(new PointerEvent("pointermove", { clientX: cur.x, clientY: cur.y, pointerId: cur.pid }));
                }
              }, 700);
            }, 520);
          }
        }
      }
    },
    [endSession, frame, hitTest, place],
  );

  const onUp = useCallback(
    (ev: PointerEvent) => {
      const s = sess.current;
      if (!s || ev.pointerId !== s.pid) return;
      endSession(true);
    },
    [endSession],
  );
  const onCancel = useCallback(
    (ev: PointerEvent) => {
      const s = sess.current;
      if (!s || ev.pointerId !== s.pid) return;
      endSession(false);
    },
    [endSession],
  );

  onMoveRef.current = onMove;
  onUpRef.current = onUp;
  onCancelRef.current = onCancel;

  const begin = useCallback(
    (e: React.PointerEvent, info: DragInfo) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (sess.current) return;
      const el = e.currentTarget as HTMLElement;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        /* not captured */
      }
      const rect = el.getBoundingClientRect();
      const s: Session = {
        info,
        container: info.container,
        started: false,
        moved: false,
        noDrag: props.current.lockLayout,
        x: e.clientX,
        y: e.clientY,
        sx: e.clientX,
        sy: e.clientY,
        w: rect.width,
        h: rect.height,
        rect,
        pid: e.pointerId,
        timer: 0,
        edgeTimer: 0,
        edgeDir: null,
        lastTarget: null,
        hoverC: null,
        hoverIdx: null,
        zone: null,
        raf: 0,
      };
      sess.current = s;
      s.timer = window.setTimeout(() => {
        if (sess.current !== s) return;
        s.started = true;
        window.addEventListener("touchmove", blockTouch, { passive: false });
        if (props.current.vibrate) navigator.vibrate?.(12);
        setMenu({ ...info, rect });
        if (!s.noDrag) setDrag({ info, w: rect.width, h: rect.height });
      }, LONG_PRESS);
      window.addEventListener("pointermove", stableMove, { passive: false });
      window.addEventListener("pointerup", stableUp);
      window.addEventListener("pointercancel", stableCancel);
    },
    [blockTouch, stableCancel, stableMove, stableUp],
  );

  useEffect(
    () => () => {
      const s = sess.current;
      if (s) {
        window.clearTimeout(s.timer);
        window.clearTimeout(s.edgeTimer);
        cancelAnimationFrame(s.raf);
      }
      window.removeEventListener("pointermove", stableMove);
      window.removeEventListener("pointerup", stableUp);
      window.removeEventListener("pointercancel", stableCancel);
      window.removeEventListener("touchmove", blockTouch);
    },
    [blockTouch, stableCancel, stableMove, stableUp],
  );

  const api = useMemo<DragApi>(
    () => ({
      begin,
      dragKey: drag?.info.key ?? null,
      dragMoved: moved,
      menu,
      closeMenu: () => setMenu(null),
      wasDragged: () => performance.now() - lastDrag.current < 350,
      busy: () => !!sess.current?.started,
      registerEdge: (name, fn) => {
        edges.current[name] = fn;
        return () => {
          if (edges.current[name] === fn) delete edges.current[name];
        };
      },
      screenRef,
    }),
    [begin, drag, moved, menu],
  );

  const src = drag?.info;
  const zones: { id: string; label: string; icon: ReactNode }[] = [];
  if (src && moved) {
    if (src.container === cid.drawer) {
      zones.push({ id: "pin", label: "Pin to home", icon: <Pin size={18} /> });
      zones.push({ id: "uninstall", label: "Uninstall", icon: <PackageX size={18} /> });
    } else {
      zones.push({ id: "remove", label: "Remove", icon: <Trash2 size={18} /> });
      if (src.type === "app") zones.push({ id: "uninstall", label: "Uninstall", icon: <PackageX size={18} /> });
    }
  }

  return (
    <Ctx.Provider value={api}>
      <div ref={screenRef} data-screen className={className} style={style}>
        {children}
        {zones.length > 0 && (
          <div className="absolute inset-x-0 top-9 z-[70] flex justify-center gap-3 px-4 anim-fade pointer-events-none">
            {zones.map((z) => (
              <div
                key={z.id}
                data-dropzone={z.id}
                className={`pointer-events-auto flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-[13px] font-medium transition-all duration-150 ${
                  zone === z.id ? "scale-105 bg-white/90 text-black shadow-xl" : "glass text-white"
                }`}
              >
                {z.icon}
                {z.label}
              </div>
            ))}
          </div>
        )}
      </div>
      {drag &&
        createPortal(
          <div
            ref={ghostRef}
            className="noselect"
            style={{
              position: "fixed",
              left: 0,
              top: 0,
              width: drag.w,
              height: drag.h,
              pointerEvents: "none",
              zIndex: 9999,
              willChange: "transform",
              filter: "drop-shadow(0 14px 18px rgba(0,0,0,0.45))",
              transition: "scale 0.15s",
            }}
          >
            {drag.info.ghost}
          </div>,
          document.body,
        )}
    </Ctx.Provider>
  );
}
