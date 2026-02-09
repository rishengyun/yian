import { instance } from './instance';
import { ApiResponse } from '../types/api';
import { 
  UploadBodyImageParams,
  UploadBodyImageResponse,
  SelectSymptomsParams,
  SelectSymptomsResponse,
  SetPainLevelParams,
  SetPainLevelResponse,
  SetDurationParams,
  SetDurationResponse,
  SubmitImageConsultationParams,
  SubmitImageConsultationResponse,
  GetImageConsultationResultParams,
  GetImageConsultationResultResponse,
  GetDiagnosisScoreParams,
  GetDiagnosisScoreResponse,
  UploadVoiceConsultationParams,
  UploadVoiceConsultationResponse,
  GetVoiceSummaryParams,
  GetVoiceSummaryResponse,
  UploadVoiceRequest,
  UploadVoiceResponse,
  UploadImageRequest,
  UploadImageResponse,
  GetConsultationSummaryRequest,
  GetConsultationSummaryResponse
} from '../types/consultation';

const consultationApi = {
  // 上传身体部位图片
  uploadBodyImage: async (params: UploadBodyImageParams): Promise<ApiResponse<UploadBodyImageResponse>> => {
    // 判断image是字符串还是文件
    if (typeof params.image === 'string' && params.image.startsWith('data:image')) {
      // 如果是base64字符串，直接使用JSON提交
      const response = await instance.post('/api/diagnosis/image/upload', {
        image: params.image
      });
      return {
        success: true,
        data: response.data
      };
    } else {
      // 原有的文件上传逻辑
      const formData = new FormData();
      
      // 处理React Native图片URI
      if (typeof params.image === 'string') {
        // 如果image是URI字符串，创建文件对象
        const uriParts = params.image.split('.');
        const fileType = uriParts[uriParts.length - 1];
        
        formData.append('image', {
          uri: params.image,
          name: `photo.${fileType}`,
          type: `image/${fileType}`,
        } as any);
      } else {
        // 如果已经是文件对象，直接添加
        formData.append('image', params.image);
      }

      console.log('上传图片FormData:', JSON.stringify(formData));

      const response = await instance.post('/api/diagnosis/image/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Accept': 'application/json'
        }
      });
      return {
        success: true,
        data: response.data
      };
    }
  },

  // 选择常见症状
  selectSymptoms: async (params: SelectSymptomsParams): Promise<ApiResponse<SelectSymptomsResponse>> => {
    const response = await instance.post('/api/diagnosis/image/select_symptoms', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 设置疼痛程度
  setPainLevel: async (params: SetPainLevelParams): Promise<ApiResponse<SetPainLevelResponse>> => {
    const response = await instance.post('/api/diagnosis/image/set_pain_level', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 设置持续时间
  setDuration: async (params: SetDurationParams): Promise<ApiResponse<SetDurationResponse>> => {
    const response = await instance.post('/api/diagnosis/image/set_duration', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 提交图文问诊
  submitImageConsultation: async (params: SubmitImageConsultationParams): Promise<ApiResponse<SubmitImageConsultationResponse>> => {
    const response = await instance.post('/api/diagnosis/image/submit', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 获取图文问诊结果
  getImageConsultationResult: async (params: GetImageConsultationResultParams): Promise<ApiResponse<GetImageConsultationResultResponse>> => {
    const response = await instance.get('/api/diagnosis/image/result', {
      params
    });
    return {
      success: true,
      data: response.data
    };
  },

  // 获取诊断详细信息
  getDiagnosisScore: async (params: GetDiagnosisScoreParams): Promise<ApiResponse<GetDiagnosisScoreResponse>> => {
    try {
      console.log("获取诊断详细信息，参数:", params);
      const response = await instance.get(`/api/diagnosis/result/get_score?consultation_id=${params.consultation_id}`);
      console.log("诊断详细信息响应:", response.data);
      return {
        success: true,
        data: response.data
      };
    } catch (error: any) {
      console.error("获取诊断详细信息失败:", error);
      return {
        success: false,
        error: error.message || "获取诊断详细信息失败"
      };
    }
  },

  // 上传语音问诊
  uploadVoiceConsultation: async (params: UploadVoiceConsultationParams): Promise<ApiResponse<UploadVoiceConsultationResponse>> => {
    const formData = new FormData();
    
    // 处理React Native音频URI
    if (typeof params.audio === 'string') {
      if (params.audio.startsWith('data:audio')) {
        // 如果是base64格式，直接使用JSON请求
        const response = await instance.post('/api/diagnosis/voice', {
          audio: params.audio,
          need_audio_response: params.need_audio_response,
          consultation_id: params.consultation_id
        });
        return {
          success: true,
          data: response.data
        };
      } else {
        // 如果audio是URI字符串，创建文件对象
        const uriParts = params.audio.split('.');
        const fileType = uriParts[uriParts.length - 1] || 'mp3';
        
        formData.append('audio', {
          uri: params.audio,
          name: `audio.${fileType}`,
          type: `audio/${fileType}`,
        } as any);
      }
    } else {
      // 如果已经是文件对象，直接添加
      formData.append('audio', params.audio);
    }
    
    formData.append('need_audio_response', params.need_audio_response.toString());
    if (params.consultation_id) {
      formData.append('consultation_id', params.consultation_id);
    }

    const response = await instance.post('/api/diagnosis/voice', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return {
      success: true,
      data: response.data
    };
  },

  // 获取语音问诊总结
  getVoiceSummary: async (params: GetVoiceSummaryParams): Promise<ApiResponse<GetVoiceSummaryResponse>> => {
    const response = await instance.post('/api/diagnosis/voice/summary', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 上传语音
  uploadVoice: async (data: UploadVoiceRequest): Promise<ApiResponse<UploadVoiceResponse>> => {
    // 处理React Native音频URI
    if (typeof data.voice === 'string') {
      if (data.voice.startsWith('data:audio')) {
        // 如果是base64格式，直接使用JSON请求
        const response = await instance.post('/api/diagnosis/video', {
          voice: data.voice,
          need_audio_response: data.need_audio_response,
          consultation_id: data.consultation_id
        });
        return {
          success: true,
          data: response.data
        };
      } else {
        // 如果voice是URI字符串，先转换为base64
        try {
          // 文件转base64的代码
          const response = await fetch(data.voice);
          const blob = await response.blob();
          
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async () => {
              const base64data = reader.result as string;
              
              // 发送base64数据
              try {
                const apiResponse = await instance.post('/api/diagnosis/video', {
                  voice: base64data,
                  need_audio_response: data.need_audio_response,
                  consultation_id: data.consultation_id
                });
                
                resolve({
                  success: true,
                  data: apiResponse.data
                });
              } catch (error) {
                console.error('发送base64语音数据失败:', error);
                reject({
                  success: false,
                  error: '发送语音数据失败'
                });
              }
            };
            reader.onerror = () => {
              console.error('转换语音文件为base64失败');
              reject({
                success: false,
                error: '转换语音文件失败'
              });
            };
            reader.readAsDataURL(blob);
          });
        } catch (error) {
          console.error('处理语音文件失败:', error);
          return {
            success: false,
            error: '处理语音文件失败'
          };
        }
      }
    } else {
      // 如果是文件对象，使用FormData发送
      const formData = new FormData();
    formData.append('voice', data.voice);
    formData.append('need_audio_response', data.need_audio_response.toString());
    if (data.consultation_id) {
      formData.append('consultation_id', data.consultation_id);
    }

    const response = await instance.post('/api/diagnosis/video', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
      
      return {
        success: true,
        data: response.data
      };
    }
  },

  // 上传图片
  uploadImage: async (data: UploadImageRequest): Promise<ApiResponse<UploadImageResponse>> => {
    // 判断image是否为base64字符串
    if (typeof data.image === 'string' && data.image.startsWith('data:image')) {
      // 如果是base64字符串，直接使用JSON提交
      const response = await instance.post('/api/diagnosis/video/image', {
        image: data.image,
        consultation_id: data.consultation_id,
        need_audio_response: data.need_audio_response
      });
      return {
        success: true,
        data: response.data
      };
    } else {
      // 原有的文件上传逻辑
      const formData = new FormData();
      formData.append('image', data.image);
      formData.append('consultation_id', data.consultation_id);
      formData.append('need_audio_response', data.need_audio_response.toString());

      const response = await instance.post('/api/diagnosis/video/image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return {
        success: true,
        data: response.data
      };
    }
  },

  // 获取问诊总结
  getConsultationSummary: async (
    data: GetConsultationSummaryRequest
  ): Promise<ApiResponse<GetConsultationSummaryResponse>> => {
    const response = await instance.post('/api/diagnosis/video/summary', data);
    return {
      success: true,
      data: response.data
    };
  }
};

export default consultationApi; 