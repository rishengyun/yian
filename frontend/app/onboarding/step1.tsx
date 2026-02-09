import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@components/Button';
import { Text } from '@components/Text';

export default function OnboardingStep1() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>欢迎使用AI医疗助手</Text>
        <Text style={styles.description}>
          我们致力于为老年人提供便捷的医疗服务
        </Text>
      </View>
      <Button
        title="下一步"
        onPress={() => router.push('/onboarding/step2')}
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