import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import userApi from '../../src/api/user';
import type { UserProfile } from '../../src/types/user';
import { useAuth } from '../../src/contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useAppSelector, useAppDispatch } from '../../src/store/hooks';
import { storage } from '../../src/utils/storage';
import defaultAvatar from '../../src/assets/images/default-avatar.png';
import { setCredentials } from '../../src/store/slices/authSlice';
import { router } from 'expo-router';
import { UserInfo } from '../../src/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Route } from 'expo-router';

interface Elder {
  id: string;
  name: string;
  avatar: string;
}

const mockUser = {
  name: '张明华',
  role: '老人子女',
  avatar: 'https://example.com/avatar.jpg',
};

const mockElders: Elder[] = [
  {
    id: '1',
    name: '张大明',
    avatar: 'https://example.com/elder1.jpg',
  },
  {
    id: '2',
    name: '李玲',
    avatar: 'https://example.com/elder2.jpg',
  },
];

const DEFAULT_AVATAR = 'https://via.placeholder.com/80';

const SettingItem = ({ 
  icon, 
  title, 
  onPress 
}: { 
  icon: React.ReactNode; 
  title: string; 
  onPress: () => void;
}) => (
  <TouchableOpacity style={styles.settingItem} onPress={onPress}>
    <View style={styles.settingLeft}>
      {icon}
      <Text style={styles.settingTitle}>{title}</Text>
    </View>
    <MaterialIcons name="chevron-right" size={24} color="#999" />
  </TouchableOpacity>
);

export default function Profile() {
  const router = useRouter();
  const { logout } = useAuth();
  const dispatch = useAppDispatch();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
  const [elders, setElders] = useState<Elder[]>([]);
  const [showDeleteButton, setShowDeleteButton] = useState<string | null>(null);
  const [isLoadingFamily, setIsLoadingFamily] = useState(false);
  const userInfo = useAppSelector(state => state.auth.user);

  // 获取个人资料
  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const response = await userApi.getProfile();
      if (response.success && response.data && response.data.data) {
        const profileData = response.data.data;
        setUserProfile(profileData);
        
        // 将API角色映射到前端使用的角色
        let mappedRole: 'elderly' | 'child' = 'elderly';
        
        // 使用字符串比较避免类型错误
        if (typeof profileData.role === 'string') {
          if (profileData.role === 'elder') {
            mappedRole = 'elderly';
          } else if (profileData.role === 'family') {
            mappedRole = 'child';
          } else if (profileData.role === 'elderly' || profileData.role === 'child') {
            mappedRole = profileData.role;
          }
        }
        
        // 更新全局状态的用户信息
        const token = await AsyncStorage.getItem('token');
        dispatch(setCredentials({
          user: {
            id: profileData.phone_number, // 使用手机号作为ID
            name: profileData.name,
            phone: profileData.phone_number,
            avatar: profileData.avatar,
            role: mappedRole,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          token: token || ''
        }));
      } else {
        console.error('获取个人资料响应错误:', response.error);
        Alert.alert('提示', '获取个人资料失败，请稍后重试');
      }
    } catch (error) {
      console.error('获取个人资料失败:', error);
      Alert.alert('提示', '获取个人资料失败，请重新登录');
    } finally {
      setIsLoading(false);
    }
  };

  // 获取家庭成员列表
  const fetchFamilyMembers = async () => {
    setIsLoadingFamily(true);
    try {
      const response = await userApi.getFamilyMembers();
      console.log('获取家庭成员响应:', JSON.stringify(response, null, 2));
      if (response.success && response.data) {
        // 从响应中提取家庭成员数据
        let familyMembers: any[] = [];
        
        // 检查response.data是否为数组，否则尝试从data.data中获取
        if (Array.isArray(response.data)) {
          familyMembers = response.data;
        } else if (typeof response.data === 'object' && response.data !== null) {
          // 支持 { data: [...] } 格式
          const dataField = response.data.data;
          if (Array.isArray(dataField)) {
            familyMembers = dataField;
          }
        }
        
        console.log('提取的家庭成员数据:', familyMembers);
        
        // 处理用于显示的家庭成员数据
        const processedElders = await Promise.all(
          familyMembers.map(async (member: any) => {
            const elderId = member.phone_number || member.id || '';
            let avatarUrl = DEFAULT_AVATAR;
            
            // 如果有头像，则获取头像数据
            if (member.has_avatar) {
              try {
                const avatarResponse = await userApi.getFamilyMemberAvatar(elderId);
                if (avatarResponse.success && avatarResponse.data && avatarResponse.data.data) {
                  avatarUrl = avatarResponse.data.data.avatar || DEFAULT_AVATAR;
                }
              } catch (error) {
                console.error(`获取成员(${elderId})头像失败:`, error);
              }
            }
            
            return {
              id: elderId,
              name: member.name || '未知',
              avatar: avatarUrl
            };
          })
        );
        
        console.log('处理后的长辈数据:', processedElders);
        setElders(processedElders);
      } else {
        console.error('获取家庭成员响应错误:', response.error);
        Alert.alert('错误', '获取家庭成员列表失败');
      }
    } catch (error) {
      console.error('获取家庭成员失败:', error);
      Alert.alert('错误', '获取家庭成员列表失败，请稍后重试');
    } finally {
      setIsLoadingFamily(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchFamilyMembers();
  }, []);

  // 选择并上传头像
  const handleAvatarPress = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('提示', '需要访问相册权限才能上传头像');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUpdatingAvatar(true);
        try {
          const response = await userApi.uploadAvatar({ avatar: result.assets[0].uri });
          if (response.success) {
            Alert.alert('成功', '头像更新成功');
            fetchProfile(); // 刷新个人资料
          }
        } catch (error) {
          Alert.alert('错误', '上传头像失败，请稍后重试');
        } finally {
          setIsUpdatingAvatar(false);
        }
      }
    } catch (error) {
      Alert.alert('错误', '选择图片失败，请稍后重试');
    }
  };

  // 处理路由转换的工具函数
  const navigate = (path: string) => {
    router.push(path as any);
  };

  const handleLogout = async () => {
    try {
      await logout();
      setUserProfile(null);
      navigate('/auth/login');
    } catch (error) {
      console.error('登出失败:', error);
    }
  };

  const handleSettingPress = (route: string) => {
    router.push(route as any);
  };

  const handleLongPressElder = (elderId: string) => {
    setShowDeleteButton(elderId);
  };

  const handleRemoveElder = async (elderId: string) => {
    try {
      const response = await userApi.removeFamilyMember({ phone_number: elderId });
      if (response.success) {
        setElders(prev => prev.filter(elder => elder.id !== elderId));
        setShowDeleteButton(null);
        Alert.alert('成功', '已移除家庭成员');
      } else {
        Alert.alert('错误', '移除家庭成员失败');
      }
    } catch (error) {
      console.error('移除家庭成员失败:', error);
      Alert.alert('错误', '移除家庭成员失败，请稍后重试');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  // 将API角色映射为中文显示
  const getRoleText = (role?: string) => {
    if (!role) return '';
    if (role === 'elderly') return '老人';
    if (role === 'child') return '子女';
    return '';
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.avatarContainer}
          onPress={handleAvatarPress}
          disabled={isUpdatingAvatar}
        >
          {isUpdatingAvatar ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <Image
              source={userProfile?.avatar ? { uri: userProfile.avatar } : defaultAvatar}
              style={styles.avatar}
            />
          )}
        </TouchableOpacity>
        <Text style={styles.name}>{userProfile?.name || userInfo?.name || '未登录'}</Text>
        <Text style={styles.role}>{getRoleText(userProfile?.role || userInfo?.role)}</Text>
        <Text style={styles.phone}>{userProfile?.phone_number || userInfo?.phone || ''}</Text>
      </View>

      {/* 照护老人 */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>照护老人</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={fetchFamilyMembers}
              disabled={isLoadingFamily}
            >
              <MaterialIcons name="refresh" size={20} color="#52C873" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => router.push('/profile/add-elder')}
            >
              <MaterialIcons name="add" size={24} color="#52C873" />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.elderList}>
          {isLoadingFamily ? (
            <ActivityIndicator size="small" color="#52C873" style={styles.loadingIndicator} />
          ) : elders.length > 0 ? (
            elders.map(elder => (
              <View key={elder.id} style={styles.elderItem}>
                <TouchableOpacity 
                  onLongPress={() => handleLongPressElder(elder.id)}
                  onPress={() => setShowDeleteButton(null)}
                  style={styles.elderAvatarContainer}
                >
                  {showDeleteButton === elder.id && (
                    <TouchableOpacity 
                      style={styles.deleteButton}
                      onPress={() => handleRemoveElder(elder.id)}
                    >
                      <MaterialIcons name="close" size={16} color="#fff" />
                    </TouchableOpacity>
                  )}
                  <Image
                    source={{ uri: elder.avatar || DEFAULT_AVATAR }}
                    style={styles.elderAvatar}
                    defaultSource={{ uri: DEFAULT_AVATAR }}
                  />
                </TouchableOpacity>
                <Text style={styles.elderName}>{elder.name}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>暂无照护老人，点击右上角添加</Text>
          )}
        </View>
      </View>

      <View style={styles.menu}>
        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigate('/profile/edit')}
        >
          <Ionicons name="person-outline" size={24} color="#333" />
          <Text style={styles.menuText}>编辑个人资料</Text>
          <Ionicons name="chevron-forward" size={24} color="#999" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem}
          onPress={() => navigate('/profile/family')}
        >
          <Ionicons name="people-outline" size={24} color="#333" />
          <Text style={styles.menuText}>家庭成员管理</Text>
          <Ionicons name="chevron-forward" size={24} color="#999" />
        </TouchableOpacity>
      </View>

      {/* 设置选项 */}
      <View style={styles.section}>
        <SettingItem
          icon={<MaterialIcons name="security" size={24} color="#666" />}
          title="账户安全"
          onPress={() => handleSettingPress('/settings/security')}
        />
        <SettingItem
          icon={<MaterialIcons name="privacy-tip" size={24} color="#666" />}
          title="隐私设置"
          onPress={() => handleSettingPress('/settings/privacy')}
        />
        <SettingItem
          icon={<MaterialIcons name="notifications" size={24} color="#666" />}
          title="通知管理"
          onPress={() => handleSettingPress('/settings/notifications')}
        />
        <SettingItem
          icon={<MaterialIcons name="lock" size={24} color="#666" />}
          title="修改密码"
          onPress={() => handleSettingPress('/profile/change-password')}
        />
      </View>
      
      {/* 退出登录 */}
      <View style={styles.logoutContainer}>
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
          <Text style={styles.logoutButtonText}>退出登录</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#EEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  name: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  role: {
    fontSize: 16,
    color: '#52C873',
    fontWeight: '500',
    marginBottom: 5,
  },
  phone: {
    fontSize: 16,
    color: '#666',
  },
  menu: {
    marginTop: 20,
    backgroundColor: '#FFF',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  logoutContainer: {
    marginTop: 30,
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 15,
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FF3B30',
    marginLeft: 10,
  },
  section: {
    backgroundColor: '#fff',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refreshButton: {
    padding: 4,
    marginRight: 10,
  },
  addButton: {
    padding: 4,
  },
  elderList: {
    flexDirection: 'row',
    padding: 16,
  },
  elderItem: {
    alignItems: 'center',
    marginRight: 24,
  },
  elderAvatarContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  deleteButton: {
    position: 'absolute',
    top: -4,
    left: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ff4d4f',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  elderAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: 8,
  },
  elderName: {
    fontSize: 14,
    color: '#333',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingTitle: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  loadingIndicator: {
    marginTop: 20,
    alignSelf: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 20,
  },
}); 