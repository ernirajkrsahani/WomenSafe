import { describe, it, expect, vi } from 'vitest';
import { dispatchSmsRelay, detectConfiguredProvider } from '../server/smsRelay';
import { emergencyService } from '../src/services/emergency';

describe('SafeHer Backend SMS Relay', () => {
  it('detects configured SMS providers from environment variables', () => {
    expect(detectConfiguredProvider({})).toBe('none');
    expect(
      detectConfiguredProvider({
        TWILIO_ACCOUNT_SID: 'AC123',
        TWILIO_AUTH_TOKEN: 'secret',
        TWILIO_FROM_NUMBER: '+15550001111',
      })
    ).toBe('twilio');
    expect(
      detectConfiguredProvider({
        FAST2SMS_API_KEY: 'f2s-key',
      })
    ).toBe('fast2sms');
  });

  it('returns 503 when real SOS relay is called without provider keys', async () => {
    const res = await dispatchSmsRelay(
      {
        message: 'EMERGENCY: Help needed',
        recipients: [{ name: 'Mummy', phone: '+91 98765 43210' }],
        isTest: false,
      },
      { env: {} }
    );

    expect(res.statusCode).toBe(503);
    expect(res.body.ok).toBe(false);
    expect(res.body.provider).toBe('none');
  });

  it('simulates relay cleanly in sandbox test mode', async () => {
    const res = await dispatchSmsRelay(
      {
        message: 'Test SOS alert',
        recipients: [{ name: 'Mummy', phone: '+91 98765 43210' }],
        isTest: true,
      },
      { env: {} }
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.isTest).toBe(true);
    expect(res.body.sentCount).toBe(1);
  });

  it('dispatches SMS via Twilio REST API when configured', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ sid: 'SM123456' }),
    });

    const res = await dispatchSmsRelay(
      {
        message: 'EMERGENCY at https://maps.google.com/?q=28.6,77.2',
        recipients: [{ name: 'Mummy', phone: '+91 98765 43210' }],
      },
      {
        env: {
          TWILIO_ACCOUNT_SID: 'ACtest',
          TWILIO_AUTH_TOKEN: 'tokentest',
          TWILIO_FROM_NUMBER: '+15005550006',
        },
        fetchImpl: mockFetch,
      }
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.provider).toBe('twilio');
    expect(res.body.referenceId).toBe('SM123456');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('dispatches SMS via Fast2SMS when configured', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ return: true, request_id: 'req-999' }),
    });

    const res = await dispatchSmsRelay(
      {
        message: 'EMERGENCY: Need help!',
        recipients: [{ name: 'Papa', phone: '+91 98123 45678' }],
      },
      {
        env: { FAST2SMS_API_KEY: 'fast2sms-secret' },
        fetchImpl: mockFetch,
      }
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.provider).toBe('fast2sms');
    expect(res.body.referenceId).toBe('req-999');
  });

  it('handles client emergencyService.dispatchBackendRelay responses', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, provider: 'twilio', sentCount: 2, referenceId: 'SM999' }),
    }) as unknown as typeof fetch;

    const result = await emergencyService.dispatchBackendRelay({
      endpoint: 'https://relay.example.com/api/emergency-relay',
      message: 'Help!',
      recipients: [
        { name: 'Mummy', phone: '+91 98765 43210', isPrimary: true },
        { name: 'Papa', phone: '+91 98123 45678', isPrimary: false },
      ],
      location: { latitude: 28.6, longitude: 77.2, accuracy: 12, mapUrl: 'https://maps.google.com/?q=28.6,77.2' },
    });

    expect(result.ok).toBe(true);
    expect(result.sentCount).toBe(2);
    expect(result.referenceId).toBe('SM999');

    globalThis.fetch = originalFetch;
  });

  it('dispatches free emergency alert via Telegram Bot API when configured', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: { message_id: 42 } }),
    });

    const res = await dispatchSmsRelay(
      {
        senderName: 'Priyanka Kumari',
        message: 'EMERGENCY at https://maps.google.com/?q=28.6,77.2',
        recipients: [{ name: 'Mummy', phone: '+91 98765 43210' }],
        trackingUrl: 'https://safeher.app/?track=live-1',
      },
      {
        env: {
          TELEGRAM_BOT_TOKEN: '123456:ABC-test',
          TELEGRAM_CHAT_ID: '-100999888777',
        },
        fetchImpl: mockFetch,
      }
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.provider).toBe('telegram');
    expect(res.body.telegramSent).toBe(1);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
