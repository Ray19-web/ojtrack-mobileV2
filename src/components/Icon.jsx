import React from 'react';
import { Feather } from '@expo/vector-icons';
import { C } from '../theme/index';

export const Icon = ({ name, size = 18, color = C.text }) => <Feather name={name} size={size} color={color} />;
