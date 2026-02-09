import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { ConsultationRecord, ConsultationType, ConsultationLevel } from '../../types/consultation';

interface RecordCardProps {
  record: ConsultationRecord;
  onPress?: () => void;
  showElderlyName?: boolean;
}

export function RecordCard({ record, onPress, showElderlyName }: RecordCardProps) {
  const getLevelColor = (level: ConsultationLevel): string => {
    switch (level) {
      case 'urgent':
        return '#FF4444';
      case 'important':
        return '#FFB800';
      case 'normal':
        return '#44B549';
    }
  };

  const getTypeIcon = (type: ConsultationType): ComponentProps<typeof MaterialIcons>['name'] => {
    switch (type) {
      case 'text':
        return 'chat';
      case 'voice':
        return 'mic';
      case 'video':
        return 'videocam';
      default:
        return 'help-outline';
    }
  };

  return (
    <TouchableOpacity 
      style={[styles.card, { borderLeftColor: getLevelColor(record.level) }]}
      onPress={onPress}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {showElderlyName && (
            <Text style={styles.elderlyName}>{record.elderly_name}</Text>
          )}
          <Text style={styles.time}>{record.date} {record.time}</Text>
        </View>
        <MaterialIcons 
          name={getTypeIcon(record.type)} 
          size={20} 
          color="#666" 
        />
      </View>
      <View style={styles.content}>
        <View style={styles.symptoms}>
          {record.symptoms.map((symptom, index) => (
            <Text key={index} style={styles.symptom}>{symptom}</Text>
          ))}
        </View>
        <Text style={styles.diagnosis}>{record.content}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
  },
  elderlyName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  time: {
    fontSize: 14,
    color: '#666',
  },
  content: {
    gap: 8,
  },
  symptoms: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  symptom: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 14,
    color: '#666',
  },
  diagnosis: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
}); 