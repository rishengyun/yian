import { instance } from './instance';
import { ApiResponse } from '../types/api';
import { 
  UserProfile, 
  UserInfo, 
  UpdateProfileParams, 
  ProfileResponse,
  UploadAvatarParams,
  UploadAvatarResponse,
  FamilyListResponse,
  FamilyMemberAvatarResponse,
  AddFamilyMemberParams,
  AddFamilyMemberResponse,
  RemoveFamilyMemberParams,
  ChangePasswordParams,
  EmptyResponse
} from '../types/user';

const userApi = {
  // 获取个人资料
  getProfile: async (): Promise<ApiResponse<ProfileResponse>> => {
    try {
      const response = await instance.get('/api/user/profile/get');
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('获取个人资料失败:', error);
      return {
        success: false,
        error: '获取个人资料失败'
      };
    }
  },

  // 更新个人资料
  updateProfile: async (params: UpdateProfileParams): Promise<ApiResponse<ProfileResponse>> => {
    const response = await instance.post('/api/user/profile/update', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 上传头像
  uploadAvatar: async (params: UploadAvatarParams): Promise<ApiResponse<UploadAvatarResponse>> => {
    const response = await instance.post('/api/user/avatar/upload', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 获取家庭成员列表
  getFamilyList: async (): Promise<ApiResponse<FamilyListResponse>> => {
    const response = await instance.get('/api/user/family/list');
    return {
      success: true,
      data: response.data
    };
  },

  // 获取家庭成员头像
  getFamilyMemberAvatar: async (phone_number: string): Promise<ApiResponse<FamilyMemberAvatarResponse>> => {
    try {
      const response = await instance.get('/api/user/family/member_avatar', {
        params: { phone_number }
      });
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error(`获取家庭成员(${phone_number})头像失败:`, error);
      return {
        success: false,
        error: '获取家庭成员头像失败'
      };
    }
  },

  // 获取家庭成员列表
  getFamilyMembers: async (): Promise<ApiResponse<any>> => {
    const response = await instance.get('/api/user/family/list');
    return {
      success: true,
      data: response.data
    };
  },

  // 添加家庭成员
  addFamilyMember: async (params: AddFamilyMemberParams): Promise<ApiResponse<AddFamilyMemberResponse>> => {
    const response = await instance.post('/api/user/family/add', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 移除家庭成员
  removeFamilyMember: async (params: RemoveFamilyMemberParams): Promise<ApiResponse<EmptyResponse>> => {
    const response = await instance.post('/api/user/family/remove', params);
    return {
      success: true,
      data: response.data
    };
  },

  // 修改密码
  changePassword: async (params: ChangePasswordParams): Promise<ApiResponse<EmptyResponse>> => {
    const response = await instance.post('/api/user/password/change', params);
    return {
      success: true,
      data: response.data
    };
  },
};

export default userApi; 