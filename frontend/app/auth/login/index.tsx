import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Alert, ImageBackground, StatusBar, Image, Dimensions } from 'react-native';
import { router } from 'expo-router';
import authApi from '../../../src/api/auth';
import { storage } from '../../../src/utils/storage';
import { ApiResponse, LoginResponse, ExtendedUserInfo } from '../../../src/types';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../../src/contexts/AuthContext';

// 获取屏幕尺寸
const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const { login } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordLogin, setIsPasswordLogin] = useState(false);
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaImage, setCaptchaImage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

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

  const handleLogin = async () => {
    try {
      let response;
      if (isPasswordLogin) {
        response = await authApi.loginWithPassword({
          phone_number: phoneNumber,
          password,
          captcha_id: captchaId,
          captcha_code: captchaCode
        });
      } else {
        response = await authApi.loginWithSms(phoneNumber, code);
      }

      if (response.success && response.data) {
        // 将API返回的用户信息转换为存储所需的格式
        const userInfo = {
          id: response.data.user_info.phone_number, // 临时使用手机号作为ID
          phone: response.data.user_info.phone_number,
          name: response.data.user_info.name,
          avatar: response.data.user_info.avatar,
          role: response.data.user_info.role, // 保持原始角色名称
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        // 保存用户信息到存储
        await storage.setUserInfo(userInfo);
        await storage.setToken(response.data.token);
        
        // 使用标准化的角色名称 (不再转换)
        // 使用AuthContext的login方法设置身份验证状态
        await login(response.data.token, {
          phone_number: response.data.user_info.phone_number,
          name: response.data.user_info.name,
          avatar: response.data.user_info.avatar || '',
          gender: response.data.user_info.gender || '',
          birthday: response.data.user_info.birthday || '',
          role: response.data.user_info.role // 直接使用API返回的角色
        });
        
        // 重定向到主界面
        router.replace('/tabs');
      }
    } catch (error) {
      console.error('Login failed:', error);
      Alert.alert('登录失败', '请检查您的账号和密码是否正确');
    }
  };

  const handleGetCaptcha = async () => {
    try {
      const response = await authApi.getCaptcha();
      if (response.success && response.data) {
        setCaptchaId(response.data.captcha_id);
        setCaptchaImage(response.data.image);
      }
    } catch (error) {
      console.error('Failed to get captcha:', error);
    }
  };

  const handleSendSmsCode = async () => {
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
      console.error('Failed to send SMS code:', error);
      Alert.alert('错误', '发送验证码失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordLogin = () => {
    router.push('/auth/login/password');
  };

  const handleRegister = () => {
    router.push('/auth/register/step1');
  };

  // 监听屏幕尺寸变化（竖屏/横屏切换）
  useEffect(() => {
    const updateLayout = () => {
      const { width, height } = Dimensions.get('window');
      // 这里可以根据新的尺寸做一些额外处理
    };

    Dimensions.addEventListener('change', updateLayout);
    return () => {
      // 在React Native新版本中，需要手动移除事件监听器
      // 对于老版本可能会有差异，可以根据实际情况调整
      const dimensionsHandler = Dimensions.addEventListener('change', () => {});
      dimensionsHandler.remove();
    };
  }, []);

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

              {isPasswordLogin ? (
                <>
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
                  <View style={styles.captchaContainer}>
                    <TextInput
                      style={styles.captchaInput}
                      placeholder="请输入验证码"
                      placeholderTextColor="#999"
                      value={captchaCode}
                      onChangeText={setCaptchaCode}
                      keyboardType="number-pad"
                      maxLength={6}
                      editable={!isLoading}
                    />
                    <TouchableOpacity
                      style={[
                        styles.sendCodeButton,
                        (isLoading || countdown > 0) && styles.disabledButton
                      ]}
                      onPress={handleGetCaptcha}
                      disabled={isLoading || countdown > 0}
                    >
                      <Text style={styles.sendCodeText}>
                        {countdown > 0 ? `${countdown}秒后重试` : '获取验证码'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.label}>验证码</Text>
                  <View style={styles.codeContainer}>
                    <TextInput
                      style={styles.codeInput}
                      placeholder="请输入验证码"
                      placeholderTextColor="#999"
                      value={code}
                      onChangeText={setCode}
                      keyboardType="number-pad"
                      maxLength={6}
                      editable={!isLoading}
                    />
                    <TouchableOpacity
                      style={[
                        styles.sendCodeButton,
                        (isLoading || countdown > 0) && styles.disabledButton
                      ]}
                      onPress={handleSendSmsCode}
                      disabled={isLoading || countdown > 0}
                    >
                      <Text style={styles.sendCodeText}>
                        {countdown > 0 ? `${countdown}秒后重试` : '获取验证码'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              <TouchableOpacity
                style={[styles.loginButton, isLoading && styles.disabledButton]}
                onPress={handleLogin}
                disabled={isLoading}
              >
                <Text style={styles.loginButtonText}>
                  {isLoading ? '登录中...' : '登录'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handlePasswordLogin}
                disabled={isLoading}
              >
                <Text style={[styles.passwordLoginText, isLoading && styles.disabledText]}>
                  密码登录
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
    opacity: 0.3,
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
    paddingHorizontal: width < 380 ? 16 : 20, // 较小屏幕使用更小的内边距
  },
  header: {
    position: 'absolute',
    top: height > 700 ? 60 : 40, // 较小屏幕上较小的顶部间距
    left: 0,
    right: 0,
    padding: width < 380 ? 16 : 20,
    alignItems: 'center',
  },
  title: {
    fontSize: width < 380 ? 36 : 42, // 较小屏幕使用较小的字体大小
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
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  codeInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#333',
    marginRight: 12,
  },
  sendCodeButton: {
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    padding: 14,
    borderRadius: 12,
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sendCodeText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '500',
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
  passwordLoginText: {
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
  captchaContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  captchaInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#333',
    marginRight: 10,
  },
  captchaImage: {
    width: 100,
    height: 50,
    borderRadius: 8,
  },
}); 