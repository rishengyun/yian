import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Calendar } from 'react-native-calendars';
import type { DateData } from 'react-native-calendars';

interface ConsultationCalendarProps {
  visible: boolean;
  selectedDate: string;
  onDayPress: (day: DateData) => void;
}

export function ConsultationCalendar({ visible, selectedDate, onDayPress }: ConsultationCalendarProps) {
  return (
    <Animated.View style={[
      styles.container,
      { height: visible ? 'auto' : 0, overflow: 'hidden' }
    ]}>
      <Calendar
        onDayPress={onDayPress}
        markedDates={{
          [selectedDate]: { selected: true, selectedColor: '#4CAF50' },
        }}
        style={styles.calendar}
        theme={{
          backgroundColor: '#ffffff',
          calendarBackground: '#ffffff',
          textSectionTitleColor: '#666666',
          selectedDayBackgroundColor: '#4CAF50',
          selectedDayTextColor: '#ffffff',
          todayTextColor: '#4CAF50',
          dayTextColor: '#333333',
          textDisabledColor: '#d9e1e8',
          dotColor: '#4CAF50',
          selectedDotColor: '#ffffff',
          arrowColor: '#4CAF50',
          monthTextColor: '#333333',
          textDayFontSize: 14,
          textMonthFontSize: 16,
          textDayHeaderFontSize: 14,
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    backgroundColor: '#FFF',
  },
  calendar: {
    marginBottom: 16,
    borderRadius: 8,
  },
}); 