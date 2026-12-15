import { useEffect, useMemo, useRef, useState } from "react";
import { Columns3, GalleryHorizontal, LayoutGrid, Search, X } from "lucide-react";
import { APP_MAP, CATEGORIES } from "../data/apps";
import { cid, DRAWER_LAYOUTS, setSettings, useStore, type DrawerLayout } from "../store";
import { AppCell } from "./AppCell";
import { useDrag } from "../drag";
import { useSwipe } from "../hooks";

interface Props {
  open: boolean;
  focusToken: number;
  onClose: () => void;
  onOpenApp: (id: string, rect: DOMRect) => void;
}

const ROWS_H = 5;

export const LAYOUT_META: Record<DrawerLayout, { label: string; short: string }> = {
  vertical: { label: "Vertical scroll", short: "Vertical" },
  horizontal: { label: "Horizontal pages", short: "Pages" },
  scroll: { label: "Horizontal scroll", short: "Scroll" },
};

export function Drawer({ open, focusToken, onClose, onOpenApp }: Props) {
  const s = useStore();
  const drag = useDrag();
  const { settings } = s;
  const cols = settings.cols;
  const layout = settings.drawerLayout;
  const horizontal = layout === "horizontal"; // snapping pages
  const strip = layout === "scroll"; // free-flowing horizontal strip
  const [prog, setProg] = useState({ w: 1, l: 0 });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [hPage, setHPage] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const iconSize = Math.round(56 * settings.iconScale);

  const ids = useMemo(() => {
    const visible = s.drawerOrder.filter((id) => APP_MAP[id] && !s.hidden.includes(id));
    let list = visible;
    if (category === "Recent") list = list.filter((id) => s.recents.includes(id));
    else if (category !== "All") list = list.filter((id) => APP_MAP[id].cat === category);
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((id) => APP_MAP[id].name.toLowerCase().includes(q));
    return list;
  }, [s.drawerOrder, s.hidden, s.recents, query, category]);

  // focus search when requested from the home search pill
  useEffect(() => {
    if (open && focusToken > 0) {
      const t = setTimeout(() => input.current?.focus(), 360);
      return () => clearTimeout(t);
    }
  }, [open, focusToken]);

  // reset when closed
  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => {
      setQuery("");
      setCategory("All");
      setHPage(0);
      if (scroller.current) {
        scroller.current.scrollTop = 0;
        scroller.current.scrollLeft = 0;
      }
      input.current?.blur();
    }, 380);
    return () => clearTimeout(t);
  }, [open]);

  // reset scroll position when the filter changes
  useEffect(() => {
    if (scroller.current) {
      scroller.current.scrollTop = 0;
      scroller.current.scrollLeft = 0;
    }
    setHPage(0);
    setProg({ w: 1, l: 0 });
  }, [query, layout]);

  const cap = cols * ROWS_H;
  const pageCount = Math.max(1, Math.ceil(ids.length / cap));

  // dragging to the left/right edge flips pages of the horizontal drawer
  useEffect(() => {
    if (!horizontal) return;
    return drag.registerEdge("drawer", (dir) => {
      const sc = scroller.current;
      if (!sc) return;
      const w = sc.clientWidth;
      const cur = Math.round(sc.scrollLeft / w);
      const next = Math.max(0, Math.min(pageCount - 1, cur + (dir === "right" ? 1 : -1)));
      sc.scrollTo({ left: next * w, behavior: "smooth" });
    });
  }, [drag, horizontal, pageCount]);

  const measure = () => {
    const el = scroller.current;
    if (!el || !strip) return;
    const total = Math.max(1, el.scrollWidth);
    setProg({ w: Math.min(1, el.clientWidth / total), l: el.scrollLeft / total });
  };
  // re-measure whenever the strip's content or layout changes
  useEffect(() => {
    if (!strip) return;
    const t = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strip, ids.length, cols, open]);

  const swipe = useSwipe({ onDown: onClose, threshold: 36 });


  return (
    <>
      <div
        className="absolute inset-0 z-30 bg-black/25 transition-opacity duration-300"
        style={{ opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none" }}
        onClick={onClose}
      />
      <div
        className="drawer glass-strong absolute inset-x-0 bottom-0 top-10 z-40 flex flex-col overflow-hidden rounded-t-[38px]"
        style={{
          transform: open ? "translateY(0)" : "translateY(104%)",
          transition: "transform 0.4s cubic-bezier(0.2, 0.85, 0.25, 1), visibility 0s linear " + (open ? "0s" : "0.4s"),
          visibility: open ? "visible" : "hidden",
        }}
        aria-hidden={!open}
      >
        <div {...swipe} className="drawer-head shrink-0 touch-none">
          <button className="mx-auto block px-10 pb-1 pt-3" onClick={onClose} aria-label="Close drawer">
            <div className="h-1 w-9 rounded-full bg-white/45" />
          </button>
          <div className="flex items-center gap-2.5 px-4 pt-2">
            <label className="glass-soft flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full px-4">
              <Search size={19} className="shrink-0 text-white/85" />
              <input
                ref={input}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && ids.length >= 1) {
                    onOpenApp(ids[0], (e.currentTarget as HTMLElement).getBoundingClientRect());
                  }
                }}
                placeholder="Search apps"
                inputMode="search"
                className="min-w-0 flex-1 bg-transparent text-[16px] text-white outline-none placeholder:text-white/65"
              />
              {query && (
                <button onClick={() => setQuery("")} aria-label="Clear" className="grid h-5 w-5 place-items-center rounded-full bg-white/25">
                  <X size={12} />
                </button>
              )}
            </label>
            <button
              onClick={() => setSettings({ drawerLayout: DRAWER_LAYOUTS[(DRAWER_LAYOUTS.indexOf(layout) + 1) % DRAWER_LAYOUTS.length] })}
              className="glass-soft glass-btn grid h-12 w-12 shrink-0 place-items-center rounded-full"
              aria-label={`Layout: ${LAYOUT_META[layout].label}. Tap to change`}
              title={LAYOUT_META[layout].label}
            >
              {layout === "vertical" ? <LayoutGrid size={20} /> : layout === "horizontal" ? <Columns3 size={20} /> : <GalleryHorizontal size={20} />}
            </button>
          </div>
          <div className="drawer-categories no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 pt-1" style={{ touchAction: "pan-x" }}>
            {CATEGORIES.map((name) => (
              <button key={name} onClick={() => setCategory(name)} className="drawer-category shrink-0 rounded-full px-4 py-2 text-[12px] font-medium" style={category === name ? { background: "var(--accent)", color: "#fff", borderColor: "transparent" } : undefined}>
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* app grid */}
        <div
          ref={scroller}
          data-scroller="drawer"
          data-axis={horizontal || strip ? "x" : "y"}
          data-autoscroll={strip || !horizontal ? "" : undefined}
          className="no-scrollbar relative min-h-0 flex-1"
          style={
            horizontal
              ? {
                  overflowX: drag.dragKey ? "hidden" : "auto",
                  overflowY: "hidden",
                  scrollSnapType: drag.dragKey ? "none" : "x mandatory",
                  touchAction: "pan-x",
                  overscrollBehaviorX: "contain",
                }
              : strip
                ? {
                    overflowX: drag.dragKey ? "hidden" : "auto",
                    overflowY: "hidden",
                    touchAction: "pan-x",
                    overscrollBehaviorX: "contain",
                    containerType: "inline-size",
                  }
                : { overflowY: drag.dragKey ? "hidden" : "auto", touchAction: "pan-y", overscrollBehavior: "contain" }
          }
          onScroll={(e) => {
            const el = e.currentTarget;
            if (horizontal) setHPage(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
            else if (strip) measure();
          }}
        >
          {ids.length === 0 ? (
            <div className="grid h-full place-items-center px-8 text-center text-white/70">
              {query ? `No apps found for “${query}”` : "No apps"}
            </div>
          ) : strip ? (
            <div
              data-container={cid.drawer}
              className="grid pt-1"
              style={{
                width: "max-content",
                minWidth: "100%",
                height: "calc(100% - 64px)",
                gridAutoFlow: "column",
                gridTemplateRows: `repeat(${ROWS_H}, minmax(0, 1fr))`,
                gridAutoColumns: `calc(100cqw / ${cols + 0.42})`,
                paddingLeft: 10,
                paddingRight: 24,
              }}
            >
              {ids.map((id, i) => (
                <AppCell
                  key={id}
                  id={id}
                  container={cid.drawer}
                  index={i}
                  size={iconSize}
                  labels
                  locked={s.locked.includes(id)}
                  onOpen={onOpenApp}
                  className="px-1 pt-2"
                />
              ))}
            </div>
          ) : horizontal ? (
            <div
              data-container={cid.drawer}
              className="grid h-full pt-1"
              style={{
                width: `${pageCount * 100}%`,
                gridTemplateColumns: `repeat(${pageCount * cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${ROWS_H}, minmax(0, 1fr))`,
                paddingBottom: 58,
              }}
            >
              {ids.map((id, i) => {
                const p = Math.floor(i / cap);
                const r = Math.floor((i % cap) / cols);
                const c = i % cols;
                return (
                  <AppCell
                    key={id}
                    id={id}
                    container={cid.drawer}
                    index={i}
                    size={iconSize}
                    labels
                    locked={s.locked.includes(id)}
                    onOpen={onOpenApp}
                    className="px-1 pt-2"
                    style={{ gridColumn: p * cols + c + 1, gridRow: r + 1, scrollSnapAlign: c === 0 && r === 0 ? "start" : undefined }}
                  />
                );
              })}
            </div>
          ) : (
            <div
              data-container={cid.drawer}
              className="grid gap-y-3.5 px-3 pb-24 pt-1"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            >
              {ids.map((id, i) => (
                <AppCell
                  key={id}
                  id={id}
                  container={cid.drawer}
                  index={i}
                  size={iconSize}
                  labels
                  locked={s.locked.includes(id)}
                  onOpen={onOpenApp}
                />
              ))}
            </div>
          )}
        </div>

        {strip && ids.length > 0 && prog.w < 0.999 && (
          <div className="pointer-events-none absolute inset-x-10 bottom-12">
            <div className="scroll-track">
              <div className="scroll-thumb" style={{ width: `${prog.w * 100}%`, transform: `translateX(${(prog.l / prog.w) * 100}%)` }} />
            </div>
          </div>
        )}

        {horizontal && ids.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-11 flex justify-center gap-1.5">
            {Array.from({ length: pageCount }).map((_, i) => (
              <span
                key={i}
                className="h-[6px] rounded-full bg-white transition-all"
                style={{ width: i === hPage ? 16 : 6, opacity: i === hPage ? 0.95 : 0.4 }}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
