import React from 'react';
import { View } from 'react-native';
import { C } from '../../theme/index';

export function Ring({ pct, size = 84, stroke = 9, color = C.gold, track = 'rgba(255,255,255,0.25)', children }) {
  const half = size / 2;
  const a = Math.max(0, Math.min(100, pct)) * 3.6;
  const arc = (rot) => ({ position: 'absolute', top: 0, width: size, height: size, borderRadius: half, borderWidth: stroke, borderColor: 'transparent', borderTopColor: color, borderRightColor: color, transform: [{ rotate: `${rot}deg` }] });
  return (
    <View style={{ width: size, height: size }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: half, borderWidth: stroke, borderColor: track }} />
      <View style={{ position: 'absolute', left: half, top: 0, width: half, height: size, overflow: 'hidden' }}>
        <View style={[arc(-135 + Math.min(a, 180)), { left: -half }]} />
      </View>
      {a > 180 ? (
        <View style={{ position: 'absolute', left: 0, top: 0, width: half, height: size, overflow: 'hidden' }}>
          <View style={[arc(-135 + a), { left: 0 }]} />
        </View>
      ) : null}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}
