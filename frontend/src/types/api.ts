// 通用API响应类型
// export type ApiResponse<T> = {
//   success: boolean;
//   data: T;
//   message?: string;
//   error?: {
//     code: string;
//     message: string;
//   };
// };

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string | {
    code: string;
    message: string;
  };
}

// 分页响应类型
export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}; 