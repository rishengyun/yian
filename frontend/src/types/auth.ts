// 通用响应类型
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

// 图形验证码响应
export interface CaptchaResponse {
  captcha_id: string;
  image: string;
}

// 发送短信验证码响应
export interface SendSmsCodeResponse {
  success: boolean;
  message: string;
}

// 短信验证码请求
export interface SendSmsRequest {
  phone_number: string;
  captcha_id: string;
  captcha_code: string;
}

// 验证手机号请求
export interface VerifyPhoneRequest {
  phone_number: string;
  code: string;
}

// 验证手机号响应
export interface VerifyPhoneResponse {
  success: boolean;
  message: string;
  step: number;
  next_step: number;
}

// 设置个人资料与密码请求
export interface SetProfileRequest {
  token: string;
  name: string;
  password: string;
  gender: 'male' | 'female';
  birthday: string;
  avatar?: string;
}

// 设置个人资料响应
export interface SetProfileResponse {
  success: boolean;
  message: string;
  step: number;
  next_step: number;
}

// 设置用户角色并关联亲属手机号请求
export interface SetRoleRequest {
  token: string;
  role: 'elderly' | 'child';
  relative_phone?: string; // 当role为child时必填
}

// 设置用户角色响应
export interface SetRoleResponse {
  success: boolean;
  message: string;
  token: string;
  user_info: {
    id?: string;
    phone_number: string;
    name: string;
    role: string;
    avatar?: string;
    created_at?: string;
    updated_at?: string;
  };
  warning?: string;
}

// 短信验证码登录请求
export interface SmsLoginRequest {
  phone_number: string;
  code: string;
}

// 密码登录请求
export interface PasswordLoginRequest {
  phone_number: string;
  password: string;
  captcha_id: string;
  captcha_code: string;
}

// 登录响应
export interface LoginResponse {
  token: string;
  user_info: {
    phone_number: string;
    name: string;
    avatar: string;
    gender: string;
    birthday: string;
    role: 'elderly' | 'child';
  };
}

// 用户信息类型
export interface UserInfo {
  phone_number: string;
  name: string;
  avatar: string;
  gender: string;
  birthday: string;
  role: 'elderly' | 'child';
}

// 修改密码请求
export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
}

// 重置密码请求
export interface ResetPasswordRequest {
  phone_number: string;
  code: string;
  new_password: string;
}
