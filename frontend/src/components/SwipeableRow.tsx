import React, { useRef, useState } from 'react';
import {
  Animated,
  View,
  StyleSheet,
  PanResponder,
  TouchableOpacity,
  Text,
} from 'react-native';

interface SwipeableRowProps {
  children: React.ReactNode;
  onDelete: () => void;
}

export const SwipeableRow: React.FC<SwipeableRowProps> = ({ children, onDelete }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const [isOpen, setIsOpen] = useState(false);
  const buttonWidth = 80; // 删除按钮宽度

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // 只响应水平滑动
        return Math.abs(gestureState.dx) > Math.abs(gestureState.dy * 2);
      },
      onPanResponderGrant: () => {
        translateX.extractOffset();
      },
      onPanResponderMove: (_, gestureState) => {
        // 限制滑动范围
        const newX = Math.min(0, Math.max(-buttonWidth, gestureState.dx));
        translateX.setValue(newX);
      },
      onPanResponderRelease: (_, gestureState) => {
        translateX.flattenOffset();
        // 根据滑动距离和速度决定是否打开
        const threshold = buttonWidth / 2;
        if (gestureState.dx < -threshold || (gestureState.dx < 0 && Math.abs(gestureState.vx) > 0.5)) {
          // 打开
          Animated.spring(translateX, {
            toValue: -buttonWidth,
            useNativeDriver: true,
            tension: 40,
            friction: 8
          }).start(() => setIsOpen(true));
        } else {
          // 关闭
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            tension: 40,
            friction: 8
          }).start(() => setIsOpen(false));
        }
      }
    })
  ).current;

  const resetPosition = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      tension: 40,
      friction: 8
    }).start(() => setIsOpen(false));
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.rowContent,
          {
            transform: [{ translateX }]
          }
        ]}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: '#FF3B30' }]}
          onPress={() => {
            resetPosition();
            onDelete();
          }}
        >
          <Text style={styles.buttonText}>删除</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    backgroundColor: '#f0f0f0',
    marginBottom: 8,
  },
  rowContent: {
    backgroundColor: '#fff',
    zIndex: 2,
  },
  buttonsContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    width: 80, // 删除按钮宽度
  },
  actionButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
}); 