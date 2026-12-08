import type { AppDef } from "../data/apps";
import { AppIcon } from "../components/AppIcon";

export function Generic({ app }: { app: AppDef }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden px-8 text-center">
      <div className="absolute -top-20 h-72 w-72 rounded-full opacity-40 blur-3xl" style={{ background: app.bg }} />
      <div className="relative anim-pop">
        <AppIcon app={app} size={104} />
      </div>
      <div className="relative mt-6 text-[26px] font-light">{app.name}</div>
      <div className="relative mt-2 max-w-[260px] text-[13.5px] leading-relaxed text-white/60">
        Real apps open only in the installed Android APK, not in the browser preview.
      </div>
      <div className="glass relative mt-6 rounded-full px-5 py-2 text-[12px] text-white/75">{app.cat}</div>
    </div>
  );
}
