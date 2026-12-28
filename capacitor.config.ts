import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.brightbroom.zeneditor',
  appName: 'Zen Editor',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
    },
    Keyboard: {
      resize: 'native',
    },
  },
};

export default config;
