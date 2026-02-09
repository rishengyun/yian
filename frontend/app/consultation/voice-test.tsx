import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';

const VoiceTestScreen = () => {
  const router = useRouter();
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  // 模拟从API返回的base64音频
  const [responseVoice, setResponseVoice] = useState<string>('');
  const [error, setError] = useState<string>('');

  // 测试用的base64编码音频 (这是个占位符，实际上需要有效的base64音频)
  const testBase64Audio = "data:audio/mp3;base64,AAAAHGZ0eXBNNEFfAAACAGlzb21pc28yAAAACGZyZWUAAAA...";
  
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
      // 如果处理失败，直接返回原始数据
      return base64Audio;
    }
  };

  // 加载并播放base64音频
  const playBase64Audio = async (base64Audio: string) => {
    try {
      if (!base64Audio) {
        setError('没有base64音频数据');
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

      // 处理音频数据，根据平台返回适当的形式
      const audioUri = await processBase64Audio(base64Audio);
      console.log('处理后的音频URI:', audioUri);

      // 设置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        playThroughEarpieceAndroid: false,
      });

      // 创建新的声音对象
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
      console.error('播放base64音频失败:', err);
      setError(`播放失败: ${err instanceof Error ? err.message : String(err)}`);
      setIsPlaying(false);
    }
  };

  // 手动播放测试音频
  const handlePlay = async () => {
    try {
      setError(''); // 清除之前的错误
      await playBase64Audio(testBase64Audio);
    } catch (err) {
      console.error('测试播放失败:', err);
      setError(`测试播放失败: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // 当component unmount时，释放资源
  useEffect(() => {
    return () => {
      if (sound) {
        try {
          sound.unloadAsync();
        } catch (err) {
          console.warn('释放声音资源失败:', err);
        }
      }
    };
  }, [sound]);

  // 模拟收到API响应后自动播放
  const simulateApiResponse = () => {
    setError(''); // 清除之前的错误
    setResponseVoice(testBase64Audio);
  };

  // 当responseVoice更新时自动播放
  useEffect(() => {
    if (responseVoice) {
      playBase64Audio(responseVoice).catch(err => {
        console.error('自动播放失败:', err);
        setError(`自动播放失败: ${err instanceof Error ? err.message : String(err)}`);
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
        <Text style={styles.headerTitle}>语音自动播放测试</Text>
      </View>

      <ScrollView style={styles.content}>
        <TouchableOpacity
          style={styles.button}
          onPress={handlePlay}
        >
          <Text style={styles.buttonText}>手动播放测试音频</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={simulateApiResponse}
        >
          <Text style={styles.buttonText}>模拟接收API音频响应</Text>
        </TouchableOpacity>

        {isPlaying && (
          <View style={styles.playingContainer}>
            <Text style={styles.playingText}>正在播放音频...</Text>
          </View>
        )}

        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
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
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    padding: 4,
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  playingContainer: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
  },
  playingText: {
    fontSize: 16,
    color: '#0D47A1',
  },
  errorContainer: {
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#C62828',
  }
});

export default VoiceTestScreen; 