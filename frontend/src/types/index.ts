// 用户相关类型
export interface UserInfo {
  id: string;
  phone: string;
  name: string;
  avatar?: string;
  role: 'elderly' | 'child';
  created_at: string;
  updated_at: string;
}

export interface ExtendedUserInfo extends UserInfo {
  token?: string;
  elderly_phone?: string;
}

export type Gender = 'male' | 'female';

// 药物相关类型
export interface MedicationItem {
  id: string;
  medication_name: string;
  dosage: number;
  unit: string;
  times: string[];
  start_date: string;
  end_date: string;
  image_url: string;
  created_at: string;
  updated_at: string;
  medication_taken: Record<string, boolean>;
}

export interface MedicationFormData {
  medication_name: string;
  dosage: number;
  unit: string;
  times: string[];
  start_date: string;
  end_date: string;
  image_data?: string;
}

// 基础数据类型定义
export interface MedicationImageData {
  id: string;
  image_url: string;
  temp: boolean;
}

export interface DailyMedicationData {
  medications: DailyMedicationItem[];
}

export interface LoginData {
  token: string;
  user_info: UserInfo;
}

export interface CaptchaData {
  captcha_id: string;
  image: string;
}

export interface SendCodeData {
  message: string;
}

export interface VerifyCodeData {
  token: string;
  user_info: UserInfo;
}

export interface MedicationListData {
  items: MedicationItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface ImageUploadData {
  url: string;
}

// API响应类型定义
export type MedicationImageResponse = ApiResponse<MedicationImageData>;
export type DailyMedicationResponse = ApiResponse<DailyMedicationData>;
export type LoginResponse = ApiResponse<LoginData>;
export type CaptchaResponse = ApiResponse<CaptchaData>;
export type SendCodeResponse = ApiResponse<SendCodeData>;
export type VerifyCodeResponse = ApiResponse<VerifyCodeData>;
export type MedicationListResponse = ApiResponse<MedicationListData>;
export type ImageUploadResponse = ApiResponse<ImageUploadData>;

export interface DailyMedicationStatus {
  time: string;
  taken: boolean;
}

export interface DailyMedicationItem extends MedicationItem {
  daily_status: DailyMedicationStatus[];
}

export interface MarkTakenRequest {
  medication_id: string;
  date: string;
  time: string;
  status: boolean;
}

export interface DailyStatus {
  taken: boolean;
  taken_at?: string;
}

export type MarkTakenResponse = ApiResponse<{
  success: boolean;
  message?: string;
}>;

export type SyncResponse = ApiResponse<{
  success: boolean;
  message?: string;
  data: {
    medications: MedicationItem[];
    elderly_phone?: string;
    elderly?: {
      phone_number: string;
      name: string;
      avatar: string;
    };
  };
}>;



// 用药提醒类型
export interface MedicationReminder {
  id: string;
  medication_id: string;
  time: string;
  repeat_days: number[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// 用药历史记录类型
export interface MedicationHistory {
  id: string;
  medication_id: string;
  medication_name: string;
  taken: boolean;
  taken_at?: string;
  created_at: string;
}

// API响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
}

// API错误响应类型
export interface ApiError {
  success: false;
  message: string;
  code: number;
  timestamp?: string;
}

// 分页响应类型
export interface PaginatedResponse<T> extends ApiResponse<{
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}> {}

// fetchApi 函数类型
export interface FetchApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  params?: Record<string, string>;
}

// 登录相关
export interface LoginRequest {
  phone: string;
  password: string;
  captcha_id: string;
  captcha_code: string;
}

export type SetRoleResponse = ApiResponse<{
  success: boolean;
  message: string;
  data: {
    token: string;
    user_info: UserInfo;
  };
}>;

// 注册相关
export interface SetProfileRequest {
  phone_number: string;
  avatar: string;
  name: string;
  gender: Gender;
  birthday: string;
  password: string;
}

export interface SetRoleRequest {
  phone_number: string;
  role: 'elderly' | 'child';
  relative_phone?: string;
}

export interface MarkedDates {
  [date: string]: {
    marked: boolean;
    dotColor: string;
    selected?: boolean;
  };
}

export interface CalendarTheme {
  backgroundColor: string;
  calendarBackground: string;
  textSectionTitleColor: string;
  selectedDayBackgroundColor: string;
  selectedDayTextColor: string;
  todayTextColor: string;
  dayTextColor: string;
  textDisabledColor: string;
  dotColor: string;
  selectedDotColor: string;
  arrowColor: string;
  monthTextColor: string;
  textDayFontSize: number;
  textMonthFontSize: number;
  textDayHeaderFontSize: number;
}

// 药物相关类型
export interface MedicationListParams {
  page?: number;
  page_size?: number;
  start_date?: string;
  end_date?: string;
}

export type ConsultationRecord = ApiResponse<{
  id: string;
  elderly_id: string;
  elderly_name: string;
  type: 'text' | 'voice' | 'video';
  level: 'urgent' | 'important' | 'normal';
  symptoms: string[];
  date: string;
  time: string;
  content: string;
  created_at: string;
}>;

// 个人资料相关类型
export interface Profile {
  id: string;
  name: string;
  avatar: string;
  phone: string;
  gender: Gender;
  birth_date: string;
  address: string;
  medical_history?: string[];
  allergies?: string[];
  blood_type?: 'A' | 'B' | 'AB' | 'O' | 'unknown';
  created_at: string;
  updated_at: string;
}

export interface UpdateProfileRequest {
  name?: string;
  gender?: Gender;
  birth_date?: string;
  address?: string;
  medical_history?: string[];
  allergies?: string[];
  blood_type?: 'A' | 'B' | 'AB' | 'O' | 'unknown';
}

// 家庭成员相关类型
export interface FamilyMember {
  id: string;
  name: string;
  phone: string;
  avatar: string;
  relation: string;
  role: 'elderly' | 'child';
  created_at: string;
}

export interface AddFamilyMemberRequest {
  phone: string;
  relation: string;
}

// 安全设置相关类型
export interface SecuritySettings {
  two_factor_auth: boolean;
  login_notification: boolean;
  last_password_change: string;
}

export interface PrivacySettings {
  share_location: boolean;
  share_health_data: boolean;
  share_medication_records: boolean;
}

export interface NotificationSettings {
  medication_reminder: boolean;
  health_alert: boolean;
  family_updates: boolean;
  emergency_alert: boolean;
}

export interface UpdatePasswordRequest {
  old_password: string;
  new_password: string;
  confirm_password: string;
}

// 紧急联系人相关类型
export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface AddEmergencyContactRequest {
  name: string;
  phone: string;
  relation: string;
  is_primary?: boolean;
}

export interface UpdateEmergencyContactRequest {
  name?: string;
  phone?: string;
  relation?: string;
  is_primary?: boolean;
}

// 历史记录相关类型
export interface ConsultationHistory {
  id: string;
  elderly_id: string;
  elderly_name: string;
  type: 'text' | 'voice' | 'video';
  level: 'urgent' | 'important' | 'normal';
  symptoms: string[];
  diagnosis: string;
  treatment: string;
  created_at: string;
  status: 'ongoing' | 'completed' | 'cancelled';
}

export interface ConsultationDetail extends ConsultationHistory {
  doctor_id?: string;
  doctor_name?: string;
  department?: string;
  prescription?: {
    medicines: Array<{
      name: string;
      dosage: string;
      frequency: string;
      duration: string;
    }>;
    notes: string;
  };
  attachments?: Array<{
    id: string;
    type: 'image' | 'audio' | 'video';
    url: string;
  }>;
}

export interface AIDiagnosis {
  id: string;
  consultation_id: string;
  summary: string;
  possible_conditions: Array<{
    name: string;
    probability: number;
    description: string;
  }>;
  recommendations: string[];
  created_at: string;
}

export interface ConsultationMessage {
  id: string;
  consultation_id: string;
  sender_id: string;
  sender_type: 'patient' | 'doctor' | 'ai';
  content: string;
  content_type: 'text' | 'image' | 'audio' | 'video';
  created_at: string;
}

export interface LinkedElderly {
  id: string;
  name: string;
  phone: string;
  avatar: string;
  relation: string;
  last_consultation: string;
}

export interface HistorySyncStatus {
  last_sync_time: string;
  total_records: number;
  synced_records: number;
  status: 'success' | 'partial' | 'failed';
} 