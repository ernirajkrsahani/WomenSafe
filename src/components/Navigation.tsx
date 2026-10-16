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
  LogIn
} from 'lucide-react';
import { ActiveTab } from '../types';
import { Badge } from './Badge';
import { UserProfile } from '../services/storage';

interface NavigationProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onTriggerSos: () => void;
  isWatchingLocation: boolean;
  currentUser: UserProfile;
  onOpenAuth: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  onTriggerSos,
  isWatchingLocation,
  currentUser,
  onOpenAuth,
}) => {
  const navItems: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'sos', label: 'Emergency SOS', icon: ShieldAlert },
    { id: 'contacts', label: 'Guardians', icon: Users },
    { id: 'location', label: 'Live Map', icon: MapPin },
    { id: 'workflow', label: 'Alert Hub', icon: Send },
    { id: 'timer', label: 'Safety Timer', icon: Clock },
    { id: 'history', label: 'Activity Logs', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#faf8f5] border-r border-[#f3e8e6] min-h-screen p-5 fixed left-0 top-0 bottom-0 z-30 select-none justify-between">
        <div>
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 py-3 mb-2">
            <div className="cream-icon-container">
              <ShieldAlert className="w-5 h-5 text-[#cb4b39]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xl tracking-tight text-[#18181b]">SafeHer</span>
                <span className="w-2 h-2 rounded-full bg-[#cb4b39]" />
              </div>
              <p className="text-[11px] text-[#52525b] font-medium leading-tight">Women Safety • Shake-to-Trigger</p>
              <p className="text-[10px] text-[#cb4b39] font-mono tracking-tight uppercase mt-0.5">ONE SHAKE AWAY</p>
            </div>
          </div>

          {/* System Beacon Badge */}
          <div className="mb-4 px-2">
            <Badge icon={<Radio className="w-3 h-3 text-[#cb4b39] animate-pulse" />}>
              {isWatchingLocation ? 'GPS ACTIVE' : 'SYSTEM READY'}
            </Badge>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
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
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Google Profile Card + SOS Action CTA */}
        <div className="pt-3 border-t border-[#f3e8e6] space-y-2.5">
          {/* User Account / Google Sign-in Capsule */}
          <button
            onClick={onOpenAuth}
            className="w-full p-2.5 rounded-[12px] bg-white border border-[#f3e8e6] hover:border-[#cb4b39]/40 flex items-center gap-2.5 transition-all text-left shadow-sm group"
          >
            {currentUser.isLoggedIn ? (
              <>
                <div className="w-8 h-8 rounded-full bg-[#fcedeb] border border-[#f3e8e6] flex items-center justify-center flex-shrink-0 text-[#cb4b39] font-mono font-bold text-xs">
                  {currentUser.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2) || 'PK'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[#18181b] truncate group-hover:text-[#cb4b39]">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-[#71717a] font-mono truncate">
                    Google Connected
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-[8px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center flex-shrink-0">
                  <LogIn className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-[#18181b]">Sign In with Google</div>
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
            <span>TRIGGER SOS NOW</span>
          </button>

          {/* Developer Credit & Copyright */}
          <div className="pt-2 text-center text-[10px] font-mono text-[#71717a]">
            Developed by <span className="text-[#18181b] font-bold">Er. Niraj Kumar Sahani</span>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#faf8f5]/90 backdrop-blur-md border-b border-[#f3e8e6] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center">
            <ShieldAlert className="w-4 h-4" />
          </div>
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
            className="w-7 h-7 rounded-full bg-[#fcedeb] border border-[#f3e8e6] flex items-center justify-center flex-shrink-0 text-[#cb4b39] font-mono font-bold text-[10px]"
            title="Google Account"
          >
            {currentUser.isLoggedIn ? (
              currentUser.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2) || 'PK'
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
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#ffffff] border-t border-[#f3e8e6] px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-sm">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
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
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          onClick={() => setActiveTab(activeTab === 'timer' ? 'settings' : (activeTab === 'settings' ? 'privacy' : 'timer'))}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors ${
            ['timer', 'history', 'settings', 'privacy'].includes(activeTab)
              ? 'text-[#cb4b39]'
              : 'text-[#71717a]'
          }`}
        >
          <div
            className={`p-1 rounded-[8px] ${
              ['timer', 'history', 'settings', 'privacy'].includes(activeTab)
                ? 'bg-[#fcedeb]'
                : 'bg-transparent'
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
