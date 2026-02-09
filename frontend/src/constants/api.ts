/**
 * API相关常量
 */

// API基础URL
export const API_BASE_URL = 'http://dev-cn.your-api-server.com';

// API端点
export const API_URL = {
  medication: {
    list: '/medication/list',
    create: '/medication/create',
    update: '/medication/update',
    delete: '/medication/delete',
    uploadImage: '/medication/upload_image',
    markTaken: '/medication/mark_taken',
    daily: '/medication/daily',
    sync: '/medication/sync'
  },
  // 用户相关
  USER: {
    LOGIN: '/user/login',
    REGISTER: '/user/register',
    PROFILE: '/user/profile',
  },
  // 健康数据相关
  HEALTH: {
    RECORDS: '/health/records',
    STATS: '/health/stats',
  },
}; 