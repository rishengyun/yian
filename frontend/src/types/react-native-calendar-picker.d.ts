import { ViewStyle, TextStyle } from 'react-native';
import { Moment } from 'moment';

declare module 'react-native-calendar-picker' {
  export interface CalendarPickerProps {
    selectedStartDate?: string | Moment;
    selectedEndDate?: string | Moment;
    minDate?: string | Moment;
    maxDate?: string | Moment;
    width?: number;
    height?: number;
    onDateChange?: (date: Moment, type?: string) => void;
    selectedDayColor?: string;
    selectedDayTextColor?: string;
    todayBackgroundColor?: string;
    textStyle?: TextStyle;
    customDatesStyles?: Array<{
      date?: string | Moment;
      style?: ViewStyle;
      textStyle?: TextStyle;
    }>;
    dayShape?: 'circle' | 'square';
    allowRangeSelection?: boolean;
    todayTextStyle?: TextStyle;
    selectedDayStyle?: ViewStyle;
    disabledDates?: Array<string | Moment>;
    scrollable?: boolean;
    horizontal?: boolean;
    enableSwipe?: boolean;
    monthTitleStyle?: TextStyle;
    yearTitleStyle?: TextStyle;
    previousTitle?: string;
    nextTitle?: string;
    previousTitleStyle?: TextStyle;
    nextTitleStyle?: TextStyle;
    dayLabels?: string[];
    monthLabels?: string[];
    startFromMonday?: boolean;
  }

  export default class CalendarPicker extends React.Component<CalendarPickerProps> {}
} 