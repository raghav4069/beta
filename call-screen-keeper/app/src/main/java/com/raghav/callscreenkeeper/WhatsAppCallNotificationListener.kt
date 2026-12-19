package com.raghav.callscreenkeeper

import android.content.Intent
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

class WhatsAppCallNotificationListener : NotificationListenerService() {
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName != "com.whatsapp") return
        val extras = sbn.notification.extras
        val category = sbn.notification.category.orEmpty()
        val text = listOf(
            extras.getCharSequence("android.title")?.toString().orEmpty(),
            extras.getCharSequence("android.text")?.toString().orEmpty(),
            extras.getCharSequence("android.subText")?.toString().orEmpty()
        ).joinToString(" ").lowercase()
        val looksLikeCall = category == "call" ||
            (sbn.isOngoing && (text.contains("ongoing call") || text.contains("voice call") || text.contains("video call")))
        if (looksLikeCall) sendMonitorAction(CallMonitorService.ACTION_WHATSAPP_START)
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) {
        if (sbn.packageName == "com.whatsapp") {
            sendMonitorAction(CallMonitorService.ACTION_WHATSAPP_END)
        }
    }

    private fun sendMonitorAction(action: String) {
        val prefs = getSharedPreferences("keeper", MODE_PRIVATE)
        if (!prefs.getBoolean("enabled", false)) return
        val intent = Intent(this, CallMonitorService::class.java).setAction(action)
        try {
            startService(intent)
        } catch (_: Exception) {
            // Monitoring remains best-effort on Android background-service restrictions.
        }
    }
}
