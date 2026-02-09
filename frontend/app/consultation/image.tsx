import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import consultationApi from '../../src/api/consultation';
import AsyncStorage from '@react-native-async-storage/async-storage';

const symptoms = [
  '头晕', '咳嗽', '关节痛', '发热',
  '腹痛', '头痛', '恶心', '疲劳',
  '胸闷', '失眠', '食欲差', '腹泻',
  '便秘', '心悸', '呕吐', '胀气',
  '气短', '多汗', '浮肿', '无力'
];

const durations = ['1天以内', '1-3天', '3-7天', '1-2周', '2-4周', '超过1个月'];

const ImageUploadScreen = () => {
  const router = useRouter();
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [painLevel, setPainLevel] = useState<number>(5);
  const [duration, setDuration] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [step, setStep] = useState<number>(1); // 追踪流程步骤: 1=上传图片, 2=完善信息, 3=提交
  const [debugInfo, setDebugInfo] = useState<string>('');

  // 当选择图片后自动上传
  useEffect(() => {
    if (image && !consultationId) {
      handleUpload();
    }
  }, [image]);

  // 检查并显示Token
  useEffect(() => {
    const checkToken = async () => {
      const token = await AsyncStorage.getItem('token');
      setDebugInfo(`Token: ${token ? '已设置' : '未设置'}`);
    };
    checkToken();
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleUpload = async () => {
    if (!image) return;

    try {
      setLoading(true);
      console.log('开始上传图片, URI:', image);
      
      // 检查token
      const token = await AsyncStorage.getItem('token');
      console.log('上传前Token:', token);
      
      // 将URI转为base64数据
      let imageBase64;
      try {
        // 将URI转换为base64
        const response = await fetch(image);
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        
        imageBase64 = base64;
      } catch (error) {
        console.error('图片转换失败:', error);
        Alert.alert('上传失败', '无法处理图片数据');
        setLoading(false);
        return;
      }
      
      // 使用base64数据上传
      const response = await consultationApi.uploadBodyImage({
        image: imageBase64
      });

      if (response.success && response.data) {
        // 上传成功，设置咨询ID
        console.log('图片上传成功，ID:', response.data.consultation_id);
        setConsultationId(response.data.consultation_id);
        setStep(2); // 进入完善信息阶段
        setDebugInfo('图片上传成功');
      } else {
        console.error('上传响应成功但数据无效:', response);
        Alert.alert('上传失败', '服务器返回无效数据');
        setDebugInfo('上传失败: 数据无效');
      }
    } catch (error: any) {
      console.error('上传失败:', error);
      Alert.alert('上传失败', '请检查网络连接或重试');
      setDebugInfo(`上传失败: ${error.message || '未知错误'}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleSymptom = (symptom: string) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
  };

  // 1. 提交症状
  const handleSubmitSymptoms = async () => {
    if (!consultationId || selectedSymptoms.length === 0) {
      Alert.alert('提示', '请至少选择一个症状');
      return false;
    }

    try {
      setLoading(true);
      const response = await consultationApi.selectSymptoms({
        consultation_id: consultationId,
        symptoms: selectedSymptoms
      });

      if (response.success) {
        console.log('症状设置成功');
        return true;
      } else {
        console.error('症状提交响应无效:', response);
        return false;
      }
    } catch (error) {
      console.error('提交症状失败:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // 2. 设置疼痛程度
  const handleSetPainLevel = async () => {
    if (!consultationId) return false;

    try {
      setLoading(true);
      const response = await consultationApi.setPainLevel({
        consultation_id: consultationId,
        pain_level: painLevel
      });

      if (response.success) {
        console.log('疼痛程度设置成功');
        return true;
      } else {
        console.error('疼痛程度设置响应无效:', response);
        return false;
      }
    } catch (error) {
      console.error('设置疼痛程度失败:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // 3. 设置持续时间
  const handleSetDuration = async () => {
    if (!consultationId || !duration) {
      Alert.alert('提示', '请选择症状持续时间');
      return false;
    }

    try {
      setLoading(true);
      const response = await consultationApi.setDuration({
        consultation_id: consultationId,
        duration: duration
      });

      if (response.success) {
        console.log('持续时间设置成功');
        return true;
      } else {
        console.error('持续时间设置响应无效:', response);
        return false;
      }
    } catch (error) {
      console.error('设置持续时间失败:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // 整合提交流程
  const handleSubmit = async () => {
    if (!consultationId) {
      Alert.alert('提示', '请先上传图片');
      return;
    }

    if (selectedSymptoms.length === 0) {
      Alert.alert('提示', '请至少选择一个症状');
      return;
    }

    if (!duration) {
      Alert.alert('提示', '请选择症状持续时间');
      return;
    }

    try {
      setLoading(true);
      
      // 1. 提交症状
      const symptomsSuccess = await handleSubmitSymptoms();
      if (!symptomsSuccess) {
        Alert.alert('提交失败', '症状信息提交失败');
        return;
      }
      
      // 2. 设置疼痛程度
      const painSuccess = await handleSetPainLevel();
      if (!painSuccess) {
        Alert.alert('提交失败', '疼痛程度设置失败');
        return;
      }
      
      // 3. 设置持续时间
      const durationSuccess = await handleSetDuration();
      if (!durationSuccess) {
        Alert.alert('提交失败', '持续时间设置失败');
        return;
      }
      
      // 4. 提交图文问诊
      console.log('提交图文问诊...');
      const submitResponse = await consultationApi.submitImageConsultation({
        consultation_id: consultationId,
        description: description || "无其他描述"
      });

      if (submitResponse.success) {
        // 5. 获取问诊结果
        console.log('获取问诊结果...');
        const resultResponse = await consultationApi.getImageConsultationResult({
          consultation_id: consultationId
        });

        if (resultResponse.success) {
          // 6. 获取诊断详细信息
          console.log('获取诊断详情...');
          const scoreResponse = await consultationApi.getDiagnosisScore({
            consultation_id: consultationId
          });

          if (scoreResponse.success) {
            console.log('问诊完成，跳转结果页...');
            // 跳转到结果页面
            router.push({
              pathname: '/consultation/detail',
              params: { 
                consultation_id: consultationId,
                result: JSON.stringify(resultResponse.data),
                score: scoreResponse.data?.score || 0
              }
            });
          } else {
            Alert.alert('提示', '获取诊断评分失败，请稍后在历史记录中查看');
          }
        } else {
          Alert.alert('提示', '获取问诊结果失败，请稍后在历史记录中查看');
        }
      } else {
        Alert.alert('提交失败', '问诊提交失败');
      }
    } catch (error) {
      console.error('提交问诊失败:', error);
      Alert.alert('提交失败', '请检查网络连接或重试');
    } finally {
      setLoading(false);
    }
  };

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
        <Text style={styles.headerTitle}>图文问诊</Text>
        <TouchableOpacity 
          style={styles.submitButton} 
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitText}>
            {loading ? '提交中...' : '提交问诊'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* 上传提示 */}
        {!image && (
          <Text style={styles.instructionText}>请上传身体不适部位的图片</Text>
        )}
        
        {/* 拍照上传区域 */}
        {image ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: image }} style={styles.image} />
            <TouchableOpacity style={styles.changeImageButton} onPress={pickImage}>
              <Text style={styles.changeImageText}>更换图片</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.uploadButton} onPress={pickImage}>
            <Ionicons name="camera" size={32} color="#4CAF50" />
            <Text style={styles.uploadButtonText}>选择图片</Text>
          </TouchableOpacity>
        )}

        {/* 如果已上传图片，显示信息填写表单 */}
        {image && (
          <>
            {/* 常见症状 */}
            <Text style={styles.sectionTitle}>常见症状（至少选择一项）</Text>
            <View style={styles.symptomsContainer}>
              {symptoms.map((symptom) => (
                <TouchableOpacity
                  key={symptom}
                  style={[
                    styles.symptomButton,
                    selectedSymptoms.includes(symptom) && styles.selectedSymptom,
                  ]}
                  onPress={() => toggleSymptom(symptom)}
                >
                  <Text style={[
                    styles.symptomText,
                    selectedSymptoms.includes(symptom) && styles.selectedSymptomText,
                  ]}>
                    {symptom}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 疼痛程度 */}
            <Text style={styles.sectionTitle}>疼痛程度（1-10）</Text>
            <View style={styles.painLevelContainer}>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={painLevel}
                onValueChange={setPainLevel}
                minimumTrackTintColor="#4CAF50"
                maximumTrackTintColor="#e0e0e0"
                thumbTintColor="#4CAF50"
              />
              <View style={styles.sliderLabelsContainer}>
                <Text style={styles.sliderLabel}>轻微</Text>
                <Text style={styles.painLevelText}>{Math.round(painLevel)}</Text>
                <Text style={styles.sliderLabel}>剧烈</Text>
              </View>
            </View>

            {/* 持续时间 */}
            <Text style={styles.sectionTitle}>持续时间</Text>
            <View style={styles.durationContainer}>
              {durations.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[
                    styles.durationButton,
                    duration === d && styles.selectedDuration,
                  ]}
                  onPress={() => setDuration(d)}
                >
                  <Text style={[
                    styles.durationText,
                    duration === d && styles.selectedDurationText,
                  ]}>
                    {d}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 症状描述 */}
            <Text style={styles.sectionTitle}>症状描述（可选）</Text>
            <TextInput
              style={styles.descriptionInput}
              multiline
              numberOfLines={4}
              placeholder="请描述其他需要补充的症状..."
              value={description}
              onChangeText={setDescription}
            />
          </>
        )}
      </ScrollView>

      {/* 调试信息 */}
      {__DEV__ && (
        <View style={styles.debugContainer}>
          <Text style={styles.debugText}>{debugInfo}</Text>
        </View>
      )}
    </View>
  );
};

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
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  submitButton: {
    padding: 4,
  },
  submitText: {
    fontSize: 16,
    color: '#f44336',
  },
  content: {
    padding: 16,
  },
  imageContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  image: {
    width: 300,
    height: 300,
    borderRadius: 10,
    marginBottom: 20,
  },
  uploadButton: {
    backgroundColor: '#E8E8E8',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
  },
  uploadButtonText: {
    fontSize: 16,
    color: '#333',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  symptomsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  symptomButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  selectedSymptom: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  symptomText: {
    color: '#666',
  },
  selectedSymptomText: {
    color: '#fff',
  },
  painLevelContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  painLevelText: {
    textAlign: 'center',
    marginTop: 8,
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: 'bold',
  },
  durationContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  durationButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  selectedDuration: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  durationText: {
    color: '#666',
  },
  selectedDurationText: {
    color: '#fff',
  },
  descriptionInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    height: 120,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  instructionText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  changeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 4,
  },
  changeImageText: {
    fontSize: 16,
    color: '#4CAF50',
  },
  sliderLabelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sliderLabel: {
    color: '#666',
  },
  debugContainer: {
    padding: 8,
    backgroundColor: '#f8f8f8',
    borderRadius: 4,
    margin: 10,
  },
  debugText: {
    fontSize: 12,
    color: '#555',
  },
});

export default ImageUploadScreen; 