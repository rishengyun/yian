import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@components/Button';
import { Text } from '@components/Text';

export default function OnboardingStep3() {
  const router = useRouter();

  const handleUserTypeSelection = (isElderly: boolean) => {
    // 根据用户类型跳转到不同页面
    if (isElderly) {
      router.replace('/tabs');  // 老人用户跳转到首页
    } else {
      router.replace('/tabs/consultation-record');  // 子女用户跳转到问诊记录页
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>选择您的身份</Text>
        <Text style={styles.description}>
          为了给您提供更好的服务，请选择您的身份类型
        </Text>
      </View>
      
      <View style={styles.buttonGroup}>
        <Button
          title="我是老年人"
          onPress={() => handleUserTypeSelection(true)}
          style={[styles.button, styles.elderlyButton]}
        />
        <Button
          title="我是子女"
          onPress={() => handleUserTypeSelection(false)}
          style={[styles.button, styles.familyButton]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: '#333',
  },
  description: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  buttonGroup: {
    width: '100%',
    gap: 16,
    marginBottom: 20,
  },
  button: {
    width: '100%',
  },
  elderlyButton: {
    backgroundColor: '#76C893',  // 使用柔和的绿色
  },
  familyButton: {
    backgroundColor: '#4A90E2',  // 使用温和的蓝色
  },
}); 