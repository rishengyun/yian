import authApi from './auth';
import medicationApi from './medication';
import userApi from './user';
import healthApi from './health';
import historyApi from './history';

// 导出所有API模块
export {
  authApi,
  medicationApi,
  userApi,
  healthApi,
  historyApi
};

// 导出API响应类型
export type { ApiResponse, PaginatedResponse } from '../types/api';
