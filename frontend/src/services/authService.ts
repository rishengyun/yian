import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserInfo, ApiResponse, LoginData } from '../types';

// Token 相关的常量
const TOKEN_KEY = 'auth_token';

// Token 相关的辅助函数
const getToken = () => AsyncStorage.getItem(TOKEN_KEY);
const setToken = (token: string) => AsyncStorage.setItem(TOKEN_KEY, token);
const removeToken = () => AsyncStorage.removeItem(TOKEN_KEY);

export const authService = {
  async login(phone: string, code: string): Promise<ApiResponse<LoginData>> {
    try {
      const response = await api.post<ApiResponse<LoginData>>('/auth/login', { phone, code });
      if (response.data.success && response.data.data.token) {
        await setToken(response.data.data.token);
      }
      return response.data;
    } catch (error) {
      return {
        success: false,
        data: {} as LoginData,
        message: error instanceof Error ? error.message : '登录失败',
      };
    }
  },

  async sendVerificationCode(phone: string): Promise<ApiResponse<void>> {
    try {
      const response = await api.post<ApiResponse<void>>('/auth/send-code', { phone });
      return response.data;
    } catch (error) {
      return {
        success: false,
        data: undefined,
        message: error instanceof Error ? error.message : '发送验证码失败',
      };
    }
  },

  async getCurrentUser(): Promise<ApiResponse<UserInfo>> {
    try {
      const token = await getToken();
      if (!token) {
        return {
          success: false,
          data: {} as UserInfo,
          message: '未登录',
        };
      }

      const response = await api.get<ApiResponse<UserInfo>>('/auth/me');
      return response.data;
    } catch (error) {
      return {
        success: false,
        data: {} as UserInfo,
        message: error instanceof Error ? error.message : '获取用户信息失败',
      };
    }
  },

  async logout(): Promise<ApiResponse<void>> {
    try {
      await removeToken();
      return {
        success: true,
        data: undefined,
      };
    } catch (error) {
      return {
        success: false,
        data: undefined,
        message: error instanceof Error ? error.message : '退出登录失败',
      };
    }
  },

  // 检查是否已登录
  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await getToken();
      return !!token;
    } catch {
      return false;
    }
  },
}; 