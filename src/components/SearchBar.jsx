import React from 'react';
import { View, TextInput } from 'react-native';
import { Icon } from './Icon';
import { C, s } from '../theme/index';

export function SearchBar({ value, onChange, placeholder = 'Search', children }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
      <View style={[s.input, { flex: 1, height: 46, borderRadius: 16 }]}>
        <Icon name="search" size={16} color={C.muted} />
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={C.muted} accessibilityLabel={placeholder} style={{ flex: 1, color: C.text, fontSize: 14, paddingVertical: 0 }} />
      </View>
      {children}
    </View>
  );
}
