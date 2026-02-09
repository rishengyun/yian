import { Stack } from 'expo-router';

export default function ConsultationLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: {
          backgroundColor: '#4CAF50',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Stack.Screen
        name="image"
        options={{
          title: '图文问诊',
        }}
      />
      <Stack.Screen
        name="voice"
        options={{
          title: '语音问诊',
        }}
      />
      <Stack.Screen
        name="video"
        options={{
          title: '视频问诊',
        }}
      />
      <Stack.Screen
        name="detail"
        options={{
          title: '问诊详情',
          headerShown: true,
        }}
      />
    </Stack>
  );
} 