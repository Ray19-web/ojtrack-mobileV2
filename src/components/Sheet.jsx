import React, { useEffect, useState } from 'react';
import { Animated, Easing, View, Text, ScrollView, Modal, Platform, KeyboardAvoidingView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { Tap } from './Tap';
import { s } from '../theme/index';

export function Sheet({ title, onClose, children, footer }) {
  const insets = useSafeAreaInsets();
  const [translateY] = useState(() => new Animated.Value(54));
  const [opacity] = useState(() => new Animated.Value(0));
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, { toValue: 0, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [opacity, translateY]);
  const dismiss = () => {
    if (closing) return;
    setClosing(true);
    Animated.parallel([
      Animated.timing(translateY, { toValue: 54, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) onClose(); });
  };
  return (
    <Modal visible transparent animationType="none" onRequestClose={dismiss} statusBarTranslucent>
      <Animated.View style={{ flex: 1, backgroundColor: 'rgba(12,47,99,0.45)', opacity }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }} keyboardVerticalOffset={0}>
          <Animated.View style={[s.sheet, { maxHeight: '88%', paddingBottom: insets.bottom + 12, transform: [{ translateY }] }]}>
            <View style={s.grab} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <Text style={[s.h2, { fontSize: 19 }]}>{title}</Text>
              <Tap onPress={dismiss} label="Close"><Icon name="x" size={20} /></Tap>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>{children}</ScrollView>
            {footer ? <View style={{ paddingTop: 12, gap: 10 }}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
}
