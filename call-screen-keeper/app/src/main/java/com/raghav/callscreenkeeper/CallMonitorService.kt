package com.raghav.callscreenkeeper

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.telephony.PhoneStateListener
import android.telephony.TelephonyManager

class CallMonitorService : Service() {
    private lateinit var telephony: TelephonyManager
    private var listener: PhoneStateListener? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var whatsappCallActive = false

    override fun onCreate() {
        super.onCreate()
        createChannel()
        val notification = if (Build.VERSION.SDK_INT >= 26) {
            Notification.Builder(this, CHANNEL_ID)
                .setContentTitle("Call Screen Keeper")
                .setContentText("Watching for call activity")
                .setSmallIcon(android.R.drawable.sym_action_call)
                .setOngoing(true)
                .build()
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
                .setContentTitle("Call Screen Keeper")
                .setContentText("Watching for call activity")
                .setSmallIcon(android.R.drawable.sym_action_call)
                .setOngoing(true)
                .build()
        }
        startForeground(NOTIFICATION_ID, notification)
        telephony = getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
        listener = object : PhoneStateListener() {
            override fun onCallStateChanged(state: Int, phoneNumber: String?) {
                setCallActive(state == TelephonyManager.CALL_STATE_OFFHOOK || whatsappCallActive)
            }
        }
        @Suppress("DEPRECATION")
        telephony.listen(listener, PhoneStateListener.LISTEN_CALL_STATE)
    }

    fun setWhatsAppCallActive(active: Boolean) {
        whatsappCallActive = active
        setCallActive(active)
    }

    private fun setCallActive(active: Boolean) {
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        if (active) {
            if (wakeLock?.isHeld != true) {
                @Suppress("DEPRECATION")
                wakeLock = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
                    "CallScreenKeeper:CallDisplay"
                ).apply { acquire(10 * 60 * 1000L) }
            }
        } else {
            wakeLock?.let { if (it.isHeld) it.release() }
            wakeLock = null
        }
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val channel = NotificationChannel(CHANNEL_ID, "Call monitoring", NotificationManager.IMPORTANCE_LOW)
            (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(channel)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_WHATSAPP_START -> setWhatsAppCallActive(true)
            ACTION_WHATSAPP_END -> setWhatsAppCallActive(false)
        }
        return START_STICKY
    }

    override fun onDestroy() {
        listener?.let {
            @Suppress("DEPRECATION")
            telephony.listen(it, PhoneStateListener.LISTEN_NONE)
        }
        wakeLock?.let { if (it.isHeld) it.release() }
        wakeLock = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val CHANNEL_ID = "call_monitor"
        const val NOTIFICATION_ID = 4401
        const val ACTION_WHATSAPP_START = "com.raghav.callscreenkeeper.WHATSAPP_START"
        const val ACTION_WHATSAPP_END = "com.raghav.callscreenkeeper.WHATSAPP_END"
    }
}
