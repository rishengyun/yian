import { Stack } from 'expo-router';

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#4CAF50',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}>
      <Stack.Screen
        name="edit"
        options={{
          title: '编辑资料',
        }}
      />
      <Stack.Screen
        name="family"
        options={{
          title: '家庭成员',
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          title: '设置',
        }}
      />
    </Stack>
  );
} 