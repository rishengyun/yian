import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Platform, Modal, Alert, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Calendar, DateData, LocaleConfig } from 'react-native-calendars';
// @ts-ignore
import Markdown from 'react-native-markdown-display';
import { useAppSelector } from '../../src/store/hooks';
import historyApi from '../../src/api/history';
import userApi from '../../src/api/user';
import { ConsultationRecord as ConsultationRecordType } from '../../src/types/history';
import { isChild } from '../../src/utils/roleUtils';

// 配置日历中文
LocaleConfig.locales['zh'] = {
  monthNames: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  monthNamesShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  dayNames: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  dayNamesShort: ['日', '一', '二', '三', '四', '五', '六'],
};
LocaleConfig.defaultLocale = 'zh';

// 定义Markdown样式
const markdownStyles = {
  body: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 0,
  },
  listItem: {
    marginBottom: 2,
  },
  listUnorderedItemText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#666', 
  },
  strong: {
    fontWeight: 'bold' as const,
  },
  em: {
    fontStyle: 'italic' as const,
  },
};

type RecordType = 'text_image' | 'voice' | 'video';

interface Elder {
  phone_number: string;
  name: string;
  avatar: string;
}

const getRecordTypeIcon = (type: string) => {
  switch (type) {
    case 'text_image':
      return <MaterialIcons name="image" size={20} color="#666" />;
    case 'voice':
      return <MaterialIcons name="mic" size={20} color="#666" />;
    case 'video':
      return <MaterialIcons name="videocam" size={20} color="#666" />;
    default:
      return <MaterialIcons name="image" size={20} color="#666" />;
  }
};

export default function ConsultationRecordScreen() {
  const router = useRouter();
  const [selectedRecordType, setSelectedRecordType] = useState<string | null>(null);
  const [showElderList, setShowElderList] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [records, setRecords] = useState<ConsultationRecordType[]>([]);
  const [elderList, setElderList] = useState<Elder[]>([]);
  const [selectedElder, setSelectedElder] = useState<Elder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingElders, setIsLoadingElders] = useState(false);

  // 从Redux获取当前用户信息
  const user = useAppSelector(state => state.auth.user);
  // 使用工具函数检查用户是否为子女角色
  const userIsChild = user ? isChild(user.role) : false;

  // 获取历史记录
  const fetchRecords = async (elderlyPhone?: string) => {
    setIsLoading(true);
    try {
      if (userIsChild && elderlyPhone) {
        // 子女角色查看特定老人的记录
        const response = await historyApi.getElderlyHistory({
          elderly_phone: elderlyPhone,
          limit: 50
        });
        
        if (response.success && response.data && response.data.code === 200) {
          setRecords(response.data.data || []);
        } else {
          console.error('获取历史记录失败:', response.data?.message || '未知错误');
          Alert.alert('提示', '获取历史记录失败，请稍后重试');
        }
      } else if (userIsChild && elderList.length > 0 && selectedElder) {
        // 子女角色默认显示第一个老人的记录
        const response = await historyApi.getElderlyHistory({
          elderly_phone: selectedElder.phone_number,
          limit: 50
        });
        
        if (response.success && response.data && response.data.code === 200) {
          setRecords(response.data.data || []);
        } else {
          console.error('获取历史记录失败:', response.data?.message || '未知错误');
          Alert.alert('提示', '获取历史记录失败，请稍后重试');
        }
      } else {
        // 老人角色查看自己的记录
        const response = await historyApi.getElderlyHistory({
          elderly_phone: user?.phone || '',
          limit: 50
        });
        
        if (response.success && response.data && response.data.code === 200) {
          setRecords(response.data.data || []);
        } else {
          console.error('获取历史记录失败:', response.data?.message || '未知错误');
          Alert.alert('提示', '获取历史记录失败，请稍后重试');
        }
      }
    } catch (error) {
      console.error('获取历史记录异常:', error);
      Alert.alert('提示', '获取历史记录失败，请检查网络连接');
    } finally {
      setIsLoading(false);
    }
  };

  // 获取关联老人列表
  const fetchElders = async () => {
    if (!userIsChild) return;
    
    setIsLoadingElders(true);
    try {
      const response = await historyApi.getRelatedElderly();
      
      if (response.success && response.data && response.data.code === 200) {
        const eldersData = response.data.data || [];
        setElderList(eldersData);
        
        if (eldersData.length > 0) {
          // 设置默认选中的老人
          const defaultElder = eldersData[0];
          setSelectedElder(defaultElder);
          console.log('设置默认选中老人:', defaultElder.name);
          
          // 加载该老人的历史记录
          await fetchRecords(defaultElder.phone_number);
        }
      } else {
        console.error('获取关联老人失败:', response.data?.message || '未知错误');
      }
    } catch (error) {
      console.error('获取关联老人异常:', error);
    } finally {
      setIsLoadingElders(false);
    }
  };

  // 组件初始化 - 只在首次渲染时获取老人列表
  useEffect(() => {
    // 初始化时获取老人列表
    fetchElders();
  }, []);
  
  // 使用useFocusEffect钩子，在每次页面获得焦点时获取数据
  useFocusEffect(
    useCallback(() => {
      console.log('历史记录页面获得焦点，开始加载数据');
      
      // 加载历史记录数据
      if (userIsChild && selectedElder) {
        console.log('加载子女模式的历史记录，选中老人:', selectedElder.name);
        fetchRecords(selectedElder.phone_number);
      } else if (!userIsChild && user) {
        console.log('加载老人模式的历史记录');
        fetchRecords(user?.phone);
      }
      
      // 清除筛选状态
      setSelectedRecordType(null);
      setSelectedDate(null);
      
      return () => {
        // 页面失去焦点时的清理代码（如果需要）
        console.log('历史记录页面失去焦点');
      };
    }, [userIsChild, selectedElder, user])
  );

  // 根据选中的类型和记录类型过滤记录
  const filteredRecords = records.filter(record => {
    // 移除了对selectedType的检查，只检查记录类型
    const matchesRecordType = selectedRecordType ? record.diagnosis_type === selectedRecordType : true;
    return matchesRecordType;
  });

  const formatTimestamp = (timestamp: string | any) => {
    try {
      // 检查timestamp是否为有效值
      if (!timestamp) {
        return {
          date: '未知日期',
          time: '未知时间',
          formattedDate: '未知日期'
        };
      }
      
      // 处理MongoDB格式的时间戳 ($date字段)
      let dateValue;
      if (typeof timestamp === 'object' && timestamp.$date) {
        dateValue = new Date(timestamp.$date);
      } else if (typeof timestamp === 'string') {
        dateValue = new Date(timestamp);
      } else {
        console.error('无法识别的时间格式:', timestamp);
        return {
          date: '未知日期',
          time: '未知时间',
          formattedDate: '未知日期'
        };
      }
      
      // 检查日期是否有效
      if (isNaN(dateValue.getTime())) {
        return {
          date: '未知日期',
          time: '未知时间',
          formattedDate: '未知日期'
        };
      }
      
      // 调整为中国时区 (UTC+8)
      const chinaDate = new Date(dateValue.getTime() + 8 * 60 * 60 * 1000);
      
      return {
        date: format(chinaDate, 'yyyy-MM-dd'),
        time: format(chinaDate, 'HH:mm'),
        formattedDate: format(chinaDate, 'yyyy-MM-dd')
      };
    } catch (error) {
      console.error('日期格式化错误:', error, 'timestamp:', timestamp);
      return {
        date: '未知日期',
        time: '未知时间',
        formattedDate: '未知日期'
      };
    }
  };

  // 获取问诊类型的用户友好名称
  const getRecordTypeName = (type: string): string => {
    switch (type) {
      case 'text_image':
        return '图文问诊';
      case 'voice':
        return '语音问诊';
      case 'video':
        return '视频问诊';
      default:
        return '问诊记录';
    }
  };

  const renderRecordItem = (record: ConsultationRecordType) => {
    const { date, time } = formatTimestamp(record.timestamp);
    let dateObj;
    
    // 检查记录ID格式
    const recordId = record._id || '';
    const isValidId = /^[0-9a-fA-F]{24}$/.test(String(recordId));
    console.log(`记录ID: ${recordId}, 是有效的MongoDB ID: ${isValidId}`);
    
    try {
      // 如果date是"未知日期"，则使用当前日期作为备用
      if (date === '未知日期') {
        dateObj = new Date();
      } else {
        dateObj = new Date(date);
        
        // 检查日期是否有效
        if (isNaN(dateObj.getTime())) {
          dateObj = new Date();
        }
      }
    } catch (error) {
      console.error('创建日期对象失败:', error);
      dateObj = new Date(); // 使用当前日期作为备用
    }
    
    // 处理symptoms可能是数组的情况
    const symptomsText = Array.isArray(record.symptoms) 
      ? record.symptoms.join(', ') 
      : record.symptoms;
    
    // 获取显示的摘要信息，优先使用summary，其次是诊断结果中的摘要，最后是症状描述
    const displaySummary = record.summary || 
      (record.diagnosis_result && record.diagnosis_result.summary) || 
      symptomsText || '无问诊记录';
    
    return (
      <TouchableOpacity
        key={record._id}
        style={[
          styles.recordItem,
          { borderLeftColor: '#52C873' } // 使用固定颜色
        ]}
        onPress={() => {
          // 处理并提取MongoDB ID
          let recordId = '';
          try {
            // 记录原始ID值以便调试
            console.log(`点击记录，原始ID值: ${JSON.stringify(record._id)}`);
            
            // 尝试从MongoDB返回的数据中提取ID
            if (record._id) {
              if (typeof record._id === 'string') {
                // 如果直接是字符串
                recordId = record._id;
              } else {
                // JSON序列化后再解析以处理任何对象格式
                const idStr = JSON.stringify(record._id);
                const idObj = JSON.parse(idStr);
                
                // 检查是否有$oid属性（MongoDB扩展JSON格式）
                recordId = idObj.$oid || idStr.replace(/[{}"]/g, '');
              }
            }
            
            console.log(`处理后的记录ID: ${recordId}`);
          } catch (error) {
            console.error('处理记录ID时出错:', error);
          }
          
          // 检查ID是否为有效的MongoDB ObjectId（24位十六进制字符串）
          const isValidId = /^[0-9a-fA-F]{24}$/.test(recordId);
          
          if (!isValidId) {
            console.error(`记录ID无效，无法查看详情: ${recordId}`);
            Alert.alert('提示', '无法查看详情，记录ID格式无效');
            return;
          }
          
          // 导航到详情页面
          router.push({
            pathname: '/history/detail',
            params: { id: recordId }
          });
        }}
      >
        <View style={styles.recordHeader}>
          <View style={styles.dateContainer}>
            <Text style={styles.dayText}>{format(dateObj, 'd日')}</Text>
            <Text style={styles.weekText}>{format(dateObj, 'EEEE', { locale: zhCN })}</Text>
          </View>
          <View style={styles.recordInfo}>
            <Text style={styles.recordType}>{getRecordTypeName(record.diagnosis_type)}</Text>
            <Text style={styles.recordTime}>{time}</Text>
          </View>
          <View style={styles.recordTypeIcon}>
            {getRecordTypeIcon(record.diagnosis_type)}
          </View>
        </View>
        <View style={styles.summaryContainer}>
          <Markdown style={markdownStyles}>
            {displaySummary}
          </Markdown>
        </View>
      </TouchableOpacity>
    );
  };

  // 分组记录按月份显示
  const groupRecordsByMonth = (records: ConsultationRecordType[]) => {
    return records.reduce((acc, record) => {
      const { date } = formatTimestamp(record.timestamp);
      
      // 如果日期无效，使用"未分类"作为分组键
      let monthKey = '未分类';
      
      if (date !== '未知日期') {
        try {
          monthKey = date.substring(0, 7); // YYYY-MM
        } catch (error) {
          console.error('提取月份信息失败:', error, 'date:', date);
        }
      }
      
      if (!acc[monthKey]) {
        acc[monthKey] = [];
      }
      
      acc[monthKey].push(record);
      return acc;
    }, {} as { [key: string]: ConsultationRecordType[] });
  };

  return (
    <View style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>问诊记录</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity 
            style={styles.headerButton} 
            onPress={() => {
              if (userIsChild && selectedElder) {
                fetchRecords(selectedElder.phone_number);
              } else if (!userIsChild && user) {
                fetchRecords(user?.phone || '');
              }
            }}
          >
            <Ionicons name="refresh-outline" size={24} color="#333" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={() => setShowCalendar(true)}>
            <Ionicons name="calendar-outline" size={24} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 子女端显示老人选择器 */}
      {userIsChild && (
        <View style={styles.elderSelector}>
          {isLoadingElders ? (
            <View style={styles.loadingElderContainer}>
              <ActivityIndicator size="small" color="#52C873" />
              <Text style={styles.loadingText}>加载老人列表...</Text>
            </View>
          ) : elderList.length > 0 ? (
            <>
              <TouchableOpacity
                style={styles.elderDropdown}
                onPress={() => setShowElderList(!showElderList)}
              >
                <View style={styles.elderInfo}>
                  <View style={styles.avatarContainer}>
                    <Image
                      source={{ uri: selectedElder?.avatar || 'https://via.placeholder.com/100' }}
                      style={styles.avatar}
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

              {/* 老人列表下拉框 */}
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
                          style={styles.avatar} 
                        />
                      </View>
                      <Text style={styles.elderItemName}>{elder.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          ) : (
            <Text style={styles.noElderText}>未找到关联老人</Text>
          )}
        </View>
      )}

      {/* 筛选器 */}
      <View style={styles.filterSection}>
        <View style={styles.filterRow}>
          <TouchableOpacity 
            style={[
              styles.filterTag,
              selectedRecordType === 'text_image' && styles.selectedRecordType
            ]}
            onPress={() => setSelectedRecordType(selectedRecordType === 'text_image' ? null : 'text_image')}
          >
            <MaterialIcons 
              name="image" 
              size={16} 
              color={selectedRecordType === 'text_image' ? '#1890FF' : '#666'} 
            />
            <Text style={[
              styles.filterTagText,
              selectedRecordType === 'text_image' && styles.selectedRecordTypeText
            ]}>图文问诊</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.filterTag,
              selectedRecordType === 'voice' && styles.selectedRecordType
            ]}
            onPress={() => setSelectedRecordType(selectedRecordType === 'voice' ? null : 'voice')}
          >
            <MaterialIcons 
              name="mic" 
              size={16} 
              color={selectedRecordType === 'voice' ? '#1890FF' : '#666'} 
            />
            <Text style={[
              styles.filterTagText,
              selectedRecordType === 'voice' && styles.selectedRecordTypeText
            ]}>语音问诊</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.filterTag,
              selectedRecordType === 'video' && styles.selectedRecordType
            ]}
            onPress={() => setSelectedRecordType(selectedRecordType === 'video' ? null : 'video')}
          >
            <MaterialIcons 
              name="videocam" 
              size={16} 
              color={selectedRecordType === 'video' ? '#1890FF' : '#666'} 
            />
            <Text style={[
              styles.filterTagText,
              selectedRecordType === 'video' && styles.selectedRecordTypeText
            ]}>视频问诊</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 记录列表 */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#52C873" />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      ) : filteredRecords.length > 0 ? (
        <ScrollView style={styles.recordList}>
          {Object.entries(
            groupRecordsByMonth(filteredRecords)
          ).map(([month, monthRecords]) => (
            <View key={month} style={styles.monthGroup}>
              <Text style={styles.monthTitle}>
                {month === '未分类' ? 
                  '未分类记录' : 
                  (() => {
                    try {
                      return format(new Date(month + '-01'), 'yyyy年M月', { locale: zhCN });
                    } catch (error) {
                      console.error('格式化月份失败:', error, 'month:', month);
                      return month;
                    }
                  })()
                }
              </Text>
              {monthRecords.map(record => renderRecordItem(record))}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>暂无问诊记录</Text>
        </View>
      )}

      {/* 日历选择器 */}
      <Modal
        visible={showCalendar}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCalendar(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCalendar(false)}
        >
          <View style={styles.calendarContainer}>
            <Calendar
              onDayPress={(day: DateData) => {
                setSelectedDate(day.dateString);
                setShowCalendar(false);
                
                // 按日期过滤记录
                const filteredByDate = records.filter(record => {
                  try {
                    const { formattedDate } = formatTimestamp(record.timestamp);
                    return formattedDate === day.dateString;
                  } catch (error) {
                    console.error('日期过滤错误:', error);
                    return false;
                  }
                });
                
                if (filteredByDate.length > 0) {
                  setRecords(filteredByDate);
                } else {
                  Alert.alert('提示', '该日期没有问诊记录');
                  // 重新加载所有记录
                  if (selectedElder) {
                    fetchRecords(selectedElder.phone_number);
                  } else if (!isChild && user) {
                    fetchRecords();
                  }
                }
              }}
              markedDates={{
                ...(selectedDate ? { [selectedDate]: { selected: true, selectedColor: '#52C873' } } : {}),
              }}
              theme={{
                todayTextColor: '#52C873',
                selectedDayBackgroundColor: '#52C873',
                arrowColor: '#52C873',
              }}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 44 : 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
  },
  elderSelector: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    zIndex: 100,
    position: 'relative',
  },
  elderDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  elderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: 12,
    backgroundColor: '#f0f0f0',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  elderName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginRight: 8,
  },
  elderList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    zIndex: 1000,
    marginTop: 4,
    backgroundColor: '#fff',
    borderRadius: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  elderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  elderItemName: {
    fontSize: 16,
    color: '#333',
  },
  noElderText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  filterSection: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  filterTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 6,
    backgroundColor: '#F5F5F5',
    minWidth: 80,
    justifyContent: 'center',
  },
  filterTagText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  recordList: {
    flex: 1,
    padding: 16,
  },
  monthGroup: {
    marginBottom: 20,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  recordItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dateContainer: {
    alignItems: 'center',
    marginRight: 12,
    minWidth: 60,
  },
  dayText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  weekText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  recordInfo: {
    flex: 1,
    marginHorizontal: 12,
  },
  recordType: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  recordTime: {
    fontSize: 14,
    color: '#666',
  },
  summaryContainer: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
  },
  calendarContainer: {
    backgroundColor: '#fff',
    marginTop: Platform.OS === 'ios' ? 88 : 60,
    borderRadius: 12,
    overflow: 'hidden',
    margin: 16,
  },
  selectedRecordType: {
    backgroundColor: '#E6F7FF',
  },
  selectedRecordTypeText: {
    color: '#1890FF',
  },
  recordTypeIcon: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    marginLeft: 10,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
  },
  loadingElderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginVertical: 10,
  },
}); 