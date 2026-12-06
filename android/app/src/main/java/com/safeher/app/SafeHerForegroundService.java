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
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;

public class SafeHerForegroundService extends Service implements SensorEventListener {
    public static final String CHANNEL_ID = "safeher_protection_channel";
    public static final String ALERT_CHANNEL_ID = "safeher_emergency_alert_channel";
    public static final String ACTION_CANCEL_ESCALATION = "com.safeher.app.CANCEL_ESCALATION";
    private static final int NOTIFICATION_ID = 1001;
    private static final int ALERT_NOTIFICATION_ID = 1002;
    private static final long COOLDOWN_MS = 12000L;
    private static final long SECOND_SHAKE_WINDOW_MS = 2800L;

    private SensorManager sensorManager;
    private Sensor accelerometer;
    private PowerManager.WakeLock wakeLock;
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2);
    private ScheduledFuture<?> tier2Task;
    private ScheduledFuture<?> tier3TollFreeTask;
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
        if (intent != null && ACTION_CANCEL_ESCALATION.equals(intent.getAction())) {
            cancelPendingEscalations();
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(ALERT_NOTIFICATION_ID);
            return START_STICKY;
        }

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

    private void cancelPendingEscalations() {
        if (tier2Task != null) {
            tier2Task.cancel(false);
            tier2Task = null;
        }
        if (tier3TollFreeTask != null) {
            tier3TollFreeTask.cancel(false);
            tier3TollFreeTask = null;
        }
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
        vibrateEmergencyPattern();
        cancelPendingEscalations();

        final String alertId = "alt-bg-" + System.currentTimeMillis();

        scheduler.execute(() -> {
            SharedPreferences prefs = getSharedPreferences(SafeHerPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            String senderName = prefs.getString("senderName", "SafeHer User");
            String template = prefs.getString(
                "messageTemplate",
                "EMERGENCY: I need immediate help. My current location is: {LOCATION}."
            );
            String relayEndpoint = prefs.getString("relayEndpoint", "");
            String contactsJson = prefs.getString("contactsJson", "[]");
            int escalationSeconds = Math.max(20, prefs.getInt("escalationIntervalSeconds", 60));
            boolean autoRetry = prefs.getBoolean("autoEscalateSmsRetry", true);
            boolean autoTollFree = prefs.getBoolean("autoEscalateTollFreeEnabled", false);
            String tollFreeNumber = prefs.getString("tollFreeEmergencyNumber", "112");

            double[] coords = resolveBestLocation(prefs);
            String mapUrl = coords != null
                ? String.format(java.util.Locale.US, "https://www.google.com/maps?q=%.6f,%.6f", coords[0], coords[1])
                : "[Live GPS Pending]";
            String fullMessage = template.contains("{LOCATION}")
                ? template.replace("{LOCATION}", mapUrl)
                : template + "\nLocation: " + mapUrl;

            // Tier 1 + Multi-Family Initial Broadcast
            sendBackgroundSimSms(contactsJson, fullMessage);
            if (relayEndpoint != null && !relayEndpoint.isEmpty()) {
                sendBackgroundRelay(relayEndpoint, alertId, senderName, fullMessage, contactsJson, coords, mapUrl);
            }

            postTriggeredNotification(
                "🚨 SafeHer Shake SOS Sent!",
                "Sent to all family members. Auto-backup armed in " + escalationSeconds + "s."
            );

            // Tier 2/3 Backup Transfer if no family member acknowledges within escalationSeconds
            if (autoRetry) {
                tier2Task = scheduler.schedule(() -> {
                    if (hasAnyGuardianResponded(relayEndpoint, alertId)) {
                        cancelPendingEscalations();
                        return;
                    }
                    String escalatedMsg =
                        "[ESCALATED TIER 2 - NO FAMILY RESPONSE] Urgent help needed by " + senderName + ": " + mapUrl;
                    sendBackgroundSimSms(contactsJson, escalatedMsg);
                    if (relayEndpoint != null && !relayEndpoint.isEmpty()) {
                        sendBackgroundRelay(relayEndpoint, alertId, senderName, escalatedMsg, contactsJson, coords, mapUrl);
                    }
                    postTriggeredNotification(
                        "⚠ SafeHer Escalated to Backup Family!",
                        "No family confirmation yet — re-sent urgent alert to all contacts."
                    );
                }, escalationSeconds, TimeUnit.SECONDS);
            }

            // Tier 3 Toll-Free (112 / 1091) Fallback if NO family responds after 2x timeout
            if (autoTollFree && tollFreeNumber != null && !tollFreeNumber.isEmpty()) {
                int tier3Delay = escalationSeconds * 2;
                tier3TollFreeTask = scheduler.schedule(() -> {
                    if (hasAnyGuardianResponded(relayEndpoint, alertId)) {
                        return;
                    }
                    String policeMsg =
                        "WOMEN SAFETY SOS (" + senderName + "): No family member responded. Location: " + mapUrl;
                    sendSingleSimSms(tollFreeNumber, policeMsg);
                    dialOrCallEmergency(tollFreeNumber);
                    postTriggeredNotification(
                        "🚨 Escalated to Toll-Free " + tollFreeNumber,
                        "No family responded — contacted emergency helpline " + tollFreeNumber + "."
                    );
                }, tier3Delay, TimeUnit.SECONDS);
            }
        });

        try {
            Intent sosIntent = new Intent(this, MainActivity.class);
            sosIntent.setAction(Intent.ACTION_VIEW);
            sosIntent.setData(Uri.parse("com.safeher.app://sos?autosos=1"));
            sosIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(sosIntent);
        } catch (Throwable ignored) {
            // Background alert pipeline already running
        }
    }

    private boolean hasAnyGuardianResponded(String relayEndpoint, String alertId) {
        if (relayEndpoint == null || relayEndpoint.isEmpty() || !relayEndpoint.contains("/api/")) {
            return false;
        }
        HttpURLConnection conn = null;
        try {
            String base = relayEndpoint.substring(0, relayEndpoint.indexOf("/api/"));
            URL url = new URL(base + "/api/respond/" + alertId);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            if (conn.getResponseCode() != 200) return false;

            BufferedReader reader = new BufferedReader(
                new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8)
            );
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) sb.append(line);
            reader.close();

            JSONObject json = new JSONObject(sb.toString());
            JSONArray acks = json.optJSONArray("acknowledgements");
            if (acks != null) {
                for (int i = 0; i < acks.length(); i++) {
                    JSONObject item = acks.optJSONObject(i);
                    if (item != null) {
                        String action = item.optString("action", "");
                        if ("coming".equals(action) || "call_me".equals(action)) {
                            return true;
                        }
                    }
                }
            }
        } catch (Throwable ignored) {
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
        return false;
    }

    private void vibrateEmergencyPattern() {
        try {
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

    private void sendSingleSimSms(String rawNumber, String message) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        try {
            String num = rawNumber.replaceAll("[^\\d+]", "");
            if (num.length() < 3) return;
            SmsManager smsManager = SmsManager.getDefault();
            ArrayList<String> parts = smsManager.divideMessage(message);
            smsManager.sendMultipartTextMessage(num, null, parts, null, null);
        } catch (Throwable ignored) {
            // Ignore carrier error
        }
    }

    private void sendBackgroundSimSms(String contactsJson, String message) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        try {
            JSONArray arr = new JSONArray(contactsJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject c = arr.optJSONObject(i);
                if (c != null) {
                    sendSingleSimSms(c.optString("phone", ""), message);
                }
            }
        } catch (Throwable ignored) {
            // Ignore malformed contacts
        }
    }

    private void dialOrCallEmergency(String phone) {
        try {
            String clean = phone.replaceAll("[^\\d+]", "");
            if (clean.isEmpty()) return;
            boolean hasCall =
                ContextCompat.checkSelfPermission(this, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED;
            Intent intent = new Intent(hasCall ? Intent.ACTION_CALL : Intent.ACTION_DIAL);
            intent.setData(Uri.parse("tel:" + clean));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (Throwable ignored) {
            // Best-effort emergency call
        }
    }

    private void sendBackgroundRelay(
        String relayEndpoint,
        String alertId,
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
            body.put("alertId", alertId);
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
            // Offline or timeout
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void postTriggeredNotification(String title, String bodyText) {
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

            Intent cancelIntent = new Intent(this, SafeHerForegroundService.class);
            cancelIntent.setAction(ACTION_CANCEL_ESCALATION);
            PendingIntent cancelPi = PendingIntent.getService(
                this,
                2,
                cancelIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Notification alert = new NotificationCompat.Builder(this, ALERT_CHANNEL_ID)
                .setContentTitle(title)
                .setContentText(bodyText)
                .setSmallIcon(R.drawable.ic_safeher_notif)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setContentIntent(pi)
                .addAction(0, "I Am Safe (Stop Escalation)", cancelPi)
                .build();
            nm.notify(ALERT_NOTIFICATION_ID, alert);
        } catch (Throwable ignored) {
            // Ignore notification error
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
        cancelPendingEscalations();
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
        scheduler.shutdownNow();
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
