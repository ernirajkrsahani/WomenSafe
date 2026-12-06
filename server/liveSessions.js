// SafeHer Live Location Tracking & Two-Way Guardian Response Store
import fs from 'node:fs';
import path from 'node:path';

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createSessionStore(options = {}) {
  const persistFile = options.persistFile || null;
  const state = {
    tracking: {},
    alerts: {},
    dangerZones: [],
  };

  if (persistFile && fs.existsSync(persistFile)) {
    try {
      const loaded = JSON.parse(fs.readFileSync(persistFile, 'utf8'));
      if (loaded && typeof loaded === 'object') {
        state.tracking = loaded.tracking || {};
        state.alerts = loaded.alerts || {};
        state.dangerZones = Array.isArray(loaded.dangerZones) ? loaded.dangerZones : [];
      }
    } catch {
      // Ignore corrupt persistence file and start fresh
    }
  }

  function persist() {
    if (!persistFile) return;
    try {
      fs.mkdirSync(path.dirname(persistFile), { recursive: true });
      fs.writeFileSync(persistFile, JSON.stringify(state, null, 2));
    } catch {
      // Ignore disk write errors
    }
  }

  function startTracking({ sessionId, senderName, latitude, longitude, accuracy, alertId }) {
    const id = sessionId || makeId('trk');
    const now = new Date().toISOString();
    const point =
      typeof latitude === 'number' && typeof longitude === 'number'
        ? [{ latitude, longitude, accuracy: accuracy ?? null, timestamp: now }]
        : [];

    state.tracking[id] = {
      sessionId: id,
      alertId: alertId || null,
      senderName: senderName || 'SafeHer User',
      active: true,
      startedAt: now,
      updatedAt: now,
      currentLocation: point[0] || null,
      breadcrumbs: point,
    };
    persist();
    return state.tracking[id];
  }

  function updateTracking(sessionId, { latitude, longitude, accuracy, active }) {
    const session = state.tracking[sessionId];
    if (!session) return null;

    const now = new Date().toISOString();
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      const point = {
        latitude,
        longitude,
        accuracy: accuracy ?? null,
        timestamp: now,
      };
      session.currentLocation = point;
      session.breadcrumbs.push(point);
      if (session.breadcrumbs.length > 200) {
        session.breadcrumbs = session.breadcrumbs.slice(-200);
      }
    }
    if (typeof active === 'boolean') {
      session.active = active;
    }
    session.updatedAt = now;
    persist();
    return session;
  }

  function getTracking(sessionId) {
    return state.tracking[sessionId] || null;
  }

  function upsertAlertSession({
    alertId,
    senderName,
    message,
    location,
    recipients,
    trackingSessionId,
  }) {
    const id = alertId || makeId('alt');
    const existing = state.alerts[id];
    const now = new Date().toISOString();

    state.alerts[id] = {
      alertId: id,
      senderName: senderName || existing?.senderName || 'SafeHer User',
      message: message || existing?.message || '',
      location: location || existing?.location || null,
      trackingSessionId: trackingSessionId || existing?.trackingSessionId || null,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      responses: existing?.responses || [],
      evidences: existing?.evidences || [],
      recipients: Array.isArray(recipients) ? recipients : existing?.recipients || [],
    };
    persist();
    return state.alerts[id];
  }

  function recordGuardianResponse(alertId, { guardianName, guardianPhone, action, note }) {
    const alert = state.alerts[alertId];
    if (!alert) return null;

    const now = new Date().toISOString();
    const responseRecord = {
      id: makeId('resp'),
      guardianName: guardianName || 'Guardian',
      guardianPhone: guardianPhone || '',
      action: action || 'coming',
      note: note || '',
      respondedAt: now,
    };

    alert.responses = [
      responseRecord,
      ...alert.responses.filter(
        (r) => !(guardianPhone && r.guardianPhone === guardianPhone)
      ),
    ];
    alert.updatedAt = now;
    persist();
    return { alert, responseRecord };
  }

  function attachEvidence(alertId, { mimeType, sizeBytes, dataUrl, durationSeconds }) {
    const alert = state.alerts[alertId];
    if (!alert) return null;

    const evidence = {
      id: makeId('evd'),
      mimeType: mimeType || 'audio/webm',
      sizeBytes: Number(sizeBytes || 0),
      durationSeconds: Number(durationSeconds || 0),
      dataUrl: dataUrl || '',
      capturedAt: new Date().toISOString(),
    };
    alert.evidences.unshift(evidence);
    if (alert.evidences.length > 5) {
      alert.evidences.length = 5;
    }
    alert.updatedAt = new Date().toISOString();
    persist();
    return evidence;
  }

  function getAlert(alertId) {
    return state.alerts[alertId] || null;
  }

  function listDangerZones() {
    return state.dangerZones;
  }

  function addDangerZone({ id, label, category, latitude, longitude, note }) {
    const zone = {
      id: id || makeId('dz'),
      label: String(label || 'Reported Spot'),
      category: category || 'dark_spot',
      latitude: Number(latitude),
      longitude: Number(longitude),
      note: String(note || ''),
      reportedAt: new Date().toISOString(),
    };
    state.dangerZones = [zone, ...state.dangerZones].slice(0, 100);
    persist();
    return zone;
  }

  function deleteDangerZone(id) {
    const before = state.dangerZones.length;
    state.dangerZones = state.dangerZones.filter((z) => z.id !== id);
    if (state.dangerZones.length !== before) persist();
    return state.dangerZones.length !== before;
  }

  return {
    startTracking,
    updateTracking,
    getTracking,
    upsertAlertSession,
    recordGuardianResponse,
    attachEvidence,
    getAlert,
    listDangerZones,
    addDangerZone,
    deleteDangerZone,
  };
}
