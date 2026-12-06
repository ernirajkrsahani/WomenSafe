// SafeHer Local Storage & Cloud-Synced State Persistence Service
import { EmergencyContact, AlertRecord, UserPreferences, SafetyTimerState, SafetyJourneyState, DangerZoneReport } from '../types';
import { cloudSyncService } from './cloudSync';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  phone?: string;
  bloodGroup?: string;
  allergies?: string;
  medicalNotes?: string;
  provider: 'google' | 'email' | 'guest';
  isLoggedIn: boolean;
}

export function getUserInitials(name: string, fallback = 'SH'): string {
  const initials = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return initials || fallback;
}

const STORAGE_KEYS = {
  CONTACTS: 'safeher_contacts_v3',
  PREFERENCES: 'safeher_preferences_v3',
  ALERTS: 'safeher_alerts_v3',
  TIMER: 'safeher_timer_v3',
  JOURNEY: 'safeher_journey_v3',
  DANGER_ZONES: 'safeher_danger_zones_v1',
  USER_PROFILE: 'safeher_user_profile_v3',
};

// Default Indian Starter Contacts (Family guardians + Official Indian National Helplines)
const DEFAULT_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-1',
    name: 'Mummy',
    phone: '+91 98765 43210',
    relationship: 'Mother',
    isPrimary: true,
    notifyOnSos: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'contact-2',
    name: 'Papa',
    phone: '+91 98123 45678',
    relationship: 'Father',
    isPrimary: false,
    notifyOnSos: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'contact-3',
    name: 'Sister',
    phone: '+91 98987 65432',
    relationship: 'Sister',
    isPrimary: false,
    notifyOnSos: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'contact-4',
    name: 'National Women Helpline (All India)',
    phone: '1091',
    relationship: 'Official Helpline',
    isPrimary: false,
    notifyOnSos: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'contact-5',
    name: 'All-India Police & Emergency ERSS',
    phone: '112',
    relationship: 'Official Helpline',
    isPrimary: false,
    notifyOnSos: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'contact-6',
    name: 'Women Power Line',
    phone: '1090',
    relationship: 'Official Helpline',
    isPrimary: false,
    notifyOnSos: false,
    createdAt: new Date().toISOString(),
  },
];

const DEFAULT_PREFERENCES: UserPreferences = {
  shakeEnabled: true,
  shakeSensitivity: 18,
  cooldownSeconds: 10,
  vibrationEnabled: true,
  audioBeaconEnabled: false,
  countdownDuration: 5,
  messageTemplate: 'EMERGENCY: I need immediate help. My current location is: {LOCATION}. Please contact me or dispatch assistance.',
  primaryGuardianId: 'contact-1',
  escalationIntervalSeconds: 60,
  autoEscalateSmsRetry: true,
  autoEscalateTollFreeEnabled: false,
  tollFreeEmergencyNumber: '112',
  journeyCheckInIntervalMinutes: 15,
  silentSosMode: false,
  evidenceCaptureEnabled: true,
  photoEvidenceEnabled: false,
  duressPinEnabled: false,
  realCancelPin: '1234',
  duressPanicPin: '9999',
  voiceTriggerEnabled: false,
  voiceSafeWord: 'bachao',
  lowBatteryAlertEnabled: true,
  lowBatteryThresholdPercent: 10,
  stealthDisguiseEnabled: false,
  strobeFlashEnabled: false,
  whistleAlarmEnabled: false,
  voiceCallEnabled: false,
  earbudsTriggerEnabled: false,
  screamDetectionEnabled: false,
  wakeLockEnabled: true,
  language: 'en',
};

const DEFAULT_USER_PROFILE: UserProfile = {
  id: 'user-demo-1',
  name: 'Priyanka Kumari',
  email: 'priyanka.kumari@gmail.com',
  avatar: '',
  phone: '+91 98765 00001',
  bloodGroup: 'O+',
  allergies: 'None',
  medicalNotes: '',
  provider: 'google',
  isLoggedIn: true,
};

export const storageService = {
  // User Profile & Google Login
  getUserProfile(): UserProfile {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      if (!data) {
        this.saveUserProfile(DEFAULT_USER_PROFILE);
        return DEFAULT_USER_PROFILE;
      }
      const parsed: UserProfile = JSON.parse(data);
      if (parsed.id === 'user-demo-1' && parsed.name === 'Priya Kumari') {
        const updated = {
          ...parsed,
          name: DEFAULT_USER_PROFILE.name,
          email:
            parsed.email === 'priya.kumari@gmail.com'
              ? DEFAULT_USER_PROFILE.email
              : parsed.email,
        };
        this.saveUserProfile(updated);
        return updated;
      }
      return parsed;
    } catch {
      return DEFAULT_USER_PROFILE;
    }
  },

  saveUserProfile(profile: UserProfile): void {
    localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
  },

  clearUserProfile(): void {
    const loggedOutProfile: UserProfile = {
      id: 'guest',
      name: 'Guest User',
      email: '',
      avatar: '',
      provider: 'guest',
      isLoggedIn: false,
    };
    this.saveUserProfile(loggedOutProfile);
  },

  // Contacts
  getContacts(): EmergencyContact[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CONTACTS);
      if (!data) {
        this.saveContacts(DEFAULT_CONTACTS);
        return DEFAULT_CONTACTS;
      }
      const parsed: EmergencyContact[] = JSON.parse(data);
      const legacyNameMap: Record<string, string> = {
        'Mummy (Sunita Sharma)': 'Mummy',
        'Papa (Rajesh Sharma)': 'Papa',
        'Neha (Sister)': 'Sister',
      };
      let migrated = false;
      const updated = parsed.map((contact) => {
        const cleanName = legacyNameMap[contact.name];
        if (cleanName) {
          migrated = true;
          return { ...contact, name: cleanName };
        }
        return contact;
      });
      if (migrated) {
        this.saveContacts(updated);
      }
      return updated;
    } catch {
      return DEFAULT_CONTACTS;
    }
  },

  saveContacts(contacts: EmergencyContact[]): void {
    localStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(contacts));
    void cloudSyncService.pushContacts(contacts);
  },

  addContact(contact: Omit<EmergencyContact, 'id' | 'createdAt'>): EmergencyContact {
    const contacts = this.getContacts();
    const newContact: EmergencyContact = {
      ...contact,
      id: 'contact-' + Date.now(),
      createdAt: new Date().toISOString(),
    };
    if (newContact.isPrimary) {
      contacts.forEach(c => c.isPrimary = false);
    }
    contacts.push(newContact);
    this.saveContacts(contacts);
    return newContact;
  },

  updateContact(updated: EmergencyContact): void {
    const contacts = this.getContacts();
    const index = contacts.findIndex(c => c.id === updated.id);
    if (index !== -1) {
      if (updated.isPrimary) {
        contacts.forEach(c => c.isPrimary = false);
      }
      contacts[index] = updated;
      this.saveContacts(contacts);
    }
  },

  deleteContact(id: string): void {
    const contacts = this.getContacts().filter(c => c.id !== id);
    if (contacts.length > 0 && !contacts.some(c => c.isPrimary)) {
      contacts[0].isPrimary = true;
    }
    this.saveContacts(contacts);
  },

  // Preferences
  getPreferences(): UserPreferences {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
      if (!data) {
        this.savePreferences(DEFAULT_PREFERENCES);
        return DEFAULT_PREFERENCES;
      }
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(data) };
    } catch {
      return DEFAULT_PREFERENCES;
    }
  },

  savePreferences(prefs: UserPreferences): void {
    localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs));
    void cloudSyncService.pushPreferences(prefs);
  },

  // Alert History
  getAlerts(): AlertRecord[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ALERTS);
      if (!data) return [];
      return JSON.parse(data);
    } catch {
      return [];
    }
  },

  saveAlerts(alerts: AlertRecord[]): void {
    localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
  },

  addAlert(alert: Omit<AlertRecord, 'id'>): AlertRecord {
    const alerts = this.getAlerts();
    const newAlert: AlertRecord = {
      ...alert,
      id: 'alert-' + Date.now(),
    };
    alerts.unshift(newAlert);
    if (alerts.length > 50) alerts.length = 50;
    this.saveAlerts(alerts);
    void cloudSyncService.pushAlert(newAlert);
    return newAlert;
  },

  updateAlertStatus(id: string, status: AlertRecord['status'], note?: string): void {
    const alerts = this.getAlerts();
    const record = alerts.find(a => a.id === id);
    if (record) {
      record.status = status;
      if (note) record.note = note;
      this.saveAlerts(alerts);
    }
  },

  updateAlert(updated: AlertRecord): void {
    const alerts = this.getAlerts();
    const idx = alerts.findIndex(a => a.id === updated.id);
    if (idx !== -1) {
      alerts[idx] = updated;
      this.saveAlerts(alerts);
      void cloudSyncService.pushAlert(updated);
    }
  },

  clearAlerts(): void {
    localStorage.removeItem(STORAGE_KEYS.ALERTS);
  },

  // Safety Timer
  getTimer(): SafetyTimerState | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TIMER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  saveTimer(state: SafetyTimerState | null): void {
    if (state === null) {
      localStorage.removeItem(STORAGE_KEYS.TIMER);
    } else {
      localStorage.setItem(STORAGE_KEYS.TIMER, JSON.stringify(state));
    }
  },

  // Personalized Safety Journey
  getJourney(): SafetyJourneyState | null {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.JOURNEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  saveJourney(state: SafetyJourneyState | null): void {
    if (state === null) {
      localStorage.removeItem(STORAGE_KEYS.JOURNEY);
    } else {
      localStorage.setItem(STORAGE_KEYS.JOURNEY, JSON.stringify(state));
    }
  },

  // Community Unsafe Area / Dark Spot Reports
  getDangerZones(): DangerZoneReport[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DANGER_ZONES);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  addDangerZone(report: Omit<DangerZoneReport, 'id' | 'reportedAt'>): DangerZoneReport {
    const existing = this.getDangerZones();
    const created: DangerZoneReport = {
      ...report,
      id: 'dz-' + Date.now(),
      reportedAt: new Date().toISOString(),
    };
    const next = [created, ...existing].slice(0, 50);
    localStorage.setItem(STORAGE_KEYS.DANGER_ZONES, JSON.stringify(next));
    return created;
  },

  deleteDangerZone(id: string): void {
    const next = this.getDangerZones().filter((z) => z.id !== id);
    localStorage.setItem(STORAGE_KEYS.DANGER_ZONES, JSON.stringify(next));
  },

  // Backup & Restore
  exportBackup(): string {
    const payload = {
      version: '1.0',
      appName: 'Raksha',
      exportedAt: new Date().toISOString(),
      userProfile: this.getUserProfile(),
      contacts: this.getContacts(),
      preferences: this.getPreferences(),
      alerts: this.getAlerts(),
    };
    return JSON.stringify(payload, null, 2);
  },

  importBackup(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.userProfile) {
        this.saveUserProfile(parsed.userProfile);
      }
      if (Array.isArray(parsed.contacts)) {
        this.saveContacts(parsed.contacts);
      }
      if (parsed.preferences) {
        this.savePreferences(parsed.preferences);
      }
      if (Array.isArray(parsed.alerts)) {
        this.saveAlerts(parsed.alerts);
      }
      return true;
    } catch {
      return false;
    }
  },

  async pullCloudState(): Promise<void> {
    const [remoteContacts, remotePrefs, remoteAlerts] = await Promise.all([
      cloudSyncService.pullContacts(),
      cloudSyncService.pullPreferences(),
      cloudSyncService.pullAlerts(),
    ]);

    if (remoteContacts && remoteContacts.length > 0) {
      localStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(remoteContacts));
    }
    if (remotePrefs) {
      const mergedPrefs = { ...this.getPreferences(), ...remotePrefs };
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(mergedPrefs));
    }
    if (remoteAlerts && remoteAlerts.length > 0) {
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(remoteAlerts));
    }
  },

  wipeAllData(): void {
    localStorage.removeItem(STORAGE_KEYS.CONTACTS);
    localStorage.removeItem(STORAGE_KEYS.PREFERENCES);
    localStorage.removeItem(STORAGE_KEYS.ALERTS);
    localStorage.removeItem(STORAGE_KEYS.TIMER);
    localStorage.removeItem(STORAGE_KEYS.JOURNEY);
    localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
  },
};
