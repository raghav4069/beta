package com.raghav.oneuiglass;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.os.Build;
import android.util.Base64;
import androidx.core.app.ActivityCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;

@CapacitorPlugin(name = "Launcher")
public class Launcher extends Plugin {
  @PluginMethod public void apps(PluginCall call) {
    new Thread(() -> {
      PackageManager pm = getContext().getPackageManager();
      Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
      JSArray out = new JSArray();
      for (ResolveInfo r : pm.queryIntentActivities(i, 0)) {
        String pkg = r.activityInfo.packageName;
        if (pkg.equals(getContext().getPackageName())) continue;
        Drawable d = r.loadIcon(pm);
        Bitmap b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
        d.setBounds(0, 0, 96, 96);
        d.draw(new Canvas(b));
        ByteArrayOutputStream s = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, s);
        JSObject o = new JSObject();
        o.put("id", pkg);
        o.put("name", r.loadLabel(pm).toString());
        o.put("icon", Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP));
        out.put(o);
      }
      JSObject res = new JSObject();
      res.put("apps", out);
      call.resolve(res);
    }).start();
  }

  @PluginMethod public void open(PluginCall call) {
    Intent i = getContext().getPackageManager().getLaunchIntentForPackage(call.getString("id", ""));
    if (i == null) { call.reject("not installed"); return; }
    getActivity().startActivity(i);
    call.resolve();
  }

  @PluginMethod public void panel(PluginCall call) {
    try {
      getActivity().startActivity(new Intent("android.settings." + call.getString("name", "SETTINGS")));
    } catch (Exception e) {
      getActivity().startActivity(new Intent("android.settings.SETTINGS"));
    }
    call.resolve();
  }

  private android.media.AudioManager audio() {
    return (android.media.AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
  }

  @PluginMethod public void brightness(PluginCall call) {
    try {
      Context c = getContext();
      if (Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.System.canWrite(c)) {
        Intent i = new Intent(android.provider.Settings.ACTION_MANAGE_WRITE_SETTINGS, android.net.Uri.parse("package:" + c.getPackageName()));
        getActivity().startActivity(i);
        call.reject("Allow HyperOS Beta to modify system settings to control brightness");
        return;
      }
      float level = Math.max(0.05f, Math.min(1.0f, call.getFloat("level", 0.5f)));
      android.provider.Settings.System.putInt(c.getContentResolver(), android.provider.Settings.System.SCREEN_BRIGHTNESS, Math.round(level * 255));
      android.view.WindowManager.LayoutParams lp = getActivity().getWindow().getAttributes();
      lp.screenBrightness = level;
      getActivity().getWindow().setAttributes(lp);
      call.resolve();
    } catch (Exception e) { call.reject(e.getMessage()); }
  }

  @PluginMethod public void volume(PluginCall call) {
    int max = audio().getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC);
    audio().setStreamVolume(android.media.AudioManager.STREAM_MUSIC, Math.round(call.getFloat("level", 0.5f) * max), 0);
    call.resolve();
  }

  @PluginMethod public void media(PluginCall call) {
    String k = call.getString("key", "toggle");
    int code = k.equals("next") ? 87 : k.equals("previous") ? 88 : 85;
    audio().dispatchMediaKeyEvent(new android.view.KeyEvent(0, code));
    audio().dispatchMediaKeyEvent(new android.view.KeyEvent(1, code));
    call.resolve();
  }

  @PluginMethod public void status(PluginCall call) {
    Context c = getContext();
    JSObject o = new JSObject();
    int s = android.media.AudioManager.STREAM_MUSIC;
    o.put("volume", (double) audio().getStreamVolume(s) / audio().getStreamMaxVolume(s));
    o.put("wifi", ((android.net.wifi.WifiManager) c.getSystemService(Context.WIFI_SERVICE)).isWifiEnabled());
    o.put("airplane", android.provider.Settings.Global.getInt(c.getContentResolver(), "airplane_mode_on", 0) == 1);
    o.put("location", androidx.core.location.LocationManagerCompat.isLocationEnabled((android.location.LocationManager) c.getSystemService(Context.LOCATION_SERVICE)));
    call.resolve(o);
  }

  @PluginMethod public void keepAlive(PluginCall call) {
    try {
      android.os.PowerManager pm = (android.os.PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
      if (!pm.isIgnoringBatteryOptimizations(getContext().getPackageName())) {
        getActivity().startActivity(new Intent("android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
            android.net.Uri.parse("package:" + getContext().getPackageName())));
      }
      call.resolve();
    } catch (Exception e) { call.reject(e.getMessage()); }
  }

  @Override public void load() {
    if (Build.VERSION.SDK_INT >= 26) {
      getBridge().getWebView().setRendererPriorityPolicy(android.webkit.WebView.RENDERER_PRIORITY_IMPORTANT, false);
    }
  }

  @PluginMethod public void torch(PluginCall call) {
    try {
      CameraManager m = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
      for (String id : m.getCameraIdList()) {
        if (Boolean.TRUE.equals(m.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE))) {
          m.setTorchMode(id, call.getBoolean("on", false));
          break;
        }
      }
      call.resolve();
    } catch (Exception e) { call.reject(e.getMessage()); }
  }

  @PluginMethod public void notificationAccess(PluginCall call) {
    try { getActivity().startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")); call.resolve(); }
    catch (Exception e) { call.reject(e.getMessage()); }
  }

  @PluginMethod public void notifications(PluginCall call) {
    String enabled = android.provider.Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
    boolean granted = enabled != null && enabled.contains(getContext().getPackageName());
    JSObject out = new JSObject(); out.put("granted", granted); out.put("notifications", NotificationService.snapshot()); call.resolve(out);
  }

  @PluginMethod public void permissions(PluginCall call) {
    java.util.List<String> p = new java.util.ArrayList<>();
    p.add(Manifest.permission.CAMERA);
    p.add(Manifest.permission.ACCESS_FINE_LOCATION);
    p.add(Manifest.permission.ACCESS_COARSE_LOCATION);
    if (Build.VERSION.SDK_INT >= 33) p.add("android.permission.POST_NOTIFICATIONS");
    ActivityCompat.requestPermissions(getActivity(), p.toArray(new String[0]), 7);
    call.resolve();
  }
}
