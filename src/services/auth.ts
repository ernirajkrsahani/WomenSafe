// SafeHer Authentication Service (Supabase Google OAuth & Email Auth + Local Demo Fallback)
import { User } from '@supabase/supabase-js';
import { App as CapacitorApp } from '@capacitor/app';
import { supabase, isSupabaseConfigured } from './supabase';
import { storageService, UserProfile } from './storage';
import { cloudSyncService } from './cloudSync';
import { isNativePlatform } from './nativeBridge';

function mapSupabaseUserToProfile(user: User): UserProfile {
  const metadata = (user.user_metadata || {}) as Record<string, unknown>;
  const rawName =
    (typeof metadata.full_name === 'string' && metadata.full_name) ||
    (typeof metadata.name === 'string' && metadata.name) ||
    user.email?.split('@')[0] ||
    'SafeHer User';

  const providerRaw = user.app_metadata?.provider;
  const provider: UserProfile['provider'] =
    providerRaw === 'google' ? 'google' : 'email';

  return {
    id: user.id,
    name: rawName,
    email: user.email || '',
    avatar: typeof metadata.avatar_url === 'string' ? metadata.avatar_url : '',
    phone: user.phone || undefined,
    provider,
    isLoggedIn: true,
  };
}

export const authService = {
  isCloudAuthEnabled(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  getCurrentUser(): UserProfile {
    return storageService.getUserProfile();
  },

  async hydrateSession(): Promise<UserProfile> {
    if (!isSupabaseConfigured || !supabase) {
      return storageService.getUserProfile();
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const profile = mapSupabaseUserToProfile(session.user);
        storageService.saveUserProfile(profile);
        await cloudSyncService.upsertProfile(profile);
        await storageService.pullCloudState();
        return profile;
      }
    } catch (err) {
      console.warn('Supabase session hydration error:', err);
    }

    return storageService.getUserProfile();
  },

  subscribeToAuthChanges(onProfileChange: (profile: UserProfile) => void): () => void {
    if (!isSupabaseConfigured || !supabase) {
      return () => {};
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const profile = mapSupabaseUserToProfile(session.user);
        storageService.saveUserProfile(profile);
        await cloudSyncService.upsertProfile(profile);
        await storageService.pullCloudState();
        onProfileChange(profile);
      } else if (event === 'SIGNED_OUT') {
        storageService.clearUserProfile();
        onProfileChange(storageService.getUserProfile());
      }
    });

    let removeAppUrlListener: (() => void) | undefined;
    if (isNativePlatform()) {
      void CapacitorApp.addListener('appUrlOpen', async ({ url }) => {
        if (!url.startsWith('com.safeher.app://login-callback') || !supabase) return;
        try {
          const parsed = new URL(url);
          const code = parsed.searchParams.get('code');
          if (code) {
            await supabase.auth.exchangeCodeForSession(code);
            return;
          }
          const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
          const access_token = hashParams.get('access_token');
          const refresh_token = hashParams.get('refresh_token');
          if (access_token && refresh_token) {
            await supabase.auth.setSession({ access_token, refresh_token });
          }
        } catch (err) {
          console.warn('Native OAuth callback error:', err);
        }
      }).then((handle) => {
        removeAppUrlListener = () => {
          void handle.remove();
        };
      });
    }

    return () => {
      subscription.unsubscribe();
      removeAppUrlListener?.();
    };
  },

  async signInWithGoogle(customEmail?: string, customName?: string): Promise<UserProfile> {
    if (isSupabaseConfigured && supabase && !customEmail && !customName) {
      const redirectTo = isNativePlatform()
        ? 'com.safeher.app://login-callback'
        : window.location.origin;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });

      if (error) {
        throw new Error(error.message);
      }
      // Browser will redirect to Google OAuth; return current cached state meanwhile
      return storageService.getUserProfile();
    }

    // Local / Demo profile fallback when Supabase keys aren't configured or custom local profile requested
    const name = customName?.trim() || 'Priyanka Kumari';
    const email = customEmail?.trim() || 'priyanka.kumari@gmail.com';

    const profile: UserProfile = {
      id: 'local-usr-' + Date.now(),
      name,
      email,
      avatar: '',
      phone: '+91 98765 00001',
      provider: 'google',
      isLoggedIn: true,
    };

    storageService.saveUserProfile(profile);
    return profile;
  },

  async signInWithEmail(
    email: string,
    password: string,
    mode: 'signin' | 'signup' = 'signin',
    fullName?: string
  ): Promise<UserProfile> {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Cloud authentication requires Supabase keys in .env.');
    }

    const cleanEmail = email.trim();
    const res =
      mode === 'signup'
        ? await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { full_name: fullName?.trim() || cleanEmail.split('@')[0] },
            },
          })
        : await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });

    if (res.error) {
      throw new Error(res.error.message);
    }

    if (!res.data.user) {
      throw new Error('Check your email to confirm your account before signing in.');
    }

    const profile = mapSupabaseUserToProfile(res.data.user);
    storageService.saveUserProfile(profile);
    if (res.data.session) {
      await cloudSyncService.upsertProfile(profile);
      await storageService.pullCloudState();
    }
    return profile;
  },

  async signOut(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Ignored
      }
    }
    storageService.clearUserProfile();
  },
};
