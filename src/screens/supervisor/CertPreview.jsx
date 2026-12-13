import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from '../../components/index';
import { C } from '../../theme/index';
import { fill } from '../../utils/certificate';

export function CertPreview({ tpl, data }) {
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: C.gold, borderRadius: 20, padding: 20, alignItems: 'center', marginBottom: 14 }}>
      {tpl.logo ? <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.navy, marginBottom: 8, alignItems: 'center', justifyContent: 'center' }}><Icon name="award" size={18} color={C.onNavy} /></View> : null}
      <Text style={{ color: C.muted, fontSize: 10.5, textAlign: 'center', letterSpacing: 0.5 }}>{tpl.org}</Text>
      <Text style={{ color: C.navy, fontSize: 22, fontWeight: '800', marginVertical: 10, textAlign: 'center' }}>{tpl.title}</Text>
      <Text style={{ color: C.text, fontSize: 12.5, lineHeight: 19, textAlign: 'center' }}>{fill(tpl.body, data)}</Text>
      <View style={{ height: 1, width: 120, backgroundColor: C.gold, marginTop: 20 }} />
      <Text style={{ color: C.text, fontWeight: '700', fontSize: 12, marginTop: 4 }}>{tpl.sigName}</Text>
      <Text style={{ color: C.muted, fontSize: 11 }}>{tpl.sigPos}</Text>
      <Text style={{ color: C.muted, fontSize: 10, marginTop: 12 }}>{tpl.footer}</Text>
    </View>
  );
}
