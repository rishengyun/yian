import { Redirect } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';

export default function Index() {
  const { isAuthenticated } = useAuth();
  
  // 根据登录状态重定向
  if (isAuthenticated) {
    return <Redirect href="/tabs" />;
  } else {
    return <Redirect href="/auth/login" />;
  }
} 