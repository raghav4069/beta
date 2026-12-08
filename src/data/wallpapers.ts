import bear from "../assets/wp-bear.jpg";
import aurora from "../assets/wp-aurora.jpg";
import dusk from "../assets/wp-dusk.jpg";

export interface Wallpaper {
  id: string;
  name: string;
  /** CSS `background` value */
  css: string;
}

const img = (src: string) => `url(${src}) center/cover no-repeat`;

export const WALLPAPERS: Wallpaper[] = [
  { id: "lavender", name: "Lavender", css: "radial-gradient(90% 55% at 80% 20%, #c7a8ff 0%, transparent 65%), radial-gradient(90% 60% at 10% 80%, #8fb4ff 0%, transparent 60%), #6f63b8" },
  { id: "bear", name: "Whatever", css: `${img(bear)}, #3f2a1a` },
  { id: "aurora", name: "Aurora", css: `${img(aurora)}, #1a1038` },
  { id: "dusk", name: "Dusk", css: `${img(dusk)}, #123` },
  {
    id: "ocean",
    name: "Deep ocean",
    css: "radial-gradient(120% 70% at 20% 10%, #1e6fd9 0%, transparent 60%), radial-gradient(90% 60% at 90% 90%, #12c2b0 0%, transparent 55%), #06142e",
  },
  {
    id: "sunset",
    name: "Sunset",
    css: "radial-gradient(100% 60% at 80% 0%, #ff7a59 0%, transparent 60%), radial-gradient(100% 70% at 0% 100%, #8f2ee6 0%, transparent 60%), #1b0b2e",
  },
  {
    id: "forest",
    name: "Forest",
    css: "radial-gradient(100% 60% at 10% 0%, #3ccf91 0%, transparent 55%), radial-gradient(100% 70% at 100% 100%, #0e5a4a 0%, transparent 60%), #04170f",
  },
  {
    id: "mono",
    name: "Graphite",
    css: "radial-gradient(100% 60% at 50% 0%, #4a5160 0%, transparent 70%), #0b0d12",
  },
];

export const getWallpaper = (id: string): Wallpaper => {
  const custom = id === "custom" && localStorage.getItem("custom-wp");
  if (custom) return { id, name: "My photo", css: `${img(`"${custom}"`)}, #000` };
  return WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[1];
};

export const ACCENTS = [
  { id: "blue", name: "Blue", color: "#3e91ff" },
  { id: "mint", name: "Mint", color: "#2fd6a1" },
  { id: "pink", name: "Pink", color: "#ff5f9e" },
  { id: "amber", name: "Amber", color: "#ffb02e" },
  { id: "violet", name: "Violet", color: "#9b7bff" },
  { id: "red", name: "Red", color: "#ff5252" },
];
