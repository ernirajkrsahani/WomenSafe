import type { Express } from 'express';

export function createApp(options?: {
  persistFile?: string | null;
  relayMaxPerMin?: number;
  trackingMaxPerMin?: number;
}): Express;
