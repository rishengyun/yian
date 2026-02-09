import React, { useState } from 'react';
import { View, Modal, TouchableOpacity, Text, StyleSheet, Platform } from 'react-native';
import RNDateTimePicker from '@react-native-community/datetimepicker';

type MinuteInterval = 1 | 2 | 3 | 4 | 5 | 6 | 10 | 12 | 15 | 20 | 30;

interface DateTimePickerProps {
  visible: boolean;
  value: Date;
  mode: 'date' | 'time';
  minimumDate?: Date;
  maximumDate?: Date;
  minuteInterval?: MinuteInterval;
  onClose: () => void;
  onChange: (date: Date) => void;
}

export function CustomDateTimePicker({
  visible,
  value,
  mode,
  minimumDate,
  maximumDate,
  minuteInterval = 30,
  onClose,
  onChange,
}: DateTimePickerProps) {
  const [tempDate, setTempDate] = useState(value);

  if (Platform.OS === 'android') {
    if (!visible) return null;
    return (
      <RNDateTimePicker
        value={value}
        mode={mode}
        is24Hour={true}
        display="default"
        onChange={(event, date) => {
          if (event.type === 'set' && date) {
            onChange(date);
          }
          onClose();
        }}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        minuteInterval={minuteInterval}
      />
    );
  }

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.modalCancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                onChange(tempDate);
                onClose();
              }}
            >
              <Text style={styles.modalConfirmText}>确定</Text>
            </TouchableOpacity>
          </View>
          <RNDateTimePicker
            value={tempDate}
            mode={mode}
            display="spinner"
            onChange={(event, date) => date && setTempDate(date)}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            minuteInterval={minuteInterval}
            locale="zh-CN"
            is24Hour={true}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#666',
  },
  modalConfirmText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '600',
  },
}); 