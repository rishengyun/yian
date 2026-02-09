import React, { useState, useCallback, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView, 
  Alert,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { router } from 'expo-router';
import authApi from '../../../src/api/auth';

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

export default function RegisterStep1Screen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [countryCode, setCountryCode] = useState('+86');
  
  // 处理倒计时
  const startCountdown = useCallback(() => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const handleSendCode = async () => {
    if (!phoneNumber || phoneNumber.length !== 11) {
      Alert.alert('提示', '请输入正确的手机号码');
      return;
    }

    try {
      setIsLoading(true);
      const response = await authApi.sendSmsCode(phoneNumber);
      if (response.success) {
        Alert.alert('提示', '验证码已发送，请注意查收');
        startCountdown();
      } else {
        Alert.alert('发送失败', '发送验证码失败，请稍后重试');
      }
    } catch (error) {
      Alert.alert('错误', '发送验证码失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNextStep = async () => {
    if (!phoneNumber || phoneNumber.length !== 11) {
      Alert.alert('提示', '请输入正确的手机号码');
      return;
    }
    if (!verificationCode) {
      Alert.alert('提示', '请输入验证码');
      return;
    }

    try {
      setIsLoading(true);
      const response = await authApi.registerStep1(phoneNumber, verificationCode);
      
      if (response.success) {
        router.push({
          pathname: '/auth/register/step2',
          params: { phone_number: phoneNumber }
        });
      } else {
        Alert.alert('验证失败', response.message || '验证码错误，请重新输入');
      }
    } catch (error) {
      console.error('验证失败:', error);
      Alert.alert('错误', '验证失败，请稍后重试');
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

      <StepIndicator currentStep={1} />
      
      <ScrollView style={[styles.formContainer, { paddingHorizontal: width < 380 ? 16 : 24 }]}>
        <Text style={styles.title}>验证手机号</Text>
        <Text style={styles.subtitle}>请输入您的手机号码</Text>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>手机号码</Text>
            <View style={styles.phoneInput}>
              <TouchableOpacity 
                style={styles.countryCode}
                onPress={() => {
                  // TODO: 选择国家代码
                }}
              >
                <Text style={styles.countryCodeText}>{countryCode}</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.input}
                placeholder="请输入手机号码"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                maxLength={11}
                editable={!isLoading}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>验证码</Text>
            <View style={styles.verificationInput}>
              <TextInput
                style={[styles.input, styles.verificationCodeInput]}
                placeholder="请输入验证码"
                keyboardType="number-pad"
                value={verificationCode}
                onChangeText={setVerificationCode}
                maxLength={6}
                editable={!isLoading}
              />
              <TouchableOpacity
                style={[styles.sendCodeButton, countdown > 0 && styles.sendCodeButtonDisabled]}
                onPress={handleSendCode}
                disabled={countdown > 0 || isLoading}
              >
                <Text style={[styles.sendCodeText, countdown > 0 && styles.sendCodeTextDisabled]}>
                  {countdown > 0 ? `${countdown}s` : '获取验证码'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <TouchableOpacity
        style={[styles.submitButton, isLoading && styles.disabledButton]}
        onPress={handleNextStep}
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
  form: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: width < 380 ? 20 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#f5f5f5'
  },
  inputGroup: {
    marginBottom: height > 700 ? 24 : 20,
  },
  label: {
    fontSize: 16,
    color: '#4CAF50',
    marginBottom: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  phoneInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  countryCode: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRightWidth: 1,
    borderRightColor: '#e0e0e0',
  },
  countryCodeText: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '500',
  },
  input: {
    flex: 1,
    height: height > 700 ? 52 : 48,
    paddingHorizontal: 16,
    fontSize: width < 380 ? 14 : 16,
    color: '#2c3e50',
  },
  verificationInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  verificationCodeInput: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  sendCodeButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingHorizontal: 20,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sendCodeButtonDisabled: {
    backgroundColor: '#bdc3c7',
  },
  sendCodeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  sendCodeTextDisabled: {
    color: '#ecf0f1',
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