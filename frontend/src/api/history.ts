import { instance } from './instance';
import { ApiResponse } from '../types/api';
import { 
  ConsultationHistory, 
  ConsultationDetail,
  AIDiagnosis,
  ConsultationMessage,
  LinkedElderly,
  HistorySyncStatus
} from '../types';
import { ConsultationRecord } from '../types/history';
import { AIDiagnosisSummary, ConsultationDialog, SyncHistoryResponse, RelatedElderlyResponse } from '../types/history';

type PaginatedHistoryResponse = {
  items: ConsultationHistory[];
  total: number;
  page: number;
  page_size: number;
};

type PaginatedMessagesResponse = {
  items: ConsultationMessage[];
  total: number;
  page: number;
  page_size: number;
};

const historyApi = {

  // 获取问诊详情
  getConsultationDetail: async (id: string): Promise<ApiResponse<{
    code: number;
    message: string;
    data: ConsultationDetail;
  }>> => {
    if (!id) {
      console.error('获取问诊详情失败: ID参数为空');
      return {
        success: false,
        data: {
          code: 400,
          message: 'ID参数缺失',
          data: {} as ConsultationDetail
        }
      };
    }
    
    // 验证ID格式是否为有效的MongoDB ObjectId（24位十六进制字符串）
    const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    if (!isValidObjectId) {
      console.error(`获取问诊详情失败: ID格式无效 - ${id}`);
      return {
        success: false,
        data: {
          code: 400,
          message: 'ID格式无效',
          data: {} as ConsultationDetail
        }
      };
    }
    
    console.log(`正在请求问诊详情API，ID: ${id}`);
    try {
      // 构建URL查询参数
      const url = '/api/history/detail';
      const requestParams = { id };
      
      console.log(`API请求URL: ${url}，参数:`, requestParams);
      
      const response = await instance.get(url, {
        params: requestParams
      });
      console.log('问诊详情API响应:', JSON.stringify(response.data));
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('获取问诊详情请求异常:', error);
      return {
        success: false,
        data: {
          code: 500,
          message: error instanceof Error ? error.message : '未知错误',
          data: {} as ConsultationDetail
        }
      };
    }
  },

  // 获取关联老人列表
  getRelatedElderly: async (): Promise<ApiResponse<RelatedElderlyResponse>> => {
    const response = await instance.get('/api/history/related-elderly');
    return {
      success: true,
      data: response.data
    };
  },

  // 获取指定老人的历史记录
  getElderlyHistory: async (params: {
    elderly_phone: string;
    limit?: number;
    page?: number;
  }): Promise<ApiResponse<SyncHistoryResponse>> => {
    try {
      console.log('请求历史记录列表参数:', params);
      const response = await instance.get('/api/history/list', { params });
      
      // 检查并记录响应中的记录ID格式
      if (response.data && response.data.data && Array.isArray(response.data.data)) {
        response.data.data.forEach((record: any, index: number) => {
          if (record && record._id) {
            console.log(`记录[${index}] ID: ${record._id}, 类型: ${typeof record._id}`);
          }
        });
      }
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('获取历史记录列表失败:', error);
      return {
        success: false,
        data: {
          code: 500,
          message: error instanceof Error ? error.message : '获取历史记录失败',
          data: []
        } as SyncHistoryResponse
      };
    }
  },

  // 同步指定老人的历史记录工具
  syncElderlyHistory: async (params: {
    elderly_phone: string;
    limit?: number;
  }): Promise<ApiResponse<SyncHistoryResponse>> => {
    const response = await instance.get('/api/history/sync', { params });
    return {
      success: true,
      data: response.data
    };
  },

  // 获取AI诊断总结
  getAIDiagnosisSummary: async (id: string): Promise<ApiResponse<AIDiagnosisSummary>> => {
    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      console.error(`获取AI诊断总结失败: ID参数无效 - ${id}`);
      return {
        success: false,
        data: {
          code: 400,
          message: 'ID参数无效',
          data: ''
        }
      };
    }
    
    try {
      console.log(`请求诊断总结API，ID: ${id}`);
      const response = await instance.get('/api/history/summary', {
        params: { id }
      });
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('获取诊断总结异常:', error);
      return {
        success: false,
        data: {
          code: 500,
          message: error instanceof Error ? error.message : '获取诊断总结失败',
          data: ''
        }
      };
    }
  },

  // 获取问诊对话详情
  getConsultationDialog: async (id: string): Promise<ApiResponse<ConsultationDialog>> => {
    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      console.error(`获取问诊对话详情失败: ID参数无效 - ${id}`);
      return {
        success: false,
        data: {
          code: 400,
          message: 'ID参数无效',
          data: []
        }
      };
    }
    
    try {
      console.log(`请求问诊对话API，ID: ${id}`);
      const response = await instance.get('/api/history/dialog', {
        params: { id }
      });
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('获取问诊对话异常:', error);
      return {
        success: false,
        data: {
          code: 500,
          message: error instanceof Error ? error.message : '获取问诊对话失败',
          data: []
        }
      };
    }
  },
};

export default historyApi; 