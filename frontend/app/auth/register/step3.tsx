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
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import authApi from '../../../src/api/auth';
import { storage } from '../../../src/utils/storage';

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

interface RelativePhone {
  phone: string;
  isValid: boolean;
  isChecking: boolean;
  name?: string;
}

interface VerifyRelativeResponse {
  exists: boolean;
  name?: string;
  message?: string;
}

interface SetRoleResponse {
  token: string;
  user_info: {
    id: string;
    phone: string;
    name: string;
    role: 'elderly' | 'child';
    avatar?: string;
  };
  warning?: string;
}

export default function RegisterStep3Screen() {
  const params = useLocalSearchParams();
  const phoneNumber = params.phone_number as string;

  const [role, setRole] = useState<'elderly' | 'child'>('elderly');
  const [relativePhones, setRelativePhones] = useState<RelativePhone[]>([{ phone: '', isValid: false, isChecking: false }]);
  const [isLoading, setIsLoading] = useState(false);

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

  // 验证亲属手机号
  const verifyRelative = async (index: number) => {
    const relativePhone = relativePhones[index].phone;
    
    if (!relativePhone || relativePhone.length !== 11) {
      Alert.alert('提示', '请输入正确的手机号码');
      return;
    }

    // 更新验证状态
    const updatedPhones = [...relativePhones];
    updatedPhones[index].isChecking = true;
    setRelativePhones(updatedPhones);

    try {
      // 由于后端没有提供验证亲属手机号的接口，先模拟成功响应
      // 实际应用中需要添加对应的API调用
      setTimeout(() => {
        const newPhones = [...relativePhones];
        newPhones[index].isChecking = false;
        newPhones[index].isValid = true;
        newPhones[index].name = role === 'elderly' ? '模拟子女' : '模拟老人';
        setRelativePhones(newPhones);
        Alert.alert('验证成功', `已关联到${role === 'elderly' ? '子女' : '老人'}：${newPhones[index].name}`);
      }, 1000);
    } catch (error) {
      Alert.alert('错误', '验证失败，请稍后重试');
      
      const newPhones = [...relativePhones];
      newPhones[index].isChecking = false;
      newPhones[index].isValid = false;
      setRelativePhones(newPhones);
    }
  };

  // 添加更多亲属
  const addMoreRelative = () => {
    setRelativePhones([...relativePhones, { phone: '', isValid: false, isChecking: false }]);
  };

  // 移除亲属
  const removeRelative = (index: number) => {
    if (relativePhones.length <= 1) {
      return;
    }
    const newPhones = [...relativePhones];
    newPhones.splice(index, 1);
    setRelativePhones(newPhones);
  };

  // 处理手机号输入
  const handlePhoneChange = (text: string, index: number) => {
    const newPhones = [...relativePhones];
    newPhones[index].phone = text;
    newPhones[index].isValid = false; // 重置验证状态
    setRelativePhones(newPhones);
  };

  // 完成注册
  const handleFinish = async () => {
    if (!role) {
      Alert.alert('提示', '请选择您的身份');
      return;
    }

    // 验证是否至少有一个有效的老人手机号
    const hasValidRelative = relativePhones.some(item => item.isValid);
    if (!hasValidRelative) {
      Alert.alert('提示', '请至少验证一位亲属的手机号');
      return;
    }

    setIsLoading(true);
    try {
      // 获取第一个验证通过的老人手机号
      const validRelative = relativePhones.find(item => item.isValid);
      const validRelativePhone = validRelative?.phone || '';
      
      if (!validRelativePhone) {
        throw new Error('未找到有效的关联亲属手机号');
      }

      if (!phoneNumber) {
        throw new Error('缺少手机号参数，请返回上一步重试');
      }
      
      // 打印请求参数
      const requestData = {
        phone_number: phoneNumber,
        role: role,
        relative_phone: validRelativePhone
      };
      
      console.log('📤 注册第三步发送数据:', JSON.stringify(requestData, null, 2));
      
      const response = await authApi.registerStep3(requestData);
      
      console.log('📥 注册第三步响应结果:', JSON.stringify(response, null, 2));
      
      if (response.success) {
        // 注册成功后直接跳转到登录页面
        if (response.data && response.data.warning) {
          Alert.alert('注册成功', response.data.warning, [
            {
              text: '确定',
              onPress: () => router.replace('/auth/login')
            }
          ]);
        } else {
          Alert.alert('注册成功', '欢迎使用颐安!', [
            {
              text: '确定',
              onPress: () => router.replace('/auth/login')
            }
          ]);
        }
        
        // 添加自动跳转到登录页面
        setTimeout(() => {
          router.replace('/auth/login');
        }, 2000); // 2秒后自动跳转
      } else {
        console.error('⚠️ 注册失败:', response.message);
        Alert.alert('注册失败', response.message || '请稍后重试');
      }
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : '注册失败，请检查网络连接';
      console.error('❌ 注册错误:', errorMessage);
      console.error('❌ 错误详情:', error);
      
      // 显示详细错误信息
      if (error.response) {
        console.error('❌ 错误状态码:', error.response.status);
        console.error('❌ 错误数据:', JSON.stringify(error.response.data, null, 2));
        Alert.alert(
          '注册失败', 
          `错误状态码: ${error.response.status}\n错误信息: ${error.response.data?.message || errorMessage}`
        );
      } else {
        Alert.alert('错误', errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/auth/login')} style={styles.backButton}>
          <Text style={styles.backText}>返回登录</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>新用户注册</Text>
        <View style={styles.placeholder} />
      </View>

      <StepIndicator currentStep={3} />
      
      <ScrollView style={[styles.formContainer, { paddingHorizontal: width < 380 ? 16 : 24 }]}>
        <Text style={styles.title}>请选择您的身份</Text>
        <Text style={styles.subtitle}>选择身份以获得个性化服务</Text>
        
        <TouchableOpacity 
          style={[styles.roleCard, role === 'elderly' && styles.selectedRoleCard]}
          onPress={() => setRole('elderly')}
          disabled={isLoading}
        >
          <View style={styles.roleIconContainer}>
            <View style={[styles.roleIcon, role === 'elderly' && styles.selectedRoleIcon]}>
              <Text style={styles.roleIconText}>👴</Text>
            </View>
          </View>
          <View style={styles.roleTextContainer}>
            <Text style={styles.roleTitle}>我是老人</Text>
            <Text style={styles.roleDescription}>需要照护服务</Text>
          </View>
          <View style={styles.radioContainer}>
            <View style={styles.radioButton}>
              {role === 'elderly' && <View style={styles.radioButtonSelected} />}
            </View>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.roleCard, role === 'child' && styles.selectedRoleCard]}
          onPress={() => setRole('child')}
          disabled={isLoading}
        >
          <View style={styles.roleIconContainer}>
            <View style={[styles.roleIcon, role === 'child' && styles.selectedRoleIcon]}>
              <Text style={styles.roleIconText}>👨‍👩‍👧‍👦</Text>
            </View>
          </View>
          <View style={styles.roleTextContainer}>
            <Text style={styles.roleTitle}>我是子女</Text>
            <Text style={styles.roleDescription}>为家人寻找照护服务</Text>
          </View>
          <View style={styles.radioContainer}>
            <View style={styles.radioButton}>
              {role === 'child' && <View style={styles.radioButtonSelected} />}
            </View>
          </View>
        </TouchableOpacity>

        {/* 关联亲属手机号表单，无论选择哪个角色都显示 */}
        <View style={styles.relativeSection}>
          <Text style={styles.sectionTitle}>{role === 'elderly' ? '关联子女手机号' : '关联老人手机号'}</Text>
          
          {relativePhones.map((item, index) => (
            <View key={index} style={styles.relativeItem}>
              <View style={styles.phoneInputContainer}>
                <TextInput
                  style={[
                    styles.phoneInput, 
                    item.isValid && styles.validPhoneInput,
                    !item.isValid && item.phone.length === 11 && styles.invalidPhoneInput
                  ]}
                  placeholder="请输入手机号码"
                  value={item.phone}
                  onChangeText={(text) => handlePhoneChange(text, index)}
                  keyboardType="phone-pad"
                  maxLength={11}
                  editable={!isLoading && !item.isChecking}
                />
                
                <TouchableOpacity
                  style={[
                    styles.verifyButton,
                    (item.isChecking || isLoading || item.phone.length !== 11) && styles.disabledButton
                  ]}
                  onPress={() => verifyRelative(index)}
                  disabled={item.isChecking || isLoading || item.phone.length !== 11}
                >
                  {item.isChecking ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.verifyButtonText}>
                      {item.isValid ? '已验证' : '验证'}
                    </Text>
                  )}
                </TouchableOpacity>

                {relativePhones.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeRelative(index)}
                    disabled={isLoading}
                  >
                    <Text style={styles.removeButtonText}>-</Text>
                  </TouchableOpacity>
                )}
              </View>

              {item.isValid && item.name && (
                <Text style={styles.relativeName}>
                  {role === 'elderly' ? '子女姓名' : '老人姓名'}: {item.name}
                </Text>
              )}
            </View>
          ))}

          <TouchableOpacity
            style={[styles.addButton, isLoading && styles.disabledButton]}
            onPress={addMoreRelative}
            disabled={isLoading}
          >
            <Text style={styles.addButtonText}>{role === 'elderly' ? '+ 添加更多子女' : '+ 添加更多老人'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      
      <TouchableOpacity
        style={[styles.finishButton, isLoading && styles.disabledButton]}
        onPress={handleFinish}
        disabled={isLoading}
      >
        <Text style={styles.finishButtonText}>
          {isLoading ? '提交中...' : '下一步'}
        </Text>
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
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 20,
    padding: width < 380 ? 16 : 20,
    marginBottom: 16,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  selectedRoleCard: {
    borderColor: '#4CAF50',
    backgroundColor: '#f8fdf8',
    shadowColor: 'rgba(76, 175, 80, 0.3)',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
  },
  roleIconContainer: {
    marginRight: 20,
  },
  roleIcon: {
    width: width < 380 ? 50 : 60,
    height: width < 380 ? 50 : 60,
    borderRadius: width < 380 ? 25 : 30,
    backgroundColor: '#f1f1f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedRoleIcon: {
    backgroundColor: '#c8e6c9',
  },
  roleIconText: {
    fontSize: 28,
  },
  roleTextContainer: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  roleDescription: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  radioContainer: {
    marginLeft: 'auto',
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  radioButtonSelected: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#4CAF50',
  },
  relativeSection: {
    marginTop: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  relativeItem: {
    marginBottom: 16,
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  phoneInput: {
    flex: 1,
    height: height > 700 ? 56 : 48,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: width < 380 ? 14 : 16,
    backgroundColor: '#fff',
  },
  validPhoneInput: {
    borderColor: '#4CAF50',
  },
  invalidPhoneInput: {
    borderColor: '#e74c3c',
  },
  verifyButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingHorizontal: 20,
    height: height > 700 ? 56 : 48,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: width < 380 ? 80 : 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  removeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f1f1f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    fontSize: 20,
    color: '#e74c3c',
  },
  relativeName: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 8,
    marginLeft: 4,
  },
  addButton: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#4CAF50',
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#fff',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  addButtonText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '500',
  },
  finishButton: {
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
  finishButtonText: {
    color: '#fff',
    fontSize: width < 380 ? 16 : 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  disabledButton: {
    opacity: 0.6,
  },
}); 