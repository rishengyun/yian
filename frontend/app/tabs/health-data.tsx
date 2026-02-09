import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Alert,
  Platform,
  Modal,
  KeyboardAvoidingView,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import DateTimePicker from '@react-native-community/datetimepicker';
import healthApi from '../../src/api/health';
import userApi from '../../src/api/user';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { useUser } from '../../src/contexts/UserContext';

type HealthMetric = 'bloodPressure' | 'bloodSugar' | 'heartRate';

interface DataPoint {
  time: string; // 显示时间（HH:mm格式）
  value?: number;
  highValue?: number;
  lowValue?: number;
  timestamp?: string; // 完整时间戳，用于日期筛选
}

interface Dataset {
  data: number[];
  color: (opacity: number) => string;
  strokeWidth: number;
}

interface BloodPressureData {
  systolic: number;
  diastolic: number;
  timestamp: string;
}

interface RelatedHealthRecord {
  user_phone: string;
  record_type: string;
  value: any;
  timestamp: string;
}

const mockBloodSugarData: DataPoint[] = [
  { time: '00:00', value: 65 },
  { time: '06:00', value: 60 },
  { time: '12:00', value: 100 },
  { time: '18:00', value: 85 },
  { time: '24:00', value: 65 },
];

const mockHeartRateData: DataPoint[] = [
  { time: '00:00', value: 72 },
  { time: '06:00', value: 68 },
  { time: '12:00', value: 88 },
  { time: '18:00', value: 76 },
  { time: '24:00', value: 70 },
];

export default function HealthData() {
  const [activeMetric, setActiveMetric] = useState<HealthMetric>('bloodPressure');
  const [inputValue, setInputValue] = useState('');
  const [highPressure, setHighPressure] = useState('');
  const [lowPressure, setLowPressure] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showBloodPressureModal, setShowBloodPressureModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [bloodPressureData, setBloodPressureData] = useState<BloodPressureData | null>(null);
  const [bloodSugarData, setBloodSugarData] = useState<DataPoint[]>([]);
  const [heartRateData, setHeartRateData] = useState<DataPoint[]>([]);
  const [heartRateComparison, setHeartRateComparison] = useState<{
    today: number;
    yesterday: number;
    change: number;
  } | null>(null);
  const [relatedHealthData, setRelatedHealthData] = useState<RelatedHealthRecord[]>([]);
  const [familyMembers, setFamilyMembers] = useState<{ phone_number: string; name: string }[]>([]);
  const { user } = useUser();
  
  // 调试用：设置为true使用仿真数据
  const useSimulatedData = false;

  const metrics = [
    { id: 'bloodPressure', label: '血压', icon: 'heart-pulse' },
    { id: 'bloodSugar', label: '血糖', icon: 'water' },
    { id: 'heartRate', label: '心率', icon: 'heart' },
  ];

  // 仿真数据
  const simulatedBloodSugarData: DataPoint[] = [
    { time: '00:00', value: 5.6 },
    { time: '06:00', value: 5.8 },
    { time: '12:00', value: 6.3 },
    { time: '18:00', value: 5.9 },
  ];

  // 获取健康数据
  const fetchHealthData = async () => {
    setIsLoading(true);
    try {
      // 调试模式：使用仿真数据
      if (useSimulatedData) {
        console.log('使用仿真血糖数据');
        setBloodSugarData(simulatedBloodSugarData);
        setIsLoading(false);
        return;
      }
      
      // 如果是子女角色，只获取关联老人健康数据
      if (user?.role === 'child') {
        fetchRelatedHealthData();
        setIsLoading(false);
        return;
      }
      
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      console.log('获取日期数据:', dateStr);
      
      // 获取血压数据
      const bpResponse = await healthApi.getBloodPressure({
        start_date: dateStr,
        end_date: dateStr,
      });
      if (bpResponse.success && bpResponse.data && bpResponse.data.data) {
        setBloodPressureData({
          systolic: bpResponse.data.data.systolic,
          diastolic: bpResponse.data.data.diastolic,
          timestamp: bpResponse.data.data.timestamp
        });
      } else {
        // 如果没有数据则清空
        setBloodPressureData(null);
      }

      // 获取血糖趋势
      const bgResponse = await healthApi.getBloodGlucoseTrend({
        start_date: dateStr,
        end_date: dateStr,
      });
      console.log('血糖趋势响应:', JSON.stringify(bgResponse, null, 2));
      
      // 简化处理逻辑以直接适配后端返回格式
      if (bgResponse.success && bgResponse.data) {
        // 确保我们有一个数组
        const bloodGlucoseData = Array.isArray(bgResponse.data) 
          ? bgResponse.data 
          : (bgResponse.data.data && Array.isArray(bgResponse.data.data)) 
            ? bgResponse.data.data 
            : [];
        
        console.log('解析后的血糖数据:', bloodGlucoseData);
        
        if (bloodGlucoseData.length > 0) {
          // 格式化后端返回的数据
          const bloodSugarRecords = bloodGlucoseData.map((record: any) => {
            // 确保我们能获取正确的时间戳和值
            const timestamp = record.timestamp || record.measured_at || '';
            const value = typeof record.value === 'number' 
              ? record.value 
              : (typeof record.value === 'string' ? parseFloat(record.value) : 0);
            
            return {
              time: timestamp ? format(new Date(timestamp), 'HH:mm') : '未知时间',
              value: value,
              timestamp: timestamp,
            };
          });
          
          // 按时间排序
          bloodSugarRecords.sort((a: DataPoint, b: DataPoint) => {
            return a.time.localeCompare(b.time);
          });
          
          // 过滤当天数据
          const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
          const filteredRecords = bloodSugarRecords.filter((record: DataPoint) => {
            if (!record.timestamp) return false;
            const recordDate = format(new Date(record.timestamp), 'yyyy-MM-dd');
            return recordDate === selectedDateStr;
          });
          
          console.log('处理后的血糖记录:', filteredRecords);
          setBloodSugarData(filteredRecords);
        } else {
          console.log('后端返回的血糖数据为空');
          setBloodSugarData([]);
        }
      } else {
        console.log('获取血糖数据失败或无数据');
        setBloodSugarData([]);
      }

      // 获取24小时心率
      const hrResponse = await healthApi.getDayHeartRate(dateStr);
      console.log('心率响应:', JSON.stringify(hrResponse, null, 2));
      
      // 处理心率数据，适配后端返回格式
      if (hrResponse.success && hrResponse.data) {
        // 确保我们有一个数组
        const heartRateData = Array.isArray(hrResponse.data) 
          ? hrResponse.data 
          : (hrResponse.data.data && Array.isArray(hrResponse.data.data)) 
            ? hrResponse.data.data 
            : [];
        
        console.log('解析后的心率数据:', heartRateData);
        
        if (heartRateData.length > 0) {
          // 格式化后端返回的数据
          const heartRateRecords = heartRateData.map((record: any) => {
            // 确保我们能获取正确的时间戳和值
            const timestamp = record.timestamp || record.measured_at || '';
            const value = typeof record.value === 'number' 
              ? record.value 
              : (typeof record.value === 'string' ? parseFloat(record.value) : 0);
            
            return {
              time: timestamp ? format(new Date(timestamp), 'HH:mm') : '未知时间',
              value: value,
              timestamp: timestamp,
            };
          });
          
          // 按时间排序
          heartRateRecords.sort((a: DataPoint, b: DataPoint) => {
            return a.time.localeCompare(b.time);
          });
          
          // 过滤当天数据
          const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
          const filteredRecords = heartRateRecords.filter((record: DataPoint) => {
            if (!record.timestamp) return false;
            const recordDate = format(new Date(record.timestamp), 'yyyy-MM-dd');
            return recordDate === selectedDateStr;
          });
          
          console.log('处理后的心率记录:', filteredRecords);
          setHeartRateData(filteredRecords);
        } else {
          console.log('后端返回的心率数据为空');
          setHeartRateData([]);
        }
      } else {
        console.log('获取心率数据失败或无数据');
        setHeartRateData([]);
      }

      // 获取心率对比数据
      const comparisonResponse = await healthApi.getHeartRateComparison();
      if (comparisonResponse.success && comparisonResponse.data) {
        const data = comparisonResponse.data as any;
        const todayAvg = data.today_avg || 0;
        const yesterdayAvg = data.yesterday_avg || 0;
        const change = data.percent_change !== undefined ? data.percent_change : ((todayAvg - yesterdayAvg) / (yesterdayAvg || 1)) * 100;
        setHeartRateComparison({
          today: todayAvg,
          yesterday: yesterdayAvg,
          change: Math.round(change),
        });
      }
    } catch (error) {
      Alert.alert('错误', '获取健康数据失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  // 获取家庭成员列表
  const fetchFamilyMembers = async () => {
    try {
      const response = await userApi.getFamilyList();
      if (response.success && response.data && response.data.data) {
        setFamilyMembers(response.data.data.map((member: any) => ({
          phone_number: member.phone_number,
          name: member.name || member.phone_number // 如果没有名字就使用电话号码
        })));
      }
    } catch (error) {
      console.error('获取家庭成员列表失败:', error);
    }
  };

  // 获取关联老人的健康数据
  const fetchRelatedHealthData = async () => {
    try {
      const response = await healthApi.syncHealthData();
      if (response.success && response.data && response.data.data) {
        setRelatedHealthData(response.data.data);
      }
      // 获取家庭成员列表以显示姓名
      fetchFamilyMembers();
    } catch (error) {
      console.error('获取关联老人健康数据失败:', error);
    }
  };

  useEffect(() => {
    fetchHealthData();
  }, [selectedDate]);

  // 处理日期选择
  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
    }
  };

  // 格式化日期显示
  const formatDate = (date: Date) => {
    return format(date, 'M月d日 EEEE', { locale: zhCN });
  };

  const chartConfig = {
    backgroundGradientFrom: '#fff',
    backgroundGradientTo: '#fff',
    color: (opacity = 1) => `rgba(82, 200, 115, ${opacity})`,
    strokeWidth: 2,
    decimalPlaces: 0,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: '#52C873'
    },
    propsForLabels: {
      fontSize: 12,
    },
  };

  const getChartData = () => {
    const getTimeLabels = () => {
      // 如果有数据，使用实际的时间点
      if (activeMetric === 'bloodSugar' && bloodSugarData.length > 0) {
        return bloodSugarData.map(d => d.time);
      } else if (activeMetric === 'heartRate' && heartRateData.length > 0) {
        return heartRateData.map(d => d.time);
      }
      
      // 默认时间标签
      const labels = [];
      for (let i = 0; i <= 24; i += 6) {
        labels.push(`${i.toString().padStart(2, '0')}:00`);
      }
      return labels;
    };

    const getYAxisConfig = () => {
    switch (activeMetric) {
      case 'bloodSugar':
        return {
          from: 2,
          to: 30,
          step: 2,
          format: (value: number) => `${value}mmol/L`,
        };
      case 'heartRate':
        return {
          from: 40,
          to: 200,
          step: 20,
          format: (value: number) => `${value}bpm`,
        };
      default:
        return {
          from: 0,
          to: 100,
          step: 10,
          format: (value: number) => value.toString(),
        };
      }
    };

    const yAxisConfig = getYAxisConfig();
    
    switch (activeMetric) {
      case 'bloodSugar':
        // 确保至少有一个数据点
        console.log('准备渲染血糖图表，数据点数量:', bloodSugarData.length);
        
        if (bloodSugarData.length === 0) {
          console.log('没有血糖数据，返回空图表');
          // 返回仅有标签的空图表
          return {
            labels: getTimeLabels(),
            datasets: [{
              data: [0],
              color: (opacity = 1) => `rgba(82, 200, 115, ${opacity})`,
              strokeWidth: 2,
            }],
            yAxisConfig,
          };
        }
        
        // 提取血糖值数据
        const sugarData = bloodSugarData.map(d => {
          const val = typeof d.value === 'number' ? d.value : 0;
          console.log(`血糖数据点: ${d.time} - ${val}`);
          return val;
        });
        
        console.log('最终的血糖图表数据:', sugarData);
        
        return {
          labels: getTimeLabels(),
          datasets: [{
            data: sugarData,
            color: (opacity = 1) => `rgba(82, 200, 115, ${opacity})`,
            strokeWidth: 2,
          }],
          yAxisConfig,
        };
      case 'heartRate':
        // 确保至少有一个数据点
        console.log('准备渲染心率图表，数据点数量:', heartRateData.length);
        
        if (heartRateData.length === 0) {
          console.log('没有心率数据，返回空图表');
          // 返回仅有标签的空图表
          return {
            labels: getTimeLabels(),
            datasets: [{
              data: [0],
              color: (opacity = 1) => `rgba(82, 200, 115, ${opacity})`,
              strokeWidth: 2,
            }],
            yAxisConfig,
          };
        }
        
        // 提取心率值数据
        const heartData = heartRateData.map(d => {
          const val = typeof d.value === 'number' ? d.value : 0;
          console.log(`心率数据点: ${d.time} - ${val}`);
          return val;
        });
        
        console.log('最终的心率图表数据:', heartData);
        
        return {
          labels: getTimeLabels(),
          datasets: [{
            data: heartData,
            color: (opacity = 1) => `rgba(82, 200, 115, ${opacity})`,
            strokeWidth: 2,
          }],
          yAxisConfig,
        };
      default:
        return {
          labels: [],
          datasets: [{
            data: []
          }],
          yAxisConfig,
        };
    }
  };

  const getChartTitle = () => {
    switch (activeMetric) {
      case 'bloodSugar':
        return `${format(selectedDate, 'yyyy年MM月dd日')} 血糖趋势`;
      case 'heartRate':
        return `${format(selectedDate, 'yyyy年MM月dd日')} 心率趋势`;
      default:
        return '';
    }
  };

  const validateInput = (value: string, type: string) => {
    const num = Number(value);
    switch (type) {
      case 'bloodPressure_high':
        return num >= 60 && num <= 200;
      case 'bloodPressure_low':
        return num >= 40 && num <= 130;
      case 'bloodSugar':
        return num >= 2 && num <= 30;
      case 'heartRate':
        return num >= 40 && num <= 200;
      default:
        return false;
    }
  };

  const handleAddRecord = (type: string, value: string) => {
    if (!value) {
      Alert.alert('提示', '请输入数值');
      return;
    }

    if (!validateInput(value, type)) {
      Alert.alert('提示', '请输入合理的数值范围');
      return;
    }

    // TODO: 调用API保存数据
    console.log('添加记录:', type, value);
    
    // 清空输入
    if (type.includes('bloodPressure')) {
      if (type === 'bloodPressure_high') {
        setHighPressure('');
      } else {
        setLowPressure('');
      }
    } else {
      setInputValue('');
    }

    Alert.alert('成功', '数据已记录');
  };

  const handleAddBloodPressure = async () => {
    if (!highPressure || !lowPressure) {
      Alert.alert('提示', '请输入完整的血压数据');
      return;
    }

    if (!validateInput(highPressure, 'bloodPressure_high') || !validateInput(lowPressure, 'bloodPressure_low')) {
      Alert.alert('提示', '请输入合理的血压范围');
      return;
    }

    try {
      const response = await healthApi.updateBloodPressure({
        systolic: Number(highPressure),
        diastolic: Number(lowPressure),
      });

      if (response.success) {
        Alert.alert('成功', '血压数据已记录');
        setHighPressure('');
        setLowPressure('');
        setShowBloodPressureModal(false);
        fetchHealthData(); // 刷新数据
      }
    } catch (error) {
      Alert.alert('错误', '记录血压数据失败，请稍后重试');
    }
  };

  const handleAddBloodSugar = async () => {
    if (!inputValue) {
      Alert.alert('提示', '请输入血糖值');
      return;
    }

    if (!validateInput(inputValue, 'bloodSugar')) {
      Alert.alert('提示', '请输入合理的血糖范围');
      return;
    }

    try {
      const response = await healthApi.updateBloodGlucose({
        value: Number(inputValue)
      });

      if (response.success) {
        Alert.alert('成功', '血糖数据已记录');
        setInputValue('');
        fetchHealthData(); // 刷新数据
      }
    } catch (error) {
      Alert.alert('错误', '记录血糖数据失败，请稍后重试');
    }
  };

  const handleAddHeartRate = async () => {
    if (!inputValue) {
      Alert.alert('提示', '请输入心率值');
      return;
    }

    if (!validateInput(inputValue, 'heartRate')) {
      Alert.alert('提示', '请输入合理的心率范围');
      return;
    }

    try {
      const response = await healthApi.updateHeartRate({
        value: Number(inputValue)
      });

      if (response.success) {
        Alert.alert('成功', '心率数据已记录');
        setInputValue('');
        fetchHealthData(); // 刷新数据
      }
    } catch (error) {
      Alert.alert('错误', '记录心率数据失败，请稍后重试');
    }
  };

  const renderInputSection = () => {
    switch (activeMetric) {
      case 'bloodPressure':
        return (
          <View style={styles.inputGroup}>
            {/* 血压输入弹窗 */}
            <Modal
              visible={showBloodPressureModal}
              transparent={true}
              animationType="slide"
            >
              <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalContainer}
              >
                <View style={styles.bloodPressureModal}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>录入血压数据</Text>
                    <TouchableOpacity 
                      style={styles.closeButton}
                      onPress={() => {
                        setShowBloodPressureModal(false);
                        setHighPressure('');
                        setLowPressure('');
                      }}
                    >
                      <MaterialCommunityIcons name="close" size={24} color="#666" />
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.bloodPressureInputs}>
                    <View style={styles.inputWrapper}>
                      <Text style={styles.inputLabel}>收缩压（高压）</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="请输入高压"
                        value={highPressure}
                        onChangeText={setHighPressure}
                        keyboardType="numeric"
                        maxLength={3}
                      />
                      <Text style={styles.unitText}>mmHg</Text>
                    </View>
                    
                    <View style={styles.inputWrapper}>
                      <Text style={styles.inputLabel}>舒张压（低压）</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="请输入低压"
                        value={lowPressure}
                        onChangeText={setLowPressure}
                        keyboardType="numeric"
                        maxLength={3}
                      />
                      <Text style={styles.unitText}>mmHg</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      (!highPressure || !lowPressure) && styles.submitButtonDisabled
                    ]}
                    onPress={handleAddBloodPressure}
                    disabled={!highPressure || !lowPressure}
                  >
                    <Text style={styles.submitButtonText}>提交</Text>
                  </TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            </Modal>
          </View>
        );
      case 'bloodSugar':
        return (
          <View style={styles.inputGroup}>
            <TextInput
              style={styles.input}
              placeholder="请输入血糖值"
              value={inputValue}
              onChangeText={setInputValue}
              keyboardType="numeric"
              maxLength={4}
            />
            <TouchableOpacity
              style={[
                styles.addButton,
                !inputValue && styles.addButtonDisabled
              ]}
              onPress={handleAddBloodSugar}
              disabled={!inputValue}
            >
              <MaterialCommunityIcons name="plus" size={24} color="#fff" />
              <Text style={styles.addButtonText}>添加记录</Text>
            </TouchableOpacity>
          </View>
        );
      case 'heartRate':
        return (
          <View style={styles.inputGroup}>
            <View style={styles.heartRateInputContainer}>
              <TextInput
                style={styles.input}
                placeholder="请输入心率值"
                value={inputValue}
                onChangeText={setInputValue}
                keyboardType="numeric"
                maxLength={3}
                returnKeyType="done"
              />
              <Text style={styles.heartRateUnit}>bpm</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.addButton,
                !inputValue && styles.addButtonDisabled
              ]}
              onPress={handleAddHeartRate}
              disabled={!inputValue}
            >
              <MaterialCommunityIcons name="plus" size={24} color="#fff" />
              <Text style={styles.addButtonText}>添加记录</Text>
            </TouchableOpacity>
          </View>
        );
    }
  };

  const renderBloodPressureData = () => {
    if (!bloodPressureData) {
      return (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>暂无血压数据</Text>
          <TouchableOpacity
            style={styles.centeredAddButton}
            onPress={() => setShowBloodPressureModal(true)}
          >
            <MaterialCommunityIcons name="plus" size={24} color="#fff" />
            <Text style={styles.addButtonText}>更新血压记录</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const time = bloodPressureData.timestamp 
      ? format(new Date(bloodPressureData.timestamp), 'yyyy年MM月dd日 HH:mm')
      : '未知时间';

    return (
      <View style={styles.bloodPressureDataContainer}>
        <Text style={styles.bpTimeText}>测量时间: {time}</Text>
        <View style={styles.bpValueContainer}>
          <View style={styles.bpValueItem}>
            <Text style={styles.bpLabel}>收缩压（高压）</Text>
            <Text style={styles.bpValue}>
              {bloodPressureData.systolic}
              <Text style={styles.bpUnit}> mmHg</Text>
            </Text>
          </View>
          <View style={styles.bpSeparator} />
          <View style={styles.bpValueItem}>
            <Text style={styles.bpLabel}>舒张压（低压）</Text>
            <Text style={styles.bpValue}>
              {bloodPressureData.diastolic}
              <Text style={styles.bpUnit}> mmHg</Text>
            </Text>
          </View>
        </View>
        <View style={styles.bpStatusContainer}>
          <View style={styles.bpStatusTag}>
            <Text style={styles.statusText}>
              {bloodPressureData.systolic < 120 && bloodPressureData.diastolic < 80
                ? '正常'
                : bloodPressureData.systolic < 140 && bloodPressureData.diastolic < 90
                ? '偏高'
                : '高血压'}
            </Text>
          </View>
        </View>
        
        <TouchableOpacity
          style={styles.centeredAddButton}
          onPress={() => setShowBloodPressureModal(true)}
        >
          <MaterialCommunityIcons name="plus" size={24} color="#fff" />
          <Text style={styles.addButtonText}>更新血压记录</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderMetricStatus = () => {
    if (activeMetric === 'bloodPressure') {
      return renderBloodPressureData();
    } else if (activeMetric === 'heartRate' && heartRateComparison) {
      const change = heartRateComparison.change;
      const changeText = change > 0 ? `上升${Math.abs(change)}%` : `下降${Math.abs(change)}%`;
      
      return (
        <View style={styles.statusContainer}>
          <Text style={styles.currentValue}>
            {heartRateComparison.today}
            <Text style={styles.unit}>bpm</Text>
          </Text>
          <View style={styles.statusTag}>
            <Text style={styles.statusText}>正常</Text>
          </View>
          <Text style={styles.comparison}>较昨日{changeText}</Text>
        </View>
      );
    }
    return null;
  };

  const renderChart = () => {
    // 如果是血压页面，不显示图表
    if (activeMetric === 'bloodPressure') {
      return null;
    }

    // 检查数据是否可用
    const hasData = activeMetric === 'bloodSugar' 
      ? bloodSugarData.length > 0 
      : heartRateData.length > 0;
    
    console.log(`${activeMetric} 数据状态:`, activeMetric === 'bloodSugar' 
      ? `有${bloodSugarData.length}条数据` 
      : `有${heartRateData.length}条数据`);

    if (!hasData) {
      return (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>{getChartTitle()}</Text>
          <View style={styles.noDataChart}>
            <Text style={styles.noDataText}>当日暂无数据</Text>
          </View>
        </View>
      );
    }

    const chartData = getChartData();
    const width = Dimensions.get('window').width - 32;
    const height = 220;

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>{getChartTitle()}</Text>
        <LineChart
          data={chartData}
          width={width}
          height={height}
          chartConfig={{
            ...chartConfig,
            propsForDots: {
              r: '4',
              strokeWidth: '2',
              stroke: '#52C873'
            },
            propsForLabels: {
              fontSize: 12,
            },
          }}
          bezier
          style={styles.chart}
          withDots={true}
          withInnerLines={true}
          withOuterLines={true}
          withVerticalLines={false}
          withHorizontalLabels={true}
          withVerticalLabels={true}
          yAxisLabel=""
          yAxisSuffix=""
          yAxisInterval={1}
          segments={5}
          formatYLabel={(value) => chartData.yAxisConfig.format(Number(value))}
          renderDotContent={({ x, y, index, indexData }) => {
            if (indexData === 0) return null;
            return (
              <View
                key={index}
                style={[
                  styles.dotContent,
                  {
                    left: x - 25,
                    top: y - 30,
                  },
                ]}
              >
                <Text style={styles.dotText}>{indexData}</Text>
              </View>
            );
          }}
        />
      </View>
    );
  };

  // 获取用户姓名
  const getUserName = (phone: string) => {
    const member = familyMembers.find(m => m.phone_number === phone);
    return member ? member.name : phone;
  };

  // 渲染关联老人健康数据
  const renderRelatedHealthData = () => {
    // 如果没有关联数据，则显示加载中或空提示
    if (relatedHealthData.length === 0) {
      return (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>暂无关联老人健康数据</Text>
        </View>
      );
    }

    // 按电话号码分组
    const groupedByUser: { [key: string]: RelatedHealthRecord[] } = {};
    relatedHealthData.forEach(record => {
      if (!groupedByUser[record.user_phone]) {
        groupedByUser[record.user_phone] = [];
      }
      groupedByUser[record.user_phone].push(record);
    });

    return (
      <View style={styles.relatedDataContainer}>
        <Text style={styles.relatedDataTitle}>关联老人健康数据</Text>
        {Object.keys(groupedByUser).map((phone, index) => {
          const records = groupedByUser[phone];
          const bloodPressureRecord = records.find(r => r.record_type === 'blood_pressure');
          const bloodSugarRecord = records.find(r => r.record_type === 'blood_sugar');
          const heartRateRecord = records.find(r => r.record_type === 'heart_rate');

          return (
            <View key={index} style={styles.relatedUserContainer}>
              <Text style={styles.relatedUserPhone}>{`老人：${getUserName(phone)}`}</Text>
              <View style={styles.relatedDataList}>
                {bloodPressureRecord && (
                  <View style={styles.relatedDataItem}>
                    <MaterialCommunityIcons name="heart-pulse" size={20} color="#FF6B6B" />
                    <Text style={styles.relatedDataText}>
                      血压: {bloodPressureRecord.value.systolic}/{bloodPressureRecord.value.diastolic} mmHg 
                      <Text style={styles.relatedDataTime}> ({format(new Date(bloodPressureRecord.timestamp), 'MM-dd HH:mm')})</Text>
                    </Text>
                  </View>
                )}
                {bloodSugarRecord && (
                  <View style={styles.relatedDataItem}>
                    <MaterialCommunityIcons name="water" size={20} color="#4ECDC4" />
                    <Text style={styles.relatedDataText}>
                      血糖: {typeof bloodSugarRecord.value === 'object' ? bloodSugarRecord.value.value : bloodSugarRecord.value} mmol/L 
                      <Text style={styles.relatedDataTime}> ({format(new Date(bloodSugarRecord.timestamp), 'MM-dd HH:mm')})</Text>
                    </Text>
                  </View>
                )}
                {heartRateRecord && (
                  <View style={styles.relatedDataItem}>
                    <MaterialCommunityIcons name="heart" size={20} color="#FF6B6B" />
                    <Text style={styles.relatedDataText}>
                      心率: {typeof heartRateRecord.value === 'object' ? heartRateRecord.value.value : heartRateRecord.value} bpm 
                      <Text style={styles.relatedDataTime}> ({format(new Date(heartRateRecord.timestamp), 'MM-dd HH:mm')})</Text>
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{flex: 1}}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <View style={styles.container}>
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#52C873" />
          </View>
        )}
        
        {/* 顶部标题和日历按钮 */}
        <View style={styles.header}>
          <Text style={styles.title}>健康档案</Text>
          {user?.role !== 'child' && (
            <View style={styles.headerRight}>
              <Text style={styles.dateText}>
                {formatDate(selectedDate)}
              </Text>
              <TouchableOpacity 
                style={styles.calendarButton}
                onPress={() => setShowDatePicker(true)}
              >
                <MaterialCommunityIcons name="calendar" size={24} color="#52C873" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 日期选择器 - 仅老人角色显示 */}
        {showDatePicker && user?.role !== 'child' && (
          Platform.OS === 'ios' ? (
            <Modal
              transparent={true}
              visible={showDatePicker}
              animationType="slide"
            >
              <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                  <View style={styles.modalHeader}>
                    <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                      <Text style={styles.modalButton}>取消</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => {
                      handleDateChange(null, selectedDate);
                    }}>
                      <Text style={[styles.modalButton, styles.confirmButton]}>确定</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    display="spinner"
                    onChange={(event, date) => {
                      if (date) setSelectedDate(date);
                    }}
                    maximumDate={new Date()}
                    locale="zh-CN"
                  />
                </View>
              </View>
            </Modal>
          ) : (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display="default"
              onChange={handleDateChange}
              maximumDate={new Date()}
            />
          )
        )}

        {/* 指标切换按钮组 - 仅老人角色显示 */}
        {user?.role !== 'child' && (
          <View style={styles.metricButtons}>
            {metrics.map((metric) => (
              <TouchableOpacity
                key={metric.id}
                style={[
                  styles.metricButton,
                  activeMetric === metric.id && styles.metricButtonActive,
                ]}
                onPress={() => {
                  setActiveMetric(metric.id as HealthMetric);
                  setInputValue('');
                }}
              >
                <Text
                  style={[
                    styles.metricButtonText,
                    activeMetric === metric.id && styles.metricButtonTextActive,
                  ]}
                >
                  {metric.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* 子女角色只显示关联老人健康数据 */}
          {user?.role === 'child' ? (
            renderRelatedHealthData()
          ) : (
            <>
              {/* 24小时趋势图 */}
              {renderChart()}

              {/* 当前状态 */}
              {renderMetricStatus()}

              {/* 手动录入区域 - 血压指标不显示此区域 */}
              {activeMetric !== 'bloodPressure' && (
                <View style={styles.inputSection}>
                  {renderInputSection()}
                </View>
              )}
              
              {/* 血压指标下，录入弹窗需要放在这里 */}
              {activeMetric === 'bloodPressure' && renderInputSection()}
            </>
          )}
          
          {/* 底部留白，确保内容不被遮挡 */}
          <View style={styles.bottomPadding} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  bottomPadding: {
    height: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 16,
    color: '#666',
  },
  calendarButton: {
    padding: 8,
  },
  metricButtons: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  metricButton: {
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    marginRight: 12,
  },
  metricButtonActive: {
    backgroundColor: '#52C873',
  },
  metricButtonText: {
    fontSize: 16,
    color: '#666',
  },
  metricButtonTextActive: {
    color: '#fff',
  },
  chartContainer: {
    marginBottom: 24,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  dotContent: {
    position: 'absolute',
    backgroundColor: 'rgba(82, 200, 115, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dotText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  currentValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#333',
  },
  unit: {
    fontSize: 16,
    color: '#666',
    marginLeft: 4,
  },
  statusTag: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  statusText: {
    color: '#52C873',
    fontSize: 14,
  },
  comparison: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  inputSection: {
    marginTop: 20,
    marginBottom: 20,
  },
  inputTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  inputRow: {
    gap: 12,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
    paddingVertical: 4,
  },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#333',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#52C873',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  addButtonDisabled: {
    backgroundColor: '#ccc',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalButton: {
    fontSize: 16,
    color: '#666',
    paddingHorizontal: 20,
  },
  confirmButton: {
    color: '#52C873',
    fontWeight: '600',
  },
  bloodPressureModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  bloodPressureInputs: {
    gap: 16,
    marginBottom: 24,
  },
  inputWrapper: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  unitText: {
    position: 'absolute',
    right: 12,
    top: 44,
    color: '#666',
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: '#52C873',
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    marginBottom: 20,
  },
  noDataText: {
    fontSize: 16,
    color: '#888',
  },
  bloodPressureDataContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  bpTimeText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  bpValueContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  bpValueItem: {
    flex: 1,
    alignItems: 'center',
  },
  bpSeparator: {
    width: 1,
    backgroundColor: '#eee',
    height: '100%',
    marginHorizontal: 10,
  },
  bpLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  bpValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  bpUnit: {
    fontSize: 14,
    color: '#666',
  },
  bpStatusContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  bpStatusTag: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  centeredAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#52C873',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 20,
    alignSelf: 'center',
    minWidth: 160,
  },
  noDataChart: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center', 
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
  },
  heartRateInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    position: 'relative',
  },
  heartRateUnit: {
    position: 'absolute',
    right: 12,
    color: '#666',
    fontSize: 14,
  },
  relatedDataContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  relatedDataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  relatedUserContainer: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
  },
  relatedUserPhone: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#4A90E2',
  },
  relatedDataList: {
    marginLeft: 10,
  },
  relatedDataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  relatedDataText: {
    fontSize: 15,
    marginLeft: 8,
    color: '#333',
  },
  relatedDataTime: {
    fontSize: 12,
    color: '#888',
  },
}); 