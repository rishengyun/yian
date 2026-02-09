import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Alert, ImageBackground, StatusBar, Image, Dimensions } from 'react-native';
import { router } from 'expo-router';
import authApi from '../../../src/api/auth';
import { useAppDispatch } from '../../../src/store/hooks';
import { setCredentials } from '../../../src/store/slices/authSlice';
import { LinearGradient } from 'expo-linear-gradient';
import { storage } from '../../../src/utils/storage';

// 获取屏幕尺寸
const { width, height } = Dimensions.get('window');

export default function PasswordLoginScreen() {
  const dispatch = useAppDispatch();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaImage, setCaptchaImage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCaptchaLoading, setIsCaptchaLoading] = useState(false);

  useEffect(() => {
    // 页面加载时获取验证码
    fetchCaptcha();
  }, []);

  // 监听屏幕尺寸变化
  useEffect(() => {
    const updateLayout = () => {
      const { width, height } = Dimensions.get('window');
      // 这里可以根据新的尺寸做一些额外处理
    };

    Dimensions.addEventListener('change', updateLayout);
    return () => {
      // 在React Native新版本中，需要手动移除事件监听器
      const dimensionsHandler = Dimensions.addEventListener('change', () => {});
      dimensionsHandler.remove();
    };
  }, []);

  const fetchCaptcha = async () => {
    try {
      setIsCaptchaLoading(true);
      const captchaResponse = await authApi.getCaptcha();
      if (captchaResponse.success && captchaResponse.data) {
        setCaptchaId(captchaResponse.data.captcha_id);
        setCaptchaImage(captchaResponse.data.image);
      } else {
        Alert.alert('获取验证码失败', '请稍后重试');
      }
    } catch (error) {
      Alert.alert('错误', '获取验证码失败');
    } finally {
      setIsCaptchaLoading(false);
    }
  };

  const refreshCaptcha = async () => {
    try {
      setIsCaptchaLoading(true);
      const captchaResponse = await authApi.getCaptcha();
      if (captchaResponse.success && captchaResponse.data) {
        setCaptchaId(captchaResponse.data.captcha_id);
        setCaptchaImage(captchaResponse.data.image);
      } else {
        Alert.alert('获取验证码失败', '请稍后重试');
      }
    } catch (error) {
      Alert.alert('错误', '获取验证码失败');
    } finally {
      setIsCaptchaLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await authApi.loginWithPassword({ 
        phone_number: phoneNumber, 
        password, 
        captcha_id: captchaId,
        captcha_code: captchaCode 
      });

      if (response.success && response.data) {
        // 保存token和用户信息
        await storage.setUserInfo(response.data.user_info);
        await storage.setToken(response.data.token);
        
        // 确保用户角色使用标准格式，转换为符合UserInfo的格式
        const userInfo = {
          id: response.data.user_info.phone_number, // 使用手机号作为ID
          phone: response.data.user_info.phone_number,
          name: response.data.user_info.name,
          avatar: response.data.user_info.avatar,
          role: response.data.user_info.role, // 使用标准格式的角色
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        // 更新Redux状态
        dispatch(setCredentials({
          token: response.data.token,
          user: userInfo
        }));
        
        // 跳转到首页
        router.replace('/tabs');
      } else {
        Alert.alert('登录失败', response.message || '请检查输入信息是否正确');
        refreshCaptcha();
      }
    } catch (error) {
      Alert.alert('错误', '登录失败，请稍后重试');
      refreshCaptcha();
    } finally {
      setIsLoading(false);
    }
  };

  const handleSmsLogin = () => {
    router.push('/auth/login');
  };

  const handleRegister = () => {
    router.push('/auth/register/step1');
  };

  const validateForm = () => {
    if (!phoneNumber || phoneNumber.length !== 11) {
      Alert.alert('提示', '请输入正确的手机号码');
      return false;
    }
    if (!password) {
      Alert.alert('提示', '请输入密码');
      return false;
    }
    if (!captchaCode) {
      Alert.alert('提示', '请输入图片验证码');
      return false;
    }
    return true;
  };

  return (
    <ImageBackground 
      source={require('../../../src/assets/images/family-silhouette.png')}
      style={styles.background}
      imageStyle={styles.backgroundImage}
    >
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.8)', 'rgba(255, 255, 255, 0.7)']}
        style={styles.gradient}
      >
        <SafeAreaView style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>颐安</Text>
            <Text style={styles.subtitle}>智能健康管家</Text>
          </View>

          <View style={styles.content}>
            <Text style={styles.loginText}>登录即享健康关怀</Text>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>手机号码</Text>
              <TextInput
                style={styles.input}
                placeholder="请输入手机号码"
                placeholderTextColor="#999"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                maxLength={11}
                editable={!isLoading}
              />

              <Text style={styles.label}>密码</Text>
              <TextInput
                style={styles.input}
                placeholder="请输入密码"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!isLoading}
              />

              <Text style={styles.label}>图片验证码</Text>
              <View style={styles.captchaContainer}>
                <TextInput
                  style={[styles.input, styles.captchaInput]}
                  placeholder="请输入验证码"
                  placeholderTextColor="#999"
                  value={captchaCode}
                  onChangeText={setCaptchaCode}
                  maxLength={4}
                  editable={!isLoading}
                />
                <TouchableOpacity
                  style={[styles.captchaButton, isCaptchaLoading && styles.disabledButton]}
                  onPress={refreshCaptcha}
                  disabled={isLoading || isCaptchaLoading}
                >
                  {captchaImage ? (
                    <Image
                      source={{ uri: captchaImage }}
                      style={styles.captchaImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={[styles.captchaImage, styles.captchaPlaceholder]}>
                      <Text style={styles.captchaPlaceholderText}>
                        {isCaptchaLoading ? '加载中...' : '点击获取'}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.loginButton, isLoading && styles.disabledButton]}
                onPress={handleLogin}
                disabled={isLoading}
              >
                <Text style={styles.loginButtonText}>
                  {isLoading ? '登录中...' : '密码登录'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSmsLogin}
                disabled={isLoading}
              >
                <Text style={[styles.smsLoginText, isLoading && styles.disabledText]}>
                  短信验证码登录
                </Text>
              </TouchableOpacity>

              <View style={styles.registerContainer}>
                <Text style={styles.registerHint}>首次使用？</Text>
                <TouchableOpacity onPress={handleRegister} disabled={isLoading}>
                  <Text style={[styles.registerLink, isLoading && styles.disabledText]}>
                    点击注册
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  backgroundImage: {
    opacity: 1.0,
    resizeMode: 'cover',
    width: '100%',
    height: '100%'
  },
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: width < 380 ? 16 : 20,
  },
  header: {
    position: 'absolute',
    top: height > 700 ? 60 : 40,
    left: 0,
    right: 0,
    padding: width < 380 ? 16 : 20,
    alignItems: 'center',
  },
  title: {
    fontSize: width < 380 ? 36 : 42,
    color: '#4CAF50',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: width < 380 ? 18 : 22,
    color: '#555',
    marginTop: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.05)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
    letterSpacing: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: width < 380 ? 16 : 20,
    marginTop: height > 700 ? 100 : 80,
  },
  loginText: {
    fontSize: width < 380 ? 18 : 20,
    textAlign: 'center',
    marginVertical: height > 700 ? 20 : 16,
    color: '#333',
    fontWeight: '500',
  },
  inputContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: width < 380 ? 20 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#f0f0f0'
  },
  label: {
    fontSize: width < 380 ? 14 : 16,
    marginBottom: 8,
    color: '#4CAF50',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    borderRadius: 12,
    padding: width < 380 ? 12 : 14,
    fontSize: width < 380 ? 14 : 16,
    marginBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    color: '#333',
    height: height > 700 ? 56 : 48,
  },
  captchaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  captchaInput: {
    flex: 1,
    marginRight: 12,
    marginBottom: 0,
  },
  captchaButton: {
    width: 100,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  captchaImage: {
    width: '100%',
    height: '100%',
  },
  captchaPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  captchaPlaceholderText: {
    fontSize: 12,
    color: '#666',
  },
  loginButton: {
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    padding: 16,
    borderRadius: 24,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  loginButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  smsLoginText: {
    color: '#4CAF50',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 16,
    fontWeight: '500',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  registerHint: {
    fontSize: 14,
    color: '#666',
  },
  registerLink: {
    fontSize: 14,
    color: '#4CAF50',
    marginLeft: 4,
    fontWeight: '500',
  },
  disabledButton: {
    opacity: 0.6,
  },
  disabledText: {
    opacity: 0.6,
  },
}); 