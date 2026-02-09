import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@components/Button';
import { Text } from '@components/Text';

export default function OnboardingStep2() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>智能健康管理</Text>
        <Text style={styles.description}>
          通过AI技术，为您提供个性化的健康建议和提醒服务
        </Text>
      </View>
      <Button
        title="下一步"
        onPress={() => router.push('/onboarding/step3')}
        style={styles.button}
      />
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
  button: {
    width: '100%',
    marginBottom: 20,
  },
}); 