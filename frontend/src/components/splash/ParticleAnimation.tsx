import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const PARTICLE_COUNT = 600;
const ANIMATION_DURATION = 800;

export function ParticleAnimation() {
  const particles = useRef(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * 300 - 150,
      y: Math.random() * 300 - 150,
      color: Math.random() < 0.6 ? '#8EC5FC' : '#FFA447',
      scale: new Animated.Value(1),
      opacity: new Animated.Value(1),
    }))
  ).current;

  useEffect(() => {
    // 粒子聚合动画
    particles.forEach((particle) => {
      Animated.parallel([
        Animated.timing(particle.scale, {
          toValue: 0,
          duration: ANIMATION_DURATION,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(particle.opacity, {
          toValue: 0,
          duration: ANIMATION_DURATION,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, []);

  return (
    <View style={styles.container}>
      <Svg width={300} height={300} viewBox="-150 -150 300 300">
        {/* 心电图波纹 */}
        <Path
          d="M-100,0 Q-50,-50 0,0 T100,0"
          stroke="#8EC5FC"
          strokeWidth={3}
          fill="none"
        />
        
        {/* 粒子 */}
        {particles.map((particle, index) => (
          <AnimatedCircle
            key={index}
            cx={particle.x}
            cy={particle.y}
            r={2}
            fill={particle.color}
            opacity={particle.opacity}
            scale={particle.scale}
          />
        ))}
        
        {/* 十字图标 */}
        <Path
          d="M-60,0 H60 M0,-60 V60"
          stroke="#8EC5FC"
          strokeWidth={8}
          strokeOpacity={0.8}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const styles = StyleSheet.create({
  container: {
    width: 300,
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
  },
}); 