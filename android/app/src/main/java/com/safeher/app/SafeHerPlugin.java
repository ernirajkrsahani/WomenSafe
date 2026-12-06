package com.safeher.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.telephony.SmsManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

@CapacitorPlugin(
    name = "SafeHerNative",
    permissions = {
        @Permission(
            alias = "sms",
            strings = { Manifest.permission.SEND_SMS }
        ),
        @Permission(
            alias = "media",
            strings = { Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO }
        ),
        @Permission(
            alias = "allSafety",
            strings = {
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.SEND_SMS,
                Manifest.permission.CALL_PHONE,
                Manifest.permission.CAMERA,
                Manifest.permission.RECORD_AUDIO
            }
        )
    }
)
public class SafeHerPlugin extends Plugin {
    public static final String PREFS_NAME = "safeher_bg_prefs";
    private final Handler torchHandler = new Handler(Looper.getMainLooper());
    private Runnable torchRunnable = null;
    private String activeTorchCameraId = null;

    @PluginMethod
    public void startProtectionService(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            Intent serviceIntent = new Intent(getContext(), SafeHerForegroundService.class);
            ContextCompat.startForegroundService(getContext(), serviceIntent);
            ret.put("started", true);
        } catch (Throwable ex) {
            ret.put("started", false);
            ret.put("error", ex.getMessage());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void stopProtectionService(PluginCall call) {
        Intent serviceIntent = new Intent(getContext(), SafeHerForegroundService.class);
        getContext().stopService(serviceIntent);
        JSObject ret = new JSObject();
        ret.put("stopped", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncBackgroundConfig(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        JSObject data = call.getData();

        if (data != null && data.has("shakeEnabled")) {
            editor.putBoolean("shakeEnabled", Boolean.TRUE.equals(call.getBoolean("shakeEnabled", true)));
        }
        if (data != null && data.has("shakeSensitivity")) {
            editor.putInt("shakeSensitivity", call.getInt("shakeSensitivity", 18));
        }
        if (data != null && data.has("senderName")) {
            editor.putString("senderName", call.getString("senderName", "SafeHer User"));
        }
        if (data != null && data.has("messageTemplate")) {
            editor.putString("messageTemplate", call.getString("messageTemplate", ""));
        }
        if (data != null && data.has("relayEndpoint")) {
            editor.putString("relayEndpoint", call.getString("relayEndpoint", ""));
        }
        if (data != null && data.has("contacts")) {
            JSArray arr = call.getArray("contacts");
            editor.putString("contactsJson", arr != null ? arr.toString() : "[]");
        }
        if (data != null && data.has("lastLat") && data.has("lastLng")) {
            Double lat = call.getDouble("lastLat");
            Double lng = call.getDouble("lastLng");
            if (lat != null && lng != null) {
                editor.putString("lastLat", String.valueOf(lat));
                editor.putString("lastLng", String.valueOf(lng));
            }
        }
        if (data != null && data.has("escalationIntervalSeconds")) {
            editor.putInt("escalationIntervalSeconds", Math.max(20, call.getInt("escalationIntervalSeconds", 60)));
        }
        if (data != null && data.has("autoEscalateSmsRetry")) {
            editor.putBoolean("autoEscalateSmsRetry", Boolean.TRUE.equals(call.getBoolean("autoEscalateSmsRetry", true)));
        }
        if (data != null && data.has("autoEscalateTollFreeEnabled")) {
            editor.putBoolean("autoEscalateTollFreeEnabled", Boolean.TRUE.equals(call.getBoolean("autoEscalateTollFreeEnabled", false)));
        }
        if (data != null && data.has("tollFreeEmergencyNumber")) {
            editor.putString("tollFreeEmergencyNumber", call.getString("tollFreeEmergencyNumber", "112"));
        }
        editor.apply();

        JSObject ret = new JSObject();
        ret.put("synced", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void placeDirectCall(PluginCall call) {
        String phone = call.getString("phone", "");
        String cleanPhone = phone != null ? phone.replaceAll("[^\\d+]", "") : "";
        if (cleanPhone.isEmpty()) {
            call.reject("Valid phone number is required.");
            return;
        }
        JSObject ret = new JSObject();
        try {
            boolean hasCallPerm =
                ContextCompat.checkSelfPermission(getContext(), Manifest.permission.CALL_PHONE) ==
                PackageManager.PERMISSION_GRANTED;
            Intent intent = new Intent(hasCallPerm ? Intent.ACTION_CALL : Intent.ACTION_DIAL);
            intent.setData(Uri.parse("tel:" + cleanPhone));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            ret.put("placed", true);
            ret.put("directCall", hasCallPerm);
        } catch (Throwable ex) {
            ret.put("placed", false);
            ret.put("error", ex.getMessage());
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void ensureMediaPermissions(PluginCall call) {
        if (getPermissionState("media") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("media", call, "mediaPermissionCallback");
    }

    @PermissionCallback
    private void mediaPermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("media") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestCoreSafetyPermissions(PluginCall call) {
        if (getPermissionState("allSafety") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("allSafety", call, "allSafetyPermissionCallback");
    }

    @PermissionCallback
    private void allSafetyPermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("granted", getPermissionState("allSafety") == PermissionState.GRANTED);
        ret.put("smsGranted", getPermissionState("sms") == PermissionState.GRANTED);
        ret.put("mediaGranted", getPermissionState("media") == PermissionState.GRANTED);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimization(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            ret.put("ignoring", true);
            call.resolve(ret);
            return;
        }
        try {
            Context ctx = getContext();
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            String pkg = ctx.getPackageName();
            if (pm != null && pm.isIgnoringBatteryOptimizations(pkg)) {
                ret.put("ignoring", true);
                call.resolve(ret);
                return;
            }
            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            intent.setData(Uri.parse("package:" + pkg));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            ret.put("prompted", true);
            call.resolve(ret);
        } catch (Throwable ex) {
            try {
                Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
                ret.put("prompted", true);
            } catch (Throwable ignored) {
                ret.put("prompted", false);
            }
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void startTorchStrobe(PluginCall call) {
        int durationSeconds = Math.max(1, Math.min(30, call.getInt("durationSeconds", 6)));
        stopTorchInternal();

        try {
            CameraManager cameraManager = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
            if (cameraManager == null) {
                call.resolve(new JSObject().put("started", false));
                return;
            }

            String foundId = null;
            for (String id : cameraManager.getCameraIdList()) {
                CameraCharacteristics chars = cameraManager.getCameraCharacteristics(id);
                Boolean hasFlash = chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                Integer lensFacing = chars.get(CameraCharacteristics.LENS_FACING);
                if (Boolean.TRUE.equals(hasFlash) &&
                    (lensFacing == null || lensFacing == CameraCharacteristics.LENS_FACING_BACK)) {
                    foundId = id;
                    break;
                }
            }

            if (foundId == null) {
                call.resolve(new JSObject().put("started", false));
                return;
            }

            activeTorchCameraId = foundId;
            final long endAt = System.currentTimeMillis() + (durationSeconds * 1000L);
            final boolean[] state = { false };

            torchRunnable = new Runnable() {
                @Override
                public void run() {
                    if (activeTorchCameraId == null || System.currentTimeMillis() >= endAt) {
                        stopTorchInternal();
                        return;
                    }
                    state[0] = !state[0];
                    try {
                        cameraManager.setTorchMode(activeTorchCameraId, state[0]);
                    } catch (Exception ignored) {
                        stopTorchInternal();
                        return;
                    }
                    torchHandler.postDelayed(this, 250L);
                }
            };

            torchHandler.post(torchRunnable);
            call.resolve(new JSObject().put("started", true));
        } catch (Exception ex) {
            stopTorchInternal();
            call.resolve(new JSObject().put("started", false));
        }
    }

    @PluginMethod
    public void stopTorchStrobe(PluginCall call) {
        stopTorchInternal();
        call.resolve(new JSObject().put("stopped", true));
    }

    private void stopTorchInternal() {
        if (torchRunnable != null) {
            torchHandler.removeCallbacks(torchRunnable);
            torchRunnable = null;
        }
        if (activeTorchCameraId != null) {
            try {
                CameraManager cameraManager = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
                if (cameraManager != null) {
                    cameraManager.setTorchMode(activeTorchCameraId, false);
                }
            } catch (Exception ignored) {
                // Ignore cleanup failure
            }
            activeTorchCameraId = null;
        }
    }

    @PluginMethod
    public void sendDirectSms(PluginCall call) {
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            requestPermissionForAlias("sms", call, "smsPermissionCallback");
            return;
        }
        dispatchSmsWithManager(call);
    }

    @PermissionCallback
    private void smsPermissionCallback(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) {
            dispatchSmsWithManager(call);
        } else {
            call.reject("SEND_SMS permission denied by user.");
        }
    }

    private void dispatchSmsWithManager(PluginCall call) {
        JSArray phones = call.getArray("phones");
        String message = call.getString("message", "");
        if (phones == null || phones.length() == 0 || message == null || message.isEmpty()) {
            call.reject("Phones array and non-empty message are required.");
            return;
        }

        try {
            SmsManager smsManager = SmsManager.getDefault();
            ArrayList<String> parts = smsManager.divideMessage(message);
            int sentCount = 0;

            for (int i = 0; i < phones.length(); i++) {
                String number = phones.optString(i, "").replaceAll("[^\\d+]", "");
                if (number.length() >= 3) {
                    smsManager.sendMultipartTextMessage(number, null, parts, null, null);
                    sentCount++;
                }
            }

            JSObject ret = new JSObject();
            ret.put("ok", sentCount > 0);
            ret.put("sentCount", sentCount);
            call.resolve(ret);
        } catch (Exception ex) {
            call.reject("Failed to send direct SMS: " + ex.getMessage());
        }
    }

    @Override
    protected void handleOnDestroy() {
        stopTorchInternal();
        super.handleOnDestroy();
    }
}
