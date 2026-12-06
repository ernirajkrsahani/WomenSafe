import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.safeher.app',
  appName: 'SafeHer',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_safeher_notif',
      iconColor: '#cb4b39',
    },
  },
};

export default config;
