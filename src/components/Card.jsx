import React from 'react';
import { View } from 'react-native';
import { s } from '../theme/index';

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;
