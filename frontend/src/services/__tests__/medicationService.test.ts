import { getMedicationsByDate, addMedication, deleteMedication } from '../medicationService';
import { API_URL } from '../../constants/api';
import { MedicationItem } from '../../types';

describe('药物服务测试', () => {
  beforeEach(() => {
    // 清除所有模拟
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  it('应该能获取指定日期的药物提醒列表', async () => {
    const mockMedications = [
      {
        id: '1',
        medication_name: '阿司匹林',
        dosage: 1,
        unit: '片',
        times: ['08:00', '20:00'],
        start_date: '2024-03-15',
        end_date: '2024-04-15',
        image_url: '',
        created_at: '2024-03-15',
        updated_at: '2024-03-15',
        medication_taken: {}
      }
    ];

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ medications: mockMedications })
    });

    const result = await getMedicationsByDate('2024-03-15');
    expect(result).toEqual(mockMedications);
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}${API_URL.medication.list}?date=2024-03-15`
    );
  });

  it('添加药物提醒应该成功', async () => {
    const mockMedication: Omit<MedicationItem, 'id'> = {
      medication_name: '阿司匹林',
      dosage: 1,
      unit: '片',
      times: ['08:00', '20:00'],
      start_date: '2024-03-15',
      end_date: '2024-04-15',
      image_url: '',
      created_at: '2024-03-15',
      updated_at: '2024-03-15',
      medication_taken: {}
    };

    const mockResponse = {
      id: '1',
      ...mockMedication
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const result = await addMedication(mockMedication);
    expect(result).toEqual(mockResponse);
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}${API_URL.medication.create}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(mockMedication),
      }
    );
  });

  it('删除药物提醒应该成功', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true
    });

    const result = await deleteMedication('1');
    expect(result).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}${API_URL.medication.delete}/1`,
      {
        method: 'DELETE',
      }
    );
  });

  it('获取药物提醒列表失败时应该返回空数组', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false
    });

    const result = await getMedicationsByDate('2024-03-15');
    expect(result).toEqual([]);
  });

  it('添加药物提醒失败时应该抛出错误', async () => {
    const mockMedication: Omit<MedicationItem, 'id'> = {
      medication_name: '阿司匹林',
      dosage: 1,
      unit: '片',
      times: ['08:00', '20:00'],
      start_date: '2024-03-15',
      end_date: '2024-04-15',
      image_url: '',
      created_at: '2024-03-15',
      updated_at: '2024-03-15',
      medication_taken: {}
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      statusText: '添加失败'
    });

    await expect(addMedication(mockMedication)).rejects.toThrow('添加药物提醒失败');
  });
}); 