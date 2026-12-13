import React from 'react';
import { View, Text } from 'react-native';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { s } from '../theme/index';

export function Pager({ page, total, size, onPage }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total ? page * size + 1 : 0;
  const to = Math.min(total, (page + 1) * size);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
      <Text style={s.muted}>Showing {from}–{to} of {total}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Tap label="Previous page" disabled={page === 0} onPress={() => onPage(page - 1)} style={s.pg}><Icon name="chevron-left" size={16} /></Tap>
        <Tap label="Next page" disabled={page >= pages - 1} onPress={() => onPage(page + 1)} style={s.pg}><Icon name="chevron-right" size={16} /></Tap>
      </View>
    </View>
  );
}

/* Modal sheet: does NOT close on outside tap/drag (NFR-017); body scrolls, footer stays visible (NFR-016) */
