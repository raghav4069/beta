package com.raghav.callscreenkeeper

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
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
            if (prefs.getBoolean("enabled", false)) {
                prefs.edit().putBoolean("enabled", false).apply()
                stopService(Intent(this, CallMonitorService::class.java))
                Toast.makeText(this, "Call monitoring disabled", Toast.LENGTH_SHORT).show()
                updateStatus()
            } else if (checkSelfPermission(Manifest.permission.READ_PHONE_STATE) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(arrayOf(Manifest.permission.READ_PHONE_STATE), REQUEST_PHONE_STATE)
            } else {
                enableMonitoring()
            }
        }
        val accessibility = Button(this).apply {
            text = "Enable Accessibility service"
            setOnClickListener { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
        }
        val access = Button(this).apply {
            text = "Enable notification access for WhatsApp"
            setOnClickListener { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
        }
        val note = TextView(this).apply {
            text = "Accessibility watches for the Phone and WhatsApp call screens and requests the display to wake. Important: Samsung's proximity sensor can still turn the display off when covered. Android does not let an ordinary app disable or override that sensor, even with Accessibility permission. Accessibility access is powerful; enable it only for this app if you accept that trade-off."
            textSize = 14f
            setTextColor(0xFF52627A.toInt())
            setPadding(0, 24, 0, 0)
        }
        root.addView(title)
        root.addView(status)
        root.addView(toggle)
        root.addView(accessibility)
        root.addView(access)
        root.addView(note)
        setContentView(root)
        updateStatus()
    }

    private fun enableMonitoring() {
        prefs.edit().putBoolean("enabled", true).apply()
        try {
            startService(Intent(this, CallMonitorService::class.java))
            Toast.makeText(this, "Call monitoring enabled", Toast.LENGTH_SHORT).show()
        } catch (_: Exception) {
            prefs.edit().putBoolean("enabled", false).apply()
            Toast.makeText(this, "Could not start monitoring", Toast.LENGTH_LONG).show()
        }
        updateStatus()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_PHONE_STATE && grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) {
            enableMonitoring()
        } else if (requestCode == REQUEST_PHONE_STATE) {
            Toast.makeText(this, "Phone permission is needed to detect SIM calls", Toast.LENGTH_LONG).show()
        }
    }

    private fun updateStatus() {
        val enabled = prefs.getBoolean("enabled", false)
        status.text = if (enabled) "Monitoring is ON" else "Monitoring is OFF"
        toggle.text = if (enabled) "Turn monitoring OFF" else "Turn monitoring ON"
    }

    companion object { private const val REQUEST_PHONE_STATE = 201 }
}