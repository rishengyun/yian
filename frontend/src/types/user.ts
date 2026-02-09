export type UserRole = 'elderly' | 'child';

export type UserProfile = {
  phone_number: string;
  name: string;
  avatar: string;
  gender: string;
  birthday: string;
  role: UserRole;
};

export type UpdateProfileParams = {
  name: string;
  gender: string;
  birthday: string;
};

export type ProfileResponse = {
  code: number;
  message: string;
  data: UserProfile;
};

export type UploadAvatarParams = {
  avatar: string; // base64编码的图片数据
};

export type UploadAvatarResponse = {
  code: number;
  message: string;
  data: {
    avatar_data: string;
    avatar_url: string;
  };
};

export type UserInfo = {
  phone_number: string;
  name: string;
  avatar?: string;
  role: UserRole;
};

export type FamilyMember = {
  phone_number: string;
  name: string;
  avatar_indicator: string;
  has_avatar: boolean;
  role: UserRole;
};

export type FamilyListResponse = {
  code: number;
  message: string;
  data: FamilyMember[];
};

export type FamilyMemberAvatarResponse = {
  code: number;
  message: string;
  data: {
    avatar: string;
  };
};

export type AddFamilyMemberParams = {
  phone_number: string;
};

export type AddFamilyMemberResponse = {
  code: number;
  message: string;
  data: {
    member_phone: string;
  };
};

export type RemoveFamilyMemberParams = {
  phone_number: string;
};

export type ChangePasswordParams = {
  old_password: string;
  new_password: string;
  confirm_password: string;
};

export type EmptyResponse = {
  code: number;
  message: string;
  data: null;
}; 