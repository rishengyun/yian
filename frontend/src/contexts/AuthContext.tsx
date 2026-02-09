import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile } from '../types/user';

interface AuthContextType {
  isAuthenticated: boolean;
  user: UserProfile | null;
  token: string | null;
  login: (token: string, user: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: UserProfile) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    loadAuthState();
  }, []);

  const loadAuthState = async () => {
    try {
      const [storedToken, storedUser] = await Promise.all([
        AsyncStorage.getItem('token'),
        AsyncStorage.getItem('user'),
      ]);

      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        
        // 确保用户角色使用统一的格式
        if (parsedUser.role && typeof parsedUser.role === 'string') {
          if (parsedUser.role === 'elder') {
            parsedUser.role = 'elderly';
          } else if (parsedUser.role === 'family') {
            parsedUser.role = 'child';
          }
        }
        
        setToken(storedToken);
        setUser(parsedUser);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('加载认证状态失败:', error);
    }
  };

  const login = async (newToken: string, newUser: UserProfile) => {
    try {
      // 确保用户角色使用统一的格式
      let userWithCorrectRole = {...newUser};
      
      // 使用字符串比较避免类型错误
      if (userWithCorrectRole.role && typeof userWithCorrectRole.role === 'string') {
        if (userWithCorrectRole.role === 'elder') {
          userWithCorrectRole.role = 'elderly';
        } else if (userWithCorrectRole.role === 'family') {
          userWithCorrectRole.role = 'child';
        }
      }
      
      await Promise.all([
        AsyncStorage.setItem('token', newToken),
        AsyncStorage.setItem('user', JSON.stringify(userWithCorrectRole)),
      ]);
      setToken(newToken);
      setUser(userWithCorrectRole);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('保存认证状态失败:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await Promise.all([
        AsyncStorage.removeItem('token'),
        AsyncStorage.removeItem('user'),
      ]);
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('清除认证状态失败:', error);
      throw error;
    }
  };

  const updateUser = async (updatedUser: UserProfile) => {
    try {
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (error) {
      console.error('更新用户信息失败:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        token,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 