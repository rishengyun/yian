import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { format, subMonths, addMonths } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import AsyncStorage from '@react-native-async-storage/async-storage';
// import { Swipeable } from 'react-native-gesture-handler';
import medicationApi from '@/src/api/medication';
import userApi from '@/src/api/user';
import { DailyMedicationItem, MarkMedicationTakenParams } from '@/src/types/medication';
import { CustomSwipeable } from '@/src/components/CustomSwipeable';
import { useAppSelector, useAppDispatch } from '@/src/store/hooks';
import { FamilyMember } from '@/src/types/user';
import { setCredentials } from '@/src/store/slices/authSlice';

// 界面中显示的药品项接口
interface MedicationItemUI {
  id: string;
  name: string;
  dosage: string;
  unit: string;
  image: string;
  imageData?: string;
  isCompleted: boolean;
  timeSlots: { time: string; taken: boolean }[];
  currentTimeIndex: number; // 当前时间点的索引，用于显示下次服药时间
}

// 老人信息接口
interface Elder {
  phone_number: string;
  name: string;
  avatar: string;
}

const Calendar = ({ 
  selectedDate,
  onSelectDate,
  currentMonth,
  onMonthChange,
}: {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
}) => {
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const today = new Date();

  // 生成最近12个月的列表
  const generateMonthList = () => {
    const months = [];
    for (let i = -6; i <= 5; i++) {
      const date = i < 0 ? subMonths(currentMonth, Math.abs(i)) : addMonths(currentMonth, i);
      months.push(date);
    }
    return months;
  };

  // 获取当前月的天数
  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();

  // 获取当月第一天是星期几
  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();

  // 计算上个月的最后几天
  const daysInPrevMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    0
  ).getDate();

  const days = [];

  // 添加星期标题
  weekDays.forEach(day => {
    days.push(
      <Text key={`weekday-${day}`} style={styles.weekDay}>
        {day}
      </Text>
    );
  });

  // 添加上个月的最后几天
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    days.push(
      <View key={`prev-${day}`} style={styles.calendarDay}>
        <Text style={styles.inactiveDayText}>{day}</Text>
      </View>
    );
  }

  // 添加当月日期
  for (let i = 1; i <= daysInMonth; i++) {
    // 创建不受时区影响的日期对象
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    // 确保日期正确，设置时间为中午12点，避免时区问题
    const date = new Date(Date.UTC(year, month, i, 12, 0, 0));
    
    const isToday = 
      today.getDate() === i && 
      today.getMonth() === currentMonth.getMonth() && 
      today.getFullYear() === currentMonth.getFullYear();
    const isSelected = 
      selectedDate.getDate() === i && 
      selectedDate.getMonth() === currentMonth.getMonth() && 
      selectedDate.getFullYear() === currentMonth.getFullYear();

    days.push(
      <TouchableOpacity
        key={`day-${i}`}
        style={[
          styles.calendarDay,
          isToday && styles.todayContainer,
          isSelected && !isToday && styles.selectedDayContainer,
        ]}
        onPress={() => onSelectDate(date)}
      >
        <Text style={[
          styles.calendarDayText,
          isToday && styles.todayText,
          isSelected && styles.selectedDayText
        ]}>
          {i}
        </Text>
      </TouchableOpacity>
    );
  }

  // 计算需要添加的下个月天数
  const totalDays = days.length;
  const remainingDays = 42 - totalDays; // 保持6行固定高度

  // 添加下个月的开始几天
  for (let i = 1; i <= remainingDays; i++) {
    days.push(
      <View key={`next-${i}`} style={styles.calendarDay}>
        <Text style={styles.inactiveDayText}>{i}</Text>
      </View>
    );
  }

  return (
    <View style={styles.calendarContainer}>
      <View style={styles.monthSelector}>
        <TouchableOpacity 
          onPress={() => onMonthChange(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
          style={styles.monthButton}
        >
          <MaterialIcons name="chevron-left" size={24} color="#333" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.monthText}
          onPress={() => setShowMonthPicker(true)}
        >
          <Text style={styles.monthTextContent}>
            {format(currentMonth, 'yyyy年M月', { locale: zhCN })}
          </Text>
          <MaterialIcons name="arrow-drop-down" size={24} color="#333" />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => onMonthChange(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
          style={styles.monthButton}
        >
          <MaterialIcons name="chevron-right" size={24} color="#333" />
        </TouchableOpacity>
      </View>
      <View style={styles.calendar}>{days}</View>

      {/* 月份选择器弹窗 */}
      <Modal
        visible={showMonthPicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowMonthPicker(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowMonthPicker(false)}
        >
          <View style={styles.monthPickerContainer}>
            <ScrollView style={styles.monthList}>
              {generateMonthList().map((date, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.monthOption,
                    date.getMonth() === currentMonth.getMonth() &&
                    date.getFullYear() === currentMonth.getFullYear() &&
                    styles.selectedMonthOption
                  ]}
                  onPress={() => {
                    onMonthChange(date);
                    setShowMonthPicker(false);
                  }}
                >
                  <Text style={[
                    styles.monthOptionText,
                    date.getMonth() === currentMonth.getMonth() &&
                    date.getFullYear() === currentMonth.getFullYear() &&
                    styles.selectedMonthOptionText
                  ]}>
                    {format(date, 'yyyy年M月', { locale: zhCN })}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const MedicationList = ({ 
  medications, 
  isParentMode = false,
  onTakeMedication,
  onDeleteMedication,
  isLoading
}: { 
  medications: MedicationItemUI[];
  isParentMode?: boolean;
  onTakeMedication: (id: string, time: string, status: boolean) => void;
  onDeleteMedication: (id: string) => void;
  isLoading: boolean;
}) => {
  
  const handleMedicationTaken = (id: string, time: string, currentStatus: boolean) => {
    onTakeMedication(id, time, !currentStatus);
  };

  const handleDelete = (id: string) => {
    console.log('准备删除药品，执行onDeleteMedication...');
    onDeleteMedication(id);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#52C873" />
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  if (medications.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <MaterialIcons name="medical-services" size={48} color="#ccc" />
        <Text style={styles.emptyText}>暂无用药提醒</Text>
      </View>
    );
  }

  return (
    <View style={styles.medicationList}>
      {medications.map(medication => (
        <CustomSwipeable
          key={medication.id}
          onDelete={() => {
            console.log(`使用CustomSwipeable组件，触发删除，ID: ${medication.id}`);
            handleDelete(medication.id);
          }}
        >
          <View style={styles.medicationItem}>
            <Image
              source={{ uri: medication.imageData || medication.image }}
              style={styles.medicationImage}
            />
            <View style={styles.medicationInfo}>
              <Text style={styles.medicationName}>{medication.name}</Text>
              <Text style={styles.medicationDosage}>{medication.dosage} {medication.unit}</Text>
            </View>
            <View style={styles.timeSlotContainer}>
              {medication.timeSlots.map((slot, index) => (
                <TouchableOpacity 
                  key={index}
                  style={[
                    styles.timeSlotChip,
                    slot.taken && styles.timeSlotTaken
                  ]}
                  onPress={() => handleMedicationTaken(medication.id, slot.time, slot.taken)}
                >
                  <Text style={[
                    styles.timeSlotText,
                    slot.taken && styles.timeSlotTextTaken
                  ]}>
                    {slot.time}
                    {slot.taken && ' ✓'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </CustomSwipeable>
      ))}
    </View>
  );
};

export default function MedicationReminder() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [medications, setMedications] = useState<MedicationItemUI[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [elderList, setElderList] = useState<Elder[]>([]);
  const [selectedElder, setSelectedElder] = useState<Elder | null>(null);
  const [showElderList, setShowElderList] = useState(false);
  const [isLoadingElders, setIsLoadingElders] = useState(false);
  const userInfo = useAppSelector(state => state.auth.user);
  const [isParentMode, setIsParentMode] = useState(false);
  
  // 从AsyncStorage恢复用户信息
  const restoreUserInfo = async () => {
    try {
      // 尝试从存储中获取用户信息
      const storedUserString = await AsyncStorage.getItem('user');
      const token = await AsyncStorage.getItem('token');
      
      // 如果存储中有用户信息但Redux中没有，则恢复到Redux
      if (storedUserString && (!userInfo || userInfo.role === undefined)) {
        const storedUser = JSON.parse(storedUserString);
        console.log('从AsyncStorage中恢复用户信息:', storedUser);
        
        // 确保用户角色使用统一的格式
        if (storedUser && typeof storedUser.role === 'string') {
          if (storedUser.role === 'elder') {
            storedUser.role = 'elderly';
          } else if (storedUser.role === 'family') {
            storedUser.role = 'child';
          }
        }
        
        if (storedUser && token) {
          // 更新Redux状态
          dispatch(setCredentials({
            token,
            user: storedUser
          }));
          
          // 直接更新本地状态
          setIsParentMode(storedUser.role === 'elderly');
          return storedUser;
        }
      }
      
      return null;
    } catch (error) {
      console.error('恢复用户信息失败:', error);
      return null;
    }
  };
  
  // 更新用户角色状态
  const updateRoleState = () => {
    if (userInfo && userInfo.role !== undefined) {
      // 确保使用标准角色名称判断
      const newParentMode = userInfo.role === 'elderly';
      setIsParentMode(newParentMode);
      console.log('更新用户角色状态:', userInfo.role, '老人模式:', newParentMode);
    }
  };
  
  // 调试信息
  useEffect(() => {
    console.log('当前用户角色信息:', userInfo?.role);
    updateRoleState();
  }, [userInfo]);

  // 组件挂载时尝试恢复用户信息
  useEffect(() => {
    const initUserInfo = async () => {
      const restored = await restoreUserInfo();
      if (!restored && (!userInfo || userInfo.role === undefined)) {
        console.warn('无法获取用户角色信息，可能需要重新登录');
      }
    };
    
    initUserInfo();
  }, []);

  // 获取关联的老人列表
  const fetchElderlyList = async () => {
    if (isParentMode) return; // 老人角色不需要获取老人列表
    
    setIsLoadingElders(true);
    try {
      const response = await userApi.getFamilyList();
      
      if (response.success && response.data && response.data.data) {
        const elders = response.data.data.map((member: FamilyMember) => ({
          phone_number: member.phone_number,
          name: member.name || '未知',
          avatar: member.has_avatar ? `https://via.placeholder.com/100` : 'https://via.placeholder.com/100'
        }));
        
        setElderList(elders);
        
        // 如果有老人，默认选择第一个
        if (elders.length > 0 && !selectedElder) {
          setSelectedElder(elders[0]);
        }
      }
    } catch (error) {
      console.error('获取老人列表失败:', error);
    } finally {
      setIsLoadingElders(false);
    }
  };

  // 从后端获取用药提醒数据
  const fetchMedications = async (date: Date) => {
    setIsLoading(true);
    setIsError(false);
    
    // 确保使用UTC日期格式化，避免时区影响
    // 将日期转换为YYYY-MM-DD格式，使用UTC时间避免时区问题
    const dateObj = new Date(date);
    // 使用UTC方法获取年月日
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    console.log('获取用药数据，日期:', dateStr);
    
    try {
      // 获取用药提醒数据
      let response;
      
      if (isParentMode) {
        // 老人模式 - 获取特定日期的用药记录
        response = await medicationApi.getDailyMedications(dateStr);
      } else {
        // 子女模式 - 如果有选择老人，则获取该老人的用药记录
        if (!selectedElder) {
          setIsLoading(false);
          return;
        }
        
        // 子女模式传递当前日期和老人手机号，表示获取特定老人特定日期的记录
        // 这样可以确保子女看到的是老人当天最新的用药状态
        response = await medicationApi.getDailyMedications(dateStr, selectedElder.phone_number);
        
        // 输出API响应，用于调试
        console.log('子女模式获取用药数据:', response);
      }
      
      // 输出API响应详情，用于调试
      console.log('API响应:', response);
      console.log('数据结构:', response.data);
      
      if (response.success && response.data && response.data.data) {
        // 将后端数据转换为前端UI展示格式
        const medicationItems: MedicationItemUI[] = response.data.data.map((item: DailyMedicationItem) => {
          // 根据当前时间确定下一次服用时间
          const timeSlots = item.daily_status.map((status: {time: string; taken: boolean}) => ({
            time: status.time,
            taken: status.taken
          }));
          
          // 默认使用第一个未服用的时间作为下一次服用时间
          const currentTimeIndex = timeSlots.findIndex((slot: {time: string; taken: boolean}) => !slot.taken);
          
          return {
            id: item.id,
            name: item.medication_name,
            dosage: item.dosage.toString(),
            unit: item.unit,
            image: item.image_url,
            imageData: (item as any).image_data,
            isCompleted: timeSlots.every((slot: {time: string; taken: boolean}) => slot.taken),
            timeSlots,
            currentTimeIndex: currentTimeIndex === -1 ? 0 : currentTimeIndex
          };
        });
        
        setMedications(medicationItems);
      } else {
        setIsError(true);
        Alert.alert('错误', '获取用药提醒失败');
      }
    } catch (error) {
      console.error('获取用药提醒数据出错:', error);
      setIsError(true);
      Alert.alert('错误', '获取用药提醒失败，请检查网络连接');
    } finally {
      setIsLoading(false);
    }
  };

  // 处理服用药品操作
  const handleTakeMedication = async (id: string, time: string, status: boolean) => {
    try {
      // 使用与fetchMedications相同的日期格式化方法
      const dateObj = new Date(selectedDate);
      const year = dateObj.getUTCFullYear();
      const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getUTCDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      const params: MarkMedicationTakenParams = {
        medication_id: id,
        date: dateStr,
        time,
        status
      };
      
      // 调用API更新用药状态，老人/子女模式分别处理
      const response = await medicationApi.markMedicationTaken(
        params,
        !isParentMode && selectedElder ? selectedElder.phone_number : undefined
      );
      
      if (response.success) {
        // 更新本地状态
        setMedications(prevMedications => 
          prevMedications.map(med => {
            if (med.id === id) {
              const updatedTimeSlots = med.timeSlots.map(slot => {
                if (slot.time === time) {
                  return { ...slot, taken: status };
                }
                return slot;
              });
              
              return {
                ...med,
                timeSlots: updatedTimeSlots,
                isCompleted: updatedTimeSlots.every(slot => slot.taken)
              };
            }
            return med;
          })
        );
      } else {
        Alert.alert('错误', '更新用药状态失败');
      }
    } catch (error) {
      console.error('标记用药状态出错:', error);
      Alert.alert('错误', '更新用药状态失败，请稍后重试');
    }
  };

  // 处理删除药品操作
  const handleDeleteMedication = async (id: string) => {
    try {
      console.log(`开始删除药品，ID: ${id}`);
      const response = await medicationApi.deleteMedication(id);
      console.log(`删除药品响应:`, response);
      
      if (response.success) {
        // 更新本地状态
        setMedications(prevMedications => 
          prevMedications.filter(med => med.id !== id)
        );
        Alert.alert('成功', '删除用药提醒成功');
      } else {
        console.error('删除失败，错误信息:', response.data?.message || '未知错误');
        Alert.alert('错误', '删除用药提醒失败');
      }
    } catch (error) {
      console.error('删除用药提醒出错:', error);
      Alert.alert('错误', '删除用药提醒失败，请稍后重试');
    }
  };

  // 日期变化时重新获取数据
  const handleDateChange = (date: Date) => {
    // 确保在处理过程中保留日期的准确性
    console.log('选择的日期:', date.toISOString());
    setSelectedDate(date);
    fetchMedications(date);
  };

  // 同步用药提醒数据
  const syncMedications = async () => {
    try {
      setIsSyncing(true);
      let response;
      
      if (isParentMode) {
        // 老人模式，使用老人同步接口
        response = await medicationApi.syncMedicationData();
      } else {
        // 子女模式，使用子女同步接口
        if (!selectedElder) {
          Alert.alert('提示', '请先选择老人');
          setIsSyncing(false);
          return;
        }
        
        // 子女模式下使用强制刷新选项，确保获取最新数据
        response = await medicationApi.syncMedicationDataForChildren(selectedElder.phone_number);
        
        // 输出调试信息，验证数据是否正确更新
        console.log('子女同步数据响应:', response.data);
      }
      
      if (response.success) {
        // 同步成功后重新获取数据
        await fetchMedications(selectedDate);
        Alert.alert('成功', '用药数据同步成功');
      } else {
        Alert.alert('错误', '同步用药数据失败');
      }
    } catch (error) {
      console.error('同步用药数据出错:', error);
      Alert.alert('错误', '同步用药数据失败，请检查网络连接');
    } finally {
      setIsSyncing(false);
    }
  };

  // 添加页面聚焦监听，解决从我的页面返回时角色显示问题
  useFocusEffect(
    React.useCallback(() => {
      console.log('药品提醒页面获得焦点，重新检查用户角色');
      
      // 确保用户信息存在
      const checkUserInfo = async () => {
        if (!userInfo || userInfo.role === undefined) {
          console.log('用户信息不完整，尝试从存储获取最新数据');
          const restored = await restoreUserInfo();
          if (!restored) {
            console.warn('无法恢复用户信息，用户可能需要重新登录');
          }
        } else {
          updateRoleState();
        }
      };
      
      // 重新获取用户数据
      const refreshData = async () => {
        await checkUserInfo();
        await fetchElderlyList();
        fetchMedications(selectedDate);
      };
      
      refreshData();
      
      return () => {
        // 页面失去焦点时执行的清理操作
        console.log('药品提醒页面失去焦点');
      };
    }, [userInfo, selectedDate])
  );

  // 初始加载和日期变化时获取数据
  useEffect(() => {
    fetchElderlyList();
  }, [userInfo]); // 添加userInfo依赖，当用户信息变化时重新获取数据
  
  // 选择老人变化时或初始加载时获取数据
  useEffect(() => {
    if (isParentMode || selectedElder) {
      fetchMedications(selectedDate);
    }
  }, [selectedElder, isParentMode, selectedDate]);

  // 添加定时刷新状态的功能
  useEffect(() => {
    // 定义刷新函数
    const refreshMedicationStatus = () => {
      if (!isParentMode && selectedElder) {
        console.log('子女界面定时刷新用药数据');
        // 子女模式下定时刷新数据
        fetchMedications(selectedDate);
      }
    };
    
    // 设置定时器，每30秒刷新一次
    const refreshInterval = setInterval(refreshMedicationStatus, 30000);
    
    // 清理函数
    return () => {
      clearInterval(refreshInterval);
    };
  }, [isParentMode, selectedElder, selectedDate]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>用药提醒</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.syncButton}
            onPress={syncMedications}
            disabled={isSyncing}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <MaterialIcons name="sync" size={20} color="#fff" />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/medication/add')}
          >
            <MaterialIcons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {!isParentMode && (
          <View style={styles.elderSelectorContainer}>
            {isLoadingElders ? (
              <ActivityIndicator size="small" color="#52C873" />
            ) : elderList.length > 0 ? (
              <View>
                <TouchableOpacity 
                  style={styles.elderSelector}
                  onPress={() => setShowElderList(!showElderList)}
                >
                  <View style={styles.elderInfo}>
                    <View style={styles.avatarContainer}>
                      <Image
                        source={{ uri: selectedElder?.avatar || 'https://via.placeholder.com/100' }}
                        style={styles.elderAvatar}
                      />
                    </View>
                    <Text style={styles.elderName}>{selectedElder?.name || '选择老人'}</Text>
                  </View>
                  <Ionicons 
                    name={showElderList ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color="#666" 
                  />
                </TouchableOpacity>

                {showElderList && (
                  <View style={styles.elderList}>
                    {elderList.map((elder) => (
                      <TouchableOpacity
                        key={elder.phone_number}
                        style={styles.elderItem}
                        onPress={() => {
                          setSelectedElder(elder);
                          setShowElderList(false);
                        }}
                      >
                        <View style={styles.avatarContainer}>
                          <Image 
                            source={{ uri: elder.avatar || 'https://via.placeholder.com/100' }} 
                            style={styles.elderAvatar} 
                          />
                        </View>
                        <Text style={styles.elderItemName}>{elder.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.noElderWarning}>
                <Text style={styles.noElderText}>您尚未关联任何老人</Text>
                <TouchableOpacity 
                  style={styles.addElderButton}
                  onPress={() => router.push('/profile/add-elder')}
                >
                  <Text style={styles.addElderButtonText}>添加老人</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* 修改为：老人模式和子女模式都显示日历 */}
        <Calendar 
          selectedDate={selectedDate}
          onSelectDate={handleDateChange}
          currentMonth={currentMonth}
          onMonthChange={setCurrentMonth}
        />
        
        {isError ? (
          <View style={styles.errorContainer}>
            <MaterialIcons name="error-outline" size={48} color="#ff6b6b" />
            <Text style={styles.errorText}>获取数据失败</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => fetchMedications(selectedDate)}
            >
              <Text style={styles.retryButtonText}>重试</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <MedicationList 
            medications={medications} 
            isParentMode={isParentMode}
            onTakeMedication={handleTakeMedication}
            onDeleteMedication={handleDeleteMedication}
            isLoading={isLoading}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 44 : 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#52C873',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#52C873',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  calendarContainer: {
    padding: 16,
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  monthButton: {
    padding: 8,
  },
  monthText: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  monthTextContent: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  calendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  weekDay: {
    width: '14.28%',
    textAlign: 'center',
    color: '#666',
    fontSize: 14,
    marginBottom: 8,
  },
  calendarDay: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarDayText: {
    fontSize: 16,
    color: '#333',
  },
  inactiveDayText: {
    fontSize: 16,
    color: '#CCC',
  },
  todayContainer: {
    backgroundColor: '#52C873',
    borderRadius: 20,
  },
  todayText: {
    color: '#fff',
  },
  selectedDayContainer: {
    backgroundColor: 'transparent',
    borderRadius: 20,
    shadowColor: '#52C873',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5, // Android 阴影效果
  },
  selectedDayText: {
    color: '#333',
    fontWeight: '500',
  },
  medicationList: {
    paddingHorizontal: 16,
  },
  medicationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  medicationImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
  },
  medicationInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  medicationName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  medicationDosage: {
    fontSize: 14,
    color: '#666',
  },
  timeSlotContainer: {
    alignItems: 'flex-end',
    paddingRight: 8,
  },
  timeSlotChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    marginBottom: 6,
    alignItems: 'center',
    minWidth: 70,
    textAlign: 'center',
  },
  timeSlotTaken: {
    backgroundColor: '#52C873',
  },
  timeSlotText: {
    fontSize: 12,
    color: '#666',
  },
  timeSlotTextTaken: {
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  monthPickerContainer: {
    width: '80%',
    maxHeight: 300,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  monthList: {
    paddingVertical: 8,
  },
  monthOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  selectedMonthOption: {
    backgroundColor: '#E8F5E9',
  },
  monthOptionText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  selectedMonthOptionText: {
    color: '#52C873',
    fontWeight: '500',
  },
  deleteButton: {
    backgroundColor: '#ff6b6b',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#ff6b6b',
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#52C873',
    borderRadius: 4,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
  elderSelectorContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  elderSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
  },
  elderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 8,
  },
  elderAvatar: {
    width: '100%',
    height: '100%',
  },
  elderName: {
    fontSize: 14,
    color: '#333',
  },
  elderList: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fff',
    maxHeight: 200,
  },
  elderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  elderItemName: {
    fontSize: 14,
    color: '#333',
  },
  noElderWarning: {
    padding: 12,
    alignItems: 'center',
  },
  noElderText: {
    fontSize: 14,
    color: '#ff6b6b',
    marginBottom: 8,
  },
  addElderButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#52C873',
    borderRadius: 4,
  },
  addElderButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
}); 