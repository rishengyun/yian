import { instance } from './instance';
import { ApiResponse } from '../types/api';
import { 
  LoginResponse,
  CaptchaResponse,
  SendSmsCodeResponse,
  VerifyPhoneResponse,
  SetProfileResponse,
  SetRoleResponse
} from '../types/auth';

const authApi = {
  // 获取验证码
  getCaptcha: async (): Promise<ApiResponse<CaptchaResponse>> => {
    const response = await instance.get('/api/auth/captcha');
    return {
      success: true,
      data: response.data
    };
  },
  
  // 发送短信验证码
  sendSmsCode: async (phoneNumber: string): Promise<ApiResponse<SendSmsCodeResponse>> => {
    const response = await instance.post('/api/auth/send_sms_code', { phone_number: phoneNumber });
    return {
      success: true,
      data: response.data
    };
  },
  
  // 短信验证码登录
  loginWithSms: async (phoneNumber: string, code: string): Promise<ApiResponse<LoginResponse>> => {
    const response = await instance.post('/api/auth/login/sms', { phone_number: phoneNumber, code });
    return {
      success: true,
      data: response.data
    };
  },
  
  // 密码登录
  loginWithPassword: async (data: {
    phone_number: string;
    password: string;
    captcha_id: string;
    captcha_code: string;
  }): Promise<ApiResponse<LoginResponse>> => {
    const response = await instance.post('/api/auth/login/password', data);
    return {
      success: true,
      data: response.data
    };
  },

  // 注册步骤1：验证手机号
  registerStep1: async (phoneNumber: string, code: string): Promise<ApiResponse<VerifyPhoneResponse>> => {
    const response = await instance.post('/api/auth/register/verify_phone', {
      phone_number: phoneNumber,
      code: code
    });
    return {
      success: true,
      data: response.data
    };
  },

  // 注册步骤2：设置个人资料与密码
  registerStep2: async (data: {
    phone_number: string;
    avatar: string;
    name: string;
    gender: string;
    birthday: string;
    password: string;
  }): Promise<ApiResponse<SetProfileResponse>> => {
    const response = await instance.post('/api/auth/register/set_profile', data);
    return {
      success: true,
      data: response.data
    };
  },

  // 注册步骤3：设置用户角色并关联亲属手机号
  registerStep3: async (data: {
    phone_number: string;
    role: string;
    relative_phone: string;
  }): Promise<ApiResponse<SetRoleResponse>> => {
    try {
      console.log('🚀 开始发送注册第三步请求：', JSON.stringify(data, null, 2));
      const response = await instance.post('/api/auth/register/set_role', data);
      console.log('✅ 注册第三步响应成功：', JSON.stringify(response.data, null, 2));
      return {
        success: true,
        data: response.data
      };
    } catch (error: any) {
      console.error('❌ 注册第三步请求失败：', error);
      console.error('❌ 错误状态码：', error.response?.status);
      console.error('❌ 错误详情：', JSON.stringify(error.response?.data, null, 2));
      return {
        success: false,
        message: error.response?.data?.message || '注册失败，请稍后重试',
        data: null as any
      };
    }
  },

  // 退出登录
  logout: async (): Promise<ApiResponse<null>> => {
    await instance.post('/api/auth/logout');
    return {
      success: true,
      data: null
    };
  },
};

export default authApi; 