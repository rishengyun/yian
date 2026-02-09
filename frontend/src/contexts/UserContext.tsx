import React, { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';
import { UserProfile } from '../types/user';

interface UserContextType {
  user: UserProfile | null;
  userType: 'elderly' | 'child' | null;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  
  // 确定用户类型
  const userType = user ? user.role : null;

  return (
    <UserContext.Provider value={{ user, userType }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
} 