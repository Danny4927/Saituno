import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'de.saituno.app',
  appName: 'Saituno',
  webDir: 'dist/saituno/browser',
  backgroundColor: '#0d1118',
  loggingBehavior: 'none',
  android: {
    allowMixedContent: false
  },
  plugins: {
    SystemBars: {
      style: 'DARK',
      initialViewportFitValueHint: 'cover'
    }
  }
};

export default config;
