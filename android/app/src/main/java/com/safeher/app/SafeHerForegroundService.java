package com.safeher.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationManager;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.telephony.SmsManager;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

public class SafeHerForegroundService extends Service implements SensorEventListener {
    public static final String CHANNEL_ID = "safeher_protection_channel";
    public static final String ALERT_CHANNEL_ID = "safeher_emergency_alert_channel";
    private static final int NOTIFICATION_ID = 1001;
    private static final int ALERT_NOTIFICATION_ID = 1002;
    private static final long COOLDOWN_MS = 12000L;
    private static final long SECOND_SHAKE_WINDOW_MS = 2800L;

    private SensorManager sensorManager;
    private Sensor accelerometer;
    private PowerManager.WakeLock wakeLock;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private float lastX = 0f, lastY = 0f, lastZ = 0f;
    private boolean initialized = false;
    private long lastTriggerMs = 0L;
    private long firstShakeMs = 0L;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannels();
        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        }
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "SafeHer:ShakeMonitor");
                wakeLock.setReferenceCounted(false);
                wakeLock.acquire();
            }
        } catch (Throwable ignored) {
            // Safe fallback
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("SafeHer Protection Active")
            .setContentText("Background shake-to-SOS works even when screen is locked.")
            .setSmallIcon(R.drawable.ic_safeher_notif)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .build();

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (Throwable ignored) {
            stopSelf();
            return START_NOT_STICKY;
        }

        if (sensorManager != null && accelerometer != null) {
            sensorManager.unregisterListener(this);
            sensorManager.registerListener(this, accelerometer, SensorManager.SENSOR_DELAY_GAME);
        }

        return START_STICKY;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event.sensor.getType() != Sensor.TYPE_ACCELEROMETER) return;

        float x = event.values[0];
        float y = event.values[1];
        float z = event.values[2];

        if (!initialized) {
            lastX = x;
            lastY = y;
            lastZ = z;
            initialized = true;
            return;
        }

        float dx = Math.abs(x - lastX);
        float dy = Math.abs(y - lastY);
        float dz = Math.abs(z - lastZ);
        lastX = x;
        lastY = y;
        lastZ = z;

        double magnitude = Math.sqrt(dx * dx + dy * dy + dz * dz);
        SharedPreferences prefs = getSharedPreferences(SafeHerPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        int savedSensitivity = prefs.getInt("shakeSensitivity", 18);
        float primaryThreshold = Math.max(15.0f, savedSensitivity * 1.15f);
        float moderateThreshold = primaryThreshold * 0.65f;

        long now = System.currentTimeMillis();
        if ((now - lastTriggerMs) <= COOLDOWN_MS) {
            return;
        }

        // Instant trigger on strong 1st shake, OR auto-trigger if 1st was lighter & 2nd shake follows within 2.8s
        boolean triggered = false;
        if (magnitude >= primaryThreshold) {
            triggered = true;
        } else if (magnitude >= moderateThreshold) {
            if (firstShakeMs > 0L && (now - firstShakeMs) <= SECOND_SHAKE_WINDOW_MS && (now - firstShakeMs) >= 180L) {
                triggered = true;
            } else {
                firstShakeMs = now;
            }
        }

        if (triggered) {
            lastTriggerMs = now;
            firstShakeMs = 0L;
            handleBackgroundShakeSos();
        }
    }

    private void handleBackgroundShakeSos() {
        // 1. Vibrate phone hardware immediately (works even when screen is locked/off!)
        vibrateEmergencyPattern();

        // 2. Dispatch SMS + Online Relay in background thread WITHOUT needing app UI open
        executor.execute(() -> {
            SharedPreferences prefs = getSharedPreferences(SafeHerPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            String senderName = prefs.getString("senderName", "SafeHer User");
            String template = prefs.getString(
                "messageTemplate",
                "EMERGENCY: I need immediate help. My current location is: {LOCATION}."
            );
            String relayEndpoint = prefs.getString("relayEndpoint", "");
            String contactsJson = prefs.getString("contactsJson", "[]");

            double[] coords = resolveBestLocation(prefs);
            String mapUrl = coords != null
                ? String.format(java.util.Locale.US, "https://www.google.com/maps?q=%.6f,%.6f", coords[0], coords[1])
                : "[Live GPS Pending]";
            String fullMessage = template.contains("{LOCATION}")
                ? template.replace("{LOCATION}", mapUrl)
                : template + "\nLocation: " + mapUrl;

            // Send Direct Android SIM SMS in background (0 internet required)
            sendBackgroundSimSms(contactsJson, fullMessage);

            // Send HTTP Relay to Render / Telegram in background (if internet available)
            if (relayEndpoint != null && !relayEndpoint.isEmpty()) {
                sendBackgroundRelay(relayEndpoint, senderName, fullMessage, contactsJson, coords, mapUrl);
            }

            postTriggeredNotification();
        });

        // 3. Also attempt opening UI if device allows it (non-fatal if blocked while locked)
        try {
            Intent sosIntent = new Intent(this, MainActivity.class);
            sosIntent.setAction(Intent.ACTION_VIEW);
            sosIntent.setData(Uri.parse("com.safeher.app://sos?autosos=1"));
            sosIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(sosIntent);
        } catch (Throwable ignored) {
            // Background SMS + Telegram + Vibration already fired!
        }
    }

    private void vibrateEmergencyPattern() {
        try {
            // Extended 7-pulse urgent SOS vibration pattern (~5 seconds total)
            long[] pattern = new long[]{
                0, 500, 120, 500, 120, 500, 120, 600, 120, 600, 120, 700, 120, 800
            };
            Vibrator vibrator = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) vibrator = vm.getDefaultVibrator();
            } else {
                vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vibrator == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                VibrationEffect effect = VibrationEffect.createWaveform(pattern, -1);
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                vibrator.vibrate(effect, attrs);
            } else {
                vibrator.vibrate(pattern, -1);
            }
        } catch (Throwable ignored) {
            // Ignore hardware unavailability
        }
    }

    private double[] resolveBestLocation(SharedPreferences prefs) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
            try {
                LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
                if (lm != null) {
                    Location gps = lm.getLastKnownLocation(LocationManager.GPS_PROVIDER);
                    Location net = lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
                    Location best = gps != null ? gps : net;
                    if (best != null) {
                        return new double[]{ best.getLatitude(), best.getLongitude() };
                    }
                }
            } catch (Throwable ignored) {
                // Fall back to saved coords below
            }
        }
        String latStr = prefs.getString("lastLat", "");
        String lngStr = prefs.getString("lastLng", "");
        if (!latStr.isEmpty() && !lngStr.isEmpty()) {
            try {
                return new double[]{ Double.parseDouble(latStr), Double.parseDouble(lngStr) };
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private void sendBackgroundSimSms(String contactsJson, String message) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        try {
            JSONArray arr = new JSONArray(contactsJson);
            SmsManager smsManager = SmsManager.getDefault();
            ArrayList<String> parts = smsManager.divideMessage(message);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject c = arr.optJSONObject(i);
                if (c == null) continue;
                String num = c.optString("phone", "").replaceAll("[^\\d+]", "");
                if (num.length() >= 3) {
                    smsManager.sendMultipartTextMessage(num, null, parts, null, null);
                }
            }
        } catch (Throwable ignored) {
            // Ignore malformed contacts or carrier failure
        }
    }

    private void sendBackgroundRelay(
        String relayEndpoint,
        String senderName,
        String message,
        String contactsJson,
        double[] coords,
        String mapUrl
    ) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(relayEndpoint);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(20000);
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setDoOutput(true);

            JSONArray recipients = new JSONArray(contactsJson);
            if (recipients.length() == 0) {
                recipients.put(new JSONObject().put("name", "Emergency Backup").put("phone", "112"));
            }

            JSONObject loc = new JSONObject();
            if (coords != null) {
                loc.put("latitude", coords[0]);
                loc.put("longitude", coords[1]);
                loc.put("mapUrl", mapUrl);
            }

            JSONObject body = new JSONObject();
            body.put("senderName", senderName);
            body.put("message", message);
            body.put("recipients", recipients);
            body.put("location", loc);
            body.put("isTest", false);

            byte[] bytes = body.toString().getBytes(StandardCharsets.UTF_8);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(bytes);
            }
            conn.getResponseCode();
        } catch (Throwable ignored) {
            // Offline or timeout; SIM SMS already ran
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void postTriggeredNotification() {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Intent openIntent = new Intent(this, MainActivity.class);
            openIntent.setData(Uri.parse("com.safeher.app://sos?autosos=1"));
            openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(
                this,
                1,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            Notification alert = new NotificationCompat.Builder(this, ALERT_CHANNEL_ID)
                .setContentTitle("🚨 SafeHer Shake SOS Sent!")
                .setContentText("Background emergency SMS & online alert dispatched.")
                .setSmallIcon(R.drawable.ic_safeher_notif)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();
            nm.notify(ALERT_NOTIFICATION_ID, alert);
        } catch (Throwable ignored) {
            // Ignore notification permission denial
        }
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        try {
            SharedPreferences prefs = getSharedPreferences(SafeHerPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            if (prefs.getBoolean("shakeEnabled", true)) {
                Intent restartIntent = new Intent(getApplicationContext(), SafeHerBootReceiver.class);
                restartIntent.setAction("com.safeher.app.RESTART_PROTECTION");
                PendingIntent pi = PendingIntent.getBroadcast(
                    getApplicationContext(),
                    2001,
                    restartIntent,
                    PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_IMMUTABLE
                );
                AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
                if (am != null) {
                    am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + 1200, pi);
                }
            }
        } catch (Throwable ignored) {
            // Best-effort revive
        }
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // Not used
    }

    @Override
    public void onDestroy() {
        if (sensorManager != null) {
            sensorManager.unregisterListener(this);
        }
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Throwable ignored) {
                // Ignore
            }
        }
        executor.shutdownNow();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager == null) return;

            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "SafeHer Active Protection",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps background shake detection ready even when locked.");
            manager.createNotificationChannel(channel);

            NotificationChannel alertChannel = new NotificationChannel(
                ALERT_CHANNEL_ID,
                "SafeHer Emergency SOS Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            alertChannel.setDescription("Immediate confirmation when background shake SOS fires.");
            alertChannel.enableVibration(true);
            manager.createNotificationChannel(alertChannel);
        }
    }
}
