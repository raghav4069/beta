import { useEffect, useRef, useState, createContext, useContext } from "react";

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

export interface BatteryInfo {
  level: number;
  charging: boolean;
}

/** Real battery where the browser exposes it, otherwise a calm simulated value. */
export function useBattery(): BatteryInfo {
  const [b, setB] = useState<BatteryInfo>({ level: 82, charging: false });
  useEffect(() => {
    let battery: any;
    let dead = false;
    const read = () => {
      if (battery && !dead) setB({ level: Math.round(battery.level * 100), charging: battery.charging });
    };
    const nav = navigator as any;
    if (nav.getBattery) {
      nav
        .getBattery()
        .then((bt: any) => {
          battery = bt;
          read();
          bt.addEventListener("levelchange", read);
          bt.addEventListener("chargingchange", read);
        })
        .catch(() => {});
    }
    return () => {
      dead = true;
      if (battery) {
        battery.removeEventListener("levelchange", read);
        battery.removeEventListener("chargingchange", read);
      }
    };
  }, []);
  return b;
}

export const fmtTime = (d: Date, withSeconds = false) =>
  d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: withSeconds ? "2-digit" : undefined, hour12: false });

export const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/* ----------------------------------------------------------------- swipe */

interface SwipeOpts {
  onUp?: () => void;
  onDown?: () => void;
  onLeft?: () => void;
  onRight?: () => void;
  threshold?: number;
}

/** Simple release-based swipe detection; returns pointer handlers. Works with mouse + touch (window-level release). */
export function useSwipe(opts: SwipeOpts) {
  const o = useRef(opts);
  o.current = opts;
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const s = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() };
      const cleanup = () => {
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cleanup);
      };
      const up = (ev: PointerEvent) => {
        if (ev.pointerId !== s.id) return;
        cleanup();
        const dx = ev.clientX - s.x;
        const dy = ev.clientY - s.y;
        const th = o.current.threshold ?? 40;
        const T = performance.now() - s.t < 300 ? th * 0.6 : th;
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > T) (dy < 0 ? o.current.onUp : o.current.onDown)?.();
        else if (Math.abs(dx) > T) (dx < 0 ? o.current.onLeft : o.current.onRight)?.();
      };
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cleanup);
    },
  };
}

/* ------------------------------------------------------------------ back */

type BackHandler = () => boolean | void;
export interface BackApi {
  push: (h: BackHandler) => () => void;
}
export const BackContext = createContext<BackApi>({ push: () => () => {} });

/** Register a handler that runs when the user goes "back". Return true when it consumed the event. */
export function useBack(handler: BackHandler | null) {
  const api = useContext(BackContext);
  const h = useRef(handler);
  h.current = handler;
  const active = !!handler;
  useEffect(() => {
    if (!active) return;
    return api.push(() => h.current?.());
  }, [active, api]);
}
