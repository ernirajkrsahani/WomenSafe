package com.safeher.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import androidx.core.content.ContextCompat;

public class SafeHerBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            "com.safeher.app.RESTART_PROTECTION".equals(action)) {
            SharedPreferences prefs = context.getSharedPreferences(SafeHerPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            boolean enabled = prefs.getBoolean("shakeEnabled", true);
            if (enabled) {
                try {
                    Intent serviceIntent = new Intent(context, SafeHerForegroundService.class);
                    ContextCompat.startForegroundService(context, serviceIntent);
                } catch (Throwable ignored) {
                    // Android 12+ may restrict boot foreground starts on some OEMs
                }
            }
        }
    }
}
