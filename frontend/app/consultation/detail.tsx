import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import consultationApi from '../../src/api/consultation';
import Markdown from 'react-native-markdown-display';

// 定义健康数据类型
interface HealthData {
  score: number;
  dates: string[];
  scores: number[];
  conclusion: string;
  suggestions: {
    medication: string;
    diet: string;
    exercise: string;
    followUp: string;
  };
}

// 定义Markdown样式
const markdownStyles = {
  body: {
    fontSize: 14,
    color: '#1B5E20',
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
    color: '#1B5E20',
  },
  strong: {
    fontWeight: 'bold' as const,
  },
  em: {
    fontStyle: 'italic' as const,
  },
};

export default function ConsultationDetail() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { type, consultation_id, summary } = params;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [healthData, setHealthData] = useState<HealthData>({
    score: 0,
    dates: [],
    scores: [],
    conclusion: '',
    suggestions: {
      medication: '',
      diet: '',
      exercise: '',
      followUp: ''
    }
  });

  useEffect(() => {
    const fetchConsultationResult = async () => {
      if (!consultation_id) {
        setError('问诊ID不存在');
        setLoading(false);
        return;
      }

      try {
        let resultResponse;
        let conclusion = '';
        let suggestions = {
          medication: '暂无用药建议',
          diet: '暂无饮食建议',
          exercise: '暂无运动建议',
          followUp: '若症状持续或加重，请及时就医' // 默认就医建议
        };
        
        // 语音问诊的特殊处理，直接使用传递的summary
        if (type === 'voice' && summary) {
          console.log("使用URL参数中的语音问诊总结:", summary);
          // 直接使用传递的summary
          conclusion = summary as string;
          
          // 根据内容评估健康状况
          let score = 75; // 默认评分
          const summaryText = summary.toString().toLowerCase();
          if (summaryText.includes("良好") || summaryText.includes("正常")) {
            score = 85;
          } else if (summaryText.includes("不佳") || summaryText.includes("轻度")) {
            score = 70;
          } else if (summaryText.includes("危险") || summaryText.includes("严重")) {
            score = 55;
          }
          
          // 设置健康数据
          setHealthData({
            score,
            dates: ['今天'],
            scores: [score],
            conclusion,
            suggestions
          });
          setLoading(false);
          return;
        }
        
        // 根据问诊类型获取不同的问诊结果
        if (type === 'image') {
          resultResponse = await consultationApi.getImageConsultationResult({
            consultation_id: consultation_id as string
          });
        } else if (type === 'voice' && !summary) {
          resultResponse = await consultationApi.getVoiceSummary({
            consultation_id: consultation_id as string
          });
        } else if (type === 'video') {
          // 使用视频问诊的总结API
          resultResponse = await consultationApi.getConsultationSummary({
            consultation_id: consultation_id as string
          });
        } else {
          // 默认使用图片问诊接口
          resultResponse = await consultationApi.getImageConsultationResult({
            consultation_id: consultation_id as string
          });
        }

        if (!resultResponse.success) {
          setError('获取问诊结果失败');
          setLoading(false);
          return;
        }

        // 尝试获取诊断评分
        let score = 75; // 默认评分
        try {
          console.log("获取诊断评分，consultation_id:", consultation_id);
          const scoreResponse = await consultationApi.getDiagnosisScore({
            consultation_id: consultation_id as string
          });
          console.log("诊断评分响应:", scoreResponse);

          if (scoreResponse.success) {
            score = scoreResponse.data?.score || 75;
          } else {
            console.warn("无法获取诊断评分，使用默认评分");
          }
        } catch (error) {
          console.error("获取诊断评分失败，使用默认评分:", error);
        }
        
        // 根据不同的问诊类型处理返回数据
        if (type === 'voice' && !summary) {
          // 处理语音问诊的结果
          const voiceData = resultResponse.data as any;
          conclusion = voiceData?.summary || '暂无结论';
          
          // 如果语音问诊有更详细的建议数据，可以在这里处理
          if (voiceData?.medication_advice) {
            suggestions.medication = voiceData.medication_advice;
          }
          if (voiceData?.lifestyle_advice) {
            suggestions.diet = voiceData.lifestyle_advice;
          }
          if (voiceData?.health_tips) {
            suggestions.exercise = voiceData.health_tips;
          }
        } else if (type === 'video') {
          // 处理视频问诊的结果
          const videoData = resultResponse.data as any;
          conclusion = videoData?.summary || '暂无结论';
          
          // 如果视频问诊有更详细的建议数据
          if (videoData?.medication_advice) {
            suggestions.medication = videoData.medication_advice;
          }
          if (videoData?.lifestyle_advice) {
            suggestions.diet = videoData.lifestyle_advice;
          }
          if (videoData?.health_tips) {
            suggestions.exercise = videoData.health_tips;
          }
        } else {
          // 处理图片问诊的结果
          const imageData = resultResponse.data as any;
          const result = imageData?.result || {};
          conclusion = result.summary || '暂无结论';
          suggestions = {
            medication: result.medication_advice || '暂无用药建议',
            diet: result.lifestyle_advice || '暂无饮食建议',
            exercise: result.health_tips || '暂无运动建议',
            followUp: '若症状持续或加重，请及时就医' // 默认就医建议
          };
        }

        // 设置健康数据
        setHealthData({
          score,
          dates: ['今天'], // 暂时使用静态日期
          scores: [score], // 暂时只使用当前评分
          conclusion,
          suggestions
        });

        setLoading(false);
      } catch (error) {
        console.error('获取问诊结果失败:', error);
        setError('获取问诊结果失败，请检查网络连接');
        setLoading(false);
      }
    };

    fetchConsultationResult();
  }, [consultation_id, type, summary]);

  const handleContinueConsultation = () => {
    // 根据不同的问诊类型返回对应页面
    switch (type) {
      case 'image':
        router.push('/consultation/image');
        break;
      case 'voice':
        router.push('/consultation/voice');
        break;
      case 'video':
        router.push('/consultation/video');
        break;
      default:
        router.push('/tabs');
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>正在加载问诊结果...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Ionicons name="alert-circle-outline" size={48} color="#f44336" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity 
          style={styles.backToHomeButton}
          onPress={() => router.push('/tabs')}
        >
          <Text style={styles.backToHomeButtonText}>返回首页</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 顶部导航栏 */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.push('/tabs')}
        >
          <Ionicons name="chevron-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>问诊结论</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {/* 健康评分 */}
        <View style={styles.scoreCard}>
          <View style={styles.scoreContent}>
            <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
            <Text style={styles.score}>{healthData.score}</Text>
            <Text style={styles.scoreLabel}>/100</Text>
          </View>
          <Text style={styles.scoreDescription}>
            {healthData.score >= 80 ? '健康状况良好' : 
             healthData.score >= 60 ? '健康状况一般' : 
             '健康状况不佳，请注意'}
          </Text>
        </View>

        {/* AI诊断结论 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI 诊断结论</Text>
          <View style={styles.conclusionCard}>
            <Text style={styles.conclusionTitle}>结论</Text>
            <Markdown style={markdownStyles}>{healthData.conclusion}</Markdown>
          </View>
        </View>

        {/* 详细报告 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>详细报告</Text>
          
          {/* 健康趋势图 - 如果有历史数据则显示 */}
          {healthData.dates.length > 0 && healthData.scores.length > 0 && (
            <LineChart
              data={{
                labels: healthData.dates,
                datasets: [{
                  data: healthData.scores
                }]
              }}
              width={Dimensions.get('window').width - 32}
              height={180}
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`,
                style: {
                  borderRadius: 16
                }
              }}
              bezier
              style={styles.chart}
            />
          )}

          {/* 症状分析 */}
          <View style={styles.analysisSection}>
            <Text style={styles.analysisTitle}>症状分析</Text>
            <Markdown style={markdownStyles}>{healthData.conclusion}</Markdown>
          </View>

          {/* 建议列表 */}
          <View style={styles.suggestionSection}>
            <View style={styles.suggestionItem}>
              <Text style={styles.suggestionTitle}>用药建议</Text>
              <Markdown style={markdownStyles}>{healthData.suggestions.medication}</Markdown>
            </View>
            <View style={styles.suggestionItem}>
              <Text style={styles.suggestionTitle}>饮食建议</Text>
              <Markdown style={markdownStyles}>{healthData.suggestions.diet}</Markdown>
            </View>
            <View style={styles.suggestionItem}>
              <Text style={styles.suggestionTitle}>运动建议</Text>
              <Markdown style={markdownStyles}>{healthData.suggestions.exercise}</Markdown>
            </View>
            <View style={styles.suggestionItem}>
              <Text style={styles.suggestionTitle}>就医建议</Text>
              <Markdown style={markdownStyles}>{healthData.suggestions.followUp}</Markdown>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* 底部按钮 */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.continueButton}
          onPress={handleContinueConsultation}
        >
          <Text style={styles.continueButtonText}>继续问诊</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#f44336',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  backToHomeButton: {
    marginTop: 24,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  backToHomeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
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
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  scoreCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  score: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginHorizontal: 8,
  },
  scoreLabel: {
    fontSize: 16,
    color: '#666',
  },
  scoreDescription: {
    fontSize: 16,
    color: '#4CAF50',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  conclusionCard: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 16,
  },
  conclusionTitle: {
    fontSize: 16,
    color: '#2E7D32',
    marginBottom: 8,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  analysisSection: {
    marginTop: 16,
  },
  analysisTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  suggestionSection: {
    marginTop: 16,
  },
  suggestionItem: {
    marginBottom: 12,
  },
  suggestionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  footer: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  continueButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 24,
    padding: 14,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  }
}); 