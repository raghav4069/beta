import type { ReactNode } from "react";
import {
  Phone,
  MessageSquare,
  Camera,
  Calculator,
  Clock,
  User,
  Settings,
  Folder,
  StickyNote,
  CloudSun,
  Flower2,
  ShoppingBag,
  Puzzle,
  Gamepad2,
  Heart,
  Sparkles,
  Aperture,
  Cat,
  Play,
  MapPin,
  Music2,
  MessageCircle,
  Send,
  Flame,
  Trophy,
  Car,
  Headphones,
  Mail,
  HardDrive,
  Image as ImageIcon,
  Wallet,
  Globe,
  Film,
  type LucideIcon,
} from "lucide-react";

export type Category = "Games" | "Social" | "Media" | "Tools";
export const CATEGORIES: ("All" | "Recent" | Category)[] = ["All", "Recent", "Games", "Social", "Media", "Tools"];

export interface AppDef {
  id: string;
  name: string;
  cat: Category;
  /** CSS background for the squircle */
  bg: string;
  fg?: string;
  Icon?: LucideIcon;
  /** custom glyph renderer, receives the tile size in px */
  node?: (size: number) => ReactNode;
}

const G = (a: string, b: string) => `linear-gradient(145deg, ${a}, ${b})`;

const letter = (t: string, color = "#fff", weight = 800) => (size: number) => (
  <span style={{ fontSize: size * 0.52, color, fontWeight: weight, lineHeight: 1, fontFamily: "Roboto, sans-serif" }}>
    {t}
  </span>
);

const chrome = (size: number) => (
  <div
    style={{
      width: size * 0.66,
      height: size * 0.66,
      borderRadius: "50%",
      background: "conic-gradient(from 300deg, #ea4335 0 120deg, #34a853 120deg 240deg, #fbbc04 240deg 360deg)",
      display: "grid",
      placeItems: "center",
    }}
  >
    <div
      style={{
        width: "48%",
        height: "48%",
        borderRadius: "50%",
        background: "#4285f4",
        border: `${Math.max(2, size * 0.04)}px solid #fff`,
        boxSizing: "border-box",
      }}
    />
  </div>
);

const calendar = (size: number) => (
  <span style={{ fontSize: size * 0.5, color: "#fff", fontWeight: 600, lineHeight: 1 }}>{new Date().getDate()}</span>
);

const googleG = (size: number) => (
  <span
    style={{
      fontSize: size * 0.58,
      fontWeight: 700,
      lineHeight: 1,
      background: "conic-gradient(from -45deg, #ea4335 0 25%, #fbbc04 25% 50%, #34a853 50% 75%, #4285f4 75% 100%)",
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
      color: "transparent",
    }}
  >
    G
  </span>
);

const gmail = (size: number) => (
  <span style={{ fontSize: size * 0.58, fontWeight: 800, color: "#ea4335", lineHeight: 1 }}>M</span>
);

export const APPS: AppDef[] = [
  { id: "phone", name: "Phone", cat: "Tools", bg: G("#2ed573", "#12a150"), Icon: Phone },
  { id: "messages", name: "Messages", cat: "Social", bg: G("#2a9bff", "#0a6fe0"), Icon: MessageSquare },
  { id: "chrome", name: "Chrome", cat: "Tools", bg: "#fff", node: chrome },
  { id: "camera", name: "Camera", cat: "Media", bg: G("#ff3b5c", "#e0113a"), Icon: Camera },
  { id: "calculator", name: "Calculator", cat: "Tools", bg: G("#9cc20e", "#6f9100"), Icon: Calculator },
  { id: "calendar", name: "Calendar", cat: "Tools", bg: G("#17b394", "#0b8a72"), node: calendar },
  { id: "clock", name: "Clock", cat: "Tools", bg: G("#6e6ee0", "#4a4ac4"), Icon: Clock },
  { id: "contacts", name: "Contacts", cat: "Tools", bg: G("#ff9a3c", "#e0701a"), Icon: User },
  { id: "settings", name: "Settings", cat: "Tools", bg: G("#7c8696", "#4f5766"), Icon: Settings },
  { id: "files", name: "My Files", cat: "Tools", bg: G("#ffb830", "#f08a00"), Icon: Folder },
  { id: "notes", name: "Notes", cat: "Tools", bg: G("#ffd23c", "#f0a800"), Icon: StickyNote },
  { id: "weather", name: "Weather", cat: "Tools", bg: G("#4aa8ff", "#2467d8"), Icon: CloudSun },
  { id: "gallery", name: "Gallery", cat: "Media", bg: G("#ff4f86", "#d1125a"), Icon: Flower2 },
  { id: "photos", name: "Google Photos", cat: "Media", bg: G("#12b5a6", "#0a8a82"), Icon: ImageIcon },
  { id: "store", name: "Galaxy Store", cat: "Tools", bg: G("#ff5a8a", "#f0301a"), Icon: ShoppingBag },
  { id: "goodlock", name: "Good Lock", cat: "Tools", bg: G("#ff5a9a", "#d6296e"), Icon: Puzzle },
  { id: "gamelauncher", name: "Game Launcher", cat: "Games", bg: G("#5a3fc0", "#33227f"), Icon: Gamepad2 },
  { id: "credits", name: "Credits", cat: "Tools", bg: G("#ff6b8b", "#c0245a"), Icon: Heart },
  { id: "gemini", name: "Gemini", cat: "Tools", bg: "#fff", fg: "#6a7cff", Icon: Sparkles },
  { id: "chatgpt", name: "ChatGPT", cat: "Tools", bg: "#fff", fg: "#111", Icon: Aperture },
  { id: "github", name: "GitHub", cat: "Tools", bg: G("#2b2f36", "#12141a"), Icon: Cat },
  { id: "gmail", name: "Gmail", cat: "Tools", bg: "#fff", node: gmail },
  { id: "google", name: "Google", cat: "Tools", bg: "#fff", node: googleG },
  { id: "drive", name: "Drive", cat: "Tools", bg: "#fff", fg: "#1fa463", Icon: HardDrive },
  { id: "excel", name: "Excel", cat: "Tools", bg: "#fff", node: letter("X", "#1d7a45") },
  { id: "gpay", name: "GPay", cat: "Tools", bg: "#fff", fg: "#4285f4", Icon: Wallet },
  { id: "flipkart", name: "Flipkart", cat: "Tools", bg: G("#ffe11b", "#f7c600"), node: letter("f", "#2874f0", 900) },
  { id: "inshot", name: "InShot", cat: "Media", bg: G("#ff4a5e", "#e11d3a"), Icon: Film },
  { id: "youtube", name: "YouTube", cat: "Media", bg: G("#ff2d2d", "#c40000"), Icon: Play },
  { id: "music", name: "Music", cat: "Media", bg: G("#ff5a7a", "#c81e52"), Icon: Music2 },
  { id: "spotify", name: "Spotify", cat: "Media", bg: G("#1ed760", "#118a3c"), Icon: Headphones },
  { id: "maps", name: "Maps", cat: "Tools", bg: G("#43c06d", "#1f8f4a"), Icon: MapPin },
  { id: "whatsapp", name: "WhatsApp", cat: "Social", bg: G("#2fdc6a", "#10a645"), Icon: MessageCircle },
  { id: "telegram", name: "Telegram", cat: "Social", bg: G("#39b4f5", "#1688d4"), Icon: Send },
  { id: "instagram", name: "Instagram", cat: "Social", bg: "linear-gradient(45deg,#fdc468,#e1306c 50%,#6a3ad6)", Icon: Camera },
  { id: "mail", name: "Email", cat: "Social", bg: G("#4f8bff", "#2a55d6"), Icon: Mail },
  { id: "browser", name: "Browser", cat: "Tools", bg: G("#8a6bff", "#5a3fd6"), Icon: Globe },
  { id: "freefire", name: "Free Fire India", cat: "Games", bg: G("#ffb02e", "#e0521a"), Icon: Flame },
  { id: "dls", name: "DLS27", cat: "Games", bg: G("#1f6fe0", "#0a2f7a"), Icon: Trophy },
  { id: "carsim", name: "Car Simulator", cat: "Games", bg: G("#ff8a1f", "#c24a00"), Icon: Car },
];

export const APP_MAP: Record<string, AppDef> = Object.fromEntries(APPS.map((a) => [a.id, a]));

export const DEFAULT_DOCK = ["phone", "messages", "chrome", "camera"];
export const DEFAULT_ALPHA_ORDER = [...APPS].sort((a, b) => a.name.localeCompare(b.name)).map((a) => a.id);
