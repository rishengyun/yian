import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export function DataWaves() {
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 波纹动画
    Animated.loop(
      Animated.parallel([
        Animated.timing(wave1, {
          toValue: 1,
          duration: 3000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(wave2, {
          toValue: 1,
          duration: 4000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(wave3, {
          toValue: 1,
          duration: 5000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <Svg width={400} height={200} viewBox="0 0 400 200">
        {/* 第一条波纹 */}
        <AnimatedPath
          d="M0,100 Q100,50 200,100 T400,100"
          stroke="#8EC5FC"
          strokeWidth={2}
          fill="none"
          transform={`translate(${wave1.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -400],
          })}, 0)`}
        />
        
        {/* 第二条波纹 */}
        <AnimatedPath
          d="M0,100 Q100,150 200,100 T400,100"
          stroke="#FFA447"
          strokeWidth={2}
          fill="none"
          transform={`translate(${wave2.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -400],
          })}, 0)`}
        />
        
        {/* 第三条波纹 */}
        <AnimatedPath
          d="M0,100 Q100,75 200,100 T400,100"
          stroke="#76C893"
          strokeWidth={2}
          fill="none"
          transform={`translate(${wave3.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -400],
          })}, 0)`}
        />
      </Svg>
    </View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
  },
}); 