export interface TrackingPoint {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: string;
}

export interface TrackingSession {
  sessionId: string;
  alertId: string | null;
  senderName: string;
  active: boolean;
  startedAt: string;
  updatedAt: string;
  currentLocation: TrackingPoint | null;
  breadcrumbs: TrackingPoint[];
}

export function createSessionStore(options?: { persistFile?: string | null }): {
  startTracking: (input: {
    sessionId?: string;
    senderName?: string;
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
    alertId?: string;
  }) => TrackingSession;
  updateTracking: (
    sessionId: string,
    input: { latitude?: number; longitude?: number; accuracy?: number | null; active?: boolean }
  ) => TrackingSession | null;
  getTracking: (sessionId: string) => TrackingSession | null;
  upsertAlertSession: (input: Record<string, unknown>) => Record<string, unknown>;
  recordGuardianResponse: (
    alertId: string,
    input: Record<string, unknown>
  ) => Record<string, unknown> | null;
  attachEvidence: (
    alertId: string,
    input: Record<string, unknown>
  ) => Record<string, unknown> | null;
  getAlert: (alertId: string) => Record<string, unknown> | null;
  listDangerZones: () => Array<Record<string, unknown>>;
  addDangerZone: (input: Record<string, unknown>) => Record<string, unknown>;
  deleteDangerZone: (id: string) => boolean;
};
