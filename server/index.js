// SafeHer Backend Emergency Relay, Live Tracking & Two-Way Guardian Response Server
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  detectConfiguredProvider,
  dispatchSmsRelay,
  isTelegramConfigured,
  isWhatsAppConfigured,
  isVoiceCallConfigured,
} from './smsRelay.js';
import { createRateLimiter, verifyRelayAccess } from './security.js';
import { createSessionStore } from './liveSessions.js';

dotenv.config();

export function createApp(options = {}) {
  const app = express();
  const persistFile =
    options.persistFile !== undefined
      ? options.persistFile
      : path.resolve(process.cwd(), 'server', 'data', 'sessions.json');

  const store = createSessionStore({ persistFile });
  const relayRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: options.relayMaxPerMin ?? 20 });
  const trackingRateLimit = createRateLimiter({ windowMs: 60_000, maxRequests: options.trackingMaxPerMin ?? 120 });
  const authGuard = verifyRelayAccess(process.env);

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'SafeHer Emergency Relay Server',
      status: 'running',
      healthEndpoint: '/health',
      webAppUrl: (process.env.PUBLIC_APP_URL || '').replace(/\/+$/, '') || undefined,
    });
  });

  app.get('/health', (_req, res) => {
    const provider = detectConfiguredProvider(process.env);
    const whatsappReady = isWhatsAppConfigured(process.env);
    const telegramReady = isTelegramConfigured(process.env);
    const voiceCallReady = isVoiceCallConfigured(process.env);
    res.json({
      ok: true,
      service: 'safeher-emergency-relay',
      smsProvider: provider,
      whatsappReady,
      telegramReady,
      voiceCallReady,
      autoSmsReady: provider !== 'none' || whatsappReady || telegramReady,
      timestamp: new Date().toISOString(),
    });
  });

  // Shared Community Danger Zones APIs
  app.get('/api/danger-zones', (_req, res) => {
    res.json({ ok: true, zones: store.listDangerZones() });
  });

  app.post('/api/danger-zones', trackingRateLimit, (req, res) => {
    const { id, label, category, latitude, longitude, note } = req.body || {};
    if (!label || typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ ok: false, error: 'label, latitude, and longitude are required.' });
    }
    const zone = store.addDangerZone({ id, label, category, latitude, longitude, note });
    return res.status(201).json({ ok: true, zone });
  });

  app.delete('/api/danger-zones/:id', trackingRateLimit, (req, res) => {
    const deleted = store.deleteDangerZone(req.params.id);
    return res.json({ ok: true, deleted });
  });

  // Live Location Tracking Session APIs
  app.post('/api/tracking/start', trackingRateLimit, authGuard, (req, res) => {
    const { sessionId, senderName, latitude, longitude, accuracy, alertId } = req.body || {};
    const session = store.startTracking({
      sessionId,
      senderName,
      latitude,
      longitude,
      accuracy,
      alertId,
    });
    res.status(201).json({ ok: true, session });
  });

  app.post('/api/tracking/:sessionId/update', trackingRateLimit, authGuard, (req, res) => {
    const { sessionId } = req.params;
    const updated = store.updateTracking(sessionId, req.body || {});
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Tracking session not found.' });
    }
    return res.json({ ok: true, session: updated });
  });

  app.get('/api/tracking/:sessionId', (req, res) => {
    const session = store.getTracking(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ ok: false, error: 'Tracking session not found.' });
    }
    return res.json({ ok: true, session });
  });

  // Two-Way Guardian Response Portal APIs
  app.get('/api/respond/:alertId', (req, res) => {
    const alert = store.getAlert(req.params.alertId);
    if (!alert) {
      return res.status(404).json({ ok: false, error: 'SOS alert session not found.' });
    }
    const tracking = alert.trackingSessionId
      ? store.getTracking(alert.trackingSessionId)
      : null;
    return res.json({ ok: true, alert, tracking });
  });

  app.post('/api/respond/:alertId', trackingRateLimit, (req, res) => {
    const result = store.recordGuardianResponse(req.params.alertId, req.body || {});
    if (!result) {
      return res.status(404).json({ ok: false, error: 'SOS alert session not found.' });
    }
    return res.json({ ok: true, ...result });
  });

  // Ambient Audio / Media Evidence Attachment
  app.post('/api/evidence', trackingRateLimit, authGuard, (req, res) => {
    const { alertId, mimeType, sizeBytes, dataUrl, durationSeconds } = req.body || {};
    if (!alertId || !dataUrl) {
      return res.status(400).json({ ok: false, error: 'alertId and dataUrl are required.' });
    }
    const evidence = store.attachEvidence(alertId, {
      mimeType,
      sizeBytes,
      dataUrl,
      durationSeconds,
    });
    if (!evidence) {
      return res.status(404).json({ ok: false, error: 'Alert session not found for evidence upload.' });
    }
    return res.status(201).json({ ok: true, evidence });
  });

  // Main Emergency SMS + WhatsApp Relay
  app.post('/api/emergency-relay', relayRateLimit, authGuard, async (req, res) => {
    try {
      const payload = req.body || {};
      const publicBase = (process.env.PUBLIC_APP_URL || '').replace(/\/+$/, '');
      const tracking = store.startTracking({
        sessionId: payload.trackingSessionId,
        senderName: payload.senderName,
        latitude: payload.location?.latitude,
        longitude: payload.location?.longitude,
        accuracy: payload.location?.accuracy,
        alertId: payload.alertId,
      });

      const alertSession = store.upsertAlertSession({
        alertId: payload.alertId,
        senderName: payload.senderName,
        message: payload.message,
        location: payload.location,
        recipients: payload.recipients,
        trackingSessionId: tracking.sessionId,
      });

      const trackingUrl =
        payload.trackingUrl ||
        (publicBase ? `${publicBase}/?track=${encodeURIComponent(tracking.sessionId)}` : '');
      const respondUrl =
        payload.respondUrl ||
        (publicBase ? `${publicBase}/?respond=${encodeURIComponent(alertSession.alertId)}` : '');

      const result = await dispatchSmsRelay({
        ...payload,
        trackingUrl,
        respondUrl,
      });

      res.status(result.statusCode).json({
        ...result.body,
        trackingSessionId: tracking.sessionId,
        alertId: alertSession.alertId,
      });
    } catch (err) {
      console.error('Emergency relay error:', err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Internal relay server error.',
      });
    }
  });

  return app;
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectExecution) {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    const provider = detectConfiguredProvider(process.env);
    const wa = isWhatsAppConfigured(process.env);
    console.log(
      `[SafeHer Relay] Listening on http://0.0.0.0:${port} (SMS: ${provider}, WhatsApp: ${wa})`
    );
  });
}
