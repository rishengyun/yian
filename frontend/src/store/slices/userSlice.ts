import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import userApi from '../../api/user';
import type { UserInfo } from '../../types';

interface UserState {
  userInfo: UserInfo | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  userInfo: null,
  loading: false,
  error: null,
};

// 异步action：获取用户信息
export const fetchUserInfo = createAsyncThunk<UserInfo>(
  'user/fetchUserInfo',
  async () => {
    const response = await userApi.getUserInfo();
    return response.data;
  }
);

// 异步action：更新用户信息
export const updateUserInfo = createAsyncThunk<UserInfo, Partial<UserInfo>>(
  'user/updateUserInfo',
  async (data) => {
    const response = await userApi.updateUserInfo(data);
    return response.data;
  }
);

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // 获取用户信息
      .addCase(fetchUserInfo.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserInfo.fulfilled, (state, action) => {
        state.loading = false;
        state.userInfo = action.payload;
      })
      .addCase(fetchUserInfo.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '获取用户信息失败';
      })
      // 更新用户信息
      .addCase(updateUserInfo.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUserInfo.fulfilled, (state, action) => {
        state.loading = false;
        state.userInfo = action.payload;
      })
      .addCase(updateUserInfo.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '更新用户信息失败';
      });
  },
});

export const { setLoading, setError } = userSlice.actions;
export default userSlice.reducer; 