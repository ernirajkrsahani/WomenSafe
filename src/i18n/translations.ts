// SafeHer Multi-Language Translations (English & Hindi)
export type AppLanguage = 'en' | 'hi';

export interface TranslationBundle {
  nav: Record<string, string>;
  triggerSosNow: string;
  emergencySos: string;
  gpsActive: string;
  systemReady: string;
  tagline: string;
  fakeCall: string;
  silentMode: string;
  silentModeDesc: string;
  dummyWarningTitle: string;
  dummyWarningBody: string;
  updateContactsBtn: string;
  languageLabel: string;
  nearbyTitle: string;
  nearbyButton: string;
  pages: {
    sosTitle: string;
    sosSubtitle: string;
    contactsTitle: string;
    contactsSubtitle: string;
    mapTitle: string;
    mapSubtitle: string;
    workflowTitle: string;
    workflowSubtitle: string;
    timerTitle: string;
    timerSubtitle: string;
    historyTitle: string;
    historySubtitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
    privacyTitle: string;
    privacySubtitle: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  en: {
    nav: {
      dashboard: 'Dashboard',
      sos: 'Emergency SOS',
      contacts: 'Guardians',
      location: 'Live Map',
      workflow: 'Alert Hub',
      timer: 'Safety Timer',
      history: 'Activity Logs',
      settings: 'Settings',
      privacy: 'Privacy',
      presentation: 'Report PPT',
      showcase: 'Visual Showcase',
    },
    triggerSosNow: 'TRIGGER SOS NOW',
    emergencySos: 'EMERGENCY SOS',
    gpsActive: 'GPS ACTIVE',
    systemReady: 'SYSTEM READY',
    tagline: 'Your Safety. One Shake Away.',
    fakeCall: 'Fake Incoming Call',
    silentMode: 'Silent / Discreet SOS',
    silentModeDesc: 'Skip siren & vibration when dispatching SOS quietly.',
    dummyWarningTitle: 'Demo Guardian Numbers Active',
    dummyWarningBody:
      'Your SOS list still uses placeholder demo numbers (+91 98765 43210). Replace them with real family numbers before relying on SOS.',
    updateContactsBtn: 'Update Real Numbers',
    languageLabel: 'App Language',
    nearbyTitle: 'Nearby Police, Hospitals & Safe Zones',
    nearbyButton: 'Find Nearby Safe Zones',
    pages: {
      sosTitle: 'Emergency Trigger & Gesture Hub',
      sosSubtitle: 'Manual emergency dispatch and hardware shake-sensor controls.',
      contactsTitle: 'Trusted Emergency Contacts',
      contactsSubtitle: 'Manage family guardians and emergency contacts notified during SOS.',
      mapTitle: 'Live Location & OpenStreetMap',
      mapSubtitle: 'Browser Geolocation coordinates rendered via OpenStreetMap and shareable via Google Maps.',
      workflowTitle: 'SOS Alert Transmission Workflow',
      workflowSubtitle: 'Reviews verified GPS telemetry, formats multi-guardian emergency text, and executes device communication links.',
      timerTitle: 'Safety Check-In Timer',
      timerSubtitle: 'Set an estimated journey duration. If not checked in before countdown ends, safety alarms trigger.',
      historyTitle: 'Safety Alert Activity',
      historySubtitle: 'Tamper-resistant local timeline of triggered SOS events, GPS coordinates, and guardian notifications.',
      settingsTitle: 'Application Settings',
      settingsSubtitle: 'Configure sensor triggers, notification templates, hardware feedback, and privacy options.',
      privacyTitle: 'Privacy Policy & Security Architecture',
      privacySubtitle: 'SafeHer is engineered as a local-first, zero-surveillance personal protection system.',
    },
  },
  hi: {
    nav: {
      dashboard: 'डैशबोर्ड',
      sos: 'आपातकालीन SOS',
      contacts: 'अभिभावक (Guardians)',
      location: 'लाइव मैप',
      workflow: 'अलर्ट हब',
      timer: 'सेफ्टी टाइमर',
      history: 'एक्टिविटी लॉग्स',
      settings: 'सेटिंग्स',
      privacy: 'प्राइवेसी',
      presentation: 'रिपोर्ट PPT',
      showcase: 'विज़ुअल शोकेस',
    },
    triggerSosNow: 'अभी SOS भेजें',
    emergencySos: 'आपातकालीन SOS',
    gpsActive: 'GPS सक्रिय',
    systemReady: 'सिस्टम तैयार',
    tagline: 'आपकी सुरक्षा. बस एक शेक दूर.',
    fakeCall: 'फेक इनकमिंग कॉल',
    silentMode: 'साइलेंट / गुप्त SOS',
    silentModeDesc: 'सायरन और वाइब्रेशन बंद रखकर चुपचाप अलर्ट भेजें।',
    dummyWarningTitle: 'डेमो गार्डियन नंबर सक्रिय हैं',
    dummyWarningBody:
      'आपकी SOS सूची में अभी भी डेमो नंबर (+91 98765 43210) हैं। असली सुरक्षा के लिए इन्हें अपने परिवार के असली नंबरों से बदलें।',
    updateContactsBtn: 'असली नंबर जोड़ें',
    languageLabel: 'ऐप की भाषा',
    nearbyTitle: 'नज़दीकी पुलिस स्टेशन, अस्पताल और सेफ ज़ोन',
    nearbyButton: 'नज़दीकी सेफ ज़ोन खोजें',
    pages: {
      sosTitle: 'आपातकालीन SOS और जेस्चर हब',
      sosSubtitle: 'तुरंत SOS अलर्ट, शेक सेंसर, वॉइस ट्रिगर और सेल्फ-डिफेंस कंट्रोल।',
      contactsTitle: 'विश्वसनीय इमरजेंसी अभिभावक (Guardians)',
      contactsSubtitle: 'आपातकाल में जिन परिवारजनों और हेल्पलाइन को अलर्ट भेजना है उन्हें मैनेज करें।',
      mapTitle: 'लाइव लोकेशन, सेफ रूट और नज़दीकी मदद',
      mapSubtitle: 'आपकी लाइव GPS लोकेशन, नज़दीकी पुलिस/अस्पताल और सुरक्षित रास्ता।',
      workflowTitle: 'SOS अलर्ट डिस्पैच हब',
      workflowSubtitle: 'SMS, WhatsApp, कॉल और ऑफलाइन पीयर रिले द्वारा तुरंत अलर्ट भेजें।',
      timerTitle: 'सेफ्टी चेक-इन टाइमर और सफर ट्रैकर',
      timerSubtitle: 'सफर का समय और कैब/ऑटो नंबर दर्ज करें — समय पूरा होने पर अलार्म बजेगा।',
      historyTitle: 'सुरक्षा अलर्ट और सबूत लॉग्स',
      historySubtitle: 'सभी SOS घटनाओं, ऑडियो/फोटो सबूत और गार्डियन रिस्पॉन्स का रिकॉर्ड।',
      settingsTitle: 'ऐप सेटिंग्स और एडवांस्ड सुरक्षा',
      settingsSubtitle: 'Duress PIN, वॉइस सेफ-वर्ड, साइलेंट SOS, ईयरबड्स ट्रिगर और भाषा सेट करें।',
      privacyTitle: 'प्राइवेसी पॉलिसी और सुरक्षा आर्किटेक्चर',
      privacySubtitle: 'SafeHer बिना किसी विज्ञापन या अनचाही ट्रैकिंग के आपकी निजता सुरक्षित रखता है।',
    },
  },
};

export function getTranslator(lang: AppLanguage = 'en') {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}
