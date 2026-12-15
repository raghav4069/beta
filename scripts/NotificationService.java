package com.raghav.oneuiglass;

import android.app.Notification;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.os.Bundle;
import android.text.TextUtils;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Locale;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;

public class NotificationService extends NotificationListenerService {
  private static final LinkedHashMap<String, JSObject> ACTIVE = new LinkedHashMap<>();

  @Override public void onListenerConnected() {
    StatusBarNotification[] active = getActiveNotifications();
    if (active == null) return;
    for (StatusBarNotification sbn : active) store(sbn);
  }

  @Override public void onNotificationPosted(StatusBarNotification sbn) { store(sbn); }

  private void store(StatusBarNotification sbn) {
    if (sbn == null || sbn.getNotification() == null) return;
    Notification n = sbn.getNotification();
    if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0 || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
    Bundle extras = n.extras;
    CharSequence titleValue = extras == null ? null : extras.getCharSequence(Notification.EXTRA_TITLE);
    CharSequence bodyValue = extras == null ? null : extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
    if (TextUtils.isEmpty(bodyValue) && extras != null) bodyValue = extras.getCharSequence(Notification.EXTRA_TEXT);
    String title = titleValue == null ? "" : titleValue.toString();
    String body = bodyValue == null ? "" : bodyValue.toString();
    if (title.isEmpty() && body.isEmpty()) return;
    String pkg = sbn.getPackageName();
    String app = pkg;
    try {
      app = getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(pkg, 0)).toString();
    } catch (Exception ignored) {}
    String time = new SimpleDateFormat("h:mm a", Locale.getDefault()).format(new Date(sbn.getPostTime()));
    JSObject item = new JSObject();
    item.put("id", sbn.getKey());
    item.put("app", app);
    item.put("title", title);
    item.put("body", body);
    item.put("time", time);
    item.put("packageName", pkg);
    synchronized (ACTIVE) {
      ACTIVE.put(sbn.getKey(), item);
      while (ACTIVE.size() > 40) ACTIVE.remove(ACTIVE.keySet().iterator().next());
    }
  }

  @Override public void onNotificationRemoved(StatusBarNotification sbn) {
    if (sbn == null) return;
    synchronized (ACTIVE) { ACTIVE.remove(sbn.getKey()); }
  }

  static JSArray snapshot() {
    JSArray result = new JSArray();
    synchronized (ACTIVE) {
      for (JSObject item : ACTIVE.values()) result.put(new JSObject(item.toString()));
    }
    return result;
  }
}
