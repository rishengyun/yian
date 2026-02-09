// 问诊记录类型
export type ConsultationRecord = {
  _id: string;
  user_phone: string;
  diagnosis_type: string;
  symptoms: string[] | string;
  diagnosis_result: {
    consultation_id: string;
    score: number;
    summary: string;
    symptom_analysis: string;
    medication_advice: string;
    lifestyle_advice: string;
    health_tips: string;
  };
  summary: string;
  timestamp: string;
};

// 问诊详情类型
export type ConsultationDetail = {
  _id: string;
  user_phone: string;
  diagnosis_type: string;
  symptoms: string[] | string;
  diagnosis_result: {
    consultation_id: string;
    score: number;
    summary: string;
    symptom_analysis: string;
    medication_advice: string;
    lifestyle_advice: string;
    health_tips: string;
  };
  dialog_content: Array<{
    role: string;
    content: string;
  }>;
  summary: string;
  timestamp: string;
};

// AI诊断总结类型
export type AIDiagnosisSummary = {
  code: number;
  message: string;
  data: string;
};

// 问诊对话类型
export type ConsultationDialog = {
  code: number;
  message: string;
  data: Array<{
    role: string;
    content: string;
  }>;
};

// 同步历史记录响应类型
export type SyncHistoryResponse = {
  code: number;
  message: string;
  data: ConsultationRecord[];
};

// 关联老人类型
export type RelatedElderly = {
  phone_number: string;
  name: string;
  avatar: string;
};

// 关联老人列表响应类型
export type RelatedElderlyResponse = {
  code: number;
  message: string;
  data: RelatedElderly[];
}; 