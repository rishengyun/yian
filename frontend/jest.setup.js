import { jest } from '@jest/globals';

// 模拟React Native组件
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  RN.NativeModules.SettingsManager = {
    settings: {
      AppleLocale: 'en_US',
      AppleLanguages: ['en'],
    },
    getConstants: () => ({
      settings: {
        AppleLocale: 'en_US',
        AppleLanguages: ['en'],
      },
    }),
  };
  return {
    ...RN,
    Alert: {
      alert: jest.fn(),
    },
    Platform: {
      ...RN.Platform,
      OS: 'ios',
      Version: 123,
      isTesting: true,
      select: jest.fn(obj => obj.ios),
    },
    NativeModules: RN.NativeModules,
    TurboModuleRegistry: {
      ...RN.TurboModuleRegistry,
      getEnforcing: jest.fn((name) => {
        if (name === 'SettingsManager') {
          return RN.NativeModules.SettingsManager;
        }
        return {};
      }),
    },
  };
});

// 模拟AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}));

// 模拟Expo Router
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

// 模拟DateTimePicker
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

// 模拟FlashList
jest.mock('@shopify/flash-list', () => ({
  FlashList: 'FlashList',
}));

// 模拟CalendarPicker
jest.mock('react-native-calendar-picker', () => 'CalendarPicker');

// 模拟Ionicons
jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
})); 