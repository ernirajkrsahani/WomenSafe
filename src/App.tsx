import React, { useState, useEffect, useCallback } from 'react';
import { 
  ActiveTab, 
  EmergencyContact, 
  UserPreferences, 
  AlertRecord 
} from './types';
import { storageService, UserProfile } from './services/storage';
import { authService } from './services/auth';
import { useLocation } from './hooks/useLocation';
import { useShake } from './hooks/useShake';
import { Navigation } from './components/Navigation';
import { SosModal } from './components/SosModal';
import { AuthModal } from './components/AuthModal';

// Pages
import { Dashboard } from './pages/Dashboard';
import { EmergencySos } from './pages/EmergencySos';
import { EmergencyContacts } from './pages/EmergencyContacts';
import { LocationMap } from './pages/LocationMap';
import { SosAlertWorkflow } from './pages/SosAlertWorkflow';
import { SafetyTimer } from './pages/SafetyTimer';
import { AlertHistory } from './pages/AlertHistory';
import { Settings } from './pages/Settings';
import { PrivacyPolicy } from './pages/PrivacyPolicy';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => storageService.getContacts());
  const [preferences, setPreferences] = useState<UserPreferences>(() => storageService.getPreferences());
  const [alerts, setAlerts] = useState<AlertRecord[]>(() => storageService.getAlerts());
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => authService.getCurrentUser());

  // Modal State
  const [isSosModalOpen, setIsSosModalOpen] = useState<boolean>(false);
  const [isTestMode, setIsTestMode] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Geolocation Hook
  const { location, isWatching, requestLocation, startWatch } = useLocation();

  // Refresh helper
  const refreshAll = useCallback(() => {
    setContacts(storageService.getContacts());
    setPreferences(storageService.getPreferences());
    setAlerts(storageService.getAlerts());
    setCurrentUser(authService.getCurrentUser());
  }, []);

  // Update preferences helper
  const handleUpdatePreferences = (updated: Partial<UserPreferences>) => {
    const newPrefs = { ...preferences, ...updated };
    setPreferences(newPrefs);
    storageService.savePreferences(newPrefs);
  };

  // SOS Trigger Callback
  const handleTriggerSos = useCallback((test = false) => {
    setIsTestMode(test);
    setIsSosModalOpen(true);
  }, []);

  // Phone Shake Hook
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

  // Confirm SOS from modal
  const handleConfirmSos = async () => {
    setIsSosModalOpen(false);

    let liveLoc = location;
    if (!liveLoc.latitude) {
      liveLoc = await requestLocation(true);
    }

    const activeRecipients = contacts.filter((c) => c.notifyOnSos);
    const sender = currentUser.isLoggedIn ? currentUser.name : 'SafeHer User';

    storageService.addAlert({
      timestamp: new Date().toISOString(),
      type: isTestMode ? 'test_mode' : 'manual_sos',
      status: isTestMode ? 'tested' : 'prepared',
      isTest: isTestMode,
      latitude: liveLoc.latitude,
      longitude: liveLoc.longitude,
      accuracy: liveLoc.accuracy,
      mapUrl: liveLoc.mapUrl || null,
      messageBody: `SafeHer ${isTestMode ? 'Safe Test' : 'EMERGENCY SOS'} from ${sender}. Location: ${liveLoc.mapUrl || 'Unavailable'}`,
      recipients: activeRecipients.map((c) => ({
        name: c.name,
        phone: c.phone,
        isPrimary: c.isPrimary,
      })),
      note: isTestMode ? 'Sandbox run. No real SMS sent.' : 'Alert prepared and routed to dispatch hub.',
    });

    refreshAll();
    setActiveTab('workflow');
  };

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
      />

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 flex flex-col">
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <Dashboard
              contacts={contacts}
              location={location}
              recentAlerts={alerts}
              timerState={storageService.getTimer()}
              motionStatus={motionStatus}
              currentMagnitude={currentMagnitude}
              sensitivity={preferences.shakeSensitivity}
              onTriggerSos={() => handleTriggerSos(false)}
              onRequestLocation={() => requestLocation(true)}
              onSimulateShake={triggerSimulatedShake}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'sos' && (
            <EmergencySos
              preferences={preferences}
              motionStatus={motionStatus}
              currentMagnitude={currentMagnitude}
              lastShakeTime={lastShakeTime}
              onUpdatePreferences={handleUpdatePreferences}
              onRequestMotionPermission={requestMotionPermission}
              onTriggerSos={handleTriggerSos}
              onSimulateShake={triggerSimulatedShake}
            />
          )}

          {activeTab === 'contacts' && (
            <EmergencyContacts
              contacts={contacts}
              onRefreshContacts={refreshAll}
            />
          )}

          {activeTab === 'location' && (
            <LocationMap
              location={location}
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
            />
          )}

          {activeTab === 'history' && (
            <AlertHistory
              alerts={alerts}
              onRefreshAlerts={refreshAll}
            />
          )}

          {activeTab === 'settings' && (
            <Settings
              preferences={preferences}
              contacts={contacts}
              onUpdatePreferences={handleUpdatePreferences}
              onRefreshAll={refreshAll}
            />
          )}

          {activeTab === 'privacy' && <PrivacyPolicy />}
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
        onCancel={handleCancelSos}
        onConfirm={handleConfirmSos}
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
    </div>
  );
};
