import { describe, it, expect, vi } from 'vitest';
import { dispatchSmsRelay } from '../server/smsRelay';
import { createSessionStore } from '../server/liveSessions';
import { createTripleTapDetector } from '../src/hooks/useEarbudsTrigger';
import { analyzeDistressFrame } from '../src/hooks/useScreamDetector';
import { scoreRouteSafety } from '../src/services/safeRouting';
import { buildOfflineSosPacket, encodeOfflineSosToken } from '../src/services/peerRelay';
import { getTranslator } from '../src/i18n/translations';

describe('SafeHer Next-Gen Safety Features', () => {
  it('places automated Twilio Voice Call when voiceCall is enabled', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ sid: 'CA_VOICE_123' }),
    });

    const res = await dispatchSmsRelay(
      {
        message: 'EMERGENCY SOS',
        senderName: 'Priyanka Kumari',
        recipients: [{ name: 'Mummy', phone: '+91 98765 43210' }],
        voiceCall: true,
      },
      {
        env: {
          TWILIO_ACCOUNT_SID: 'AC123',
          TWILIO_AUTH_TOKEN: 'tok',
          TWILIO_FROM_NUMBER: '+15005550006',
          TWILIO_VOICE_ENABLED: 'true',
        },
        fetchImpl: mockFetch,
      }
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.voiceCallCount).toBe(1);
    expect(mockFetch).toHaveBeenCalledTimes(2); // 1 SMS + 1 Voice Call
    expect(String(mockFetch.mock.calls[1][0])).toContain('/Calls.json');
  });

  it('manages shared community danger zones on the server store', () => {
    const store = createSessionStore({ persistFile: null });
    const added = store.addDangerZone({
      label: 'Dark Subway Exit',
      category: 'dark_spot',
      latitude: 28.615,
      longitude: 77.211,
      note: 'Lights broken',
    });

    expect(store.listDangerZones()).toHaveLength(1);
    expect(store.deleteDangerZone(String(added.id))).toBe(true);
    expect(store.listDangerZones()).toHaveLength(0);
  });

  it('triggers triple-tap earbuds SOS within 3s window and ignores spaced taps', () => {
    const tap = createTripleTapDetector(3000, 3);
    expect(tap(1000)).toBe(false);
    expect(tap(2000)).toBe(false);
    expect(tap(3500)).toBe(true); // 3rd tap within 2500ms

    // Spaced taps > 3000ms expire cleanly
    expect(tap(10000)).toBe(false);
    expect(tap(14000)).toBe(false);
    expect(tap(18000)).toBe(false);
  });

  it('detects vocal distress scream energy in 1000Hz-3600Hz band', () => {
    // fftSize 2048 at 44100Hz => ~21.53 Hz/bin. Bins 55..150 = ~1184Hz..3230Hz
    const screamBins = new Uint8Array(1024);
    for (let i = 55; i <= 150; i++) {
      screamBins[i] = 220;
    }
    const distress = analyzeDistressFrame(screamBins, 44100, 2048);
    expect(distress.isDistress).toBe(true);

    const quietBins = new Uint8Array(1024).fill(8);
    const calm = analyzeDistressFrame(quietBins, 44100, 2048);
    expect(calm.isDistress).toBe(false);
  });

  it('scores routes higher near police stations and penalizes danger zones', () => {
    const route = [
      { latitude: 28.6139, longitude: 77.209 },
      { latitude: 28.615, longitude: 77.21 },
    ];

    const safeScore = scoreRouteSafety(
      route,
      [
        {
          id: 'p1',
          name: 'Police Station',
          category: 'police',
          latitude: 28.6145,
          longitude: 77.2095,
          distanceMeters: 80,
          directionsUrl: '',
        },
      ],
      []
    );

    const riskyScore = scoreRouteSafety(
      route,
      [],
      [
        {
          id: 'dz1',
          label: 'Unsafe Alley',
          category: 'harassment',
          latitude: 28.6145,
          longitude: 77.2095,
          note: '',
          reportedAt: '',
        },
      ]
    );

    expect(safeScore.safetyScore).toBeGreaterThan(riskyScore.safetyScore);
    expect(safeScore.safetyGrade).toBe('Safest');
    expect(riskyScore.dangerHits).toBe(1);
  });

  it('builds compact offline zero-network SOS token and provides full Hindi page titles', () => {
    const packet = buildOfflineSosPacket({
      senderName: 'Priyanka Kumari',
      latitude: 28.6139,
      longitude: 77.209,
      primaryPhone: '+91 98765 43210',
      message: 'Need immediate help!',
    });
    const token = encodeOfflineSosToken(packet);
    expect(token).toContain('SAFEHER-SOS|Priyanka Kumari|28.61390,77.20900|+91 98765 43210');

    const hi = getTranslator('hi');
    expect(hi.pages.settingsTitle).toContain('सेटिंग्स');
    expect(hi.pages.mapTitle).toContain('लाइव लोकेशन');
  });
});
