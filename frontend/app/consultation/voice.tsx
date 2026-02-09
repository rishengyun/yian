import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import consultationApi from '../../src/api/consultation';

const VoiceConsultationScreen = () => {
  const router = useRouter();
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [responseText, setResponseText] = useState<string>('');
  const [responseVoice, setResponseVoice] = useState<string>('');
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  // 添加标记以避免重复卸载
  const recordingUnloaded = useRef(false);

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // 重置卸载标记
      recordingUnloaded.current = false;
      
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('开始录音失败:', err);
    }
  };

  const stopRecording = async () => {
    if (!recording || recordingUnloaded.current) return;

    try {
      // 标记为已卸载，避免重复卸载
      recordingUnloaded.current = true;
      setIsRecording(false);
      
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (uri) {
        await convertToBase64AndUpload(uri);
      }
    } catch (err) {
      console.error('停止录音失败:', err);
      // 即使出错也要重置状态
      setRecording(null);
      setIsRecording(false);
    }
  };

  const convertToBase64AndUpload = async (audioUri: string) => {
    try {
      setLoading(true);
      console.log('准备转换音频文件:', audioUri);
      
      // 将音频URI转为base64数据
      const response = await fetch(audioUri);
      const blob = await response.blob();
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      
      console.log('音频已转换为base64，准备上传');
      await handleUpload(base64);
    } catch (error) {
      console.error('音频转换失败:', error);
      setLoading(false);
    }
  };

  const handleUpload = async (audioBase64: string) => {
    try {
      console.log('准备上传音频base64数据');
      const response = await consultationApi.uploadVoiceConsultation({
        audio: audioBase64,
        need_audio_response: true,
        consultation_id: consultationId || undefined
      });

      if (response.success && response.data) {
        console.log('上传成功，收到回复:', response.data);
        setResponseText(response.data.response_text || '');
        setResponseVoice(response.data.response_voice || '');
        setConsultationId(response.data.consultation_id || null);
      }
    } catch (error) {
      console.error('上传语音失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGetSummary = async () => {
    if (!consultationId) return;

    try {
      setLoading(true);
      console.log("准备获取总结，consultationId:", consultationId);
      const response = await consultationApi.getVoiceSummary({
        consultation_id: consultationId
      });
      console.log("获取总结响应:", response);

      if (response.success && response.data) {
        // 从本地ID获取原始会话ID，使用本地会话ID查询评分
        const localConsultationId = consultationId;
        
        // 跳转到详情页面
        router.push({
          pathname: "/consultation/detail" as any,
          params: { 
            consultation_id: localConsultationId,
            type: 'voice', // 添加类型参数以便detail页面区分
            summary: response.data.summary || '' // 直接传递总结信息
          }
        });
      }
    } catch (error) {
      console.error('获取总结失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 将base64音频数据处理为可播放的形式
  const processBase64Audio = async (base64Audio: string): Promise<string> => {
    try {
      // 确保是一个base64编码的字符串
      if (!base64Audio) {
        throw new Error('没有base64音频数据');
      }

      // 检查是否在Web平台上运行
      if (Platform.OS === 'web') {
        console.log('Web平台：直接返回原始base64数据');
        
        // 对于Web平台，确保base64字符串格式正确（带有data:audio前缀）
        if (!base64Audio.includes('data:audio')) {
          return `data:audio/mp3;base64,${base64Audio.split('base64,').pop() || base64Audio}`;
        }
        return base64Audio;
      } 
      
      // 非Web平台：使用文件系统将base64转换为临时文件
      console.log('非Web平台：将base64转换为临时文件');
      
      let audioData = base64Audio;
      
      // 从data:audio/xxx;base64,中提取纯base64部分
      if (base64Audio.includes('base64,')) {
        audioData = base64Audio.split('base64,')[1];
      }

      try {
        // 创建临时文件路径
        const fileUri = FileSystem.cacheDirectory + 'temp_audio_' + new Date().getTime() + '.mp3';
        
        // 将base64数据写入临时文件
        await FileSystem.writeAsStringAsync(fileUri, audioData, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        console.log('已创建临时音频文件:', fileUri);
        return fileUri;
      } catch (fileError) {
        console.error('文件系统操作失败，返回原始数据:', fileError);
        return base64Audio;
      }
    } catch (error) {
      console.error('处理base64音频数据失败:', error);
      // 如果处理失败，返回原始数据
      return base64Audio;
    }
  };

  // 播放语音回复的函数
  const playResponseVoice = async () => {
    try {
      if (!responseVoice) {
        console.log('没有语音回复');
        return;
      }
      
      // 清理之前的声音对象
      if (sound) {
        try {
          await sound.unloadAsync();
        } catch (err) {
          console.warn('卸载声音对象失败，可能已经被卸载:', err);
        }
      }

      console.log('准备播放语音回复');
      
      // 处理音频数据，根据平台返回适当的形式
      const audioUri = await processBase64Audio(responseVoice);
      console.log('处理后的音频URI:', audioUri);
      
      // 设置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        playThroughEarpieceAndroid: false,
      });
      
      // 创建新的声音对象并播放
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true } // 自动播放
      );
      
      setSound(newSound);
      setIsPlaying(true);
      
      // 监听播放完成事件
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
        }
      });
    } catch (err) {
      console.error('播放语音回复失败:', err);
      setIsPlaying(false);
    }
  };

  // 当组件卸载时释放资源
  useEffect(() => {
    return () => {
      // 卸载音频播放器
      if (sound) {
        try {
          sound.unloadAsync();
        } catch (err) {
          console.warn('组件卸载时释放声音资源失败:', err);
        }
      }
      
      // 卸载录音机
      if (recording && !recordingUnloaded.current) {
        try {
          recordingUnloaded.current = true;
          recording.stopAndUnloadAsync();
        } catch (err) {
          console.warn('组件卸载时释放录音资源失败:', err);
        }
      }
    };
  }, [sound, recording]);

  // 当收到语音回复时自动播放
  useEffect(() => {
    if (responseVoice) {
      console.log('收到语音回复，准备自动播放');
      playResponseVoice().catch(err => {
        console.error('自动播放语音回复失败:', err);
      });
    }
  }, [responseVoice]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>语音问诊</Text>
        <TouchableOpacity 
          style={styles.summaryButton} 
          onPress={handleGetSummary}
          disabled={!consultationId || loading}
        >
          <Text style={styles.summaryButtonText}>获取总结</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* 录音按钮 */}
        <TouchableOpacity
          style={[styles.recordButton, isRecording && styles.recordingButton]}
          onPress={isRecording ? stopRecording : startRecording}
          disabled={loading}
        >
          <Ionicons 
            name={isRecording ? "stop-circle" : "mic"} 
            size={40} 
            color={isRecording ? "#FF3B30" : "#007AFF"} 
          />
          <Text style={styles.recordButtonText}>
            {isRecording ? '停止录音' : '开始录音'}
          </Text>
        </TouchableOpacity>

        {/* AI回复文本 */}
        {responseText ? (
          <View style={styles.responseContainer}>
            <Text style={styles.responseTitle}>AI回复：</Text>
            <Text style={styles.responseText}>{responseText}</Text>
            
            {/* 语音播放按钮 */}
            {responseVoice && (
              <TouchableOpacity 
                style={styles.playButton} 
                onPress={playResponseVoice}
                disabled={isPlaying}
              >
                <Ionicons 
                  name={isPlaying ? "volume-high" : "play-circle"} 
                  size={24} 
                  color="#007AFF" 
                />
                <Text style={styles.playButtonText}>
                  {isPlaying ? '正在播放' : '播放语音'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  summaryButton: {
    padding: 8,
  },
  summaryButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  recordButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F5F5F5',
    alignSelf: 'center',
    marginVertical: 32,
  },
  recordingButton: {
    backgroundColor: '#FFE5E5',
  },
  recordButtonText: {
    marginTop: 8,
    color: '#666',
    fontSize: 14,
  },
  responseContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
  },
  responseTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  responseText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 8,
  },
  playButtonText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 4,
  }
});

export default VoiceConsultationScreen; 