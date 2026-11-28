import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.hrbook.app',
  appName: 'HrBook',
  webDir: 'public',
  server: {
    url: 'https://app.hrbook.in',
    errorPath: 'offline.html',
    cleartext: true,
    allowNavigation: [
      'app.hrbook.in',
      'hrbook.in',
      '*.hrbook.in',
      '*.magicscale.in',
      '*.vercel.app',
            '*.clerk.accounts.dev',
      'accounts.google.com',
      '*'
    ]
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
      backgroundColor: "#ec694b",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
      useDialog: false
    }
  }
};

export default config;
