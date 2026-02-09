import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons, AntDesign } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { CustomDateTimePicker } from '@/src/components/common/DateTimePicker';
import medicationApi from '@/src/api/medication';
import { MedicationFormData, MedicationItem, ApiResponse, ImageUploadResponse } from '@/src/types';

// 单位选项
const UNITS = ['片', '粒', '毫克', '毫升', '勺'];

export default function EditMedicationScreen() {
  // 获取路由参数
  const params = useLocalSearchParams();
  const id = params.id as string;

  // 表单状态
  const [medicationName, setMedicationName] = useState('');
  const [dosage, setDosage] = useState('');
  const [unit, setUnit] = useState('片');
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [times, setTimes] = useState<string[]>(['08:00']);
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)); // 默认一个月
  
  // 日期选择器状态
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [currentTimeIndex, setCurrentTimeIndex] = useState<number | null>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  // 加载状态
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // 获取药品信息
  useEffect(() => {
    if (id) {
      const fetchMedication = async () => {
        try {
          const response = await medicationApi.getMedicationById(id);
          if (response.success && response.data) {
            const medication = response.data;
            setMedicationName(medication.medication_name);
            setDosage(medication.dosage.toString());
            setUnit(medication.unit);
            setTimes(medication.times);
            setStartDate(new Date(medication.start_date));
            setEndDate(new Date(medication.end_date));
            setImageUrl(medication.image_url || null);
          }
        } catch (error) {
          console.error('获取药品信息失败:', error);
          Alert.alert('错误', '获取药品信息失败，请重试');
        } finally {
          setIsInitialLoading(false);
        }
      };
      fetchMedication();
    }
  }, [id]);

  const handleImagePick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      setImageUrl(result.assets[0].uri);
      // 将图片转换为 base64
      const response = await fetch(result.assets[0].uri);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = () => {
        const base64data = reader.result as string;
        setImageData(base64data.split(',')[1]);
      };
      reader.readAsDataURL(blob);
    }
  };

  const handleAddTime = () => {
    setTimes([...times, '12:00']);
    setCurrentTimeIndex(times.length);
    setShowTimePicker(true);
  };

  const handleEditTime = (index: number) => {
    setCurrentTimeIndex(index);
    setShowTimePicker(true);
  };

  const handleRemoveTime = (index: number) => {
    setTimes(times.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!medicationName.trim()) {
      Alert.alert('提示', '请输入药品名称');
      return;
    }

    if (!dosage.trim()) {
      Alert.alert('提示', '请输入用药剂量');
      return;
    }

    if (times.length === 0) {
      Alert.alert('提示', '请至少添加一个用药时间');
      return;
    }

    setIsLoading(true);

    try {
      let imageDataUrl = imageUrl;
      if (imageData) {
        const uploadResponse = await medicationApi.uploadImage({
          image: imageData,
          type: 'medication',
        });
        if (uploadResponse.success && uploadResponse.data) {
          imageDataUrl = uploadResponse.data.url;
        }
      }

      const medicationData: MedicationFormData = {
        medication_name: medicationName,
        dosage: parseFloat(dosage),
        unit,
        times,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        image_data: imageDataUrl || undefined
      };

      const response = await medicationApi.updateMedication(id, medicationData);
      if (response.success) {
        Alert.alert('成功', '修改成功', [
          {
            text: '确定',
            onPress: () => router.back(),
          },
        ]);
      } else {
        Alert.alert('错误', response.message || '保存失败，请重试');
      }
    } catch (error) {
      Alert.alert('错误', '保存失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  if (isInitialLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <AntDesign name="left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>修改用药提醒</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.imageUpload} onPress={handleImagePick}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.medicationImage} />
          ) : (
            <>
              <Ionicons name="camera-outline" size={32} color="#666" />
              <Text style={styles.uploadText}>添加药品图片</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.formGroup}>
          <Text style={styles.label}>药品名称</Text>
          <TextInput
            style={styles.input}
            value={medicationName}
            onChangeText={setMedicationName}
            placeholder="请输入药品名称"
            placeholderTextColor="#999"
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>用药剂量</Text>
          <View style={styles.dosageContainer}>
            <TextInput
              style={[styles.input, styles.dosageInput]}
              value={dosage}
              onChangeText={setDosage}
              placeholder="请输入剂量"
              placeholderTextColor="#999"
              keyboardType="decimal-pad"
            />
            <TouchableOpacity
              style={styles.unitSelector}
              onPress={() => setShowUnitPicker(!showUnitPicker)}
            >
              <Text style={styles.unitText}>{unit}</Text>
              <AntDesign name="down" size={16} color="#666" />
            </TouchableOpacity>
          </View>
          {showUnitPicker && (
            <View style={styles.unitPickerContainer}>
              {UNITS.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.unitOption,
                    item === unit && styles.selectedUnitOption,
                  ]}
                  onPress={() => {
                    setUnit(item);
                    setShowUnitPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.unitOptionText,
                      item === unit && styles.selectedUnitOptionText,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>用药时间</Text>
          <View style={styles.timeList}>
            {times.map((time, index) => (
              <View key={index} style={styles.timeItem}>
                <TouchableOpacity
                  style={styles.timeButton}
                  onPress={() => handleEditTime(index)}
                >
                  <Ionicons name="time-outline" size={20} color="#666" />
                  <Text style={styles.timeText}>{time}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleRemoveTime(index)}
                >
                  <AntDesign name="close" size={20} color="#999" />
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity style={styles.addTimeButton} onPress={handleAddTime}>
              <AntDesign name="plus" size={20} color="#4CAF50" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>用药持续时间</Text>
          <View style={styles.dateContainer}>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => setShowStartDatePicker(true)}
            >
              <Text style={styles.dateText}>
                {startDate.toLocaleDateString('zh-CN')}
              </Text>
              <Ionicons name="calendar-outline" size={20} color="#666" />
            </TouchableOpacity>

            <Text style={styles.dateSeperator}>至</Text>

            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => setShowEndDatePicker(true)}
            >
              <Text style={styles.dateText}>
                {endDate.toLocaleDateString('zh-CN')}
              </Text>
              <Ionicons name="calendar-outline" size={20} color="#666" />
            </TouchableOpacity>
          </View>
        </View>

        {/* 日期选择器 */}
        <CustomDateTimePicker
          visible={showStartDatePicker}
          value={startDate}
          mode="date"
          minimumDate={new Date()}
          onClose={() => setShowStartDatePicker(false)}
          onChange={(date) => {
            setStartDate(date);
            if (date > endDate) {
              setEndDate(date);
            }
          }}
        />

        <CustomDateTimePicker
          visible={showEndDatePicker}
          value={endDate}
          mode="date"
          minimumDate={startDate}
          onClose={() => setShowEndDatePicker(false)}
          onChange={setEndDate}
        />

        {/* 时间选择器 */}
        {currentTimeIndex !== null && (
          <CustomDateTimePicker
            visible={showTimePicker}
            value={(() => {
              if (times[currentTimeIndex]) {
                const [hours, minutes] = times[currentTimeIndex].split(':').map(Number);
                const date = new Date();
                date.setHours(hours);
                date.setMinutes(minutes);
                return date;
              }
              return new Date();
            })()}
            mode="time"
            minuteInterval={30}
            onClose={() => {
              setShowTimePicker(false);
              setCurrentTimeIndex(null);
            }}
            onChange={(date) => {
              const timeString = date.toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              });
              const newTimes = [...times];
              newTimes[currentTimeIndex] = timeString;
              setTimes(newTimes);
            }}
          />
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.submitButton, isLoading && styles.disabledButton]}
        onPress={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.submitButtonText}>保存修改</Text>
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  imageUpload: {
    width: 120,
    height: 120,
    borderRadius: 8,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    alignSelf: 'center',
  },
  medicationImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  uploadText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16,
  },
  dosageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dosageInput: {
    flex: 1,
    marginRight: 12,
  },
  unitSelector: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    width: 100,
    justifyContent: 'space-between',
  },
  unitText: {
    fontSize: 16,
    color: '#333',
  },
  unitPickerContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginTop: 8,
    padding: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  unitOption: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  selectedUnitOption: {
    backgroundColor: '#E8F5E9',
  },
  unitOptionText: {
    fontSize: 16,
    color: '#333',
  },
  selectedUnitOptionText: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  timeList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  timeItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeButton: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
  },
  removeButton: {
    padding: 8,
    marginLeft: 4,
  },
  addTimeButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: 16,
    color: '#333',
  },
  dateSeperator: {
    marginHorizontal: 10,
    fontSize: 16,
    color: '#666',
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 8,
    paddingVertical: 15,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
}); 