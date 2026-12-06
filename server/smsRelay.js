// SafeHer SMS & WhatsApp Emergency Relay Provider Dispatcher
// Supports Twilio SMS, Twilio WhatsApp, Fast2SMS (India), and Test Sandbox mode.

function normalizePhone(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}

function getIndian10DigitNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return null;
}

export function detectConfiguredProvider(env = process.env) {
  const preferred = (env.SMS_PROVIDER || '').toLowerCase();
  const hasTwilio = Boolean(
    env.TWILIO_ACCOUNT_SID &&
      env.TWILIO_AUTH_TOKEN &&
      env.TWILIO_FROM_NUMBER
  );
  const hasFast2Sms = Boolean(env.FAST2SMS_API_KEY);

  if (preferred === 'twilio' && hasTwilio) return 'twilio';
  if (preferred === 'fast2sms' && hasFast2Sms) return 'fast2sms';
  if (hasTwilio) return 'twilio';
  if (hasFast2Sms) return 'fast2sms';
  return 'none';
}

export function isVoiceCallConfigured(env = process.env) {
  return Boolean(
    env.TWILIO_ACCOUNT_SID &&
      env.TWILIO_AUTH_TOKEN &&
      env.TWILIO_FROM_NUMBER &&
      String(env.TWILIO_VOICE_ENABLED || 'true').toLowerCase() !== 'false'
  );
}

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function placeTwilioVoiceCall({ to, from, spokenText, env, fetchImpl }) {
  const sid = env.TWILIO_ACCOUNT_SID;
  const token = env.TWILIO_AUTH_TOKEN;
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Calls.json`;
  const twiml = `<Response><Say voice="alice" loop="2">${escapeXml(spokenText)}</Say></Response>`;

  const body = new URLSearchParams({
    To: to,
    From: from,
    Twiml: twiml,
  });

  const authHeader = 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64');
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { phone: to, success: false, error: data.message || `Twilio Call error (${response.status})` };
  }
  return { phone: to, success: true, callSid: data.sid || undefined };
}

export function isWhatsAppConfigured(env = process.env) {
  return Boolean(
    env.TWILIO_ACCOUNT_SID &&
      env.TWILIO_AUTH_TOKEN &&
      env.TWILIO_WHATSAPP_FROM
  );
}

export function isTelegramConfigured(env = process.env) {
  return Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);
}

async function sendViaTelegram({ message, env, fetchImpl }) {
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatIds = String(env.TELEGRAM_CHAT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  if (!token || chatIds.length === 0) {
    return { sentCount: 0, error: 'Telegram bot token or chat ID missing.' };
  }

  let sentCount = 0;
  let lastError;
  const endpoint = `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`;

  for (const chatId of chatIds) {
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          disable_web_page_preview: false,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.ok !== false) {
        sentCount += 1;
      } else {
        lastError = data.description || `Telegram error (${response.status})`;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Telegram request failed';
    }
  }

  return { sentCount, error: sentCount === 0 ? lastError : undefined };
}

async function sendViaTwilioMessage({ to, from, message, env, fetchImpl }) {
  const sid = env.TWILIO_ACCOUNT_SID;
  const token = env.TWILIO_AUTH_TOKEN;
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;

  const body = new URLSearchParams({
    To: to,
    From: from,
    Body: message,
  });

  const authHeader = 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64');
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return {
      phone: to,
      success: false,
      error: data.message || `Twilio error (${response.status})`,
    };
  }

  return {
    phone: to,
    success: true,
    referenceId: data.sid || undefined,
  };
}

async function sendViaFast2Sms(numbers, message, env, fetchImpl) {
  const response = await fetchImpl('https://www.fast2sms.com/dev/bulkV2', {
    method: 'POST',
    headers: {
      authorization: env.FAST2SMS_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      route: 'q',
      message,
      language: 'english',
      flash: 0,
      numbers: numbers.join(','),
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.return === false) {
    return {
      success: false,
      error: data.message || `Fast2SMS error (${response.status})`,
      referenceId: data.request_id,
    };
  }

  return {
    success: true,
    referenceId: data.request_id || `fast2sms-${Date.now()}`,
  };
}

export async function dispatchSmsRelay(payload, options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  const baseMessage = typeof payload?.message === 'string' ? payload.message.trim() : '';
  const recipients = Array.isArray(payload?.recipients) ? payload.recipients : [];
  const isTest = Boolean(payload?.isTest);
  const trackingUrl = typeof payload?.trackingUrl === 'string' ? payload.trackingUrl.trim() : '';
  const respondUrl = typeof payload?.respondUrl === 'string' ? payload.respondUrl.trim() : '';

  if (!baseMessage) {
    return {
      statusCode: 400,
      body: { ok: false, error: 'Emergency message body is required.' },
    };
  }

  const normalizedRecipients = recipients
    .map((r) => ({
      name: r?.name || 'Guardian',
      phone: normalizePhone(r?.phone),
    }))
    .filter((r) => r.phone.length >= 6);

  if (normalizedRecipients.length === 0) {
    return {
      statusCode: 400,
      body: {
        ok: false,
        error: 'At least one valid guardian phone number (6+ digits) is required for SMS relay.',
      },
    };
  }

  const extraLinks = [
    trackingUrl ? `Live Track: ${trackingUrl}` : '',
    respondUrl ? `Respond: ${respondUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const message = extraLinks ? `${baseMessage}\n${extraLinks}` : baseMessage;
  const provider = detectConfiguredProvider(env);
  const whatsappEnabled = isWhatsAppConfigured(env);
  const telegramEnabled = isTelegramConfigured(env);
  const voiceCallEnabled = Boolean(payload?.voiceCall) && isVoiceCallConfigured(env);

  if (isTest) {
    return {
      statusCode: 200,
      body: {
        ok: true,
        provider: provider === 'none' ? (telegramEnabled ? 'telegram' : 'sandbox') : provider,
        whatsappSent: whatsappEnabled ? normalizedRecipients.length : 0,
        telegramSent: telegramEnabled ? 1 : 0,
        voiceCallCount: voiceCallEnabled ? normalizedRecipients.length : 0,
        isTest: true,
        sentCount: normalizedRecipients.length,
        referenceId: `test-${Date.now()}`,
        results: normalizedRecipients.map((r) => ({
          name: r.name,
          phone: r.phone,
          success: true,
          simulated: true,
        })),
      },
    };
  }

  if (provider === 'none' && !whatsappEnabled && !telegramEnabled) {
    return {
      statusCode: 503,
      body: {
        ok: false,
        provider: 'none',
        error:
          'SMS/WhatsApp/Telegram provider is not configured on the server. Add TELEGRAM_BOT_TOKEN, TWILIO_*, or FAST2SMS_API_KEY in .env to send automatic alerts.',
      },
    };
  }

  let smsResult = {
    ok: false,
    provider,
    sentCount: 0,
    results: [],
    referenceId: undefined,
    error: undefined,
  };

  if (provider === 'twilio') {
    const results = [];
    for (const recipient of normalizedRecipients) {
      const res = await sendViaTwilioMessage({
        to: recipient.phone,
        from: env.TWILIO_FROM_NUMBER,
        message,
        env,
        fetchImpl,
      });
      results.push({ name: recipient.name, ...res });
    }
    const sentCount = results.filter((r) => r.success).length;
    smsResult = {
      ok: sentCount > 0,
      provider: 'twilio',
      sentCount,
      results,
      referenceId: results.find((r) => r.referenceId)?.referenceId || `twilio-${Date.now()}`,
      error: sentCount === 0 ? results[0]?.error || 'Twilio failed to send SMS.' : undefined,
    };
  } else if (provider === 'fast2sms') {
    const indianNumbers = normalizedRecipients
      .map((r) => ({ ...r, local: getIndian10DigitNumber(r.phone) }))
      .filter((r) => Boolean(r.local));

    if (indianNumbers.length === 0) {
      smsResult = {
        ok: false,
        provider: 'fast2sms',
        sentCount: 0,
        results: [],
        error: 'Fast2SMS requires valid 10-digit Indian mobile numbers.',
      };
    } else {
      const f2sResult = await sendViaFast2Sms(
        indianNumbers.map((r) => r.local),
        message,
        env,
        fetchImpl
      );
      smsResult = {
        ok: f2sResult.success,
        provider: 'fast2sms',
        sentCount: f2sResult.success ? indianNumbers.length : 0,
        referenceId: f2sResult.referenceId,
        results: indianNumbers.map((r) => ({
          name: r.name,
          phone: r.phone,
          success: f2sResult.success,
          error: f2sResult.error,
        })),
        error: f2sResult.error,
      };
    }
  }

  let whatsappSent = 0;
  if (whatsappEnabled) {
    const waFrom = env.TWILIO_WHATSAPP_FROM.startsWith('whatsapp:')
      ? env.TWILIO_WHATSAPP_FROM
      : `whatsapp:${env.TWILIO_WHATSAPP_FROM}`;
    for (const recipient of normalizedRecipients) {
      const waTo = recipient.phone.startsWith('whatsapp:')
        ? recipient.phone
        : `whatsapp:${recipient.phone}`;
      const waRes = await sendViaTwilioMessage({
        to: waTo,
        from: waFrom,
        message,
        env,
        fetchImpl,
      });
      if (waRes.success) whatsappSent += 1;
    }
  }

  let voiceCallCount = 0;
  if (voiceCallEnabled) {
    const senderName = payload?.senderName || 'SafeHer User';
    const spokenText = `Emergency alert from SafeHer. ${senderName} needs immediate help. Please check your SMS or WhatsApp for their live GPS location.`;
    const primaryTarget = normalizedRecipients.slice(0, 2);
    for (const recipient of primaryTarget) {
      const callRes = await placeTwilioVoiceCall({
        to: recipient.phone,
        from: env.TWILIO_FROM_NUMBER,
        spokenText,
        env,
        fetchImpl,
      });
      if (callRes.success) voiceCallCount += 1;
    }
  }

  let telegramSent = 0;
  let telegramError;
  if (telegramEnabled) {
    const senderLabel = payload?.senderName ? `From: ${payload.senderName}\n` : '';
    const tgRes = await sendViaTelegram({
      message: `🚨 SAFEHER EMERGENCY ALERT\n${senderLabel}${message}`,
      env,
      fetchImpl,
    });
    telegramSent = tgRes.sentCount;
    telegramError = tgRes.error;
  }

  const totalDelivered = smsResult.sentCount + whatsappSent + voiceCallCount + telegramSent;
  const resolvedProvider =
    smsResult.provider !== 'none'
      ? smsResult.provider
      : telegramSent > 0
      ? 'telegram'
      : 'twilio_whatsapp';
  return {
    statusCode: totalDelivered > 0 ? 200 : 502,
    body: {
      ok: totalDelivered > 0,
      provider: resolvedProvider,
      sentCount: smsResult.sentCount || whatsappSent || telegramSent || voiceCallCount,
      whatsappSent,
      telegramSent,
      voiceCallCount,
      total: normalizedRecipients.length,
      referenceId: smsResult.referenceId || `relay-${Date.now()}`,
      results: smsResult.results,
      error:
        totalDelivered === 0
          ? smsResult.error || telegramError || 'Failed to dispatch emergency alert.'
          : undefined,
    },
  };
}
