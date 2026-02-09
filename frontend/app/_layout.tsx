import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { AuthProvider } from '../src/contexts/AuthContext';
import { UserProvider } from '../src/contexts/UserContext';
import { Provider } from 'react-redux';
import { store } from '../src/store';
import { useEffect } from 'react';
import { requestInitialPermissions } from '../src/utils/permissions';
import { GlobalModalProvider } from '../src/contexts/GlobalModalContext';
import GlobalModal from '../src/components/GlobalModal';

export default function Layout() {
  useEffect(() => {
    // 在应用启动时请求权限
    requestInitialPermissions();
  }, []);

  return (
    <Provider store={store}>
      <AuthProvider>
        <UserProvider>
          <GlobalModalProvider>
            <GestureHandlerRootView style={styles.container}>
              <Stack
                screenOptions={{
                  headerShown: false,
                }}
              >
                <Stack.Screen name="tabs" options={{ headerShown: false }} />
                <Stack.Screen 
                  name="medication/add" 
                  options={{
                    presentation: 'modal',
                    headerShown: true,
                    headerTitle: '添加用药提醒',
                    headerTitleStyle: {
                      color: '#333',
                    },
                  }} 
                />
                <Stack.Screen 
                  name="medication/edit" 
                  options={{
                    presentation: 'card',
                    headerShown: true,
                    headerTitle: '编辑用药提醒',
                    headerTitleStyle: {
                      color: '#333',
                    },
                  }} 
                />
                <Stack.Screen 
                  name="history/detail" 
                  options={{
                    presentation: 'card',
                    headerShown: true,
                    headerTitle: '历史记录详情',
                    headerTitleStyle: {
                      color: '#333',
                    },
                  }} 
                />
                <Stack.Screen 
                  name="onboarding/step1" 
                  options={{
                    headerShown: false,
                  }} 
                />
                <Stack.Screen 
                  name="onboarding/step2" 
                  options={{
                    headerShown: false,
                  }} 
                />
                <Stack.Screen 
                  name="onboarding/step3" 
                  options={{
                    headerShown: false,
                  }} 
                />
                <Stack.Screen 
                  name="consultation" 
                  options={{
                    headerShown: false,
                  }} 
                />
                <Stack.Screen 
                  name="auth" 
                  options={{
                    headerShown: false,
                  }} 
                />
                <Stack.Screen 
                  name="profile" 
                  options={{
                    headerShown: false,
                  }} 
                />
              </Stack>
              <GlobalModal />
            </GestureHandlerRootView>
          </GlobalModalProvider>
        </UserProvider>
      </AuthProvider>
    </Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 