import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Stack } from 'expo-router';

export default function ChangePassword() {
  const router = useRouter();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('提示', '请填写所有密码字段');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('提示', '两次输入的新密码不一致');
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 20) {
      Alert.alert('提示', '密码长度需要在8-20位之间');
      return;
    }

    // TODO: 调用修改密码API
    Alert.alert('成功', '密码修改成功', [
      { text: '确定', onPress: () => router.back() }
    ]);
  };

  return (
    <>
      <Stack.Screen 
        options={{
          title: "修改密码",
          headerTitleStyle: {
            color: '#333',
          },
        }} 
      />
      <View style={styles.container}>
        <View style={styles.form}>
          {/* 原密码 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>原密码</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="请输入原密码"
                secureTextEntry={!showOldPassword}
                value={oldPassword}
                onChangeText={setOldPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowOldPassword(!showOldPassword)}
              >
                <MaterialIcons
                  name={showOldPassword ? 'visibility' : 'visibility-off'}
                  size={24}
                  color="#999"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* 新密码 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>新密码</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="请输入新密码"
                secureTextEntry={!showNewPassword}
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowNewPassword(!showNewPassword)}
              >
                <MaterialIcons
                  name={showNewPassword ? 'visibility' : 'visibility-off'}
                  size={24}
                  color="#999"
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.tip}>密码长度8-20位，包含字母和数字</Text>
          </View>

          {/* 确认新密码 */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>确认新密码</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="请再次输入新密码"
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <MaterialIcons
                  name={showConfirmPassword ? 'visibility' : 'visibility-off'}
                  size={24}
                  color="#999"
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 提交按钮 */}
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitText}>确认修改</Text>
        </TouchableOpacity>

        {/* 安全提示 */}
        <View style={styles.securityTip}>
          <MaterialIcons name="security" size={20} color="#999" />
          <Text style={styles.securityText}>为了账户安全，请勿与他人分享密码</Text>
        </View>
      </View>
    </>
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
  eyeButton: {
    padding: 8,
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
  submitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  securityTip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityText: {
    fontSize: 14,
    color: '#999',
    marginLeft: 8,
  },
}); 