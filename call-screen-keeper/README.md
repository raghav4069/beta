# Call Screen Keeper · 0.1.0-beta

Experimental Android app for Samsung Galaxy J8 / Android 10.

## What it does
- Monitors cellular call state.
- Offers optional WhatsApp call-notification detection through Android Notification Access.
- Acquires a timed screen-bright wake lock while a call is detected.
- Includes an in-app master switch and a foreground monitoring notification.

## Important limitation
This is a best-effort experiment, not a true proximity-sensor disable switch. Regular third-party Android apps cannot disable the system proximity sensor or override every OEM telephony policy. Samsung's in-call screen may still turn off when the sensor is covered. WhatsApp notification wording/category also varies by version, so detection is not guaranteed. The wake lock may be overridden by the system proximity policy.

## Build
Run `gradle assembleDebug` from this directory with JDK 17. GitHub Actions builds a debug APK and uploads it as the **Call-Screen-Keeper-beta** workflow artifact.

## Permissions
- Phone state: detect cellular call state.
- Notification access: optional WhatsApp call-notification detection.
- Wake lock: request the display to remain awake while a call is detected.

Disable monitoring in the app and revoke Notification Access in Android Settings whenever you no longer want it.
