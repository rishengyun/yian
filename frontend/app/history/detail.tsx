import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
// @ts-ignore
import Markdown from 'react-native-markdown-display';
import historyApi from '../../src/api/history';
import { ConsultationDetail as BaseConsultationDetail } from '../../src/types/history';

interface Message {
  role: string;
  content: string;
  time?: string;
}

// API响应中的诊断总结类型
interface SummaryData {
  diagnosis: string;
  suggestions: string[];
}

// 自定义前端使用的咨询详情接口，添加前端特有属性
interface ConsultationDetail extends Omit<BaseConsultationDetail, 'summary'> {
  dialog_content: Message[];
  summary?: SummaryData;
}

// 在styles之前定义Markdown样式
const markdownStyles = {
  body: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  heading1: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    marginTop: 8,
    marginBottom: 8,
    color: '#333',
  },
  heading2: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    marginTop: 8,
    marginBottom: 8,
    color: '#333',
  },
  heading3: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    marginTop: 8,
    marginBottom: 8,
    color: '#333',
  },
  paragraph: {
    marginTop: 4,
    marginBottom: 8,
  },
  listItem: {
    marginBottom: 4,
  },
  listUnorderedItemText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#666', 
  },
  strong: {
    fontWeight: 'bold' as const,
  },
  em: {
    fontStyle: 'italic' as const,
  },
  bullet: {
    fontSize: 16,
    color: '#4CAF50',
  },
};

export default function HistoryDetail() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const recordId = params.id as string;

  console.log('历史记录详情页面参数:', JSON.stringify(params));

  const [isLoading, setIsLoading] = useState(false);
  const [consultationData, setConsultationData] = useState<ConsultationDetail | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [isDialogLoading, setIsDialogLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 验证MongoDB ObjectId格式
  const isValidObjectId = (id: string): boolean => {
    return /^[0-9a-fA-F]{24}$/.test(id);
  };

  // 清理可能包含base64编码的消息内容
  const cleanMessageContent = (content: string, messageType: string, diagnoseType: string): string => {
    // 处理空内容
    if (!content) {
      return messageType === 'user' ? '用户输入内容' : ''; // AI响应为空时不显示提示
    }
    
    try {
      // 特别处理语音和视频问诊类型
      if (diagnoseType === 'voice' || diagnoseType === 'video') {
        // 检查是否包含常见的base64或媒体内容标记
        const hasBase64 = content.includes('base64') || 
                         content.includes('data:audio') || 
                         content.includes('data:video') || 
                         content.includes('data:image');
        
        if (hasBase64) {
          // 1. 尝试按行分割，保留不含base64的文本行
          const lines = content.split('\n');
          if (lines.length > 1) {
            const textLines = lines.filter(line => {
              return !line.includes('data:') && 
                    !line.includes('base64') && 
                    line.trim().length > 0 &&
                    line.length < 200; // 避免长base64行
            });
            
            if (textLines.length > 0) {
              return textLines.join('\n');
            }
          }
          
          // 2. 尝试提取base64前的文本
          const beforeBase64 = content.split(/data:|base64/)[0];
          if (beforeBase64 && beforeBase64.trim().length > 0) {
            return beforeBase64.trim();
          }
          
          // 3. 如果无法提取文本，返回为空或仅对用户显示简短提示
          if (messageType === 'user') {
            return diagnoseType === 'voice' ? '[语音]' : '[视频]';
          } else {
            // AI响应不显示提示文字
            return '';
          }
        }
      }
      
      // 检测纯base64内容（长+无空格+特定字符集）
      if (content.length > 100 && 
          !content.includes(' ') && 
          content.includes('=') && // base64通常以=结尾
          /^[A-Za-z0-9+/=]+$/.test(content)) {
        // 只在用户消息时显示简短提示
        return messageType === 'user' ? 
               (diagnoseType === 'voice' ? '[语音]' : '[多媒体内容]') : 
               '';
      }
      
      // 检查可能是JSON格式的消息
      if (content.startsWith('{') && content.endsWith('}')) {
        try {
          const jsonData = JSON.parse(content);
          // 如果包含text字段，使用它
          if (jsonData.text) {
            return jsonData.text;
          }
          // 检查是否包含媒体内容但没有文本
          if (jsonData.audio || jsonData.video || jsonData.media) {
            // 只在用户消息时显示简短提示
            return messageType === 'user' ? 
                   (diagnoseType === 'voice' ? '[语音]' : '[视频]') : 
                   '';
          }
        } catch (e) {
          // JSON解析失败，继续使用原内容
        }
      }
      
      // 默认返回原内容
      return content;
    } catch (error) {
      console.error('清理消息内容时出错:', error);
      return messageType === 'user' ? '[内容]' : '';
    }
  };

  // 返回列表页
  const goBack = () => {
    router.back();
  };

  // 获取问诊详情
  const fetchDetail = async () => {
    setErrorMessage(null);
    
    if (!recordId) {
      console.error('记录ID为空或未定义');
      setErrorMessage('记录ID无效');
      return;
    }

    // 验证ID格式
    if (!isValidObjectId(recordId)) {
      console.error(`记录ID格式无效: ${recordId}`);
      setErrorMessage('记录ID格式无效，无法查询详情');
      return;
    }

    console.log(`正在获取问诊详情，recordId: ${recordId}`);
    
    setIsLoading(true);
    try {
      const response = await historyApi.getConsultationDetail(recordId);
      console.log('问诊详情API响应:', JSON.stringify(response));
      
      if (response.success && response.data && response.data.code === 200) {
        if (response.data.data && Object.keys(response.data.data).length > 0) {
          // 类型转换
          const detail = response.data.data as unknown as ConsultationDetail;
          setConsultationData(detail);
          setErrorMessage(null);
        } else {
          console.error('API返回成功但数据为空');
          setErrorMessage('未找到问诊记录详情');
        }
      } else {
        console.error('获取问诊详情失败:', response.data?.message || '未知错误', '响应数据:', JSON.stringify(response.data));
        setErrorMessage(response.data?.message || '获取问诊详情失败，请稍后重试');
      }
    } catch (error) {
      console.error('获取问诊详情异常:', error);
      setErrorMessage('获取问诊详情失败，请检查网络连接');
    } finally {
      setIsLoading(false);
    }
  };

  // 获取AI诊断总结
  const fetchSummary = async () => {
    if (!recordId || !isValidObjectId(recordId)) return;

    setIsSummaryLoading(true);
    try {
      const response = await historyApi.getAIDiagnosisSummary(recordId);
      
      if (response.success && response.data && response.data.code === 200 && consultationData) {
        // 获取AI诊断总结数据并进行类型转换
        const summaryData = response.data.data as unknown as SummaryData;
        
        // 更新数据
        setConsultationData({
          ...consultationData,
          summary: {
            diagnosis: summaryData?.diagnosis || '',
            suggestions: summaryData?.suggestions || []
          }
        });
      } else {
        console.error('获取AI诊断总结失败:', response.data?.message);
      }
    } catch (error) {
      console.error('获取AI诊断总结异常:', error);
    } finally {
      setIsSummaryLoading(false);
    }
  };

  // 获取问诊对话详情
  const fetchDialog = async () => {
    if (!recordId || !isValidObjectId(recordId)) return;

    setIsDialogLoading(true);
    try {
      const response = await historyApi.getConsultationDialog(recordId);
      
      if (response.success && response.data && response.data.code === 200 && consultationData) {
        // 类型转换确保数据是数组
        const dialogData = response.data.data as unknown as Message[];
        
        // 更新对话内容
        if (Array.isArray(dialogData)) {
          setConsultationData({
            ...consultationData,
            dialog_content: dialogData
          });
        }
      } else {
        console.error('获取问诊对话详情失败:', response.data?.message);
      }
    } catch (error) {
      console.error('获取问诊对话详情异常:', error);
    } finally {
      setIsDialogLoading(false);
    }
  };

  // 组件初始化时加载数据
  useEffect(() => {
    fetchDetail();
  }, [recordId]);

  // 在获取到基本详情后，加载总结和对话数据
  useEffect(() => {
    if (consultationData) {
      fetchSummary();
      fetchDialog();
    }
  }, [consultationData?._id]);

  const formatDate = (dateString: string | any) => {
    try {
      if (!dateString) {
        return '未知日期';
      }
      
      // 处理MongoDB格式的时间戳 ($date字段)
      let dateValue;
      if (typeof dateString === 'object' && dateString.$date) {
        dateValue = new Date(dateString.$date);
      } else if (typeof dateString === 'string') {
        dateValue = new Date(dateString);
      } else {
        console.error('无法识别的日期格式:', dateString);
        return '未知日期';
      }
      
      if (isNaN(dateValue.getTime())) {
        return '未知日期';
      }
      
      // 调整为中国时区 (UTC+8)
      const chinaDate = new Date(dateValue.getTime() + 8 * 60 * 60 * 1000);
      
      return chinaDate.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    } catch (error) {
      console.error('格式化日期错误:', error, 'dateString:', dateString);
      return '未知日期';
    }
  };

  // 处理时间戳，提取时间部分
  const getTimeFromTimestamp = (timestamp: string | any) => {
    try {
      if (!timestamp) {
        return '';
      }
      
      // 处理MongoDB格式的时间戳 ($date字段)
      let dateValue;
      if (typeof timestamp === 'object' && timestamp.$date) {
        dateValue = new Date(timestamp.$date);
      } else if (typeof timestamp === 'string') {
        dateValue = new Date(timestamp);
      } else {
        console.error('无法识别的时间格式:', timestamp);
        return '';
      }
      
      if (isNaN(dateValue.getTime())) {
        return '';
      }
      
      // 调整为中国时区 (UTC+8)
      const chinaDate = new Date(dateValue.getTime() + 8 * 60 * 60 * 1000);
      
      return chinaDate.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('获取时间错误:', error, 'timestamp:', timestamp);
      return '';
    }
  };

  // 显示症状
  const renderSymptoms = () => {
    if (!consultationData) return null;
    
    // 处理symptoms可能是数组的情况
    const symptomsText = Array.isArray(consultationData.symptoms) 
      ? consultationData.symptoms.join(', ') 
      : consultationData.symptoms;
    
    return (
      <View style={styles.infoSection}>
        <Text style={styles.infoLabel}>症状描述</Text>
        <Text style={styles.infoValue}>{symptomsText || '暂无症状描述'}</Text>
      </View>
    );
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

  // 获取记录类型对应图标
  const getRecordTypeIcon = (type: string) => {
    switch (type) {
      case 'text_image':
        return <MaterialIcons name="image" size={20} color="#fff" />;
      case 'voice':
        return <MaterialIcons name="mic" size={20} color="#fff" />;
      case 'video':
        return <MaterialIcons name="videocam" size={20} color="#fff" />;
      default:
        return <MaterialIcons name="note" size={20} color="#fff" />;
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#52C873" />
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={goBack}
        >
          <Ionicons name="chevron-back" size={24} color="#333" />
          <Text style={styles.backText}>返回历史</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {consultationData ? formatDate(consultationData.timestamp) : '问诊详情'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {errorMessage ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{errorMessage}</Text>
            <View style={{flexDirection: 'row', justifyContent: 'center', marginTop: 10}}>
              <TouchableOpacity 
                style={{
                  paddingVertical: 8, 
                  paddingHorizontal: 16, 
                  borderRadius: 4, 
                  marginHorizontal: 8,
                  backgroundColor: '#f5f5f5'
                }}
                onPress={goBack}
              >
                <Text style={{color: '#333', fontSize: 14, fontWeight: '500'}}>返回列表</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={{
                  paddingVertical: 8, 
                  paddingHorizontal: 16, 
                  borderRadius: 4, 
                  marginHorizontal: 8,
                  backgroundColor: '#52C873'
                }}
                onPress={() => fetchDetail()}
              >
                <Text style={{color: '#fff', fontSize: 14, fontWeight: '500'}}>重试</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : consultationData ? (
          <>
            {/* 问诊类型显示 */}
            <View style={styles.typeSection}>
              <Text style={styles.typeTitle}>问诊信息</Text>
              <View style={styles.typeInfoContainer}>
                <View style={styles.typeBadgeContainer}>
                  {getRecordTypeIcon(consultationData.diagnosis_type)}
                  <Text style={styles.typeBadge}>
                    {getRecordTypeName(consultationData.diagnosis_type)}
                  </Text>
                </View>
                <Text style={styles.typeDate}>
                  {formatDate(consultationData.timestamp)}
                </Text>
              </View>
            </View>

            {/* AI诊断总结 */}
            <View style={styles.summarySection}>
              <Text style={styles.sectionTitle}>AI 诊断总结</Text>
              {isSummaryLoading ? (
                <ActivityIndicator size="small" color="#52C873" />
              ) : consultationData.summary ? (
                <>
                  <Markdown style={markdownStyles}>
                    {consultationData.summary.diagnosis || 
                      (consultationData.diagnosis_result && consultationData.diagnosis_result.summary) || 
                      '暂无诊断结果'}
                  </Markdown>
                  {consultationData.summary.suggestions && consultationData.summary.suggestions.length > 0 && (
                    <View style={styles.suggestionsList}>
                      {consultationData.summary.suggestions.map((suggestion, index) => (
                        <View key={index} style={styles.suggestionItem}>
                          <Text style={styles.bulletPoint}>•</Text>
                          <Markdown style={markdownStyles}>
                            {suggestion}
                          </Markdown>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              ) : (
                <Markdown style={markdownStyles}>
                  {(consultationData.diagnosis_result && consultationData.diagnosis_result.summary) || '暂无诊断结果'}
                </Markdown>
              )}
            </View>

            {/* 症状描述 */}
            {renderSymptoms()}

            {/* 问诊记录 */}
            <View style={styles.recordSection}>
              <Text style={styles.sectionTitle}>问诊记录</Text>
              {isDialogLoading ? (
                <ActivityIndicator size="small" color="#52C873" />
              ) : consultationData.dialog_content && consultationData.dialog_content.length > 0 ? (
                <View style={styles.messageList}>
                  {consultationData.dialog_content
                    .filter(message => message && (message.role === 'user' || message.role === 'assistant'))
                    .map((message, index) => {
                      // 使用辅助函数清理消息内容
                      const displayContent = cleanMessageContent(
                        message.content, 
                        message.role,
                        consultationData.diagnosis_type
                      );
                      
                      // 如果清理后内容为空，不显示此消息
                      if (!displayContent.trim()) {
                        return null;
                      }
                      
                      // 获取发送者标识
                      const sender = message.role === 'user' ? '用户' : 'AI医生';
                      
                      // 对于语音/视频内容，简化显示方式
                      if (displayContent === '[语音]' || displayContent === '[视频]' || displayContent === '[多媒体内容]') {
                        return (
                          <View key={index} style={styles.messageContainer}>
                            <Text style={styles.timestamp}>
                              {message.time || getTimeFromTimestamp(consultationData.timestamp)} - {sender}
                            </Text>
                            <View style={[
                              styles.mediaMessageItem,
                              message.role === 'user' ? styles.userMessage : styles.aiMessage
                            ]}>
                              <Text style={[
                                styles.mediaMessageText,
                                message.role === 'user' ? styles.userMessageText : styles.aiMessageText
                              ]}>
                                {displayContent}
                              </Text>
                            </View>
                          </View>
                        );
                      }
                      
                      return (
                        <View key={index} style={styles.messageContainer}>
                          {/* 时间戳 */}
                          <Text style={styles.timestamp}>
                            {message.time || getTimeFromTimestamp(consultationData.timestamp)} - {sender}
                          </Text>
                          {/* 消息气泡 */}
                          <View style={[
                            styles.messageItem,
                            message.role === 'user' ? styles.userMessage : styles.aiMessage
                          ]}>
                            {message.role === 'assistant' ? (
                              <Markdown style={{
                                ...markdownStyles,
                                body: {
                                  ...markdownStyles.body,
                                  color: message.role === 'assistant' ? styles.aiMessageText.color : styles.userMessageText.color
                                }
                              }}>
                                {displayContent}
                              </Markdown>
                            ) : (
                              <Text style={[
                                styles.messageText,
                                message.role === 'user' ? styles.userMessageText : styles.aiMessageText
                              ]}>
                                {displayContent}
                              </Text>
                            )}
                          </View>
                        </View>
                      );
                    })
                    .filter(Boolean) /* 移除null值 */}
                </View>
              ) : (
                <Text style={styles.emptyText}>暂无对话记录</Text>
              )}
            </View>
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>无法加载问诊记录</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => fetchDetail()}
            >
              <Text style={styles.retryButtonText}>重试</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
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
    paddingTop: 44,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  backText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 80,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  summarySection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  diagnosisText: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 16,
  },
  suggestionsList: {
    marginTop: 8,
  },
  suggestionItem: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 8,
  },
  bulletPoint: {
    fontSize: 16,
    color: '#4CAF50',
    marginRight: 8,
  },
  suggestionText: {
    flex: 1,
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  recordSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  messageList: {
    marginTop: 8,
  },
  messageContainer: {
    marginBottom: 16,
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 4,
  },
  messageItem: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 8,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#4CAF50',
  },
  aiMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 24,
  },
  userMessageText: {
    color: '#fff',
  },
  aiMessageText: {
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  infoSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  infoValue: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  typeSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  typeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#52C873',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  typeBadge: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 4,
  },
  typeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  typeInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  typeDate: {
    fontSize: 14,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    marginTop: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#ff4d4f',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#52C873',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4,
    marginTop: 16,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  mediaMessageItem: {
    maxWidth: '50%',
    padding: 10,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  mediaMessageText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
}); 