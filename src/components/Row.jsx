import React from 'react';
import { View, Text } from 'react-native';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { C, s } from '../theme/index';

export function Row({ icon, title, sub, right, onPress, last, avatar }) {
  const inner = (
    <>
      {avatar ? <Avatar name={avatar} size={42} /> : icon ? <View style={s.iconBox}><Icon name={icon} size={18} color={C.navy} /></View> : null}
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={s.muted} numberOfLines={2}>{sub}</Text> : null}
      </View>
      {right}
      {onPress ? <Icon name="chevron-right" size={16} color={C.muted} /> : null}
    </>
  );
  const st = [s.row, !last && s.kvLine];
  return onPress ? <Tap onPress={onPress} label={title} style={st} hitSlop={0}>{inner}</Tap> : <View style={st}>{inner}</View>;
}
