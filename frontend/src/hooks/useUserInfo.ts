import { useState, useEffect } from 'react';
import { storage } from '../utils/storage';
import type { UserInfo } from '../types';

export function useUserInfo() {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  useEffect(() => {
    loadUserInfo();
  }, []);

  const loadUserInfo = async () => {
    try {
      const info = await storage.getUserInfo();
      setUserInfo(info);
    } catch (error) {
      console.error('Failed to load user info:', error);
    }
  };

  return { userInfo, loadUserInfo };
} 