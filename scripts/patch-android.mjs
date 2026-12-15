// Runs in CI after Capacitor generates the Android project.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const manifestPath = "android/app/src/main/AndroidManifest.xml";
const stylesPath = "android/app/src/main/res/values/styles.xml";
let manifest = readFileSync(manifestPath, "utf8");

if (!manifest.includes("android.intent.category.HOME")) {
  const homeFilter = "\n            <intent-filter>\n                <action android:name=\"android.intent.action.MAIN\" />\n                <category android:name=\"android.intent.category.HOME\" />\n                <category android:name=\"android.intent.category.DEFAULT\" />\n            </intent-filter>";
  manifest = manifest.replace("</intent-filter>", "</intent-filter>" + homeFilter);
}
manifest = manifest.replace(/<activity\b([^>]*?)>/, (full, attrs) => {
  let a = attrs;
  const add = (name, value) => { if (!a.includes(name + "=")) a += "\n            " + name + "=\"" + value + "\""; };
  add("android:launchMode", "singleTask");
  add("android:screenOrientation", "portrait");
  add("android:stateNotNeeded", "true");
  return "<activity" + a + ">";
});
writeFileSync(manifestPath, manifest);

if (existsSync(stylesPath)) {
  let styles = readFileSync(stylesPath, "utf8");
  if (!styles.includes("android:windowFullscreen")) {
    styles = styles.replace(/(<style name="AppTheme\.NoActionBar"[^>]*>)/, "$1\n        <item name=\"android:windowFullscreen\">true</item>\n        <item name=\"android:windowLayoutInDisplayCutoutMode\">shortEdges</item>\n        <item name=\"android:navigationBarColor\">@android:color/transparent</item>");
    writeFileSync(stylesPath, styles);
  }
}

const dir = "android/app/src/main/java/com/raghav/oneuiglass";
writeFileSync(dir + "/Launcher.java", readFileSync("scripts/Launcher.java"));
writeFileSync(dir + "/NotificationService.java", readFileSync("scripts/NotificationService.java"));
const mainActivity = [
  "package com.raghav.oneuiglass;",
  "import android.os.Bundle;",
  "import com.getcapacitor.BridgeActivity;",
  "public class MainActivity extends BridgeActivity {",
  "  @Override public void onCreate(Bundle b) { registerPlugin(Launcher.class); super.onCreate(b); }",
  "}"
].join("\n");
writeFileSync(dir + "/MainActivity.java", mainActivity);

if (!manifest.includes("NotificationService")) {
  const service = "    <service android:name=\".NotificationService\" android:label=\"HyperOS Beta notifications\" android:permission=\"android.permission.BIND_NOTIFICATION_LISTENER_SERVICE\" android:exported=\"true\"><intent-filter><action android:name=\"android.service.notification.NotificationListenerService\" /></intent-filter></service>";
  manifest = manifest.replace("</application>", service + "\n    </application>");
  writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("<queries>")) {
  const perms = ["CAMERA", "ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "POST_NOTIFICATIONS"]
    .map((p) => "<uses-permission android:name=\"android.permission." + p + "\" />").join("\n    ");
  manifest = manifest.replace("</manifest>", "    " + perms + "\n    <queries><intent><action android:name=\"android.intent.action.MAIN\" /><category android:name=\"android.intent.category.LAUNCHER\" /></intent></queries>\n</manifest>");
  writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("android.permission.WRITE_SETTINGS")) {
  manifest = manifest.replace("</manifest>", "    <uses-permission android:name=\"android.permission.WRITE_SETTINGS\" />\n</manifest>");
  writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("ACCESS_WIFI_STATE")) {
  manifest = manifest.replace("</manifest>", "    <uses-permission android:name=\"android.permission.ACCESS_WIFI_STATE\" />\n</manifest>");
  writeFileSync(manifestPath, manifest);
}
if (!manifest.includes("REQUEST_IGNORE_BATTERY")) {
  manifest = manifest.replace("</manifest>", "    <uses-permission android:name=\"android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS\" />\n</manifest>");
  writeFileSync(manifestPath, manifest);
}
console.log("Android project patched: HOME launcher + fullscreen + notification access service");
