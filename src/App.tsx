import React, { useState, useEffect, useCallback, useRef, Suspense, lazy } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import {
  ActiveTab,
  EmergencyContact,
  UserPreferences,
  AlertRecord,
} from './types';
import { storageService, UserProfile } from './services/storage';
import { authService } from './services/auth';
import { emergencyService } from './services/emergency';
import { guardianCoordinationService } from './services/guardianCoordination';
import { nativeBridge, isNativePlatform } from './services/nativeBridge';
import { audioRecorderService } from './services/audioRecorder';
import { cameraEvidenceService } from './services/cameraEvidence';
import { useLocation } from './hooks/useLocation';
import { useShake } from './hooks/useShake';
import { useVoiceTrigger } from './hooks/useVoiceTrigger';
import { useBatteryGuard } from './hooks/useBatteryGuard';
import { useEarbudsTrigger } from './hooks/useEarbudsTrigger';
import { useScreamDetector } from './hooks/useScreamDetector';
import { useWakeLock } from './hooks/useWakeLock';
import { Navigation } from './components/Navigation';
import { SosModal } from './components/SosModal';
import { AuthModal } from './components/AuthModal';
import { OnboardingModal } from './components/OnboardingModal';
import { FakeCallModal } from './components/FakeCallModal';
import { StealthDisguiseOverlay } from './components/StealthDisguiseOverlay';
import { MedicalIdModal } from './components/MedicalIdModal';
import { Dashboard } from './pages/Dashboard';

// Lazy-loaded feature pages for fast initial bundle loading
const EmergencySos = lazy(() =>
  import('./pages/EmergencySos').then((m) => ({ default: m.EmergencySos }))
);
const EmergencyContacts = lazy(() =>
  import('./pages/EmergencyContacts').then((m) => ({ default: m.EmergencyContacts }))
);
const LocationMap = lazy(() =>
  import('./pages/LocationMap').then((m) => ({ default: m.LocationMap }))
);
const SosAlertWorkflow = lazy(() =>
  import('./pages/SosAlertWorkflow').then((m) => ({ default: m.SosAlertWorkflow }))
);
const SafetyTimer = lazy(() =>
  import('./pages/SafetyTimer').then((m) => ({ default: m.SafetyTimer }))
);
const AlertHistory = lazy(() =>
  import('./pages/AlertHistory').then((m) => ({ default: m.AlertHistory }))
);
const Settings = lazy(() =>
  import('./pages/Settings').then((m) => ({ default: m.Settings }))
);
const PrivacyPolicy = lazy(() =>
  import('./pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy }))
);
const PublicTrackingView = lazy(() =>
  import('./pages/PublicTrackingView').then((m) => ({ default: m.PublicTrackingView }))
);
const PresentationDeck = lazy(() =>
  import('./pages/PresentationDeck').then((m) => ({ default: m.PresentationDeck }))
);
const VisualShowcase = lazy(() =>
  import('./pages/VisualShowcase').then((m) => ({ default: m.VisualShowcase }))
);

function getQueryTrackingParams(): { track: string | null; respond: string | null; autosos: boolean } {
  if (typeof window === 'undefined') {
    return { track: null, respond: null, autosos: false };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    track: params.get('track'),
    respond: params.get('respond'),
    autosos: params.get('autosos') === '1',
  };
}

export const App: React.FC = () => {
  const initialParams = getQueryTrackingParams();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => storageService.getContacts());
  const [preferences, setPreferences] = useState<UserPreferences>(() => storageService.getPreferences());
  const [alerts, setAlerts] = useState<AlertRecord[]>(() => storageService.getAlerts());
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => authService.getCurrentUser());

  // Modal State
  const [isSosModalOpen, setIsSosModalOpen] = useState<boolean>(initialParams.autosos);
  const [isTestMode, setIsTestMode] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isFakeCallOpen, setIsFakeCallOpen] = useState<boolean>(false);
  const [isMedicalIdOpen, setIsMedicalIdOpen] = useState<boolean>(false);
  const [isDisguiseOpen, setIsDisguiseOpen] = useState<boolean>(
    Boolean(preferences.stealthDisguiseEnabled)
  );
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('safeher_onboarding_seen') !== 'true';
    } catch {
      return false;
    }
  });

  const activeTrackingSessionRef = useRef<string | null>(null);

  // Geolocation Hook
  const { location, isWatching, requestLocation, startWatch } = useLocation();

  const refreshAll = useCallback(() => {
    setContacts(storageService.getContacts());
    setPreferences(storageService.getPreferences());
    setAlerts(storageService.getAlerts());
    setCurrentUser(authService.getCurrentUser());
  }, []);

  const handleUpdatePreferences = (updated: Partial<UserPreferences>) => {
    const newPrefs = { ...preferences, ...updated };
    setPreferences(newPrefs);
    storageService.savePreferences(newPrefs);
  };

  const handleTriggerSos = useCallback((test = false) => {
    setIsTestMode(test);
    setIsSosModalOpen(true);
  }, []);

  const {
    supportStatus: motionStatus,
    currentMagnitude,
    lastShakeTime,
    requestMotionPermission,
    triggerSimulatedShake,
  } = useShake({
    enabled: preferences.shakeEnabled,
    sensitivity: preferences.shakeSensitivity,
    cooldownMs: preferences.cooldownSeconds * 1000,
    onShake: () => {
      handleTriggerSos(false);
    },
  });

  const { status: voiceStatus } = useVoiceTrigger({
    enabled: Boolean(preferences.voiceTriggerEnabled),
    safeWord: preferences.voiceSafeWord || 'bachao',
    cooldownMs: preferences.cooldownSeconds * 1000,
    onTrigger: () => {
      handleTriggerSos(false);
    },
  });

  const { status: earbudsStatus } = useEarbudsTrigger({
    enabled: Boolean(preferences.earbudsTriggerEnabled),
    cooldownMs: preferences.cooldownSeconds * 1000,
    onTrigger: () => {
      handleTriggerSos(false);
    },
  });

  const { status: screamStatus } = useScreamDetector({
    enabled: Boolean(preferences.screamDetectionEnabled),
    cooldownMs: preferences.cooldownSeconds * 1000,
    onDistressDetected: () => {
      handleTriggerSos(false);
    },
  });

  // Keep phone screen awake during active SOS, GPS watch, or Safety Journey
  const hasActiveJourney = storageService.getJourney()?.status === 'in_progress';
  const { isLocked: isWakeLocked } = useWakeLock(
    preferences.wakeLockEnabled !== false &&
      (isSosModalOpen || isWatching || Boolean(hasActiveJourney))
  );

  // Hydrate Supabase Auth Session & Cloud State on startup
  useEffect(() => {
    let mounted = true;
    void authService.hydrateSession().then(() => {
      if (mounted) refreshAll();
    });
    const unsubscribe = authService.subscribeToAuthChanges(() => {
      if (mounted) refreshAll();
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [refreshAll]);

  // Android Background Shake Service & Widget/Deep-Link SOS listener
  useEffect(() => {
    if (!isNativePlatform()) return;

    if (preferences.shakeEnabled) {
      void nativeBridge.startBackgroundProtection();
    } else {
      void nativeBridge.stopBackgroundProtection();
    }

    let removeListener: (() => void) | undefined;
    void CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      if (url.includes('autosos=1')) {
        handleTriggerSos(false);
      }
    }).then((handle) => {
      removeListener = () => {
        void handle.remove();
      };
    });

    return () => {
      removeListener?.();
    };
  }, [preferences.shakeEnabled, handleTriggerSos]);

  // Keep native Android background service synced with live contacts, settings, relay URL & last GPS
  useEffect(() => {
    if (!isNativePlatform()) return;
    const activeContacts = contacts
      .filter((c) => c.notifyOnSos)
      .map((c) => ({ name: c.name, phone: c.phone }));
    const relayEndpoint = emergencyService.resolveRelayEndpoint(preferences.backendRelayUrl) || '';

    void nativeBridge.syncBackgroundConfig({
      shakeEnabled: preferences.shakeEnabled,
      shakeSensitivity: preferences.shakeSensitivity,
      senderName: currentUser.name,
      messageTemplate: preferences.messageTemplate,
      relayEndpoint,
      contacts: activeContacts,
      lastLat: location.latitude,
      lastLng: location.longitude,
      escalationIntervalSeconds: preferences.escalationIntervalSeconds || 60,
      autoEscalateSmsRetry: preferences.autoEscalateSmsRetry !== false,
      autoEscalateTollFreeEnabled: Boolean(preferences.autoEscalateTollFreeEnabled),
      tollFreeEmergencyNumber: preferences.tollFreeEmergencyNumber || '112',
    });
  }, [
    contacts,
    preferences.shakeEnabled,
    preferences.shakeSensitivity,
    preferences.messageTemplate,
    preferences.backendRelayUrl,
    preferences.escalationIntervalSeconds,
    preferences.autoEscalateSmsRetry,
    preferences.autoEscalateTollFreeEnabled,
    preferences.tollFreeEmergencyNumber,
    currentUser.name,
    location.latitude,
    location.longitude,
  ]);

  // Push continuous GPS breadcrumbs to active tracking session while moving
  useEffect(() => {
    const sessionId = activeTrackingSessionRef.current;
    if (!sessionId || location.latitude === null || location.longitude === null) return;
    const relayEndpoint = emergencyService.resolveRelayEndpoint(preferences.backendRelayUrl);
    void emergencyService.pushTrackingUpdate(relayEndpoint, sessionId, {
      latitude: location.latitude,
      longitude: location.longitude,
      accuracy: location.accuracy,
    });
  }, [location.latitude, location.longitude, location.accuracy, preferences.backendRelayUrl]);

  const handleConfirmSos = useCallback(async (opts?: { forcedSilent?: boolean; customNote?: string }) => {
    setIsSosModalOpen(false);
    const silentRun = Boolean(opts?.forcedSilent || preferences.silentSosMode);

    let liveLoc = location;
    if (!liveLoc.latitude) {
      liveLoc = await requestLocation(true);
    }

    const activeRecipients = contacts.filter((c) => c.notifyOnSos);
    const sender = currentUser.isLoggedIn ? currentUser.name : 'SafeHer User';
    const medicalSummary = currentUser.bloodGroup
      ? `Blood Group: ${currentUser.bloodGroup}${currentUser.allergies && currentUser.allergies !== 'None' ? `, Allergies: ${currentUser.allergies}` : ''}`
      : '';
    const formattedMessage = emergencyService.formatEmergencyMessage(
      `${preferences.messageTemplate}\nTriggered by: ${sender}${medicalSummary ? `\n${medicalSummary}` : ''}${opts?.customNote ? `\n${opts.customNote}` : ''}`,
      liveLoc.latitude,
      liveLoc.longitude,
      liveLoc.accuracy
    );

    const recipientSummaries = activeRecipients.map((c) => ({
      name: c.name,
      phone: c.phone,
      isPrimary: c.isPrimary,
    }));

    const relayEndpoint = emergencyService.resolveRelayEndpoint(preferences.backendRelayUrl);
    const localAlertId = 'alert-' + Date.now();
    let alertStatus: AlertRecord['status'] = isTestMode ? 'tested' : 'prepared';
    let providerReference: string | undefined;
    let trackingSessionId: string | undefined;
    let note = isTestMode
      ? 'Sandbox run. No real SMS sent.'
      : opts?.customNote || 'Alert prepared and routed to dispatch hub.';

    if (!isTestMode && !silentRun) {
      if (preferences.whistleAlarmEnabled) {
        emergencyService.playDistressWhistle(4);
      }
      if (preferences.strobeFlashEnabled) {
        void emergencyService.startTorchStrobe(6);
      }
    }

    if (!isTestMode && relayEndpoint && recipientSummaries.length > 0) {
      const relayRes = await emergencyService.dispatchBackendRelay({
        endpoint: relayEndpoint,
        alertId: localAlertId,
        senderName: sender,
        message: formattedMessage,
        recipients: recipientSummaries,
        location: liveLoc,
        isTest: false,
        voiceCall: Boolean(preferences.voiceCallEnabled),
      });

      if (relayRes.trackingSessionId) {
        trackingSessionId = relayRes.trackingSessionId;
        activeTrackingSessionRef.current = relayRes.trackingSessionId;
        if (!isWatching) {
          startWatch();
        }
      }

      if (relayRes.ok) {
        alertStatus = 'provider_sent';
        providerReference = relayRes.referenceId;
        note = `Auto-dispatched via ${relayRes.provider || 'server'} relay (${relayRes.sentCount ?? recipientSummaries.length} SMS${relayRes.whatsappSent ? `, ${relayRes.whatsappSent} WhatsApp` : ''}${relayRes.voiceCallCount ? `, ${relayRes.voiceCallCount} Voice Calls` : ''}).`;
        if (!silentRun) {
          void nativeBridge.notify(
            'SafeHer SOS Dispatched',
            `Emergency alert sent to ${relayRes.sentCount ?? recipientSummaries.length} guardian(s).`
          );
        }
      } else if (isNativePlatform()) {
        const nativeSms = await nativeBridge.sendDirectSms(
          recipientSummaries.map((r) => r.phone),
          formattedMessage
        );
        if (nativeSms.ok) {
          alertStatus = 'provider_sent';
          note = `Offline Android SIM SMS sent directly to ${nativeSms.sentCount} guardian(s).`;
        } else if (relayRes.error) {
          note = `Prepared in Dispatch Hub (Server relay skipped: ${relayRes.error})`;
        }
      } else if (relayRes.error) {
        note = `Prepared in Dispatch Hub (Server relay skipped: ${relayRes.error})`;
      }
    }

    const origin =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : '';
    const trackingUrl =
      trackingSessionId && origin
        ? `${origin}/?track=${encodeURIComponent(trackingSessionId)}`
        : undefined;
    const respondUrl = origin
      ? `${origin}/?respond=${encodeURIComponent(localAlertId)}`
      : undefined;

    const savedAlert = storageService.addAlert({
      timestamp: new Date().toISOString(),
      type: isTestMode ? 'test_mode' : 'manual_sos',
      status: alertStatus,
      isTest: isTestMode,
      latitude: liveLoc.latitude,
      longitude: liveLoc.longitude,
      accuracy: liveLoc.accuracy,
      mapUrl: liveLoc.mapUrl || null,
      messageBody: formattedMessage,
      recipients: recipientSummaries,
      providerReference,
      trackingSessionId,
      trackingUrl,
      respondUrl,
      note,
    });

    const coordinated = guardianCoordinationService.initializeAlertCoordination(
      savedAlert,
      contacts,
      preferences.escalationIntervalSeconds || 60
    );
    storageService.updateAlert(coordinated);

    // Background 10-second ambient audio evidence capture on real SOS
    if (!isTestMode && preferences.evidenceCaptureEnabled !== false) {
      void audioRecorderService.captureAmbientClip(10).then((clip) => {
        if (!clip) return;
        const latest = storageService.getAlerts().find((a) => a.id === coordinated.id);
        if (latest) {
          storageService.updateAlert({
            ...latest,
            audioEvidenceDataUrl: clip.dataUrl,
            audioEvidenceDurationSeconds: clip.durationSeconds,
          });
          refreshAll();
        }
        void emergencyService.uploadAudioEvidence(relayEndpoint, localAlertId, clip);
      });
    }

    // Background stealth camera snapshot evidence on real SOS
    if (!isTestMode && preferences.photoEvidenceEnabled) {
      void cameraEvidenceService.captureStealthSnapshot().then((photoDataUrl) => {
        if (!photoDataUrl) return;
        const latest = storageService.getAlerts().find((a) => a.id === coordinated.id);
        if (latest) {
          storageService.updateAlert({
            ...latest,
            photoEvidenceDataUrl: photoDataUrl,
          });
          refreshAll();
        }
        void emergencyService.uploadAudioEvidence(relayEndpoint, localAlertId, {
          dataUrl: photoDataUrl,
          mimeType: 'image/jpeg',
          sizeBytes: photoDataUrl.length,
          durationSeconds: 0,
        });
      });
    }

    refreshAll();
    if (!silentRun) {
      setActiveTab('workflow');
    }
  }, [contacts, currentUser, isTestMode, isWatching, location, preferences, refreshAll, requestLocation, startWatch]);

  // Low-battery "Last Gasp" auto alert when battery drops below threshold
  useBatteryGuard({
    enabled: preferences.lowBatteryAlertEnabled !== false,
    thresholdPercent: preferences.lowBatteryThresholdPercent || 10,
    onLowBattery: (pct) => {
      void handleConfirmSos({
        forcedSilent: true,
        customNote: `LOW BATTERY AUTO-ALERT (${pct}% remaining) — Last known location shared before power-off.`,
      });
    },
  });

  const handleCancelSos = () => {
    setIsSosModalOpen(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSosModalOpen) {
        handleCancelSos();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSosModalOpen]);

  // Public Guardian Tracking & Two-Way Response Portal route (?track=... or ?respond=...)
  if (initialParams.track || initialParams.respond) {
    return (
      <Suspense fallback={<div className="p-8 text-center text-xs font-mono">Loading live tracking...</div>}>
        <PublicTrackingView
          trackingSessionId={initialParams.track}
          alertId={initialParams.respond}
          relayBaseUrl={preferences.backendRelayUrl}
        />
      </Suspense>
    );
  }

  const language = preferences.language || 'en';
  const primaryGuardianName =
    contacts.find((c) => c.isPrimary)?.name || contacts[0]?.name || 'Papa';

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#18181b] flex flex-col font-sans">
      {/* Navigation */}
      <Navigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onTriggerSos={() => handleTriggerSos(false)}
        isWatchingLocation={isWatching}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        language={language}
        onToggleLanguage={() =>
          handleUpdatePreferences({ language: language === 'hi' ? 'en' : 'hi' })
        }
      />

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 flex flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Suspense
            fallback={
              <div className="cream-card p-8 text-center text-xs font-mono text-[#71717a]">
                Loading SafeHer module...
              </div>
            }
          >
            {activeTab === 'dashboard' && (
              <Dashboard
                contacts={contacts}
                location={location}
                recentAlerts={alerts}
                timerState={storageService.getTimer()}
                motionStatus={motionStatus}
                currentMagnitude={currentMagnitude}
                sensitivity={preferences.shakeSensitivity}
                silentSosMode={preferences.silentSosMode}
                language={language}
                onTriggerSos={() => handleTriggerSos(false)}
                onRequestLocation={() => requestLocation(true)}
                onSimulateShake={triggerSimulatedShake}
                onOpenFakeCall={() => setIsFakeCallOpen(true)}
                onToggleSilentMode={() =>
                  handleUpdatePreferences({ silentSosMode: !preferences.silentSosMode })
                }
                onOpenMedicalId={() => setIsMedicalIdOpen(true)}
                onOpenStealthCover={() => setIsDisguiseOpen(true)}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'sos' && (
              <EmergencySos
                preferences={preferences}
                motionStatus={motionStatus}
                currentMagnitude={currentMagnitude}
                lastShakeTime={lastShakeTime}
                voiceStatus={voiceStatus}
                earbudsStatus={earbudsStatus}
                screamStatus={screamStatus}
                isWakeLocked={isWakeLocked}
                onUpdatePreferences={handleUpdatePreferences}
                onRequestMotionPermission={requestMotionPermission}
                onTriggerSos={handleTriggerSos}
                onSimulateShake={triggerSimulatedShake}
                onOpenFakeCall={() => setIsFakeCallOpen(true)}
                onOpenDisguise={() => setIsDisguiseOpen(true)}
              />
            )}

            {activeTab === 'contacts' && (
              <EmergencyContacts
                contacts={contacts}
                language={language}
                onRefreshContacts={refreshAll}
              />
            )}

            {activeTab === 'location' && (
              <LocationMap
                location={location}
                language={language}
                onRequestLocation={() => requestLocation(true)}
                isWatching={isWatching}
                onToggleWatch={startWatch}
              />
            )}

            {activeTab === 'workflow' && (
              <SosAlertWorkflow
                contacts={contacts}
                location={location}
                preferences={preferences}
                onAlertRecorded={refreshAll}
              />
            )}

            {activeTab === 'timer' && (
              <SafetyTimer
                onTimerExpired={() => handleTriggerSos(false)}
                contacts={contacts}
                location={location}
                preferences={preferences}
                onTriggerSos={() => handleTriggerSos(false)}
              />
            )}

            {activeTab === 'history' && (
              <AlertHistory
                alerts={alerts}
                language={language}
                onRefreshAlerts={refreshAll}
              />
            )}

            {activeTab === 'settings' && (
              <Settings
                preferences={preferences}
                contacts={contacts}
                onUpdatePreferences={handleUpdatePreferences}
                onRefreshAll={refreshAll}
                onOpenOnboarding={() => setIsOnboardingOpen(true)}
              />
            )}

            {activeTab === 'privacy' && <PrivacyPolicy language={language} />}

            {activeTab === 'presentation' && (
              <PresentationDeck
                onNavigateFeature={(tab) => setActiveTab(tab)}
                onOpenFakeCall={() => setIsFakeCallOpen(true)}
                onOpenStealthCover={() => setIsDisguiseOpen(true)}
                onOpenMedicalId={() => setIsMedicalIdOpen(true)}
              />
            )}

            {activeTab === 'showcase' && (
              <VisualShowcase
                onNavigateFeature={(tab) => setActiveTab(tab)}
                onOpenFakeCall={() => setIsFakeCallOpen(true)}
                onOpenStealthCover={() => setIsDisguiseOpen(true)}
                onOpenMedicalId={() => setIsMedicalIdOpen(true)}
              />
            )}
          </Suspense>
        </div>

        {/* Global Footer with Developer Credits & Copyright */}
        <footer className="mt-auto pt-8 pb-16 lg:pb-8 text-center border-t border-[#f3e8e6] max-w-7xl w-full mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#71717a] font-mono">
            <div className="flex items-center gap-1.5">
              <span>Developed by</span>
              <span className="font-bold text-[#18181b] tracking-tight">Er. Niraj Kumar Sahani</span>
            </div>
            <div>
              <span>© {new Date().getFullYear()} SafeHer. All Rights Reserved.</span>
            </div>
          </div>
        </footer>
      </main>

      {/* 5-Second SOS Countdown Modal */}
      <SosModal
        isOpen={isSosModalOpen}
        isTestMode={isTestMode}
        countdownSeconds={preferences.countdownDuration}
        vibrationEnabled={preferences.vibrationEnabled}
        audioBeaconEnabled={preferences.audioBeaconEnabled}
        silentSosMode={preferences.silentSosMode}
        duressPinEnabled={preferences.duressPinEnabled}
        realCancelPin={preferences.realCancelPin}
        duressPanicPin={preferences.duressPanicPin}
        onCancel={handleCancelSos}
        onConfirm={() => {
          void handleConfirmSos();
        }}
        onDuressConfirm={() => {
          void handleConfirmSos({
            forcedSilent: true,
            customNote: 'DURESS PANIC PIN USED — Victim coerced to cancel; silent SOS dispatched.',
          });
        }}
      />

      {/* Emergency Medical & Blood Group ID Card Modal */}
      <MedicalIdModal
        isOpen={isMedicalIdOpen}
        currentUser={currentUser}
        primaryGuardian={contacts.find((c) => c.isPrimary) || contacts[0]}
        onClose={() => setIsMedicalIdOpen(false)}
        onProfileUpdated={(updated) => setCurrentUser(updated)}
      />

      {/* Disguised Calculator Cover Screen */}
      <StealthDisguiseOverlay
        isOpen={isDisguiseOpen}
        onSecretSos={() => {
          void handleConfirmSos({
            forcedSilent: true,
            customNote: 'Stealth Calculator Cover secret code (911=) triggered.',
          });
        }}
        onExitDisguise={() => setIsDisguiseOpen(false)}
      />

      {/* Fake Incoming Call Escape Modal */}
      <FakeCallModal
        isOpen={isFakeCallOpen}
        onClose={() => setIsFakeCallOpen(false)}
        defaultCallerName={primaryGuardianName}
      />

      {/* Google Authentication & Profile Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        currentUser={currentUser}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthChange={(updatedUser) => {
          setCurrentUser(updatedUser);
          refreshAll();
        }}
      />

      {/* First-Time Onboarding & Safety Protocol Modal */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onGrantPermissions={() => {
          requestLocation();
          void requestMotionPermission();
        }}
        onClose={() => {
          try {
            localStorage.setItem('safeher_onboarding_seen', 'true');
          } catch {
            // ignore storage errors
          }
          setIsOnboardingOpen(false);
        }}
      />
    </div>
  );
};
