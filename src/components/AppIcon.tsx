import { Lock } from "lucide-react";
import type { AppDef } from "../data/apps";

interface Props {
  app: AppDef;
  size?: number;
  locked?: boolean;
  className?: string;
}

/** One UI style squircle icon. */
export function AppIcon({ app, size = 56, locked, className = "" }: Props) {
  const Icon = app.Icon;
  return (
    <div
      className={`relative grid shrink-0 place-items-center ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: "var(--icon-r)",
        background: app.bg,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28), 0 3px 10px rgba(0,0,0,0.25)",
      }}
    >
      {app.node ? app.node(size) : Icon ? <Icon size={size * 0.52} color={app.fg ?? "#fff"} strokeWidth={2.2} fill={app.id === "youtube" ? "#fff" : "none"} /> : null}
      {locked && (
        <span
          className="absolute -right-1 -top-1 grid place-items-center rounded-full bg-black/70 ring-1 ring-white/30"
          style={{ width: size * 0.34, height: size * 0.34 }}
        >
          <Lock size={size * 0.2} color="#fff" />
        </span>
      )}
    </div>
  );
}
