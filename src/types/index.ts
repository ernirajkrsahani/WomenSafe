// SafeHer Application Types

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  notifyOnSos: boolean;
  createdAt: string;
}

export type LocationPermissionStatus = 
  | 'idle' 
  | 'prompt' 
  | 'requesting' 
  | 'granted' 
  | 'denied' 
  | 'unavailable' 
  | 'timeout';

export interface LocationData {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  timestamp: number | null;
  mapUrl: string;
  status: LocationPermissionStatus;
  error: string | null;
}

export type AlertType = 
  | 'manual_sos' 
  | 'shake_detected' 
  | 'timer_expired' 
  | 'test_mode' 
  | 'quick_checkin';

export type AlertStatus = 
  | 'prepared' 
  | 'sms_opened' 
  | 'shared' 
  | 'provider_sent' 
  | 'cancelled' 
  | 'tested';

export interface AlertContactSummary {
  name: string;
  phone: string;
  isPrimary: boolean;
}

export interface AlertRecord {
  id: string;
  timestamp: string;
  type: AlertType;
  status: AlertStatus;
  isTest: boolean;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  mapUrl: string | null;
  messageBody: string;
  recipients: AlertContactSummary[];
  providerReference?: string;
  note?: string;
}

export interface SafetyTimerState {
  durationMinutes: number;
  remainingSeconds: number;
  isActive: boolean;
  isPaused: boolean;
  destination: string;
  startedAt: string | null;
}

export interface UserPreferences {
  shakeEnabled: boolean;
  shakeSensitivity: number; // 12 (high) to 30 (low), default 18
  cooldownSeconds: number; // Cooldown after alert trigger
  vibrationEnabled: boolean;
  audioBeaconEnabled: boolean;
  countdownDuration: number; // seconds (default 5s)
  messageTemplate: string;
  primaryGuardianId: string | null;
  backendRelayUrl?: string;
}

export type MotionSupportStatus = 
  | 'checking' 
  | 'supported' 
  | 'needs_permission' 
  | 'permission_denied' 
  | 'unsupported';

export type ActiveTab = 
  | 'dashboard' 
  | 'sos' 
  | 'contacts' 
  | 'location' 
  | 'workflow' 
  | 'timer' 
  | 'history' 
  | 'settings' 
  | 'privacy';
