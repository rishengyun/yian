import { Tabs } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#52C873',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#eee',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'AI问诊',
          tabBarIcon: ({ color }: { color: string }) => (
            <MaterialIcons name="chat" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="consultation-record"
        options={{
          title: '历史记录',
          tabBarIcon: ({ color }: { color: string }) => (
            <MaterialIcons name="history" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="medication"
        options={{
          title: '用药提醒',
          tabBarIcon: ({ color }: { color: string }) => (
            <MaterialIcons name="alarm" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="health-data"
        options={{
          title: '健康数据',
          tabBarIcon: ({ color }: { color: string }) => (
            <MaterialIcons name="favorite" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '我的',
          tabBarIcon: ({ color }: { color: string }) => (
            <MaterialIcons name="person" size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
} 