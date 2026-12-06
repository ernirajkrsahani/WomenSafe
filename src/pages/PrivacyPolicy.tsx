import React from 'react';
import { ShieldCheck, Lock, EyeOff, Smartphone, MapPin, Database, RefreshCw } from 'lucide-react';
import { Badge } from '../components/Badge';
import { AppLanguage, getTranslator } from '../i18n/translations';

interface PrivacyPolicyProps {
  language?: AppLanguage;
}

export const PrivacyPolicy: React.FC<PrivacyPolicyProps> = ({ language = 'en' }) => {
  const t = getTranslator(language);
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Badge icon={<ShieldCheck className="w-3.5 h-3.5" />}>
            TRANSPARENCY &amp; TRUST
          </Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#18181b]">
          {t.pages.privacyTitle}
        </h1>
        <p className="text-sm text-[#71717a] mt-0.5">
          {t.pages.privacySubtitle}
        </p>
      </div>

      {/* Main Principles Card */}
      <div className="cream-card p-6 sm:p-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
          <div className="space-y-2">
            <div className="cream-icon-container">
              <Lock className="w-5 h-5 text-[#cb4b39]" />
            </div>
            <h2 className="text-base font-bold text-[#18181b]">Zero Cloud Tracking</h2>
            <p className="text-xs text-[#71717a] leading-relaxed">
              We do not run tracking cookies, advertising analytics, or silent location telemetry servers.
            </p>
          </div>

          <div className="space-y-2">
            <div className="cream-icon-container">
              <EyeOff className="w-5 h-5 text-[#cb4b39]" />
            </div>
            <h2 className="text-base font-bold text-[#18181b]">Local-First Storage</h2>
            <p className="text-xs text-[#71717a] leading-relaxed">
              Your emergency contacts, journey timers, and SOS audit logs remain stored strictly on your device.
            </p>
          </div>

          <div className="space-y-2">
            <div className="cream-icon-container">
              <Smartphone className="w-5 h-5 text-[#cb4b39]" />
            </div>
            <h2 className="text-base font-bold text-[#18181b]">Direct Dispatch</h2>
            <p className="text-xs text-[#71717a] leading-relaxed">
              Alerts generate direct cellular SMS and phone call protocols via your device's native operating system.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-[#f3e8e6] space-y-6 text-xs text-[#52525b] leading-relaxed">
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#18181b]">
              <MapPin className="w-4 h-4 text-[#cb4b39]" />
              <h3>1. How Geolocation is Handled</h3>
            </div>
            <p>
              SafeHer uses the W3C Geolocation API. Coordinates are only requested when you explicitly tap "Enable Location", "Acquire Coordinates", or trigger an emergency SOS alert. Coordinates are converted directly into a Google Maps link and formatted into your outgoing alert message. Coordinates are never transmitted to any advertising networks or background telemetry services.
            </p>
          </section>

          <section className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#18181b]">
              <Database className="w-4 h-4 text-[#cb4b39]" />
              <h3>2. Emergency Contacts Storage</h3>
            </div>
            <p>
              Guardian names and telephone numbers are saved in your browser's private <code className="font-mono text-[#cb4b39]">localStorage</code> sandbox. They are not uploaded to a centralized marketing database. You may download a full JSON copy of this data at any time via the Backup button, or delete everything instantly.
            </p>
          </section>

          <section className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#18181b]">
              <RefreshCw className="w-4 h-4 text-[#cb4b39]" />
              <h3>3. SMS and External Phone Apps</h3>
            </div>
            <p>
              Web applications operate inside browser sandboxes for security. SafeHer builds standard <code className="font-mono text-[#cb4b39]">sms:</code> and <code className="font-mono text-[#cb4b39]">tel:</code> intent URIs that hand off the message to your operating system's native messaging application. You retain final control over sending the message or initiating the call.
            </p>
          </section>

          <section className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#18181b]">
              <ShieldCheck className="w-4 h-4 text-[#cb4b39]" />
              <h3>4. Optional Cloud Integration (Supabase)</h3>
            </div>
            <p>
              If your organization or team connects a Supabase instance, all cloud tables are safeguarded with strict PostgreSQL Row Level Security (RLS) policies. Only your authenticated user ID can read or update your personal records.
            </p>
          </section>

          <section className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#18181b]">
              <Lock className="w-4 h-4 text-[#cb4b39]" />
              <h3>5. Data Erasure &amp; Purge Right</h3>
            </div>
            <p>
              You have the unconditional right to purge all data. Tapping "Purge All Local Data &amp; Reset" in Settings completely wipes your contact lists, location logs, and preferences from your device storage immediately.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
