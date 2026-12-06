import type { RequestHandler } from 'express';

export function createRateLimiter(options?: {
  windowMs?: number;
  maxRequests?: number;
}): RequestHandler;

export function verifyRelayAccess(env?: Record<string, string | undefined>): RequestHandler;
