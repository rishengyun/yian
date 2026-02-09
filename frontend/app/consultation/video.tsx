import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Alert, ActivityIndicator, ScrollView, Image, Platform } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { Ionicons, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import consultationApi from '../../src/api/consultation';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function VideoConsultation() {
  const router = useRouter();
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [audioPermission, setAudioPermission] = useState<boolean | null>(null);
  
  // 录音相关状态
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const recordingInterval = useRef<NodeJS.Timeout | null>(null);
  
  // 问诊状态
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [messagesHistory, setMessagesHistory] = useState<Array<{type: 'user' | 'assistant', content: string, contentType: 'voice' | 'text' | 'image'}>>([]);
  const [currentMessage, setCurrentMessage] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  
  // 音频播放相关状态
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [responseVoice, setResponseVoice] = useState<string | null>(null);
  
  // 引用
  const cameraRef = useRef<any>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // 请求权限
  useEffect(() => {
    (async () => {
      // 相机权限
      if (!cameraPermission?.granted) {
        await requestCameraPermission();
      }
      
      // 麦克风权限
      const { status } = await Audio.requestPermissionsAsync();
      setAudioPermission(status === 'granted');
      
      // 音频会话配置
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
        playThroughEarpieceAndroid: false,
      });
    })();
    
    // 组件卸载时清理
    return () => {
      if (recordingInterval.current) {
        clearInterval(recordingInterval.current);
      }
      
      if (recording) {
        recording.stopAndUnloadAsync();
      }
      
      // 释放音频资源
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  // 当消息更新时，自动滚动到底部
  useEffect(() => {
    if (scrollViewRef.current && messagesHistory.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messagesHistory]);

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
  
  // 当收到语音回复时自动播放
  useEffect(() => {
    if (responseVoice) {
      console.log('收到语音回复，准备自动播放');
      playResponseVoice().catch(err => {
        console.error('自动播放语音回复失败:', err);
      });
    }
  }, [responseVoice]);

  // 开始录音
  const startRecording = async () => {
    try {
      if (audioPermission !== true) {
        Alert.alert('需要麦克风权限', '请在设置中允许应用访问麦克风以进行视频问诊');
        return;
      }
      
      // 准备录制
      console.log('开始准备录制...');
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      
      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(newRecording);
      setIsRecording(true);
      setRecordingDuration(0);
      
      // 开始计时
      recordingInterval.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
      
      console.log('录制开始');
    } catch (err) {
      console.error('开始录音失败:', err);
      Alert.alert('录音失败', '无法开始录音，请稍后重试');
    }
  };

  // 停止录音并发送
  const stopRecordingAndSend = async () => {
    try {
      if (!recording) return;
      
      console.log('停止录音...');
      if (recordingInterval.current) {
        clearInterval(recordingInterval.current);
        recordingInterval.current = null;
      }
      
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      
      const uri = recording.getURI();
      setRecording(null);
      
      if (!uri) {
        console.log('获取录音URI失败');
        return;
      }
      
      // 添加用户消息到历史
      setMessagesHistory(prev => [...prev, {
        type: 'user',
        content: '语音输入',
        contentType: 'voice'
      }]);
      
      // 将录音文件转换为base64
      try {
        // 获取文件内容
        const response = await fetch(uri);
        const blob = await response.blob();
        
        // 将blob转为base64
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64Audio = reader.result;
          if (typeof base64Audio === 'string') {
            console.log('音频已转换为base64格式');
            await sendVoiceToServer(base64Audio);
          } else {
            console.error('音频转换为base64失败');
            Alert.alert('发送失败', '无法处理录音文件，请稍后重试');
          }
        };
      } catch (error) {
        console.error('处理录音文件失败:', error);
        Alert.alert('发送失败', '无法处理录音文件，请稍后重试');
      }
    } catch (err) {
      console.error('停止录音失败:', err);
      setIsRecording(false);
      setRecording(null);
      Alert.alert('录音失败', '无法保存录音，请稍后重试');
    }
  };

  // 发送语音到服务器
  const sendVoiceToServer = async (voiceData: string) => {
    try {
      setIsSending(true);
      console.log('发送语音到服务器...');
      
      const response = await consultationApi.uploadVoice({
        voice: voiceData,
        need_audio_response: true,
        consultation_id: consultationId || undefined
      });
      
      console.log('API响应状态:', response?.success);
      
      if (response && response.success && response.data) {
        // 调试输出
        console.log('服务器语音响应数据:', JSON.stringify(response.data));
        console.log('可用字段:', Object.keys(response.data).join(', '));
        
        // 保存会话ID
        if (response.data.consultation_id) {
          setConsultationId(response.data.consultation_id);
          await AsyncStorage.setItem('video_consultation_id', response.data.consultation_id);
        }
        
        // 使用any类型绕过TypeScript的类型检查，因为实际返回与接口定义不一致
        const responseData = response.data as any;
        
        // 添加AI回复到历史
        const textResponse = responseData.text_response || responseData.response_text || '暂无回复内容';
        setMessagesHistory(prev => [...prev, {
          type: 'assistant',
          content: textResponse,
          contentType: 'text'
        }]);
        
        // 设置当前显示的消息
        setCurrentMessage(textResponse);
        
        // 如果有语音回复，保存并自动播放（检查两种可能的字段名）
        const audioResponse = responseData.audio_response || responseData.response_voice;
        if (audioResponse) {
          console.log('收到语音回复，数据类型:', typeof audioResponse);
          console.log('音频数据前50个字符:', audioResponse.substring(0, 50));
          setResponseVoice(audioResponse);
          // playResponseVoice会通过useEffect自动触发
        } else {
          console.log('没有收到语音回复数据');
        }
      } else {
        console.log('API响应不成功或没有数据:', response);
        Alert.alert('服务器错误', '无法获取AI回复，请稍后重试');
      }
    } catch (err) {
      console.error('发送语音失败:', err);
      Alert.alert('发送失败', '无法发送语音到服务器，请检查网络连接');
    } finally {
      setIsSending(false);
    }
  };

  // 拍照并发送
  const takePictureAndSend = async () => {
    if (!cameraRef.current || !consultationId) {
      if (!consultationId) {
        Alert.alert('提示', '请先进行语音描述症状，然后再拍照');
      }
      return;
    }
    
    try {
      setIsCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: true,
        exif: false
      });
      
      if (photo && photo.uri) {
        setCapturedImage(photo.uri);
        
        // 添加用户图片到历史
        setMessagesHistory(prev => [...prev, {
          type: 'user',
          content: photo.uri,
          contentType: 'image'
        }]);
        
        // 构建base64图片格式 - 确保base64字符串长度是4的倍数
        let base64String = photo.base64 || '';
        
        // 修复base64编码，添加缺失的填充字符
        while (base64String.length % 4 !== 0) {
          base64String += '=';
        }
        
        const imageBase64 = `data:image/jpeg;base64,${base64String}`;
        
        // 使用与图文问诊相同的方式发送
        const response = await consultationApi.uploadImage({
          image: imageBase64,
          consultation_id: consultationId,
          need_audio_response: true
        });
        
        console.log('图片API响应状态:', response?.success);
        
        if (response && response.success && response.data) {
          // 调试输出
          console.log('图片上传响应数据:', JSON.stringify(response.data));
          console.log('可用字段:', Object.keys(response.data).join(', '));
          
          // 使用any类型绕过TypeScript的类型检查
          const responseData = response.data as any;
          
          // 添加AI回复到历史
          const textResponse = responseData.response_text || responseData.text_response || '暂无分析结果';
          setMessagesHistory(prev => [...prev, {
            type: 'assistant',
            content: textResponse,
            contentType: 'text'
          }]);
          
          setCurrentMessage(textResponse);
          
          // 如果有语音回复，保存并自动播放
          const audioResponse = responseData.response_voice || responseData.audio_response;
          if (audioResponse) {
            console.log('收到图片分析的语音回复，数据类型:', typeof audioResponse);
            console.log('音频数据前50个字符:', audioResponse.substring(0, 50));
            setResponseVoice(audioResponse);
          } else {
            console.log('图片分析没有语音回复');
          }
        } else {
          console.log('图片分析API响应不成功或没有数据:', response);
          Alert.alert('服务器错误', '无法获取AI对图片的分析，请稍后重试');
        }
      }
    } catch (err) {
      console.error('拍照失败:', err);
      Alert.alert('拍照失败', '无法拍照或发送照片，请稍后重试');
    } finally {
      setIsCapturing(false);
    }
  };

  // 获取问诊总结
  const getConsultationSummary = async () => {
    if (!consultationId) return;
    
    try {
      setIsSending(true);
      
      const response = await consultationApi.getConsultationSummary({
        consultation_id: consultationId
      });
      
      if (response && response.success && response.data) {
        // 使用any类型绕过类型检查
        const responseData = response.data as any;
        const summaryText = responseData.summary || '暂无问诊总结';
        
        // 添加总结到历史
        setMessagesHistory(prev => [...prev, {
          type: 'assistant',
          content: summaryText,
          contentType: 'text'
        }]);
        
        setCurrentMessage(summaryText);
      } else {
        Alert.alert('无法获取总结', '当前无法获取问诊总结，请稍后重试');
      }
    } catch (err) {
      console.error('获取总结失败:', err);
      Alert.alert('获取总结失败', '无法连接到服务器，请检查网络连接');
    } finally {
      setIsSending(false);
    }
  };

  // 结束问诊
  const endConsultation = () => {
    console.log('结束按钮被点击');
    console.log('结束问诊，consultation_id:', consultationId);
    
    // 直接跳转到问诊详情页，传递会话ID
    if (messagesHistory.length > 0) {
      // 使用视频问诊类型和consultationId
      router.replace({
        pathname: '/consultation/detail',
        params: {
          type: 'video',
          consultation_id: consultationId || 'unknown'
        }
      });
    } else {
      console.log('无消息历史，直接返回首页');
      router.replace('/tabs');
    }
  };

  // 切换摄像头
  const toggleCameraFacing = () => {
    setFacing(current => (current === 'front' ? 'back' : 'front'));
  };

  // 切换录音状态
  const toggleRecording = async () => {
    if (isRecording) {
      // 如果正在录音，停止并发送
      await stopRecordingAndSend();
    } else {
      // 如果没有录音，开始录音
      await startRecording();
    }
  };

  // 格式化时间
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!cameraPermission || !audioPermission) {
    return (
      <View style={styles.container}>
        <Text style={styles.messageText}>正在请求权限...</Text>
      </View>
    );
  }

  if (!cameraPermission.granted || audioPermission !== true) {
    return (
      <View style={styles.container}>
        <Text style={styles.messageText}>需要相机和麦克风权限才能进行视频问诊</Text>
        <TouchableOpacity 
          style={styles.permissionButton}
          onPress={async () => {
            await requestCameraPermission();
            const { status } = await Audio.requestPermissionsAsync();
            setAudioPermission(status === 'granted');
          }}
        >
          <Text style={styles.permissionButtonText}>请求权限</Text>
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
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>视频问诊</Text>
        <TouchableOpacity 
          style={styles.submitButton} 
          onPress={endConsultation}
        >
          <Text style={styles.submitText}>结束</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {/* 摄像头区域 - 始终显示 */}
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing={facing}
          />
          
          {/* 消息历史区域 - 覆盖在摄像头上方，只显示AI的最新回复 */}
          {currentMessage && (
            <View style={styles.latestMessageOverlay}>
              <Text style={styles.latestMessageText}>{currentMessage}</Text>
              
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
                    color="#fff" 
                  />
                  <Text style={styles.playButtonText}>
                    {isPlaying ? '正在播放' : '播放语音'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          
          {/* 发送状态指示 */}
          {isSending && (
            <View style={styles.sendingIndicator}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.sendingText}>正在处理...</Text>
            </View>
          )}
          
          <View style={styles.cameraControls}>
            {/* 拍照按钮 */}
            {consultationId && (
              <TouchableOpacity 
                style={styles.captureButton}
                onPress={takePictureAndSend}
                disabled={isCapturing || isRecording || isSending}
              >
                {isCapturing ? (
                  <ActivityIndicator color="#fff" size="large" />
                ) : (
                  <View style={styles.captureButtonInner}>
                    <Ionicons name="camera" size={24} color="#0B614B" />
                  </View>
                )}
              </TouchableOpacity>
            )}
            
            {/* 录音按钮 */}
            <TouchableOpacity 
              style={[styles.recordButton, isRecording ? styles.recordingActive : null]}
              onPress={toggleRecording}
              disabled={isCapturing || isSending}
            >
              <FontAwesome5 
                name={isRecording ? "stop" : "microphone"} 
                size={24} 
                color="#fff" 
              />
            </TouchableOpacity>
            
            {/* 切换摄像头按钮 */}
          <TouchableOpacity 
            style={styles.switchButton}
            onPress={toggleCameraFacing}
          >
              <Ionicons name="camera-reverse" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          
          {/* 录音状态 */}
          {isRecording && (
            <View style={styles.recordingStatus}>
              <View style={styles.recordingIndicator}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingLabel}>录音中 {formatTime(recordingDuration)}</Text>
              </View>
            </View>
          )}
          
          {/* 获取总结按钮 */}
          {messagesHistory.length > 2 && !isRecording && (
            <TouchableOpacity 
              style={styles.summaryButton}
              onPress={getConsultationSummary}
              disabled={isSending || isCapturing}
            >
              <MaterialIcons name="summarize" size={20} color="#fff" />
              <Text style={styles.summaryButtonText}>获取总结</Text>
          </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const { width, height } = Dimensions.get('window');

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
    backgroundColor: '#0B614B',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  submitButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#f44336',
    borderRadius: 4,
  },
  submitText: {
    color: '#fff',
    fontSize: 14,
  },
  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  messageArea: {
    flex: 1,
    padding: 16,
  },
  welcomeMessage: {
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0B614B',
    marginBottom: 12,
  },
  welcomeSubText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  messageBubble: {
    padding: 10,
    borderRadius: 18,
    marginVertical: 8,
    marginHorizontal: 10,
    maxWidth: '75%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(221, 236, 248, 0.85)',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(225, 240, 229, 0.85)',
  },
  messageText: {
    fontSize: 16,
    color: '#333',
  },
  messageImage: {
    width: 180,
    height: 180,
    borderRadius: 10,
  },
  sendingIndicator: {
    position: 'absolute',
    top: 70,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    zIndex: 25,
  },
  sendingText: {
    marginLeft: 8,
    color: '#fff',
    fontSize: 14,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  messageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 100, // 预留底部控制区域
    zIndex: 10,
  },
  latestMessageOverlay: {
    position: 'absolute',
    top: 20,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 10,
    padding: 15,
    maxHeight: '40%',
    zIndex: 20,
  },
  latestMessageText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 22,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchButton: {
    position: 'absolute',
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButton: {
    position: 'absolute',
    left: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#0B614B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  recordingActive: {
    backgroundColor: '#f44336',
  },
  recordingStatus: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 8,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#f44336',
    marginRight: 6,
  },
  recordingLabel: {
    fontSize: 16,
    color: '#fff',
  },
  summaryButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(11, 97, 75, 0.8)',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  summaryButtonText: {
    color: '#fff',
    marginLeft: 4,
    fontSize: 12,
  },
  permissionButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#0B614B',
    borderRadius: 6,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 122, 255, 0.6)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  playButtonText: {
    color: '#fff',
    marginLeft: 4,
    fontSize: 14,
  },
}); 