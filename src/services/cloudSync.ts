// SafeHer Supabase Cloud Synchronization Service
// Keeps localStorage as offline-first cache and syncs to PostgreSQL when authenticated.
import { supabase, isSupabaseConfigured } from './supabase';
import { EmergencyContact, AlertRecord, UserPreferences, DangerZoneReport } from '../types';
import { UserProfile } from './storage';

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export const cloudSyncService = {
  async getAuthenticatedUserId(): Promise<string | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.user?.id || null;
    } catch {
      return null;
    }
  },

  async upsertProfile(profile: UserProfile): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId || !supabase) return;

    await supabase.from('profiles').upsert({
      id: userId,
      full_name: profile.name,
      phone: profile.phone || null,
      avatar_url: profile.avatar || null,
      blood_group: profile.bloodGroup || null,
      medical_notes: [
        profile.allergies ? `Allergies: ${profile.allergies}` : '',
        profile.medicalNotes || '',
      ]
        .filter(Boolean)
        .join(' | ') || null,
      updated_at: new Date().toISOString(),
    });
  },

  async pullContacts(): Promise<EmergencyContact[] | null> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId || !supabase) return null;

    const { data, error } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error || !data) return null;

    return data.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      relationship: row.relationship,
      isPrimary: Boolean(row.is_primary),
      notifyOnSos: Boolean(row.notify_on_sos),
      createdAt: row.created_at,
    }));
  },

  async pushContacts(contacts: EmergencyContact[]): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId || !supabase) return;

    // Replace user's cloud contacts cleanly to keep primary/delete state consistent
    await supabase.from('emergency_contacts').delete().eq('user_id', userId);
    if (contacts.length === 0) return;

    const rows = contacts.map((c) => ({
      ...(isValidUuid(c.id) ? { id: c.id } : {}),
      user_id: userId,
      name: c.name,
      phone: c.phone,
      relationship: c.relationship,
      is_primary: c.isPrimary,
      notify_on_sos: c.notifyOnSos,
      created_at: c.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    await supabase.from('emergency_contacts').insert(rows);
  },

  async pullPreferences(): Promise<Partial<UserPreferences> | null> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId || !supabase) return null;

    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      shakeEnabled: Boolean(data.shake_enabled),
      shakeSensitivity: Number(data.shake_sensitivity),
      cooldownSeconds: Number(data.cooldown_seconds),
      vibrationEnabled: Boolean(data.vibration_enabled),
      audioBeaconEnabled: Boolean(data.audio_beacon_enabled),
      messageTemplate: data.custom_message_template,
    };
  },

  async pushPreferences(prefs: UserPreferences): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId || !supabase) return;

    await supabase.from('user_preferences').upsert({
      user_id: userId,
      shake_enabled: prefs.shakeEnabled,
      shake_sensitivity: prefs.shakeSensitivity,
      cooldown_seconds: prefs.cooldownSeconds,
      vibration_enabled: prefs.vibrationEnabled,
      audio_beacon_enabled: prefs.audioBeaconEnabled,
      custom_message_template: prefs.messageTemplate,
      updated_at: new Date().toISOString(),
    });
  },

  async pullAlerts(): Promise<AlertRecord[] | null> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId || !supabase) return null;

    const { data, error } = await supabase
      .from('alert_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error || !data) return null;

    return data.map((row) => ({
      id: row.id,
      timestamp: row.created_at,
      type: row.alert_type,
      status: row.status,
      isTest: row.alert_type === 'test_mode' || row.status === 'tested',
      latitude: row.latitude,
      longitude: row.longitude,
      accuracy: row.accuracy,
      mapUrl: row.map_url,
      messageBody: row.message_body,
      recipients: Array.isArray(row.recipients) ? row.recipients : [],
      providerReference: row.provider_reference || undefined,
    }));
  },

  async pushAlert(alert: AlertRecord): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    if (!userId || !supabase) return;

    await supabase.from('alert_history').insert({
      ...(isValidUuid(alert.id) ? { id: alert.id } : {}),
      user_id: userId,
      alert_type: alert.type,
      status: alert.status,
      latitude: alert.latitude,
      longitude: alert.longitude,
      accuracy: alert.accuracy,
      map_url: alert.mapUrl,
      message_body: alert.messageBody,
      recipients: alert.recipients,
      provider_reference: alert.providerReference || null,
      created_at: alert.timestamp || new Date().toISOString(),
    });
  },

  async pullDangerZones(relayEndpoint?: string | null): Promise<DangerZoneReport[] | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('danger_zones')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (!error && data) {
        return data.map((row) => ({
          id: row.id,
          label: row.label,
          category: row.category,
          latitude: row.latitude,
          longitude: row.longitude,
          note: row.note || '',
          reportedAt: row.created_at,
        }));
      }
    }

    if (relayEndpoint) {
      const base = relayEndpoint.replace(/\/api\/emergency-relay\/?$/, '').replace(/\/+$/, '');
      try {
        const res = await fetch(`${base}/api/danger-zones`);
        const json = await res.json();
        if (res.ok && Array.isArray(json.zones)) return json.zones;
      } catch {
        // Fallback to local
      }
    }
    return null;
  },

  async pushDangerZone(zone: DangerZoneReport, relayEndpoint?: string | null): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    if (userId && supabase) {
      await supabase.from('danger_zones').insert({
        ...(isValidUuid(zone.id) ? { id: zone.id } : {}),
        user_id: userId,
        label: zone.label,
        category: zone.category,
        latitude: zone.latitude,
        longitude: zone.longitude,
        note: zone.note,
        created_at: zone.reportedAt,
      });
    }

    if (relayEndpoint) {
      const base = relayEndpoint.replace(/\/api\/emergency-relay\/?$/, '').replace(/\/+$/, '');
      try {
        await fetch(`${base}/api/danger-zones`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(zone),
        });
      } catch {
        // Ignore offline failure
      }
    }
  },

  async deleteRemoteDangerZone(id: string, relayEndpoint?: string | null): Promise<void> {
    const userId = await this.getAuthenticatedUserId();
    if (userId && supabase && isValidUuid(id)) {
      await supabase.from('danger_zones').delete().eq('id', id).eq('user_id', userId);
    }

    if (relayEndpoint) {
      const base = relayEndpoint.replace(/\/api\/emergency-relay\/?$/, '').replace(/\/+$/, '');
      try {
        await fetch(`${base}/api/danger-zones/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      } catch {
        // Ignore
      }
    }
  },
};
