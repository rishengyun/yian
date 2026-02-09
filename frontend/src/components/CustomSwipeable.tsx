import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { ConfirmDialog } from './ConfirmDialog';

interface CustomSwipeableProps {
  children: React.ReactNode;
  onDelete: () => void;
}

export const CustomSwipeable: React.FC<CustomSwipeableProps> = ({ children, onDelete }) => {
  const pan = useRef(new Animated.ValueXY()).current;
  const buttonWidth = 80;
  const [isOpen, setIsOpen] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dy) < 10;
      },
      onPanResponderGrant: () => {
        pan.extractOffset();
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx < 0) {
          // 只允许向左滑动
          const newX = Math.max(-buttonWidth, gestureState.dx);
          pan.x.setValue(newX);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        pan.flattenOffset();
        if (gestureState.dx < -buttonWidth / 2) {
          // 如果滑动超过了删除按钮宽度的一半，则完全打开
          Animated.spring(pan.x, {
            toValue: -buttonWidth,
            tension: 40,
            friction: 5,
            useNativeDriver: false,
          }).start(() => {
            setIsOpen(true);
          });
        } else {
          // 否则重置
          Animated.spring(pan.x, {
            toValue: 0,
            tension: 40,
            friction: 5,
            useNativeDriver: false,
          }).start(() => {
            setIsOpen(false);
          });
        }
      },
    })
  ).current;

  const reset = () => {
    Animated.spring(pan.x, {
      toValue: 0,
      tension: 40,
      friction: 5,
      useNativeDriver: false,
    }).start(() => {
      setIsOpen(false);
    });
  };

  const handleDeletePress = () => {
    console.log("删除按钮被点击，显示确认对话框");
    setShowConfirmDialog(true);
  };

  const handleCancel = () => {
    console.log("取消删除");
    setShowConfirmDialog(false);
    reset();
  };

  const handleConfirm = () => {
    console.log("确认删除");
    setShowConfirmDialog(false);
    reset();
    onDelete();
  };

  return (
    <View style={styles.container}>
      <ConfirmDialog
        visible={showConfirmDialog}
        title="删除提醒"
        message="确定要删除这个用药提醒吗？"
        onCancel={handleCancel}
        onConfirm={handleConfirm}
      />
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDeletePress}
          activeOpacity={0.7}
        >
          <MaterialIcons name="delete" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
      <Animated.View
        style={[
          styles.content,
          {
            transform: [{ translateX: pan.x }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    marginBottom: 1,
  },
  content: {
    backgroundColor: '#fff',
    zIndex: 1,
  },
  buttonContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    zIndex: 0,
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#ff6b6b',
    justifyContent: 'center',
    alignItems: 'center',
  },
}); 