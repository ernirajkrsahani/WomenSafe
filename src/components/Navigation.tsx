import React from 'react';
import {
  ShieldAlert,
  LayoutDashboard,
  Users,
  MapPin,
  Send,
  Clock,
  History,
  Settings,
  ShieldCheck,
  Radio,
  User,
  LogIn,
  Presentation,
  Sparkles
} from 'lucide-react';
import { ActiveTab } from '../types';
import { Badge } from './Badge';
import { UserProfile, getUserInitials } from '../services/storage';
import { SafeHerLogo } from './SafeHerLogo';
import { authService } from '../services/auth';
import { AppLanguage, getTranslator } from '../i18n/translations';

interface NavigationProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onTriggerSos: () => void;
  isWatchingLocation: boolean;
  currentUser: UserProfile;
  onOpenAuth: () => void;
  language?: AppLanguage;
  onToggleLanguage?: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'sos', label: 'Emergency SOS', icon: ShieldAlert },
  { id: 'contacts', label: 'Guardians', icon: Users },
  { id: 'location', label: 'Live Map', icon: MapPin },
  { id: 'workflow', label: 'Alert Hub', icon: Send },
  { id: 'timer', label: 'Safety Timer', icon: Clock },
  { id: 'history', label: 'Activity Logs', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
  { id: 'presentation', label: 'Report PPT', icon: Presentation },
  { id: 'showcase', label: 'Visual Showcase', icon: Sparkles },
];

const MORE_TABS: ActiveTab[] = ['timer', 'history', 'settings', 'privacy', 'presentation', 'showcase'];

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  onTriggerSos,
  isWatchingLocation,
  currentUser,
  onOpenAuth,
  language = 'en',
  onToggleLanguage,
}) => {
  const t = getTranslator(language);
  const isCloudAuth = authService.isCloudAuthEnabled();
  const isMoreActive = MORE_TABS.includes(activeTab);

  const handleMoreClick = () => {
    const currentIndex = MORE_TABS.indexOf(activeTab);
    const nextTab =
      currentIndex === -1
        ? MORE_TABS[0]
        : MORE_TABS[(currentIndex + 1) % MORE_TABS.length];
    setActiveTab(nextTab);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#faf8f5] border-r border-[#f3e8e6] min-h-screen p-5 fixed left-0 top-0 bottom-0 z-30 select-none justify-between">
        <div>
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 py-3 mb-2">
            <SafeHerLogo className="w-10 h-10 shrink-0 drop-shadow-sm" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xl tracking-tight text-[#18181b]">SafeHer</span>
                <span className="w-2 h-2 rounded-full bg-[#cb4b39]" />
              </div>
              <p className="text-[11px] text-[#52525b] font-medium leading-tight">Women Safety • Shake-to-Trigger</p>
              <p className="text-[10px] text-[#cb4b39] font-mono tracking-tight uppercase mt-0.5">ONE SHAKE AWAY</p>
            </div>
          </div>

          {/* System Beacon Badge & Language Switch */}
          <div className="mb-4 px-2 flex items-center justify-between gap-2">
            <Badge icon={<Radio className="w-3 h-3 text-[#cb4b39] animate-pulse" />}>
              {isWatchingLocation ? t.gpsActive : t.systemReady}
            </Badge>
            {onToggleLanguage && (
              <button
                onClick={onToggleLanguage}
                aria-label="Toggle language"
                className="text-[10px] font-mono font-bold px-2 py-1 rounded-full border border-[#e4e4e7] bg-white text-[#18181b] hover:border-[#cb4b39]"
              >
                {language === 'hi' ? 'EN' : 'हिं'}
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <nav aria-label="Primary navigation" className="space-y-1.5 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#ffffff] text-[#18181b] border border-[#f3e8e6] shadow-sm font-semibold'
                      : 'text-[#52525b] hover:bg-[#ffffff]/60 hover:text-[#18181b]'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors ${
                      isActive
                        ? 'bg-[#fcedeb] text-[#cb4b39]'
                        : 'bg-transparent text-[#71717a]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span>{t.nav[item.id] || item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Account Card + SOS Action CTA */}
        <div className="pt-3 border-t border-[#f3e8e6] space-y-2.5">
          {/* User Account Capsule */}
          <button
            onClick={onOpenAuth}
            aria-label="Manage SafeHer Account"
            className="w-full p-2.5 rounded-[12px] bg-white border border-[#f3e8e6] hover:border-[#cb4b39]/40 flex items-center gap-2.5 transition-all text-left shadow-sm group"
          >
            {currentUser.isLoggedIn ? (
              <>
                <div className="w-8 h-8 rounded-full bg-[#fcedeb] border border-[#f3e8e6] flex items-center justify-center flex-shrink-0 text-[#cb4b39] font-mono font-bold text-xs">
                  {getUserInitials(currentUser.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[#18181b] truncate group-hover:text-[#cb4b39]">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-[#71717a] font-mono truncate">
                    {isCloudAuth ? 'Cloud Synced' : 'Local Profile'}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-[8px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center flex-shrink-0">
                  <LogIn className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[#18181b]">
                    {isCloudAuth ? 'Sign In to Cloud' : 'Sign In / Profile'}
                  </div>
                  <div className="text-[10px] text-[#71717a] font-mono">Sync Guardians</div>
                </div>
              </>
            )}
          </button>

          {/* Trigger SOS CTA */}
          <button
            onClick={onTriggerSos}
            className="w-full bg-[#cb4b39] hover:bg-[#b33d2c] text-white font-bold py-3 px-4 rounded-[12px] shadow-sm transition-all flex items-center justify-center gap-2 active:scale-95 text-sm"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{t.triggerSosNow}</span>
          </button>

          {/* Developer Credit & Copyright */}
          <div className="pt-2 text-center text-[10px] font-mono text-[#71717a]">
            Developed by <span className="text-[#18181b] font-bold">Er. Niraj Kumar Sahani</span>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#faf8f5]/90 backdrop-blur-md border-b border-[#f3e8e6] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <SafeHerLogo className="w-9 h-9 shrink-0 drop-shadow-sm" />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base text-[#18181b]">SafeHer</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#cb4b39]" />
            </div>
            <span className="text-[10px] text-[#71717a] font-mono block -mt-0.5">Women Safety • Shake-to-Trigger</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* User Initial Capsule Button */}
          <button
            onClick={onOpenAuth}
            aria-label="Manage SafeHer Account"
            className="w-7 h-7 rounded-full bg-[#fcedeb] border border-[#f3e8e6] flex items-center justify-center flex-shrink-0 text-[#cb4b39] font-mono font-bold text-[10px]"
            title="Account"
          >
            {currentUser.isLoggedIn ? (
              getUserInitials(currentUser.name)
            ) : (
              <User className="w-3.5 h-3.5 text-[#71717a]" />
            )}
          </button>

          <button
            onClick={onTriggerSos}
            className="bg-[#cb4b39] active:bg-[#b33d2c] text-white text-xs font-semibold px-3 py-1.5 rounded-[10px] shadow-sm flex items-center gap-1.5"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>SOS</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#ffffff] border-t border-[#f3e8e6] px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-sm"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors ${
                isActive ? 'text-[#cb4b39]' : 'text-[#71717a]'
              }`}
            >
              <div
                className={`p-1 rounded-[8px] ${
                  isActive ? 'bg-[#fcedeb]' : 'bg-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-medium tracking-tight mt-0.5">
                {t.nav[item.id] || item.label}
              </span>
            </button>
          );
        })}

        <button
          onClick={handleMoreClick}
          aria-label="More navigation tabs"
          aria-current={isMoreActive ? 'page' : undefined}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors ${
            isMoreActive ? 'text-[#cb4b39]' : 'text-[#71717a]'
          }`}
        >
          <div
            className={`p-1 rounded-[8px] ${
              isMoreActive ? 'bg-[#fcedeb]' : 'bg-transparent'
            }`}
          >
            <Settings className="w-4 h-4" />
          </div>
          <span className="text-[10px] font-medium tracking-tight mt-0.5">More</span>
        </button>
      </nav>
    </>
  );
};
