// 添加用药提醒请求参数类型
export type AddMedicationParams = {
  medication_name: string;
  dosage: number;
  unit: string;
  times: string[];
  start_date: string;
  end_date: string;
  image_data?: string; // base64编码的图片数据（可选）
};

// 添加用药提醒响应类型
export type AddMedicationResponse = {
  success: boolean;
  message: string;
  data: {
    id: string;
    image_url: string;
  };
};

// 上传药品图片请求参数类型
export type UploadMedicationImageParams = {
  image: File | string;
  medication_id?: string;
};

// 上传药品图片响应类型
export type UploadMedicationImageResponse = {
  success: boolean;
  message: string;
  data: {
    id: string;
    image_url: string;
    temp: boolean; // 如果是临时记录则为true
  };
};

// 用药提醒项类型
export type MedicationItem = {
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
  medication_taken: Record<string, any>;
};

// 用药提醒列表响应类型
export type MedicationListResponse = {
  success: boolean;
  data: MedicationItem[];
};

// 更新用药提醒请求参数类型
export type UpdateMedicationParams = {
  id: string;
  medication_name: string;
  dosage: number;
  unit: string;
  times: string[];
  start_date: string;
  end_date: string;
};

// 更新用药提醒响应类型
export type UpdateMedicationResponse = {
  success: boolean;
  message: string;
  data: {
    image_url: string;
  };
};

// 标记用药状态请求参数类型
export type MarkMedicationTakenParams = {
  medication_id: string;
  date: string;
  time: string;
  status: boolean;
};

// 标记用药状态响应类型
export type MarkMedicationTakenResponse = {
  success: boolean;
  message: string;
};

// 老人信息类型
export type ElderlyInfo = {
  phone_number: string;
  name: string;
  avatar: string;
};

// 每日用药状态类型
export type DailyMedicationStatus = {
  time: string;
  taken: boolean;
};

// 日期用药提醒项类型
export type DailyMedicationItem = {
  id: string;
  medication_name: string;
  dosage: number;
  unit: string;
  times: string[];
  start_date: string;
  end_date: string;
  image_url: string;
  daily_status: DailyMedicationStatus[];
};

// 获取日期用药提醒响应类型
export type GetDailyMedicationsResponse = {
  success: boolean;
  data: DailyMedicationItem[];
};

// 同步用药提醒数据响应类型
export type SyncMedicationResponse = {
  success: boolean;
  message: string;
  data: {
    elderly_phone: string;
    medications: DailyMedicationItem[];
  };
};

// 同步用药提醒数据（子女）响应类型
export type SyncMedicationForChildrenResponse = {
  success: boolean;
  data: {
    elderly: ElderlyInfo;
    medications: DailyMedicationItem[];
  };
};

// 删除用药提醒响应类型
export type DeleteMedicationResponse = {
  success: boolean;
  message: string;
};

// 设备信息类型
export type DeviceInfo = {
  model: string;
  os_version: string;
  app_version: string;
};

// 设备注册请求参数类型
export type RegisterDeviceParams = {
  device_token: string;
  platform: 'ios' | 'android' | 'web';
  device_info: DeviceInfo;
};

// 设备注册响应类型
export type RegisterDeviceResponse = {
  code: number;
  message: string;
  data: {
    device_id: string;
  };
};

// 设备注销请求参数类型
export type DeregisterDeviceParams = {
  device_token: string;
};

// 设备注销响应类型
export type DeregisterDeviceResponse = {
  code: number;
  message: string;
  data: null;
}; 