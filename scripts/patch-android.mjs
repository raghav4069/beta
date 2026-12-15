// Runs in CI right after `npx cap add android`.
// Turns the generated Capacitor app into a real, selectable Android HOME launcher and makes it fullscreen.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const manifestPath = "android/app/src/main/AndroidManifest.xml";
const stylesPath = "android/app/src/main/res/values/styles.xml";

/* ---- 1) AndroidManifest: HOME intent filter + launcher-friendly activity flags ---- */
let m = readFileSync(manifestPath, "utf8");
if (!m.includes("android.intent.category.HOME")) {
  const homeFilter = `
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>`;
  // insert after the first </intent-filter> (the MAIN/LAUNCHER one)
  m = m.replace("</intent-filter>", `</intent-filter>${homeFilter}`);
}
// stay a single instance, portrait only, and survive config changes like a launcher should
m = m.replace(/<activity\b([^>]*?)>/, (full, attrs) => {
  let a = attrs;
  const add = (name, value) => {
    if (!a.includes(name + "=")) a += `\n            ${name}="${value}"`;
  };
  add("android:launchMode", "singleTask");
  add("android:screenOrientation", "portrait");
  add("android:stateNotNeeded", "true");
  return `<activity${a}>`;
});
writeFileSync(manifestPath, m);

/* ---- 2) Theme: draw edge to edge (the launcher renders its own glass status bar) ---- */
if (existsSync(stylesPath)) {
  let s = readFileSync(stylesPath, "utf8");
  if (!s.includes("android:windowFullscreen")) {
    s = s.replace(/(<style name="AppTheme\.NoActionBar"[^>]*>)/, `$1
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>`);
    writeFileSync(stylesPath, s);
  }
}
console.log("Android project patched: HOME launcher + fullscreen");

/* ---- 3) native plugin: real apps, torch, permissions ---- */
const dir = "android/app/src/main/java/com/raghav/oneuiglass";
writeFileSync(`${dir}/Launcher.java`, readFileSync("scripts/Launcher.java"));
writeFileSync(`${dir}/MainActivity.java`, `package com.raghav.oneuiglass;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle b) { registerPlugin(Launcher.class); super.onCreate(b); }
}
`);
let x = readFileSync(manifestPath, "utf8");
if (!x.includes("<queries>")) {
  const perms = ["CAMERA", "ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "POST_NOTIFICATIONS"]
    .map((p) => `<uses-permission android:name="android.permission.${p}" />`).join("\n    ");
  x = x.replace("</manifest>", `    ${perms}
    <queries><intent><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent></queries>
</manifest>`);
  writeFileSync(manifestPath, x);
}
let y = readFileSync(manifestPath, "utf8");
if (!y.includes("ACCESS_WIFI_STATE")) writeFileSync(manifestPath, y.replace("</manifest>", `    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />\n</manifest>`));

const z = readFileSync(manifestPath, "utf8");
if (!z.includes("REQUEST_IGNORE_BATTERY")) writeFileSync(manifestPath, z.replace("</manifest>", `    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />\n</manifest>`));


// Notification listener service (user must enable access explicitly in Android settings).
const listenerPath = `${dir}/NotificationListener.java`;
writeFileSync(listenerPath, `package com.raghav.oneuiglass;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.app.Notification;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import java.util.ArrayList;
import java.util.List;
public class NotificationListener extends NotificationListenerService {
  private static final ArrayList<JSObject> ITEMS = new ArrayList<>();
  @Override public void onListenerConnected() {\n    StatusBarNotification[] active = getActiveNotifications();\n    if (active != null) for (StatusBarNotification item : active) onNotificationPosted(item);\n  }\n  @Override public void onNotificationPosted(StatusBarNotification sbn) {
    Notification n = sbn.getNotification();
    Bundle e = n.extras;
    JSObject o = new JSObject();
    o.put("id", sbn.getKey());
    o.put("app", sbn.getPackageName());
    o.put("title", String.valueOf(e.getCharSequence(Notification.EXTRA_TITLE, "")));
    o.put("text", String.valueOf(e.getCharSequence(Notification.EXTRA_TEXT, "")));
    o.put("time", sbn.getPostTime());
    synchronized (ITEMS) {
      ITEMS.removeIf(x -> sbn.getKey().equals(x.optString("id")));
      ITEMS.add(0, o);
      while (ITEMS.size() > 40) ITEMS.remove(ITEMS.size() - 1);
    }
  }
  @Override public void onNotificationRemoved(StatusBarNotification sbn) {
    synchronized (ITEMS) { ITEMS.removeIf(x -> sbn.getKey().equals(x.optString("id"))); }
  }
  public static List<JSObject> snapshot() {
    synchronized (ITEMS) { return new ArrayList<>(ITEMS); }
  }
}
`);
let manifest = readFileSync(manifestPath, "utf8");
if (!manifest.includes("NotificationListener")) {
  manifest = manifest.replace("</application>", `    <service
        android:name=".NotificationListener"
        android:label="One UI Glass notification access"
        android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
        android:exported="true">
        <intent-filter><action android:name="android.service.notification.NotificationListenerService" /></intent-filter>
    </service>
</application>`);
  writeFileSync(manifestPath, manifest);
}
