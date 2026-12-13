import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from '../Icon';
import { Tap } from '../Tap';
import { C, s } from '../../theme/index';

export function BalanceCard({ caption, label, value, unit, buttonLabel, icon = 'arrow-right', onPress }) {
  return (
    <View style={{ backgroundColor: C.navy, borderRadius: 28, padding: 20, marginBottom: 18, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: -60, left: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255,255,255,0.06)' }} />
      <View style={{ position: 'absolute', bottom: -70, right: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(245,166,35,0.16)' }} />
      <View style={{ position: 'absolute', top: 18, right: 22, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      {caption ? <View style={[s.heroPill, { alignSelf: 'center', marginBottom: 10 }]}><Text style={s.heroPillTx}>{caption}</Text></View> : null}
      <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6, marginTop: 4 }}>
        <Text style={{ color: '#fff', fontSize: 46, fontWeight: '800', letterSpacing: -1.5 }}>{value}</Text>
        {unit ? <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, marginBottom: 10 }}>{unit}</Text> : null}
      </View>
      <Tap onPress={onPress} label={buttonLabel} hitSlop={0} style={{ backgroundColor: '#fff', height: 50, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 }}>
        <Icon name={icon} size={16} color={C.navy} /><Text style={{ color: C.navy, fontWeight: '800', fontSize: 14 }}>{buttonLabel}</Text>
      </Tap>
    </View>
  );
}
