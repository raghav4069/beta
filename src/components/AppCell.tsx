import type { CSSProperties } from "react";
import { APP_MAP } from "../data/apps";
import { AppIcon } from "./AppIcon";
import { useDrag } from "../drag";

interface Props {
  id: string;
  container: string;
  index: number;
  size: number;
  labels: boolean;
  locked: boolean;
  onOpen: (id: string, rect: DOMRect) => void;
  style?: CSSProperties;
  className?: string;
  labelClass?: string;
}

/** A draggable, long-pressable app icon used by home, dock and drawer. */
export function AppCell({ id, container, index, size, labels, locked, onOpen, style, className = "", labelClass = "" }: Props) {
  const app = APP_MAP[id];
  const drag = useDrag();
  if (!app) return null;
  const key = `a:${id}`;
  const lifted = drag.dragKey === key;
  return (
    <div
      data-key={key}
      data-cid={container}
      data-index={index}
      className={`app-cell noselect flex min-w-0 flex-col items-center justify-start gap-1 ${className}`}
      style={{ ...style, opacity: lifted && drag.dragMoved ? 0.25 : 1, transition: "opacity 0.15s" }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) =>
        drag.begin(e, {
          key,
          type: "app",
          appId: id,
          container,
          label: app.name,
          ghost: (
            <div className="flex h-full w-full flex-col items-center justify-start gap-1">
              <AppIcon app={app} size={size} locked={locked} />
            </div>
          ),
        })
      }
      onClick={(e) => {
        if (drag.wasDragged()) return;
        onOpen(id, (e.currentTarget.firstElementChild as HTMLElement).getBoundingClientRect());
      }}
    >
      <div className="press">
        <AppIcon app={app} size={size} locked={locked} />
      </div>
      {labels && (
        <span
          className={`w-full truncate px-0.5 text-center text-[11.5px] font-normal leading-tight text-white ${labelClass}`}
          style={{ textShadow: "0 1px 4px rgba(0,0,0,0.6)" }}
        >
          {app.name}
        </span>
      )}
    </div>
  );
}
