import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import consultationApi from '../../api/consultation';
import { ConsultationRecord } from '../../types';

interface ConsultationState {
  consultations: ConsultationRecord[];
  currentConsultation: ConsultationRecord | null;
  loading: boolean;
  error: string | null;
}

const initialState: ConsultationState = {
  consultations: [],
  currentConsultation: null,
  loading: false,
  error: null,
};

// 异步action：获取咨询记录列表
export const fetchConsultations = createAsyncThunk<ConsultationRecord[]>(
  'consultation/fetchConsultations',
  async () => {
    const response = await consultationApi.getConsultations();
    return response.data;
  }
);

// 异步action：创建咨询
export const createConsultation = createAsyncThunk<
  ConsultationRecord,
  { type: string; content: string; images?: string[] }
>(
  'consultation/createConsultation',
  async (data) => {
    const response = await consultationApi.createConsultation(data);
    return response.data;
  }
);

// 异步action：获取咨询详情
export const fetchConsultationDetail = createAsyncThunk<ConsultationRecord, string>(
  'consultation/fetchConsultationDetail',
  async (id) => {
    const response = await consultationApi.getConsultationDetail(id);
    return response.data;
  }
);

const consultationSlice = createSlice({
  name: 'consultation',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setCurrentConsultation: (state, action: PayloadAction<ConsultationRecord | null>) => {
      state.currentConsultation = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // 获取咨询记录列表
      .addCase(fetchConsultations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchConsultations.fulfilled, (state, action) => {
        state.loading = false;
        state.consultations = action.payload;
      })
      .addCase(fetchConsultations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '获取咨询记录失败';
      })
      // 创建咨询
      .addCase(createConsultation.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createConsultation.fulfilled, (state, action) => {
        state.loading = false;
        state.consultations.unshift(action.payload);
      })
      .addCase(createConsultation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '创建咨询失败';
      })
      // 获取咨询详情
      .addCase(fetchConsultationDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchConsultationDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.currentConsultation = action.payload;
      })
      .addCase(fetchConsultationDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '获取咨询详情失败';
      });
  },
});

export const { setLoading, setError, setCurrentConsultation } = consultationSlice.actions;
export default consultationSlice.reducer; 