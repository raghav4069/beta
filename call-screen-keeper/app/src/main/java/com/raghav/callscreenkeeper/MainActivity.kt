package com.raghav.callscreenkeeper

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {
    private lateinit var status: TextView
    private lateinit var toggle: Button
    private val prefs by lazy { getSharedPreferences("keeper", MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        render()
    }

    override fun onResume() {
        super.onResume()
        updateStatus()
    }

    private fun render() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setPadding(28, 48, 28, 28)
            setBackgroundColor(0xFFF2F6FF.toInt())
        }
        val title = TextView(this).apply {
            text = "Call Screen Keeper"
            textSize = 26f
            setTextColor(0xFF123B78.toInt())
            gravity = Gravity.CENTER
        }
        status = TextView(this).apply {
            textSize = 16f
            setTextColor(0xFF26364D.toInt())
            gravity = Gravity.CENTER
            setPadding(0, 24, 0, 24)
        }
        toggle = Button(this)
        toggle.setOnClickListener {
            val enabled = !prefs.getBoolean("enabled", false)
            prefs.edit().putBoolean("enabled", enabled).apply()
            if (enabled) {
                try {
                    startService(Intent(this, CallMonitorService::class.java))
                    Toast.makeText(this, "Call monitoring enabled", Toast.LENGTH_SHORT).show()
                } catch (_: Exception) {
                    Toast.makeText(this, "Could not start monitoring", Toast.LENGTH_LONG).show()
                }
            } else {
                stopService(Intent(this, CallMonitorService::class.java))
                Toast.makeText(this, "Call monitoring disabled", Toast.LENGTH_SHORT).show()
            }
            updateStatus()
        }
        val access = Button(this).apply {
            text = "Enable notification access for WhatsApp"
            setOnClickListener { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
        }
        val note = TextView(this).apply {
            text = "This beta requests phone-state and notification access only to detect calls. Android and Samsung may still force the display off when the proximity sensor is covered. This app cannot switch off that system sensor."
            textSize = 14f
            setTextColor(0xFF52627A.toInt())
            setPadding(0, 24, 0, 0)
        }
        root.addView(title)
        root.addView(status)
        root.addView(toggle)
        root.addView(access)
        root.addView(note)
        setContentView(root)
        updateStatus()
    }

    private fun updateStatus() {
        val enabled = prefs.getBoolean("enabled", false)
        status.text = if (enabled) "Monitoring is ON" else "Monitoring is OFF"
        toggle.text = if (enabled) "Turn monitoring OFF" else "Turn monitoring ON"
    }
}
