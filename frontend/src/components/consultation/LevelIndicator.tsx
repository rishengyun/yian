import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { ConsultationLevel } from '../../types/consultation';

interface LevelIndicatorProps {
  level: ConsultationLevel;
  size?: 'small' | 'normal';
}

export function LevelIndicator({ level, size = 'normal' }: LevelIndicatorProps) {
  const getBackgroundColor = (level: ConsultationLevel): string => {
    switch (level) {
      case 'urgent':
        return '#FFF3F3';
      case 'important':
        return '#FFF8E1';
      case 'normal':
        return '#E8F5E9';
    }
  };

  const getDotColor = (level: ConsultationLevel): string => {
    switch (level) {
      case 'urgent':
        return '#FF4444';
      case 'important':
        return '#FFA000';
      case 'normal':
        return '#4CAF50';
    }
  };

  const getText = (level: ConsultationLevel): string => {
    switch (level) {
      case 'urgent':
        return '紧急';
      case 'important':
        return '重要';
      case 'normal':
        return '普通';
    }
  };

  return (
    <View style={[
      styles.container, 
      { backgroundColor: getBackgroundColor(level) },
      size === 'small' && styles.containerSmall
    ]}>
      <Text 
        style={[
          styles.dot, 
          { backgroundColor: getDotColor(level) },
          size === 'small' && styles.dotSmall
        ]} 
      />
      <Text style={[styles.text, size === 'small' && styles.textSmall]}>
        {getText(level)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 8,
  },
  containerSmall: {
    padding: 4,
    borderRadius: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  dotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 2,
  },
  text: {
    fontSize: 14,
    color: '#666',
  },
  textSmall: {
    fontSize: 12,
  },
}); 