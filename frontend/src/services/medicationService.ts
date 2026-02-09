import { API_URL, API_URL as API_ENDPOINTS } from '../constants/api';
import { MedicationItem } from '../types';

/**
 * 药物服务API接口
 */

/**
 * 获取指定日期的药物提醒列表
 * @param date 日期字符串，格式为YYYY-MM-DD
 * @returns 药物提醒列表
 */
export const getMedicationsByDate = async (date: string): Promise<MedicationItem[]> => {
  try {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.medication.list}?date=${date}`);
    if (!response.ok) {
      throw new Error('获取药物提醒失败');
    }
    const data = await response.json();
    return data.medications || [];
  } catch (error) {
    console.error('获取药物提醒出错:', error);
    return [];
  }
};

/**
 * 添加药物提醒
 * @param medication 药物提醒信息
 * @returns 添加结果
 */
export const addMedication = async (medication: Omit<MedicationItem, 'id'>): Promise<MedicationItem> => {
  try {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.medication.create}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(medication),
    });
    if (!response.ok) {
      throw new Error('添加药物提醒失败');
    }
    return await response.json();
  } catch (error) {
    console.error('添加药物提醒出错:', error);
    throw error;
  }
};

/**
 * 删除药物提醒
 * @param id 药物提醒ID
 * @returns 删除结果
 */
export const deleteMedication = async (id: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.medication.delete}/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('删除药物提醒失败');
    }
    return true;
  } catch (error) {
    console.error('删除药物提醒出错:', error);
    return false;
  }
}; 