import React from 'react';
import { Text, TextProps } from 'react-native';

interface ThemedTextProps extends TextProps {
  children: React.ReactNode;
}

export function ThemedText({ children, style, ...props }: ThemedTextProps) {
  return (
    <Text 
      style={[
        { 
          color: '#000000',
          fontSize: 16
        },
        style
      ]} 
      {...props}
    >
      {children}
    </Text>
  );
}
