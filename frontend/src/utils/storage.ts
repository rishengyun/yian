import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserInfo } from '../types';

export const storage = {
  // 用户信息相关
  getUserInfo: async (): Promise<UserInfo | null> => {
    try {
      const userInfo = await AsyncStorage.getItem('userInfo');
      return userInfo ? JSON.parse(userInfo) : null;
    } catch (error) {
      console.error('获取用户信息失败:', error);
      return null;
    }
  },

  setUserInfo: async (userInfo: UserInfo): Promise<void> => {
    try {
      await AsyncStorage.setItem('userInfo', JSON.stringify(userInfo));
    } catch (error) {
      console.error('保存用户信息失败:', error);
    }
  },

  removeUserInfo: async (): Promise<void> => {
    try {
      await AsyncStorage.removeItem('userInfo');
    } catch (error) {
      console.error('删除用户信息失败:', error);
    }
  },

  // Token相关
  getToken: async (): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem('token');
    } catch (error) {
      console.error('获取token失败:', error);
      return null;
    }
  },

  setToken: async (token: string): Promise<void> => {
    try {
      await AsyncStorage.setItem('token', token);
    } catch (error) {
      console.error('保存token失败:', error);
    }
  },

  removeToken: async (): Promise<void> => {
    try {
      await AsyncStorage.removeItem('token');
    } catch (error) {
      console.error('删除token失败:', error);
    }
  },
}; 