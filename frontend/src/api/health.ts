import { instance } from './instance';
import { ApiResponse } from '../types/api';


const healthApi = {
  // 更新血压数据
  updateBloodPressure: async (data: { systolic: number; diastolic: number }): Promise<ApiResponse<{ success: boolean; message: string }>> => {
    const response = await instance.post('/api/health/blood_pressure/update', data);
    return {
      success: true,
      data: response.data
    };
  },

  // 获取血压数据
  getBloodPressure: async (params?: { start_date?: string; end_date?: string }): Promise<ApiResponse<{
    success: boolean;
    data: {
      systolic: number;
      diastolic: number;
      timestamp: string;
    };
  }>> => {
    const response = await instance.get('/api/health/blood_pressure/get', { params });
    return {
      success: true,
      data: response.data
    };
  },

  // 更新血糖数据
  updateBloodGlucose: async (data: { value: number }): Promise<ApiResponse<{ success: boolean; message: string }>> => {
    const response = await instance.post('/api/health/blood_sugar/update', data);
    return {
      success: true,
      data: response.data
    };
  },

  // 获取血糖趋势
  getBloodGlucoseTrend: async (params?: { start_date?: string; end_date?: string }): Promise<ApiResponse<any>> => {
    try {
      const response = await instance.get('/api/health/blood_sugar/get_trend', { params });
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('获取血糖趋势失败:', error);
      return {
        success: false,
        data: null
      };
    }
  },

  // 更新心率数据
  updateHeartRate: async (data: { value: number }): Promise<ApiResponse<{ success: boolean; message: string }>> => {
    const response = await instance.post('/api/health/heart_rate/update', data);
    return {
      success: true,
      data: response.data
    };
  },

  // 获取24小时心率
  getDayHeartRate: async (date: string): Promise<ApiResponse<any>> => {
    try {
      const response = await instance.get('/api/health/heart_rate/get_24h', { params: { date } });
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('获取心率数据失败:', error);
      return {
        success: false,
        data: null
      };
    }
  },

  // 与昨日心率对比
  getHeartRateComparison: async (): Promise<ApiResponse<{
    success: boolean;
    data: {
      today_avg: number;
      yesterday_avg: number;
      percent_change: number;
      is_higher: boolean;
      is_lower: boolean;
      is_same: boolean;
    };
  }>> => {
    const response = await instance.get('/api/health/heart_rate/compare_yesterday');
    return {
      success: true,
      data: response.data
    };
  },

  // 同步健康数据给子女
  syncHealthData: async (params?: { type?: string; limit?: string }): Promise<ApiResponse<{
    success: boolean;
    data: Array<{
      user_phone: string;
      record_type: string;
      value: {
        systolic?: number;
        diastolic?: number;
        [key: string]: any;
      };
      timestamp: string;
    }>;
  }>> => {
    const response = await instance.get('/api/health/sync', { params });
    return {
      success: true,
      data: response.data
    };
  },
};

export default healthApi; 