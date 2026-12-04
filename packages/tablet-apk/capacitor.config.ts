import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'bar.monksdream.pos',
  appName: "Monk's Dream POS",
  webDir: '../../frontend/dist',
  backgroundColor: '#f6f0ed',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#f6f0ed',
    allowMixedContent: false,
    captureInput: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
