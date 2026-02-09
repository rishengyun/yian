import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: '颐安',
  slug: 'yian',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/images/icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff'
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true
  },
  android: {
    package: 'com.anonymous.yian'
  },
  web: {
    favicon: './assets/images/icon.png'
  },
  scheme: 'yian',
  plugins: ['expo-router'],
  experiments: {
    typedRoutes: true
  },
  newArchEnabled: true
}); 