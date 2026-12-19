package com.raghav.callscreenkeeper

import android.accessibilityservice.AccessibilityService
import android.os.PowerManager
import android.view.accessibility.AccessibilityEvent

/**
 * Best-effort screen wake helper. It cannot disable Samsung's proximity sensor
 * or guarantee that the display stays lit while the sensor is covered.
 */
class CallAccessibilityService : AccessibilityService() {
    private var wakeLock: PowerManager.WakeLock? = null

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val pkg = event.packageName?.toString()?.lowercase() ?: return
        val isCallUi = pkg.contains("whatsapp") ||
            pkg.contains("incallui") ||
            pkg.contains("dialer") ||
            pkg.contains("phone")
        if (!isCallUi) return

        val power = getSystemService(POWER_SERVICE) as PowerManager
        try {
            if (wakeLock == null) {
                wakeLock = power.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP,
                    "CallScreenKeeper:AccessibilityWake"
                )
            }
            if (wakeLock?.isHeld != true) {
                @Suppress("DEPRECATION")
                wakeLock?.acquire(2 * 60 * 1000L)
            } else {
                @Suppress("DEPRECATION")
                wakeLock?.acquire(2 * 60 * 1000L)
            }
        } catch (_: SecurityException) {
            // The OS may reject a wake request; leave the call UI untouched.
        }
    }

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        wakeLock?.let { if (it.isHeld) it.release() }
        wakeLock = null
        super.onDestroy()
    }
}