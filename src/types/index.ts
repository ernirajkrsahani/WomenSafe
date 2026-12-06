// SafeHer Application Types

export type GuardianResponsibility =
  | 'call_user'
  | 'track_location'
  | 'contact_police'
  | 'come_to_location'
  | 'backup_coordinator';

export type GuardianResponseAction = 'coming' | 'call_me' | 'need_more_help';

export type GuardianDeliveryStatus = 'queued' | 'delivered' | 'failed';

export type GuardianAssignmentStatus = 'assigned' | 'accepted' | 'completed' | 'reassigned';

export type EscalationTier = 1 | 2 | 3;

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  notifyOnSos: boolean;
  priorityTier?: EscalationTier;
  defaultDuty?: GuardianResponsibility;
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
  contactId?: string;
  name: string;
  phone: string;
  isPrimary: boolean;
  priorityTier?: EscalationTier;
}

export interface GuardianResponseRecord {
  guardianId: string;
  guardianName: string;
  guardianPhone: string;
  priorityTier: EscalationTier;
  deliveryStatus: GuardianDeliveryStatus;
  deliveredAt?: string;
  acknowledgedAt?: string;
  responseAction?: GuardianResponseAction;
  note?: string;
}

export interface GuardianAssignmentRecord {
  id: string;
  guardianId: string;
  guardianName: string;
  responsibility: GuardianResponsibility;
  status: GuardianAssignmentStatus;
  assignedAt: string;
  acceptedAt?: string;
  completedAt?: string;
}

export interface EscalationStepLog {
  id: string;
  tier: EscalationTier;
  triggeredAt: string;
  reason: 'initial_dispatch' | 'timeout_unacknowledged' | 'guardian_need_more_help' | 'manual_escalation';
  notifiedGuardians: string[];
  status: 'active' | 'acknowledged' | 'halted_by_acceptance';
}

export type IncidentEventType =
  | 'sos_triggered'
  | 'location_updated'
  | 'guardian_notified'
  | 'guardian_responded'
  | 'duty_assigned'
  | 'duty_status_changed'
  | 'escalated'
  | 'escalation_halted'
  | 'resolved';

export interface IncidentTimelineEvent {
  id: string;
  timestamp: string;
  type: IncidentEventType;
  title: string;
  detail: string;
  actor?: string;
}

export type IncidentResolutionStatus = 'active' | 'monitoring' | 'resolved';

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
  trackingSessionId?: string;
  trackingUrl?: string;
  respondUrl?: string;
  audioEvidenceDataUrl?: string;
  audioEvidenceDurationSeconds?: number;
  photoEvidenceDataUrl?: string;
  guardianResponses?: GuardianResponseRecord[];
  assignedResponsibilities?: GuardianAssignmentRecord[];
  escalationHistory?: EscalationStepLog[];
  timelineEvents?: IncidentTimelineEvent[];
  resolutionStatus?: IncidentResolutionStatus;
  resolvedAt?: string;
  resolutionNote?: string;
  escalationTimeoutSeconds?: number;
  activeEscalationTier?: EscalationTier;
  lastKnownLocation?: {
    latitude: number;
    longitude: number;
    accuracy: number | null;
    mapUrl: string | null;
    updatedAt: string;
  };
}

export interface SafetyTimerState {
  durationMinutes: number;
  remainingSeconds: number;
  isActive: boolean;
  isPaused: boolean;
  destination: string;
  startedAt: string | null;
}

export type SafetyJourneyStatus =
  | 'in_progress'
  | 'safe_arrival'
  | 'missed_checkin'
  | 'cancelled'
  | 'escalated';

export interface SafetyJourneyState {
  id: string;
  startLocation: string;
  startCoords?: { latitude: number; longitude: number } | null;
  destination: string;
  destinationCoords?: { latitude: number; longitude: number } | null;
  startedAt: string;
  expectedArrivalTime: string;
  durationMinutes: number;
  checkInIntervalMinutes: number;
  nextCheckInTime: string;
  selectedGuardianIds: string[];
  status: SafetyJourneyStatus;
  checkInCount: number;
  lastCheckInAt?: string;
  missedCheckInGraceSecondsRemaining?: number;
  nonEmergencyAlertSent?: boolean;
  rideType?: 'cab' | 'auto' | 'bus' | 'walk' | 'other';
  vehicleNumber?: string;
  driverName?: string;
  driverPhone?: string;
  lastKnownPoint?: { latitude: number; longitude: number } | null;
  lastMovedAt?: number;
  deviationAlertSent?: boolean;
  inactivityAlertSent?: boolean;
}

export type DangerZoneCategory = 'dark_spot' | 'harassment' | 'isolated' | 'safe_hub';

export interface DangerZoneReport {
  id: string;
  label: string;
  category: DangerZoneCategory;
  latitude: number;
  longitude: number;
  note: string;
  reportedAt: string;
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
  escalationIntervalSeconds?: number;
  autoEscalateSmsRetry?: boolean;
  autoEscalateTollFreeEnabled?: boolean;
  tollFreeEmergencyNumber?: string;
  journeyCheckInIntervalMinutes?: number;
  silentSosMode?: boolean;
  evidenceCaptureEnabled?: boolean;
  photoEvidenceEnabled?: boolean;
  duressPinEnabled?: boolean;
  realCancelPin?: string;
  duressPanicPin?: string;
  voiceTriggerEnabled?: boolean;
  voiceSafeWord?: string;
  lowBatteryAlertEnabled?: boolean;
  lowBatteryThresholdPercent?: number;
  stealthDisguiseEnabled?: boolean;
  strobeFlashEnabled?: boolean;
  whistleAlarmEnabled?: boolean;
  voiceCallEnabled?: boolean;
  earbudsTriggerEnabled?: boolean;
  screamDetectionEnabled?: boolean;
  wakeLockEnabled?: boolean;
  language?: 'en' | 'hi';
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
  | 'privacy'
  | 'presentation'
  | 'showcase';
