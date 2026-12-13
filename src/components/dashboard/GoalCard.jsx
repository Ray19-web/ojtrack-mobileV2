import React from 'react';
import { View, Text } from 'react-native';
import { Tap } from '../Tap';
import { Ring } from './Ring';
import { C } from '../../theme/index';

export function GoalCard({ title, link, pct, onPress }) {
  return (
    <View style={{ backgroundColor: C.navy, borderRadius: 26, padding: 20, marginBottom: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flex: 1, paddingRight: 14 }}>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800', lineHeight: 22 }}>{title}</Text>
        <Tap label={link} onPress={onPress}><Text style={{ color: 'rgba(255,255,255,0.75)', textDecorationLine: 'underline', fontSize: 13, marginTop: 10 }}>{link}</Text></Tap>
      </View>
      <Ring pct={pct}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{pct}%</Text></Ring>
    </View>
  );
}
