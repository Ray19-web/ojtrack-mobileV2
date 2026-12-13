import React, { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';

export function Skeleton({ width = '100%', height = 14, radius = 8, style }) {
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius, backgroundColor: '#E2E8F0', opacity },
        style,
      ]}
    />
  );
}

export function SkeletonList({ count = 3 }) {
  return (
    <View style={{ gap: 10, marginVertical: 4 }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#E2E8F0',
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width="58%" height={15} />
            <Skeleton width={64} height={20} radius={999} />
          </View>
          <Skeleton width="82%" height={12} />
          <Skeleton width="42%" height={11} />
        </View>
      ))}
    </View>
  );
}
