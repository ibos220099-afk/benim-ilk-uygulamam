import type { CapacitorConfig } from '@capacitor/cli';

const serverUrl = process.env.CAPACITOR_SERVER_URL;

const config: CapacitorConfig = {
  appId: 'com.finwise.app',
  appName: 'Finwise',
  webDir: 'native-shell/www',
  server: serverUrl ? { url: serverUrl, cleartext: false } : undefined,
  plugins: {
    // Show pushes as banners even while the app is open (iOS).
    PushNotifications: { presentationOptions: ['badge', 'sound', 'alert'] },
  },
};

export default config;
