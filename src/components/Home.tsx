import { useCallback, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { cid, DOCK_MAX, getState, isHome, moveItem, MAX_PAGES, useStore } from "../store";
import { AppCell } from "./AppCell";
import { WidgetCell, type WidgetCtx } from "./widgets";
import { useDrag } from "../drag";

interface Props {
  page: number;
  setPage: (p: number) => void;
  navPad: number;
  ctx: WidgetCtx;
  onOpenApp: (id: string, rect: DOMRect) => void;
  onOpenDrawer: (focusSearch?: boolean) => void;
  onOpenPanel: (startX: number) => void;
  onLongPressEmpty: () => void;
  blocked: boolean;
}

export function Home({ page, setPage, navPad, ctx, onOpenApp, onOpenDrawer, onOpenPanel, onLongPressEmpty, blocked }: Props) {
  const s = useStore();
  const drag = useDrag();
  const { settings } = s;
  const cols = settings.cols;
  const iconSize = Math.round(56 * settings.iconScale);
  const pages = s.home;
  const [offset, setOffset] = useState(0);
  const [swiping, setSwiping] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);

  const pageRef = useRef(page);
  pageRef.current = page;
  const pagesLen = useRef(pages.length);
  pagesLen.current = pages.length;
  const live = useRef({ blocked, onOpenDrawer, onOpenPanel, onLongPressEmpty, setPage });
  live.current = { blocked, onOpenDrawer, onOpenPanel, onLongPressEmpty, setPage };

  // keep page index valid when pages disappear
  useEffect(() => {
    if (page > pages.length - 1) setPage(Math.max(0, pages.length - 1));
  }, [pages.length, page, setPage]);

  // dragging an item to the screen edge flips the page (and carries the item with it)
  useEffect(
    () =>
      drag.registerEdge("home", (dir, info) => {
        const cur = pageRef.current;
        let target = dir === "right" ? cur + 1 : cur - 1;
        if (target < 0) return;
        if (target >= pagesLen.current) {
          if (!isHome(info.container) || target >= MAX_PAGES) return;
        }
        if (isHome(info.container)) {
          // don't spawn a new page for a lone item sitting on the last page
          const st = getState();
          if (target >= st.home.length && st.home[cur].length <= 1) return;
          moveItem(info.container, cid.home(target), info.key, null);
          const loc = getState().home.findIndex((pg) => pg.some((i) => i.k === info.key));
          if (loc >= 0) {
            live.current.setPage(loc);
            return cid.home(loc);
          }
          return;
        }
        live.current.setPage(target);
      }),
    [drag],
  );

  /* ---- gestures: page swipe, swipe up (drawer), swipe down (panel), long-press empty space ---- */
  const onDown = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY, t: performance.now() };
    const target = e.target as HTMLElement;
    if (target.closest("[data-key]") || target.closest("button, input, textarea, [data-nodrag]")) return;
    const onCell = false;
    let axis: "x" | "y" | null = null;
    let longFired = false;
    const timer = window.setTimeout(() => {
      if (!onCell && !axis && !live.current.blocked) {
        longFired = true;
        navigator.vibrate?.(10);
        live.current.onLongPressEmpty();
      }
    }, 450);

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!axis && Math.max(Math.abs(dx), Math.abs(dy)) > 10) {
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        window.clearTimeout(timer);
      }
      if (axis && ev.cancelable && (live.current.blocked || dragBusy())) return;
      if (axis === "x" && !dragBusy()) {
        const p = pageRef.current;
        const atEdge = (p === 0 && dx > 0) || (p === pagesLen.current - 1 && dx < 0);
        setSwiping(true);
        setOffset(atEdge ? dx * 0.3 : dx);
      }
    };
    const dragBusy = () => drag.busy();
    const up = (ev: PointerEvent) => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      setSwiping(false);
      setOffset(0);
      // BUGFIX: the drag session ends (and stamps `wasDragged`) before this handler runs, so without
      // this check dropping an icon would also trigger a page swipe / open the drawer / pull the panel.
      if (longFired || dragBusy() || drag.wasDragged() || live.current.blocked) return;
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      const fast = performance.now() - start.t < 280;
      if (axis === "x") {
        const th = fast ? 30 : 70;
        const p = pageRef.current;
        if (dx < -th && p < pagesLen.current - 1) live.current.setPage(p + 1);
        else if (dx > th && p > 0) live.current.setPage(p - 1);
      } else if (axis === "y") {
        const th = fast ? 28 : 60;
        if (dy < -th) live.current.onOpenDrawer(false);
        else if (dy > th) live.current.onOpenPanel(start.x);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }, [drag]);

  const hasApps = pages.some((pg) => pg.some((i) => i.t === "app"));

  return (
    <div className="absolute inset-0 flex flex-col pt-9" style={{ paddingBottom: navPad }}>
      {/* pager */}
      <div ref={viewport} className="relative min-h-0 flex-1 overflow-hidden" style={{ touchAction: "none" }} onPointerDown={onDown}>
        <div
          className="flex h-full"
          style={{
            transform: `translateX(calc(${-page * 100}% + ${offset}px))`,
            transition: swiping ? "none" : "transform 0.38s cubic-bezier(0.2, 0.85, 0.25, 1)",
          }}
        >
          {pages.map((pg, p) => (
            <div key={p} className="h-full w-full shrink-0 px-3.5 pt-1">
              <div
                data-container={cid.home(p)}
                className="grid h-full content-start"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: "88px", gridAutoFlow: "row dense" }}
              >
                {pg.map((it, i) =>
                  it.t === "app" ? (
                    <AppCell
                      key={it.k}
                      id={it.id}
                      container={cid.home(p)}
                      index={i}
                      size={iconSize}
                      labels={settings.labels}
                      locked={s.locked.includes(it.id)}
                      onOpen={onOpenApp}
                      className="pt-1.5"
                    />
                  ) : (
                    <WidgetCell key={it.k} k={it.k} w={it.w} container={cid.home(p)} index={i} cols={cols} ctx={ctx} />
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
        {!hasApps && page === 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 px-8 text-center text-[13.5px] text-white/85" style={{ textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
            
          </div>
        )}
      </div>

      {/* dots */}
      <div className="flex h-5 items-center justify-center gap-1.5">
        {pages.length > 1 &&
          pages.map((_, i) => (
            <button
              key={i}
              aria-label={`Page ${i + 1}`}
              onClick={() => setPage(i)}
              className="rounded-full bg-white transition-all"
              style={{ width: i === page ? 16 : 6, height: 6, opacity: i === page ? 0.95 : 0.4 }}
            />
          ))}
      </div>

      {/* search pill */}
      <button
        onClick={() => onOpenDrawer(true)}
        className="search-bar glass press mx-3.5 mb-2.5 flex h-[52px] items-center gap-3 rounded-full px-5 text-left"
      >
        <Search size={20} className="text-white drop-shadow" />
        <span className="text-[16px] text-white/85" style={{ textShadow: "0 1px 6px rgba(0,0,0,0.35)" }}>Search apps</span>
      </button>

      {/* dock */}
      <div className="dock-tray glass mx-3.5 mb-2 flex h-[84px] items-center rounded-[34px] px-3">
        <div data-container={cid.dock} className="flex min-w-0 flex-1 items-center">
          {s.dock.map((id, i) => (
            <AppCell
              key={id}
              id={id}
              container={cid.dock}
              index={i}
              size={Math.round(54 * settings.iconScale)}
              labels={false}
              locked={s.locked.includes(id)}
              onOpen={onOpenApp}
              className="flex-1 py-2"
            />
          ))}
          {s.dock.length === 0 && <div className="flex-1 text-center text-xs text-white/60">Drop apps here</div>}
          {Array.from({ length: s.dock.length === 0 ? 0 : DOCK_MAX - s.dock.length }).map((_, i) => (
            <div key={`e${i}`} className="flex-1" />
          ))}
        </div>
        <button onClick={() => onOpenDrawer(false)} aria-label="App drawer" className="press grid h-[54px] w-[64px] shrink-0 place-items-center">
          <div className="grid grid-cols-3 gap-[3.5px]">
            {Array.from({ length: 9 }).map((_, i) => (
              <span key={i} className="h-[6px] w-[6px] rounded-[2px] bg-white" />
            ))}
          </div>
        </button>
      </div>
    </div>
  );
}
