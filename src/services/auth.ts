// Raksha Authentication Service (Google OAuth + Demo Simulation Mode)
import { supabase, isSupabaseConfigured } from './supabase';
import { storageService, UserProfile } from './storage';

export const authService = {
  // Check if user is logged in
  getCurrentUser(): UserProfile {
    return storageService.getUserProfile();
  },

  // Sign In With Google
  async signInWithGoogle(customEmail?: string, customName?: string): Promise<UserProfile> {
    // If real Supabase keys are configured, trigger real OAuth
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin,
          },
        });
        if (error) console.warn('Supabase OAuth notice:', error.message);
      } catch (err) {
        console.warn('Supabase OAuth fallback to local session:', err);
      }
    }

    // Interactive One-Tap Google Account Profile
    const name = customName || 'Priya Kumari';
    const email = customEmail || 'priya.kumari@gmail.com';
    const avatar = ''; // No photo picture

    const profile: UserProfile = {
      id: 'google-usr-' + Date.now(),
      name,
      email,
      avatar,
      phone: '+91 98765 00001',
      provider: 'google',
      isLoggedIn: true,
    };

    storageService.saveUserProfile(profile);
    return profile;
  },

  // Sign Out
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
