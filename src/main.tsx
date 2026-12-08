import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import "./index.css";
import { reloadStore } from "./store";
import { loadRealApps, Native } from "./native";

// When running as a real Android app, route the hardware/gesture Back button into the launcher's own
// back stack (closes menus, sheets, apps and the drawer) instead of letting the OS exit the launcher.
if (Capacitor.isNativePlatform()) {
  CapApp.addListener("backButton", () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });
}

loadRealApps(() => reloadStore()).then(async () => {
const { default: App } = await import("./App");
reloadStore();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
if (Capacitor.isNativePlatform() && !localStorage.getItem("asked-perms")) {
  localStorage.setItem("asked-perms", "1");
  Native.permissions().catch(() => {});
}
});
