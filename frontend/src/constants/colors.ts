/**
 * 应用使用的颜色常量
 */

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  primary: '#4CAF50',  // 主题色（绿色）
  primaryLight: '#81C784',
  primaryDark: '#388E3C',
  
  gray: '#9E9E9E',
  grayLight: '#E0E0E0',
  grayDark: '#616161',
  
  background: '#FFFFFF',
  surface: '#FFFFFF',
  
  text: {
    primary: '#000000',
    secondary: '#666666',
    disabled: '#9E9E9E',
  },
  
  // 状态颜色
  success: '#4CAF50',
  warning: '#FFC107',
  info: '#2196F3',
  error: '#F44336',
};

export const ThemeColors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
} as const; 