import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { setSettings, styleHome, useStore, type Theme } from "../store";

function pickFromGallery() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.hidden = true;
  document.body.appendChild(input);
  input.onchange = async () => {
    const file = input.files?.[0];
    input.remove();
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = bmp.width * k;
      c.height = bmp.height * k;
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      localStorage.setItem("custom-wp", c.toDataURL("image/jpeg", 0.82));
      setSettings({ wallpaper: "custom" });
    } catch {
      alert("Could not use this picture. Try another one.");
    }
  };
  input.click();
}

const THEMES: [Theme, string][] = [["hyperos", "HyperOS"], ["iphone", "iPhone glass"], ["oneui", "One UI 9.5"], ["classic", "Classic"], ["oneui85", "One UI 8.5"]];

export function Look() {
  const { theme, lowEnd, wallpaper } = useStore().settings;
  const [ask, setAsk] = useState(false);
  const apply = (mode: "light" | "dark") => {
    if (theme !== "oneui85") styleHome(true);
    setSettings({ theme: "oneui85", mode, ...(wallpaper !== "custom" && { wallpaper: "lavender" }) });
    setAsk(false);
  };
  return (
    <div className="col-span-full mb-3 space-y-3">
      <button onClick={pickFromGallery} className="glass press flex w-full items-center justify-center gap-2 rounded-full py-3 text-[14px]">
        <ImagePlus size={18} /> Choose from gallery
      </button>
      <button onClick={() => setSettings({ lowEnd: !lowEnd })} className="glass press flex w-full justify-between rounded-full px-5 py-3 text-[14px]">
        Low-end device mode <b>{lowEnd ? "On" : "Off"}</b>
      </button>
      {ask && (
        <div className="glass-strong rounded-[26px] p-4 text-center text-[14px]">
          Apply One UI 8.5 in which mode?
          <div className="mt-3 flex gap-2">
            {(["light", "dark"] as const).map((m) => (
              <button key={m} onClick={() => apply(m)} className="glass press flex-1 rounded-full py-2 capitalize">{m}</button>
            ))}
            <button onClick={() => setAsk(false)} className="glass press flex-1 rounded-full py-2">Cancel</button>
          </div>
        </div>
      )}
      <div className="glass flex gap-1 rounded-full p-1">
        {THEMES.map(([id, label]) => (
          <button key={id} onClick={() => {
              if (id === "oneui85") return setAsk(true);
              if (theme === "oneui85") styleHome(false);
              setSettings({ theme: id });
            }} className={`flex-1 rounded-full py-2 text-[12px] ${theme === id ? "bg-white text-black" : ""}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
