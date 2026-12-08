import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Native } from "../native";

const STEPS = [
  "Long-press an app in the drawer to pin it to your home screen.",
  "Swipe up for all apps. Swipe down for the glass panel; drag up anywhere to close it.",
  "Long-press and drag an app to move it. Long-press empty space for widgets, wallpaper and layouts.",
  "Long-press an app to hide or lock it. Swipe down with two fingers to see hidden apps.",
  "In Settings you can change the theme, gallery wallpaper, phone name and low-end device mode.",
  "Thanks to Raghav Gaur for building this app!",
];

/** shown only on the very first launch */
export function Welcome() {
  const [step, setStep] = useState(() => (localStorage.getItem("welcomed") ? -1 : 0));
  useEffect(() => {
    if (step !== 0) return;
    const t = window.setTimeout(() => setStep(1), 10000);
    return () => window.clearTimeout(t);
  }, [step]);
  if (step < 0) return null;
  const last = step === STEPS.length - 1;
  return (
    <div className="absolute inset-0 z-[90] flex items-end bg-black/40 p-4 pb-10">
      <div className="glass-strong anim-pop w-full rounded-[30px] p-5 text-center">
        <p className="text-[15px] leading-relaxed">{STEPS[step]}</p>
        <button
          className="press mt-4 rounded-full bg-white px-8 py-2 text-[14px] text-black"
          onClick={() => {
            if (!last) return setStep(step + 1);
            localStorage.setItem("welcomed", "1");
            setStep(-1);
            if (Capacitor.isNativePlatform()) Native.keepAlive().catch(() => {});
          }}
        >
          {last ? "Done" : "Next"}
        </button>
      </div>
    </div>
  );
}
