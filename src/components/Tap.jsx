import React from 'react';
import { Pressable } from 'react-native';

export function Tap({ onPress, style, children, label, disabled, role = 'button', state, hitSlop = 6 }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={hitSlop} accessibilityRole={role} accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, ...state }}
      style={({ pressed }) => [style, pressed && { opacity: 0.7 }, disabled && { opacity: 0.4 }]}>
      {children}
    </Pressable>
  );
}
