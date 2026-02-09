import React, { useState } from 'react';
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
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { CustomDateTimePicker } from '@/src/components/common/DateTimePicker';
import DateTimePicker from '@react-native-community/datetimepicker';
import medicationApi from '../../src/api/medication';
import { MedicationFormData } from '../../src/types';

interface TimeSlot {
  id: string;
  time: string;
}

const AddMedication = () => {
  const [image, setImage] = useState<string | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);
  const [medicineName, setMedicineName] = useState('');
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [dosage, setDosage] = useState('');
  const [unit, setUnit] = useState('片');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleImagePick = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true, // 直接获取base64格式的图片数据
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
      // 直接使用base64编码的图片数据，而不是转换为File对象
      // 这样可以直接将图片数据与药品信息一起提交，避免创建两条记录
      setImageData(result.assets[0].base64 || null);
    }
  };

  const handleAddTime = () => {
    setShowTimePicker(true);
    setSelectedTime(new Date());
  };

  const handleTimeChange = (selectedTime: Date) => {
    const timeString = selectedTime.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    
    if (!timeSlots.find(slot => slot.time === timeString)) {
      setTimeSlots([
        ...timeSlots,
        {
          id: Math.random().toString(),
          time: timeString,
        },
      ]);
    }
  };

  const removeTimeSlot = (id: string) => {
    setTimeSlots(timeSlots.filter(slot => slot.id !== id));
  };

  const validateForm = (): boolean => {
    if (!medicineName.trim()) {
      Alert.alert('错误', '请输入药品名称');
      return false;
    }
    if (timeSlots.length === 0) {
      Alert.alert('错误', '请至少添加一个用药时间');
      return false;
    }
    if (!dosage.trim()) {
      Alert.alert('错误', '请输入用药剂量');
      return false;
    }
    if (startDate > endDate) {
      Alert.alert('错误', '结束日期不能早于开始日期');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const medicationData: MedicationFormData = {
        medication_name: medicineName,
        dosage: parseFloat(dosage),
        unit,
        times: timeSlots.map(slot => slot.time),
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        image_data: imageData || undefined
      };

      const response = await medicationApi.addMedication(medicationData);
      if (response.success) {
        Alert.alert('成功', '添加用药提醒成功');
        router.back();
      } else {
        Alert.alert('错误', response.data?.message || '添加用药提醒失败');
      }
    } catch (error) {
      console.error('添加用药提醒失败:', error);
      Alert.alert('错误', '添加用药提醒失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        {/* 药品图片 */}
        <TouchableOpacity style={styles.imageUpload} onPress={handleImagePick}>
          {image ? (
            <Image source={{ uri: image }} style={styles.medicineImage} />
          ) : (
            <>
              <MaterialIcons name="camera-alt" size={32} color="#52C873" />
              <Text style={styles.uploadText}>添加药品图片</Text>
            </>
          )}
        </TouchableOpacity>

        {/* 药品名称 */}
        <Text style={styles.label}>药品名称</Text>
        <TextInput
          style={styles.input}
          placeholder="请输入药品名称"
          value={medicineName}
          onChangeText={setMedicineName}
        />

        {/* 用药时间 */}
        <Text style={styles.label}>每日用药时间</Text>
        <View style={styles.timeSlotContainer}>
          {timeSlots.map(slot => (
            <View key={slot.id} style={styles.timeSlot}>
              <Text style={styles.timeText}>{slot.time}</Text>
              <TouchableOpacity
                onPress={() => removeTimeSlot(slot.id)}
                style={styles.removeButton}
              >
                <MaterialIcons name="close" size={20} color="#999" />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.addTimeButton} onPress={handleAddTime}>
            <MaterialIcons name="add" size={24} color="#52C873" />
          </TouchableOpacity>
        </View>

        <CustomDateTimePicker
          visible={showTimePicker}
          value={selectedTime}
          mode="time"
          minuteInterval={30}
          onClose={() => setShowTimePicker(false)}
          onChange={handleTimeChange}
        />

        {/* 用药剂量 */}
        <Text style={styles.label}>每次用量</Text>
        <View style={styles.dosageContainer}>
          <TextInput
            style={[styles.input, styles.dosageInput]}
            placeholder="请输入用量"
            value={dosage}
            onChangeText={setDosage}
            keyboardType="numeric"
          />
          <TouchableOpacity style={styles.unitSelector}>
            <Text style={styles.unitText}>{unit}</Text>
            <MaterialIcons name="arrow-drop-down" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        {/* 用药持续时间 */}
        <Text style={styles.label}>用药持续时间</Text>
        <View style={styles.dateContainer}>
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowStartDatePicker(true)}
          >
            <Text style={styles.dateText}>
              {startDate.toLocaleDateString('zh-CN')}
            </Text>
            <MaterialIcons name="calendar-today" size={20} color="#666" />
          </TouchableOpacity>
          
          <Text style={styles.dateSeperator}>至</Text>
          
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowEndDatePicker(true)}
          >
            <Text style={styles.dateText}>
              {endDate.toLocaleDateString('zh-CN')}
            </Text>
            <MaterialIcons name="calendar-today" size={20} color="#666" />
          </TouchableOpacity>
        </View>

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

        {/* 提交按钮 */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? '提交中...' : '提交'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
    marginBottom: 20,
    alignSelf: 'center',
  },
  medicineImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  uploadText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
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
    marginBottom: 20,
  },
  timeSlotContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  timeSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  timeText: {
    fontSize: 14,
    color: '#333',
    marginRight: 4,
  },
  removeButton: {
    padding: 2,
  },
  addTimeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dosageContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  dosageInput: {
    flex: 1,
    marginBottom: 0,
    marginRight: 10,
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
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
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
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default AddMedication; 