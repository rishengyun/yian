import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView,
  ScrollView,
  Alert,
  StatusBar,
  Image,
  ActivityIndicator,
  Platform,
  Dimensions
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import authApi from '../../../src/api/auth';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';

// 获取屏幕尺寸
const { width, height } = Dimensions.get('window');

// 注册步骤组件
const StepIndicator = ({ currentStep }: { currentStep: number }) => {
  return (
    <View style={styles.stepContainer}>
      <View style={styles.step}>
        <View style={[styles.stepCircle, currentStep >= 1 && styles.activeStepCircle]}>
          <Text style={[styles.stepNumber, currentStep >= 1 && styles.activeStepNumber]}>1</Text>
        </View>
        <Text style={[styles.stepText, currentStep >= 1 && styles.activeStepText]}>验证手机</Text>
      </View>
      
      <View style={styles.stepLine} />
      
      <View style={styles.step}>
        <View style={[styles.stepCircle, currentStep >= 2 && styles.activeStepCircle]}>
          <Text style={[styles.stepNumber, currentStep >= 2 && styles.activeStepNumber]}>2</Text>
        </View>
        <Text style={[styles.stepText, currentStep >= 2 && styles.activeStepText]}>完善信息</Text>
      </View>
      
      <View style={styles.stepLine} />
      
      <View style={styles.step}>
        <View style={[styles.stepCircle, currentStep >= 3 && styles.activeStepCircle]}>
          <Text style={[styles.stepNumber, currentStep >= 3 && styles.activeStepNumber]}>3</Text>
        </View>
        <Text style={[styles.stepText, currentStep >= 3 && styles.activeStepText]}>身份绑定</Text>
      </View>
    </View>
  );
};

// 性别选择的类型
type Gender = 'male' | 'female' | '';

export default function RegisterStep2Screen() {
  const params = useLocalSearchParams();
  const phoneNumber = params.phone_number as string;
  
  // 个人信息字段
  const [username, setUsername] = useState('');
  const [realName, setRealName] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [gender, setGender] = useState<Gender>('');
  const [birthdate, setBirthdate] = useState<Date>(new Date(1950, 0, 1));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // 日期选择器状态
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // 格式化日期显示
  const formatDate = (date: Date) => {
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
  };
  
  // 处理日期变更
  const onDateChange = (event: any, selectedDate?: Date) => {
    // Android日期选择器在选择后会自动关闭，iOS不会
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    
    // 当用户选择了日期时更新状态
    if (selectedDate) {
      setBirthdate(selectedDate);
    }
  };
  
  // 用于iOS，关闭日期选择器
  const closeDatePicker = () => {
    setShowDatePicker(false);
  };
  
  // 选择头像
  const pickImage = async () => {
    // 请求权限
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('错误', '需要访问相册权限来选择头像');
      return;
    }
    
    // 打开图片选择器
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    
    if (!result.canceled && result.assets && result.assets.length > 0) {
      // 获取选中的图片
      const imageUri = result.assets[0].uri;
      // 如果有base64数据，直接使用；否则用URI
      const base64 = result.assets[0].base64;
      
      if (base64) {
        setAvatar(`data:image/jpeg;base64,${base64}`);
      } else {
        setAvatar(imageUri);
      }
    }
  };
  
  // 表单验证
  const validateForm = () => {
    if (!username.trim()) {
      Alert.alert('提示', '请输入用户名');
      return false;
    }
    
    if (!realName.trim()) {
      Alert.alert('提示', '请输入真实姓名');
      return false;
    }
    
    if (!gender) {
      Alert.alert('提示', '请选择性别');
      return false;
    }

    if (!password) {
      Alert.alert('提示', '请设置密码');
      return false;
    }

    if (password.length < 6) {
      Alert.alert('提示', '密码长度至少为6位');
      return false;
    }

    if (password !== confirmPassword) {
      Alert.alert('提示', '两次输入密码不一致');
      return false;
    }
    
    return true;
  };
  
  // 提交信息
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    
    try {
      if (!phoneNumber) {
        Alert.alert('错误', '缺少手机号参数，请返回上一步重试');
        return;
      }
      
      const response = await authApi.registerStep2({
        phone_number: phoneNumber,
        name: `${username}(${realName})`,
        avatar: avatar || '',
        gender: gender,
        birthday: formatDate(birthdate),
        password: password
      });
      
      if (response.success) {
        // 前往下一步，并传递手机号参数
        router.push({
          pathname: '/auth/register/step3',
          params: { phone_number: phoneNumber }
        });
      } else {
        Alert.alert('错误', response.message || '信息提交失败，请稍后重试');
      }
    } catch (error) {
      console.error('注册第二步失败:', error);
      Alert.alert('错误', '提交失败，请检查网络连接');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleBack = () => {
    router.back();
  };
  
  // 监听屏幕尺寸变化
  useEffect(() => {
    const updateLayout = () => {
      const { width, height } = Dimensions.get('window');
      // 可以在这里根据新尺寸添加处理逻辑
    };

    Dimensions.addEventListener('change', updateLayout);
    return () => {
      const dimensionsHandler = Dimensions.addEventListener('change', () => {});
      dimensionsHandler.remove();
    };
  }, []);
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>新用户注册</Text>
        <View style={styles.placeholder} />
      </View>
      
      <StepIndicator currentStep={2} />
      
      <ScrollView style={[styles.formContainer, { paddingHorizontal: width < 380 ? 16 : 24 }]}>
        <Text style={styles.title}>完善个人信息</Text>
        <Text style={styles.subtitle}>让我们更好地为您提供服务</Text>
        
        {/* 头像选择 */}
        <View style={styles.avatarContainer}>
          <TouchableOpacity onPress={pickImage} style={styles.avatarWrapper}>
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <MaterialIcons name="person" size={50} color="#888" />
              </View>
            )}
            <View style={styles.avatarEditIcon}>
              <MaterialIcons name="edit" size={16} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarText}>
            {avatar ? '点击更换头像' : '点击上传头像'}
          </Text>
        </View>
        
        {/* 用户名 */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>用户名</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入您的用户名"
            value={username}
            onChangeText={setUsername}
            maxLength={20}
            editable={!isLoading}
          />
        </View>
        
        {/* 真实姓名 */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>真实姓名</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入您的真实姓名"
            value={realName}
            onChangeText={setRealName}
            maxLength={20}
            editable={!isLoading}
          />
        </View>
        
        {/* 性别选择 */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>性别</Text>
          <View style={styles.genderContainer}>
            <TouchableOpacity
              style={[
                styles.genderOption,
                gender === 'male' && styles.genderOptionSelected
              ]}
              onPress={() => setGender('male')}
              disabled={isLoading}
            >
              <Text style={[
                styles.genderText,
                gender === 'male' && styles.genderTextSelected
              ]}>男</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.genderOption,
                gender === 'female' && styles.genderOptionSelected
              ]}
              onPress={() => setGender('female')}
              disabled={isLoading}
            >
              <Text style={[
                styles.genderText,
                gender === 'female' && styles.genderTextSelected
              ]}>女</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* 生日选择 */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>出生日期</Text>
          <TouchableOpacity
            style={styles.datePickerButton}
            onPress={() => setShowDatePicker(true)}
            disabled={isLoading}
          >
            <Text style={styles.dateText}>{formatDate(birthdate)}</Text>
            <MaterialIcons name="calendar-today" size={20} color="#888" />
          </TouchableOpacity>
        </View>
        
        {/* 密码输入 */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>密码</Text>
          <TextInput
            style={styles.input}
            placeholder="请设置您的登录密码（至少6位）"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!isLoading}
          />
        </View>

        {/* 确认密码 */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>确认密码</Text>
          <TextInput
            style={styles.input}
            placeholder="请再次输入密码"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            editable={!isLoading}
          />
        </View>
        
        {showDatePicker && (
          <>
            {Platform.OS === 'ios' && (
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={closeDatePicker}>
                  <Text style={styles.datePickerDoneButton}>完成</Text>
                </TouchableOpacity>
              </View>
            )}
            <DateTimePicker
              value={birthdate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onDateChange}
              maximumDate={new Date()}
              minimumDate={new Date(1920, 0, 1)}
              style={{ width: '100%' }}
            />
          </>
        )}
      </ScrollView>
      
      <TouchableOpacity
        style={[styles.submitButton, isLoading && styles.disabledButton]}
        onPress={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>下一步</Text>
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: width < 380 ? 16 : 24,
    paddingVertical: height > 700 ? 16 : 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 4,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 16,
    color: '#4CAF50',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 70,
  },
  stepContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 24,
  },
  step: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  activeStepCircle: {
    backgroundColor: '#4CAF50',
    shadowColor: 'rgba(76, 175, 80, 0.4)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  stepNumber: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  activeStepNumber: {
    color: '#fff',
  },
  stepText: {
    fontSize: 14,
    color: '#95a5a6',
    textAlign: 'center',
  },
  activeStepText: {
    color: '#4CAF50',
    fontWeight: '500',
  },
  stepLine: {
    width: 50,
    height: 2,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 5,
  },
  formContainer: {
    flex: 1,
    paddingTop: height > 700 ? 16 : 12,
  },
  title: {
    fontSize: width < 380 ? 22 : 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: width < 380 ? 14 : 16,
    color: '#7f8c8d',
    marginBottom: height > 700 ? 32 : 24,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: height > 700 ? 32 : 24,
  },
  avatarWrapper: {
    position: 'relative',
    width: width < 380 ? 100 : 120,
    height: width < 380 ? 100 : 120,
    borderRadius: width < 380 ? 50 : 60,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  avatar: {
    width: width < 380 ? 100 : 120,
    height: width < 380 ? 100 : 120,
    borderRadius: width < 380 ? 50 : 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f1f1f1',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  avatarEditIcon: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  avatarText: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  inputContainer: {
    marginBottom: height > 700 ? 24 : 20,
  },
  label: {
    fontSize: 16,
    color: '#4CAF50',
    marginBottom: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  input: {
    height: height > 700 ? 56 : 48,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: width < 380 ? 14 : 16,
    backgroundColor: '#fff',
  },
  genderContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 16,
  },
  genderOption: {
    width: 100,
    height: 48,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  genderOptionSelected: {
    borderColor: '#4CAF50',
    backgroundColor: '#f1f8e9',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  genderText: {
    fontSize: 16,
    color: '#7f8c8d',
  },
  genderTextSelected: {
    color: '#4CAF50',
    fontWeight: '500',
  },
  datePickerButton: {
    height: height > 700 ? 56 : 48,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  dateText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
  },
  datePickerDoneButton: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 24,
    height: height > 700 ? 56 : 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: width < 380 ? 16 : 24,
    marginBottom: height > 700 ? 24 : 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: width < 380 ? 16 : 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  disabledButton: {
    opacity: 0.6,
  },
}); 