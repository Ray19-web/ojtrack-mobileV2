import React, { useState } from 'react';
import { View, Text, TextInput } from 'react-native';
import { Icon } from './Icon';
import { C, s } from '../theme/index';

export function Field({ label, required, error, hint, readOnly, right, multiline, ...p }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>
        {label}
        {required ? <Text style={{ color: C.danger }}> *</Text> : null}
      </Text>
      <View style={[s.input, focus && { borderColor: C.navy }, !!error && { borderColor: C.danger }, readOnly && { opacity: 0.6 }, multiline && { alignItems: 'flex-start' }]}>
        <TextInput {...p} multiline={multiline} editable={!readOnly} placeholderTextColor={C.muted} accessibilityLabel={label}
          onFocus={(event) => { setFocus(true); p.onFocus?.(event); }} onBlur={(event) => { setFocus(false); p.onBlur?.(event); }}
          style={[{ flex: 1, color: C.text, fontSize: 15, paddingVertical: 0 }, multiline && { minHeight: 80, textAlignVertical: 'top', paddingTop: 12 }]} />
        {readOnly ? <Icon name="lock" size={14} color={C.muted} /> : null}
        {right}
      </View>
      {error ? <Text style={s.err}>⚠ {error}</Text> : hint ? <Text style={[s.muted, { marginTop: 5 }]}>{hint}</Text> : null}
    </View>
  );
}
