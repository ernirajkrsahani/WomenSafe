import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, ShieldCheck, LogOut, User, Mail } from 'lucide-react';
import { Badge } from './Badge';
import { UserProfile, getUserInitials } from '../services/storage';
import { authService } from '../services/auth';

interface AuthModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
  onAuthChange: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onAuthChange,
}) => {
  const [customName, setCustomName] = useState<string>('');
  const [customEmail, setCustomEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [showCustomForm, setShowCustomForm] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isCloudAuth = authService.isCloudAuthEnabled();

  const handleGoogleLogin = async (name?: string, email?: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const profile = await authService.signInWithGoogle(email, name);
      onAuthChange(profile);
      setIsLoading(false);
      if (!isCloudAuth || name || email) {
        onClose();
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Sign-in failed.');
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const profile = await authService.signInWithEmail(
        customEmail,
        password,
        authMode,
        customName
      );
      onAuthChange(profile);
      setIsLoading(false);
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Authentication failed.');
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    await authService.signOut();
    const guestUser = authService.getCurrentUser();
    onAuthChange(guestUser);
    setIsLoading(false);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181b]/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md bg-[#ffffff] border border-[#f3e8e6] rounded-[16px] shadow-2xl p-6 sm:p-7 relative"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <Badge icon={<ShieldCheck className="w-3.5 h-3.5" />}>
              {isCloudAuth ? 'CLOUD SYNC ACCOUNT' : 'LOCAL DEMO PROFILE'}
            </Badge>

            <button
              onClick={onClose}
              aria-label="Close account modal"
              className="p-1.5 rounded-lg text-[#71717a] hover:bg-[#faf8f5] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-[10px] bg-[#fcedeb] border border-[#cb4b39]/30 text-xs text-[#cb4b39]">
              {errorMessage}
            </div>
          )}

          {currentUser.isLoggedIn ? (
            <div className="space-y-5">
              <div className="text-center">
                <div className="relative w-16 h-16 rounded-full mx-auto mb-3 bg-[#fcedeb] border-2 border-[#cb4b39]/30 flex items-center justify-center">
                  <span className="font-mono text-xl font-bold text-[#cb4b39]">
                    {getUserInitials(currentUser.name)}
                  </span>
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border border-[#f3e8e6] flex items-center justify-center shadow-sm">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#cb4b39]" />
                  </div>
                </div>

                <h3 className="text-lg font-bold text-[#18181b]">{currentUser.name}</h3>
                <p className="text-xs text-[#71717a] font-mono mt-0.5">{currentUser.email}</p>
                <span className="inline-block mt-2 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-[#fcedeb] text-[#cb4b39]">
                  {isCloudAuth
                    ? `Cloud Synced (${currentUser.provider})`
                    : 'Local Device Profile'}
                </span>
              </div>

              <div className="p-3.5 bg-[#faf8f5] rounded-[12px] border border-[#f3e8e6] text-xs text-[#52525b] space-y-1">
                <span className="font-semibold text-[#18181b] block">
                  {isCloudAuth ? 'Guardian Network Cloud Synced' : 'Local Guardian Profile Active'}
                </span>
                <p>
                  {isCloudAuth
                    ? 'Your emergency contacts, alert history, and preferences sync securely with Supabase.'
                    : 'Contacts and alert logs are stored locally on this device. Add Supabase keys in .env for cloud sync.'}
                </p>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={onClose}
                  className="w-full cream-btn-primary py-2.5 text-xs font-semibold"
                >
                  Continue
                </button>
                <button
                  onClick={handleSignOut}
                  disabled={isLoading}
                  className="cream-btn-secondary py-2.5 px-4 text-xs font-semibold text-[#cb4b39] hover:bg-[#fcedeb] border-[#f3e8e6] flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="text-center">
                <div className="w-12 h-12 rounded-[14px] bg-[#fcedeb] text-[#cb4b39] flex items-center justify-center mx-auto mb-3">
                  <User className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#18181b]">
                  {isCloudAuth ? 'Sign in to SafeHer Cloud' : 'Set Up SafeHer Profile'}
                </h3>
                <p className="text-xs text-[#71717a] mt-1 max-w-xs mx-auto">
                  {isCloudAuth
                    ? 'Sync your emergency guardians, alert logs, and safety preferences across web and Android.'
                    : 'Supabase cloud keys are not set yet — sign in locally or enter your details for this device.'}
                </p>
              </div>

              {/* Google CTA Button */}
              <button
                onClick={() => handleGoogleLogin()}
                disabled={isLoading}
                className="w-full py-3.5 px-4 bg-white hover:bg-[#faf8f5] text-[#18181b] font-medium border border-[#e4e4e7] rounded-[12px] shadow-sm flex items-center justify-center gap-3 transition-all active:scale-[0.99]"
              >
                <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span className="font-semibold text-sm">
                  {isLoading
                    ? 'Connecting...'
                    : isCloudAuth
                    ? 'Continue with Google'
                    : 'Quick Demo Profile (Priyanka Kumari)'}
                </span>
              </button>

              {/* Email Auth / Custom Local Profile */}
              <div>
                {!showCustomForm ? (
                  <button
                    onClick={() => setShowCustomForm(true)}
                    className="text-xs text-[#cb4b39] hover:underline font-mono flex items-center gap-1.5 mx-auto"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {isCloudAuth
                      ? 'Use Email & Password instead'
                      : '+ Enter your own Name & Email'}
                  </button>
                ) : isCloudAuth ? (
                  <form
                    onSubmit={handleEmailAuth}
                    className="space-y-2.5 mt-2 pt-3 border-t border-[#f3e8e6]"
                  >
                    {authMode === 'signup' && (
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="cream-input text-xs"
                        required
                      />
                    )}
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      className="cream-input text-xs"
                      required
                    />
                    <input
                      type="password"
                      placeholder="Password (min 6 characters)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="cream-input text-xs"
                      minLength={6}
                      required
                    />
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full cream-btn-primary py-2 text-xs"
                    >
                      {authMode === 'signup' ? 'Create Account' : 'Sign In with Email'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
                      className="w-full text-[11px] text-[#71717a] hover:text-[#18181b] font-mono"
                    >
                      {authMode === 'signin'
                        ? 'Need an account? Sign Up'
                        : 'Already have an account? Sign In'}
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleGoogleLogin(customName || undefined, customEmail || undefined);
                    }}
                    className="space-y-2 mt-2 pt-2 border-t border-[#f3e8e6]"
                  >
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      className="cream-input text-xs"
                      required
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      className="cream-input text-xs"
                      required
                    />
                    <button
                      type="submit"
                      className="w-full cream-btn-primary py-2 text-xs"
                    >
                      Save Local Profile
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
