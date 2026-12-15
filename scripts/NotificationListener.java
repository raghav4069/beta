package com.raghav.oneuiglass;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.app.Notification;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import java.util.ArrayList;
import java.util.List;

public class NotificationListener extends NotificationListenerService {
  private static final ArrayList<JSObject> ITEMS = new ArrayList<>();

  @Override public void onListenerConnected() {
    StatusBarNotification[] active = getActiveNotifications();
    if (active != null) for (StatusBarNotification item : active) onNotificationPosted(item);
  }

  @Override public void onNotificationPosted(StatusBarNotification sbn) {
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
