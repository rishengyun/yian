import { instance } from './instance';
import { ApiResponse } from '../types/api';
import { 
  MedicationItem, 
  MedicationFormData, 
  MedicationReminder,
  MedicationHistory,
  ImageUploadResponse
} from '../types';
import { 
  AddMedicationParams, 
  AddMedicationResponse,
  UploadMedicationImageParams,
  UploadMedicationImageResponse,
  MedicationListResponse,
  UpdateMedicationParams,
  UpdateMedicationResponse,
  MarkMedicationTakenParams,
  MarkMedicationTakenResponse,
  DailyMedicationItem,
  GetDailyMedicationsResponse,
  SyncMedicationResponse,
  SyncMedicationForChildrenResponse,
  DeleteMedicationResponse,
  RegisterDeviceParams,
  RegisterDeviceResponse,
  DeregisterDeviceParams,
  DeregisterDeviceResponse
} from '../types/medication';

const medicationApi = {
  // 获取药品列表
  getMedications: async (): Promise<ApiResponse<MedicationItem[]>> => {
    const response = await instance.get('/medications');
    return {
      success: true,
      data: response.data as MedicationItem[]
    };
  },

  // 获取单个药品信息
  getMedicationById: async (id: string): Promise<ApiResponse<MedicationItem>> => {
    const response = await instance.get(`/medications/${id}`);
    return {
      success: true,
      data: response.data as MedicationItem
    };
  },

  // 添加药品
  addMedication: async (params: AddMedicationParams): Promise<ApiResponse<AddMedicationResponse>> => {
    const response = await instance.post('/api/medication/add', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 更新药品信息
  updateMedication: async (params: UpdateMedicationParams): Promise<ApiResponse<UpdateMedicationResponse>> => {
    const response = await instance.put('/api/medication/update', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 获取日期用药提醒
  getDailyMedications: async (date?: string, elderly_phone?: string): Promise<ApiResponse<GetDailyMedicationsResponse>> => {
    const params: any = {};
    if (date) params.date = date;
    if (elderly_phone) params.elderly_phone = elderly_phone;
    
    const response = await instance.get('/api/medication/daily', {
      params
    });
    return {
      success: true,
      data: response.data
    };
  },

  // 同步用药提醒数据（老人）
  syncMedicationData: async (): Promise<ApiResponse<SyncMedicationResponse>> => {
    const response = await instance.get('/api/medication/sync');
    return {
      success: true,
      data: response.data
    };
  },

  // 同步用药提醒数据（子女）
  syncMedicationDataForChildren: async (elderly_phone?: string): Promise<ApiResponse<SyncMedicationForChildrenResponse>> => {
    const response = await instance.get('/api/medication/sync', {
      params: { elderly_phone }
    });
    return {
      success: true,
      data: response.data
    };
  },

  // 删除用药提醒
  deleteMedication: async (id: string): Promise<ApiResponse<DeleteMedicationResponse>> => {
    console.log(`调用删除API，ID: ${id}`);
    try {
      const response = await instance.delete('/api/medication/delete', {
        params: { id }
      });
      console.log(`删除API响应:`, response.data);
      return {
        success: response.data.success,
        data: response.data
      };
    } catch (error: any) {
      console.error('删除API错误:', error.message, error.response?.data);
      return {
        success: false,
        data: {
          success: false,
          message: error.message || '请求错误'
        }
      };
    }
  },

  // 上传图片
  uploadImage: async (data: { image: string; type: string }): Promise<ApiResponse<{ url: string }>> => {
    const response = await instance.post<{ url: string }>('/upload/image', data);
    return {
      success: true,
      data: { url: response.data.url }
    };
  },

  // 设置用药提醒
  setMedicationReminder: async (data: MedicationReminder): Promise<ApiResponse<MedicationReminder>> => {
    const response = await instance.post('/medications/reminders', data);
    return {
      success: true,
      data: response.data as MedicationReminder
    };
  },

  // 获取用药历史
  getMedicationHistory: async (): Promise<ApiResponse<MedicationHistory[]>> => {
    const response = await instance.get('/medications/history');
    return {
      success: true,
      data: response.data as MedicationHistory[]
    };
  },

  // 记录用药
  recordMedication: async (data: { medicationId: string; taken: boolean }): Promise<ApiResponse<MedicationHistory>> => {
    const response = await instance.post('/medications/record', data);
    return {
      success: true,
      data: response.data as MedicationHistory
    };
  },

  // 上传药品图片
  uploadMedicationImage: async (params: UploadMedicationImageParams): Promise<ApiResponse<UploadMedicationImageResponse>> => {
    const formData = new FormData();
    
    // 处理不同类型的image参数
    if (typeof params.image === 'string') {
      // 如果是base64字符串，直接使用
      formData.append('image', params.image);
    } else {
      // 如果是File对象，按原来的方式处理
      formData.append('image', params.image);
    }
    
    if (params.medication_id) {
      formData.append('medication_id', params.medication_id);
    }

    const response = await instance.post('/api/medication/upload_image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return {
      success: true,
      data: response.data
    };
  },

  // 获取药品图片
  getMedicationImage: async (medication_id: string): Promise<Blob> => {
    const response = await instance.get(`/api/medication/image/${medication_id}`, {
      responseType: 'blob'
    });
    return response.data;
  },

  // 获取用药提醒列表
  getMedicationList: async (): Promise<ApiResponse<MedicationListResponse>> => {
    const response = await instance.get('/api/medication/list');
    return {
      success: true,
      data: response.data
    };
  },

  // 标记用药状态
  markMedicationTaken: async (params: MarkMedicationTakenParams, elderly_phone?: string): Promise<ApiResponse<MarkMedicationTakenResponse>> => {
    const config: any = {};
    if (elderly_phone) {
      config.params = { elderly_phone };
    }
    
    const response = await instance.post('/api/medication/mark_taken', params, config);
    return {
      success: true,
      data: response.data
    };
  },

  // 设备注册
  registerDevice: async (params: RegisterDeviceParams): Promise<ApiResponse<RegisterDeviceResponse>> => {
    const response = await instance.post('/api/user/device/register', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 设备注销
  deregisterDevice: async (params: DeregisterDeviceParams): Promise<ApiResponse<DeregisterDeviceResponse>> => {
    const response = await instance.post('/api/user/device/deregister', params);
    return {
      success: true,
      data: response.data
    };
  },
};

export default medicationApi; 