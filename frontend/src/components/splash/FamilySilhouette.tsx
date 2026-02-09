import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export function FamilySilhouette() {
  const leftSilhouette = useRef(new Animated.Value(-200)).current;
  const rightSilhouette = useRef(new Animated.Value(200)).current;

  useEffect(() => {
    // 剪影动画
    Animated.parallel([
      Animated.timing(leftSilhouette, {
        toValue: -50,
        duration: 8000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      Animated.timing(rightSilhouette, {
        toValue: 50,
        duration: 8000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <Svg width={400} height={200} viewBox="-200 -100 400 200">
        {/* 左侧剪影 */}
        <AnimatedPath
          d="M-150,0 C-150,-50 -100,-80 -50,-80 C0,-80 0,-40 0,0 C0,40 0,80 -50,80 C-100,80 -150,50 -150,0 Z"
          fill="#000000"
          fillOpacity={0.15}
          transform={`translate(${leftSilhouette}, 0)`}
        />
        
        {/* 右侧剪影 */}
        <AnimatedPath
          d="M150,0 C150,-50 100,-80 50,-80 C0,-80 0,-40 0,0 C0,40 0,80 50,80 C100,80 150,50 150,0 Z"
          fill="#000000"
          fillOpacity={0.15}
          transform={`translate(${rightSilhouette}, 0)`}
        />
      </Svg>
    </View>
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
}); 