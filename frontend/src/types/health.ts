export type BloodPressureData = {
  systolic: number;  // 收缩压
  diastolic: number;  // 舒张压
  timestamp: string;  // 测量时间
};

export type BloodGlucoseData = {
  value: number;  // 血糖值
  timestamp: string;  // 测量时间
};

export type BloodGlucoseTrendData = {
  value: number;  // 血糖值
  timestamp: string;  // 测量时间
};

export type HeartRateData = {
  value: number;  // 心率值
  timestamp: string;  // 测量时间
};

export type HeartRateComparisonData = {
  today_avg: number;  // 今日平均值
  yesterday_avg: number;  // 昨日平均值
  percent_change: number;  // 变化百分比
  is_higher: boolean;  // 是否更高
  is_lower: boolean;  // 是否更低
  is_same: boolean;  // 是否相同
};

export type HealthDataSyncRecord = {
  user_phone: string;  // 用户手机号
  record_type: string;  // 记录类型
  value: {
    systolic?: number;  // 收缩压
    diastolic?: number;  // 舒张压
    [key: string]: any;  // 其他值
  };
  timestamp: string;  // 记录时间
}; 