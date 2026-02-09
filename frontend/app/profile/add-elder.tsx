import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import userApi from '../../src/api/user';

export default function AddElder() {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validatePhoneNumber = (phone: string) => {
    const phoneRegex = /^1[3-9]\d{9}$/;
    return phoneRegex.test(phone);
  };

  const handleSubmit = async () => {
    if (!phoneNumber) {
      Alert.alert('提示', '请输入手机号码');
      return;
    }

    if (!validatePhoneNumber(phoneNumber)) {
      Alert.alert('提示', '请输入正确的手机号码格式');
      return;
    }

    setIsLoading(true);
    try {
      const response = await userApi.addFamilyMember({ phone_number: phoneNumber });
      if (response.success) {
        Alert.alert('成功', '添加家庭成员成功', [
          { text: '确定', onPress: () => router.back() }
        ]);
      }
    } catch (error) {
      console.error('添加家庭成员失败:', error);
      Alert.alert('错误', '添加家庭成员失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>老人手机号</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="请输入老人的手机号码"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              maxLength={11}
            />
          </View>
          <Text style={styles.tip}>请确保该手机号已注册本应用</Text>
        </View>
      </View>

      <TouchableOpacity 
        style={[styles.submitButton, !phoneNumber && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={!phoneNumber || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>确认添加</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  form: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e8e8e8',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#333',
  },
  tip: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  submitButton: {
    backgroundColor: '#52C873',
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
}); 