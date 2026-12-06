import React from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { EmergencyContact } from '../types';
import { AppLanguage, getTranslator } from '../i18n/translations';

const DEMO_PHONES = new Set(['+91 98765 43210', '+91 98123 45678', '+91 98987 65432']);

export function hasOnlyDemoSosContacts(contacts: EmergencyContact[]): boolean {
  const active = contacts.filter((c) => c.notifyOnSos);
  if (active.length === 0) return false;
  return active.every((c) => DEMO_PHONES.has(c.phone.trim()));
}

interface DummyContactWarningProps {
  contacts: EmergencyContact[];
  language?: AppLanguage;
  onManageContacts: () => void;
}

export const DummyContactWarning: React.FC<DummyContactWarningProps> = ({
  contacts,
  language = 'en',
  onManageContacts,
}) => {
  if (!hasOnlyDemoSosContacts(contacts)) return null;
  const t = getTranslator(language);

  return (
    <div className="p-4 rounded-[14px] bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-xs font-bold text-amber-900">{t.dummyWarningTitle}</h3>
          <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">{t.dummyWarningBody}</p>
        </div>
      </div>

      <button
        onClick={onManageContacts}
        className="text-xs font-semibold px-3.5 py-2 rounded-[10px] bg-amber-900 hover:bg-amber-950 text-white flex items-center gap-1.5 self-start sm:self-auto flex-shrink-0"
      >
        <span>{t.updateContactsBtn}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
