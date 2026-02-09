import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen 
        name="login/index"
        options={{
          title: '登录'
        }}
      />
      <Stack.Screen 
        name="login/password"
        options={{
          title: '密码登录'
        }}
      />
      <Stack.Screen 
        name="register/index"
        options={{
          title: '注册'
        }}
      />
      <Stack.Screen 
        name="register/step1"
        options={{
          title: '注册 - 步骤1'
        }}
      />
      <Stack.Screen 
        name="register/step2"
        options={{
          title: '注册 - 步骤2'
        }}
      />
      <Stack.Screen 
        name="register/step3"
        options={{
          title: '注册 - 步骤3'
        }}
      />
    </Stack>
  );
} 