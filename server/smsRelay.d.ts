export type SmsProvider = 'twilio' | 'fast2sms' | 'none';

export interface RelayRecipientInput {
  name?: string;
  phone: string;
  isPrimary?: boolean;
}

export interface RelayPayloadInput {
  message: string;
  recipients: RelayRecipientInput[];
  isTest?: boolean;
  voiceCall?: boolean;
  senderName?: string;
  trackingUrl?: string;
  respondUrl?: string;
}

export interface RelayResultBody {
  ok: boolean;
  provider?: string;
  whatsappSent?: number;
  telegramSent?: number;
  voiceCallCount?: number;
  isTest?: boolean;
  sentCount?: number;
  total?: number;
  referenceId?: string;
  results?: Array<{
    name?: string;
    phone?: string;
    success: boolean;
    simulated?: boolean;
    referenceId?: string;
    error?: string;
  }>;
  error?: string;
}

export interface RelayDispatchResponse {
  statusCode: number;
  body: RelayResultBody;
}

export function detectConfiguredProvider(env?: Record<string, string | undefined>): SmsProvider;
export function isWhatsAppConfigured(env?: Record<string, string | undefined>): boolean;
export function isTelegramConfigured(env?: Record<string, string | undefined>): boolean;
export function isVoiceCallConfigured(env?: Record<string, string | undefined>): boolean;

export function dispatchSmsRelay(
  payload: RelayPayloadInput,
  options?: {
    env?: Record<string, string | undefined>;
    fetchImpl?: typeof fetch;
  }
): Promise<RelayDispatchResponse>;
