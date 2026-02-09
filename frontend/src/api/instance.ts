import axios from 'axios';
import { router } from 'expo-router';

import AsyncStorage from '@react-native-async-storage/async-storage';
import eventBus from '../utils/EventBus';

// 日志记录函数
const logRequest = (config: any) => {
  let dataString = '';
  let headersString = JSON.stringify(config.headers, null, 2);
  let paramsString = '{}';
  
  // 处理URL查询参数
  if (config.params) {
    paramsString = JSON.stringify(config.params, null, 2);
  }
  
  // 如果是FormData，尝试列出所有的键
  if (config.data instanceof FormData) {
    try {
      const formDataEntries: Record<string, any> = {};
      // @ts-ignore - FormData.entries() 在所有现代浏览器中都受支持
      for (let [key, value] of config.data.entries()) {
        if (value instanceof Blob || value instanceof File) {
          formDataEntries[key] = {
            type: value.type,
            size: value.size,
            name: 'name' in value ? value.name : 'unknown'
          };
        } else if (typeof value === 'object' && value !== null) {
          formDataEntries[key] = `Object: ${JSON.stringify(value)}`;
        } else {
          formDataEntries[key] = value;
        }
      }
      dataString = `FormData: ${JSON.stringify(formDataEntries, null, 2)}`;
    } catch (e) {
      dataString = 'FormData: [无法解析表单数据]';
    }
  } else if (typeof config.data === 'object' && config.data !== null) {
    dataString = JSON.stringify(config.data, null, 2);
  } else {
    dataString = String(config.data || '{}');
  }
  
  console.log(
    `📡 请求发送: ${config.method?.toUpperCase()} ${config.url}\n` +
    `📦 请求参数: ${dataString}\n` +
    `🔍 URL参数: ${paramsString}\n` +
    `🔑 请求头: ${headersString}`
  );
  return config;
};

const logResponse = (response: any) => {
  console.log(
    `✅ 请求成功: ${response.config.method?.toUpperCase()} ${response.config.url}\n` +
    `📥 响应数据: ${JSON.stringify(response.data, null, 2)}`
  );
  return response;
};

const logError = (error: any) => {
  console.error(
    `❌ 请求失败: ${error.config?.method?.toUpperCase()} ${error.config?.url}\n` +
    `💥 错误信息: ${error.message}\n` +
    `📝 错误详情: ${JSON.stringify(error.response?.data || {}, null, 2)}`
  );
  return Promise.reject(error);
};

// 创建axios实例
const instance = axios.create({
  baseURL: 'http://localhost:5000', // 根据实际后端地址修改
  timeout: 50000, // 增加超时时间，文件上传可能需要更长时间
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器
instance.interceptors.request.use(
  async (config) => {
    // 在这里可以添加token等认证信息
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return logRequest(config);
  },
  (error) => {
    logError(error);
    return Promise.reject(error);
  }
);

// 响应拦截器
instance.interceptors.response.use(
  (response) => {
    if (response?.data?.message) {
      // 针对获取验证码接口，带上apiPath和code
      if (response.config?.url?.includes('/api/auth/send_sms_code')) {
        eventBus.emit('showModal', '提示', response.data.message, undefined, { apiPath: '/api/auth/send_sms_code', code: response.data.code });
      } else {
        eventBus.emit('showModal', '提示', response.data.message);
      }
    }
    return logResponse(response);
  },
  (error) => {
    if (error.response?.data?.message) {
      eventBus.emit('showModal', '错误', error.response.data.message);
    }
    // 统一错误处理
    if (error.response) {
      switch (error.response.status) {
        case 401:
          // 未授权，跳转到登录页
          console.error('未授权，需要重新登录');
          AsyncStorage.removeItem('token');
          // 跳转到登录页，防止多次跳转可加判断
          if (router && router.replace) {
            router.replace('/auth/login');
          }
          break;
        case 403:
          // 权限不足
          console.error('权限不足');
          break;
        case 500:
          // 服务器错误
          console.error('服务器错误');
          break;
        default:
          console.error('请求错误');
      }
    }
    return logError(error);
  }
);

// 设置token
export const setAuthToken = async (token: string | null) => {
  if (token) {
    instance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    console.log('🔑 Token已设置');
  } else {
    delete instance.defaults.headers.common['Authorization'];
    console.log('🔑 Token已清除');
  }
};

// 初始化token
AsyncStorage.getItem('token').then(token => {
  if (token) {
    console.log('🔑 初始化Token');
    setAuthToken(token);
  }
});

export { instance }; 