import React from 'react';
import { Text } from 'react-native';
import { C } from '../../theme/index';

export const Cap = ({ children }) => <Text style={{ color: C.muted, fontSize: 12.5, fontWeight: '600', marginBottom: 10, marginTop: 4 }}>{children}</Text>;
