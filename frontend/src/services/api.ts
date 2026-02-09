import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGlobalModal } from '../contexts/GlobalModalContext';
import eventBus from '../utils/EventBus';

// 创建 axios 实例
const api = axios.create({
  baseURL: 'http://localhost:3000/api', // 根据实际 API 地址修改
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 新增：全局弹窗hook
let globalModal: ReturnType<typeof useGlobalModal> | null = null;
export const setGlobalModal = (modal: ReturnType<typeof useGlobalModal>) => {
  globalModal = modal;
};

// 请求拦截器
api.interceptors.request.use(
  async (config: any) => {
    const token = await AsyncStorage.getItem('auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    if (response?.data?.message) {
      eventBus.emit('showModal', '提示', response.data.message);
    }
    return response;
  },
  async (error) => {
    if (error.response?.status === 401) {
      // Token 过期或无效，清除本地存储的 token
      await AsyncStorage.removeItem('auth_token');
    }
    if (error.response?.data?.message) {
      eventBus.emit('showModal', '错误', error.response.data.message);
    }
    return Promise.reject(error);
  }
);

export default api; 