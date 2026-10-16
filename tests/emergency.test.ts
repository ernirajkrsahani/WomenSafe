import { describe, it, expect } from 'vitest';
import { emergencyService } from '../src/services/emergency';

describe('SafeHer Emergency Helper Service', () => {
  it('generates valid Google Maps URL from latitude and longitude', () => {
    const url = emergencyService.buildGoogleMapsUrl(28.6139, 77.2090);
    expect(url).toBe('https://www.google.com/maps?q=28.613900,77.209000');
  });

  it('handles null coordinates gracefully', () => {
    const url = emergencyService.buildGoogleMapsUrl(null, null);
    expect(url).toBe('');
  });

  it('interpolates location inside message template', () => {
    const template = 'EMERGENCY: I need help. My current location is: {LOCATION}. Please call me.';
    const formatted = emergencyService.formatEmergencyMessage(template, 28.6139, 77.2090, 15);
    
    expect(formatted).toContain('https://www.google.com/maps?q=28.613900,77.209000');
    expect(formatted).toContain('~15m');
  });

  it('builds standard SMS URLs with phone numbers', () => {
    const sms = emergencyService.buildSmsUrl(['+1 555-019-2834', '1091'], 'Need immediate help!');
    expect(sms).toContain('sms:');
    expect(sms).toContain('body=Need%20immediate%20help!');
    expect(sms).toContain('15550192834');
  });

  it('builds standard tel: links', () => {
    const tel = emergencyService.buildCallUrl('+1 555-019-2834');
    expect(tel).toBe('tel:+15550192834');
  });
});
