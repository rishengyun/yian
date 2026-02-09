import { Camera } from 'expo-camera';
import { Audio } from 'expo-av';
import { Alert, Platform, Linking } from 'react-native';

export const requestInitialPermissions = async () => {
  try {
    // 请求相机权限
    const cameraPermission = await Camera.requestCameraPermissionsAsync();
    
    // 请求麦克风权限
    const audioPermission = await Audio.requestPermissionsAsync();
    
    // 如果任一权限被拒绝，显示提示
    if (!cameraPermission.granted || audioPermission.status !== 'granted') {
      Alert.alert(
        '需要权限',
        '为了提供完整的视频问诊功能，我们需要访问您的相机和麦克风。请在设置中允许访问这些权限。',
        [
          {
            text: '取消',
            style: 'cancel',
          },
          {
            text: '去设置',
            onPress: () => {
              // 在iOS上打开设置
              if (Platform.OS === 'ios') {
                Linking.openURL('app-settings:');
              } else {
                // 在Android上打开应用设置
                Linking.openSettings();
              }
            },
          },
        ]
      );
    }
    
    return {
      camera: cameraPermission.granted,
      microphone: audioPermission.status === 'granted'
    };
  } catch (error) {
    console.error('请求权限时出错:', error);
    return {
      camera: false,
      microphone: false
    };
  }
}; 