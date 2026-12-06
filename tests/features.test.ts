import { describe, it, expect, vi } from 'vitest';
import { getTranslator } from '../src/i18n/translations';
import { hasOnlyDemoSosContacts } from '../src/components/DummyContactWarning';
import { createSessionStore } from '../server/liveSessions';
import { createRateLimiter, verifyRelayAccess } from '../server/security';
import { dispatchSmsRelay } from '../server/smsRelay';

describe('SafeHer Upgraded Features', () => {
  it('supports English and Hindi translations', () => {
    const en = getTranslator('en');
    const hi = getTranslator('hi');

    expect(en.triggerSosNow).toBe('TRIGGER SOS NOW');
    expect(hi.triggerSosNow).toBe('अभी SOS भेजें');
    expect(hi.nav.dashboard).toBe('डैशबोर्ड');
  });

  it('detects when SOS contacts only contain placeholder demo numbers', () => {
    expect(
      hasOnlyDemoSosContacts([
        {
          id: '1',
          name: 'Mummy',
          phone: '+91 98765 43210',
          relationship: 'Mother',
          isPrimary: true,
          notifyOnSos: true,
          createdAt: '',
        },
      ])
    ).toBe(true);

    expect(
      hasOnlyDemoSosContacts([
        {
          id: '1',
          name: 'Mummy',
          phone: '+91 99999 88888',
          relationship: 'Mother',
          isPrimary: true,
          notifyOnSos: true,
          createdAt: '',
        },
      ])
    ).toBe(false);
  });

  it('tracks live movement breadcrumbs, two-way guardian responses, and audio evidence', () => {
    const store = createSessionStore({ persistFile: null });
    const tracking = store.startTracking({
      senderName: 'Priyanka Kumari',
      latitude: 28.6139,
      longitude: 77.209,
      accuracy: 10,
      alertId: 'alert-1',
    });

    store.updateTracking(tracking.sessionId, {
      latitude: 28.615,
      longitude: 77.211,
      accuracy: 8,
    });
    const current = store.getTracking(tracking.sessionId);
    expect(current?.breadcrumbs).toHaveLength(2);
    expect(current?.currentLocation?.latitude).toBe(28.615);

    store.upsertAlertSession({
      alertId: 'alert-1',
      senderName: 'Priyanka Kumari',
      message: 'Help!',
      trackingSessionId: tracking.sessionId,
    });

    const resp = store.recordGuardianResponse('alert-1', {
      guardianName: 'Mummy',
      guardianPhone: '+91 99999 11111',
      action: 'coming',
      note: 'Reaching in 5 mins',
    });
    expect(resp).not.toBeNull();

    const evidence = store.attachEvidence('alert-1', {
      mimeType: 'audio/webm',
      sizeBytes: 1200,
      dataUrl: 'data:audio/webm;base64,AAAA',
      durationSeconds: 10,
    });
    expect(evidence).not.toBeNull();
  });

  it('enforces sliding-window rate limits and API key protection', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
    const next = vi.fn();
    const resMock = () => {
      const res = {
        statusCode: 200,
        headers: {} as Record<string, string>,
        body: null as unknown,
        setHeader: (k: string, v: string) => {
          res.headers[k] = v;
        },
        status: (code: number) => {
          res.statusCode = code;
          return res;
        },
        json: (body: unknown) => {
          res.body = body;
          return res;
        },
      };
      return res;
    };

    const req = { headers: {}, socket: { remoteAddress: '10.0.0.1' } };
    limiter(req as never, resMock() as never, next);
    limiter(req as never, resMock() as never, next);
    const blockedRes = resMock();
    limiter(req as never, blockedRes as never, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(blockedRes.statusCode).toBe(429);

    const guard = verifyRelayAccess({ RELAY_API_KEY: 'secret-token' });
    const guardNext = vi.fn();
    const unauthRes = resMock();
    guard({ headers: {} } as never, unauthRes as never, guardNext);
    expect(unauthRes.statusCode).toBe(401);

    guard({ headers: { 'x-relay-key': 'secret-token' } } as never, resMock() as never, guardNext);
    expect(guardNext).toHaveBeenCalledTimes(1);
  });

  it('dispatches WhatsApp alerts alongside Twilio SMS when configured', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ sid: 'SM_WA_123' }),
    });

    const res = await dispatchSmsRelay(
      {
        message: 'EMERGENCY SOS',
        recipients: [{ name: 'Mummy', phone: '+91 98765 43210' }],
        trackingUrl: 'https://safeher.app/?track=trk-1',
        respondUrl: 'https://safeher.app/?respond=alt-1',
      },
      {
        env: {
          TWILIO_ACCOUNT_SID: 'AC123',
          TWILIO_AUTH_TOKEN: 'tok',
          TWILIO_FROM_NUMBER: '+15005550006',
          TWILIO_WHATSAPP_FROM: 'whatsapp:+14155238886',
        },
        fetchImpl: mockFetch,
      }
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.whatsappSent).toBe(1);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
