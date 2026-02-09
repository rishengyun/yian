import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

export function LightEffects() {
  const lightSpots = useRef(
    Array.from({ length: 4 }, () => ({
      x: new Animated.Value(Math.random() * 300),
      y: new Animated.Value(Math.random() * 200),
      scale: new Animated.Value(1),
    }))
  ).current;

  const rays = useRef(
    Array.from({ length: 12 }, (_, i) => ({
      rotation: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    // 光斑动画
    lightSpots.forEach((spot) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(spot.x, {
            toValue: Math.random() * 300,
            duration: 3000,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(spot.y, {
            toValue: Math.random() * 200,
            duration: 3000,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      ).start();
    });

    // 星芒动画
    const startRays = () => {
      rays.forEach((ray, index) => {
        Animated.sequence([
          Animated.timing(ray.opacity, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(ray.opacity, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }),
        ]).start();
      });
    };

    const rayInterval = setInterval(startRays, 3000);
    return () => clearInterval(rayInterval);
  }, []);

  return (
    <View style={styles.container}>
      <Svg width={300} height={200} viewBox="0 0 300 200">
        {/* 光斑 */}
        {lightSpots.map((spot, index) => (
          <AnimatedCircle
            key={`spot-${index}`}
            cx={spot.x}
            cy={spot.y}
            r={20 + index * 10}
            fill="#FFFFFF"
            fillOpacity={0.3}
          />
        ))}
        
        {/* 星芒 */}
        {rays.map((ray, index) => {
          const angle = (index * 30) % 360;
          return (
            <AnimatedLine
              key={`ray-${index}`}
              x1={150}
              y1={100}
              x2={150 + Math.cos(angle * Math.PI / 180) * 200}
              y2={100 + Math.sin(angle * Math.PI / 180) * 200}
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeOpacity={ray.opacity}
            />
          );
        })}
      </Svg>
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedLine = Animated.createAnimatedComponent(Line);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
  },
}); 