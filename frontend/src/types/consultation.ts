// 上传身体部位图片请求参数类型
export type UploadBodyImageParams = {
  image: File | string; // 支持File对象或字符串URI或base64编码字符串
};

// 上传身体部位图片响应类型
export type UploadBodyImageResponse = {
  message: string;
  consultation_id: string;
  image_path: string;
};

// 选择常见症状请求参数类型
export type SelectSymptomsParams = {
  consultation_id: string;
  symptoms: string[];
};

// 选择常见症状响应类型
export type SelectSymptomsResponse = {
  message: string;
  consultation_id: string;
  symptoms: string[];
  ai_consultation_id: string;
};

// 设置疼痛程度请求参数类型
export type SetPainLevelParams = {
  consultation_id: string;
  pain_level: number;
};

// 设置疼痛程度响应类型
export type SetPainLevelResponse = {
  message: string;
  consultation_id: string;
  pain_level: number;
};

// 设置持续时间请求参数类型
export type SetDurationParams = {
  consultation_id: string;
  duration: string;
};

// 设置持续时间响应类型
export type SetDurationResponse = {
  message: string;
  consultation_id: string;
  duration: string;
};

// 提交图文问诊请求参数类型
export type SubmitImageConsultationParams = {
  consultation_id: string;
  description: string;
};

// 提交图文问诊响应类型
export type SubmitImageConsultationResponse = {
  message: string;
  consultation_id: string;
  ai_consultation_id: string;
};

// 获取图文问诊结果请求参数类型
export type GetImageConsultationResultParams = {
  consultation_id: string;
};

// 获取图文问诊结果响应类型
export type GetImageConsultationResultResponse = {
  consultation_id: string;
  status: string;
  result: {
    score: number;
    summary: string;
    symptom_analysis: string;
    medication_advice: string;
    lifestyle_advice: string;
    health_tips: string;
  };
};

// 获取诊断详细信息请求参数类型
export type GetDiagnosisScoreParams = {
  consultation_id: string;
};

// 获取诊断详细信息响应类型
export type GetDiagnosisScoreResponse = {
  consultation_id: string;
  score: number;
};

// 上传语音问诊请求参数类型
export type UploadVoiceConsultationParams = {
  audio: File | string; // 支持File对象或字符串URI
  need_audio_response: boolean;
  consultation_id?: string;
};

// 上传语音问诊响应类型
export type UploadVoiceConsultationResponse = {
  response_text: string;
  response_voice: string;
  consultation_id: string;
};

// 获取语音问诊总结请求参数类型
export type GetVoiceSummaryParams = {
  consultation_id: string;
};

// 获取语音问诊总结响应类型
export type GetVoiceSummaryResponse = {
  summary: string;
};

// 语音上传请求
export interface UploadVoiceRequest {
  voice: File | string; // 支持File对象或字符串URI
  need_audio_response: boolean;
  consultation_id?: string;
}

// 语音上传响应
export interface UploadVoiceResponse {
  text_response: string;
  audio_response: string;
  need_shot_one_image: boolean;
  consultation_id: string;
  timestamp: string;
}

// 图片上传请求
export interface UploadImageRequest {
  image: File | string; // 支持File对象或base64编码字符串
  consultation_id: string;
  need_audio_response: boolean;
}

// 图片上传响应
export interface UploadImageResponse {
  response_text: string;
  response_voice: string;
  consultation_id: string;
  need_shot_one_image: boolean;
}

// 获取问诊总结请求
export interface GetConsultationSummaryRequest {
  consultation_id: string;
}

// 获取问诊总结响应
export interface GetConsultationSummaryResponse {
  summary: string;
} 