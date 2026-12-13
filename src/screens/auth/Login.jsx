import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, ImageBackground, KeyboardAvoidingView, PanResponder, Platform, View, Text, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Tap, Btn, Check, Field, Notice, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
const { validateLoginIdentifier } = require('../../navigation/loginIdentifier');

export function Login({ onLogin, configured }) {
  const insets = useSafeAreaInsets();
  const [login, setLogin] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errs, setErrs] = useState({});
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formEntrance] = useState(() => new Animated.Value(56));
  const [sheetOffset] = useState(() => new Animated.Value(0));
  const scrollRef = useRef(null);
  const sheetPan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
    onPanResponderGrant: () => sheetOffset.stopAnimation((value) => { sheetOffset.setOffset(value); sheetOffset.setValue(0); }),
    onPanResponderMove: (_, gesture) => sheetOffset.setValue(Math.max(-12, Math.min(120, gesture.dy))),
    onPanResponderRelease: (_, gesture) => {
      sheetOffset.flattenOffset();
      sheetOffset.stopAnimation((position) => {
        const target = position > 54 || gesture.vy > 0.45 ? 112 : 0;
        Animated.spring(sheetOffset, { toValue: target, useNativeDriver: true, tension: 105, friction: 11 }).start();
      });
    },
    onPanResponderTerminate: () => {
      sheetOffset.flattenOffset();
      sheetOffset.stopAnimation((position) => Animated.spring(sheetOffset, { toValue: position > 54 ? 112 : 0, useNativeDriver: true, tension: 105, friction: 11 }).start());
    },
  }), [sheetOffset]);
  useEffect(() => {
    Animated.timing(formEntrance, {
      toValue: 0,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [formEntrance]);
  const submit = async () => {
    const e = {};
    const loginError = validateLoginIdentifier(login);
    if (loginError) e.login = loginError;
    if (!pass) e.pass = 'Enter your password.';
    if (Object.keys(e).length) { setErrs(e); return; }
    if (!configured) { setErrs({ form: 'The Supabase connection is not configured on this device.' }); return; }
    setBusy(true);
    try {
      await onLogin({ identifier: login, password: pass });
    } catch (failure) {
      setErrs({ form: failure instanceof Error ? failure.message : 'Unable to sign in. Please try again.' });
    } finally { setBusy(false); }
  };
  const revealField = (offset) => {
    Animated.spring(sheetOffset, { toValue: 0, useNativeDriver: true, tension: 105, friction: 11 }).start();
    setTimeout(() => scrollRef.current?.scrollTo({ y: offset, animated: true }), 160);
  };
  const float = (style, icon, tone) => (
    <View style={[{ position: 'absolute', width: 54, height: 54, borderRadius: 18, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6 }, style]}>
      <Icon name={icon} size={24} color={tone} />
    </View>
  );
  return (
    <ImageBackground source={require('../../../assets/ustp-jasaan-campus.png')} resizeMode="cover" style={{ flex: 1 }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(12,47,99,0.74)' }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
      <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        {/* Top brand area */}
        <View style={{ paddingTop: insets.top + 20, paddingHorizontal: 24, height: 330, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', top: -70, right: -60, width: 240, height: 240, borderRadius: 120, backgroundColor: 'rgba(255,255,255,0.07)' }} />
          <View style={{ position: 'absolute', top: 90, right: 30, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(245,166,35,0.16)' }} />
          <View style={{ position: 'absolute', bottom: 20, left: -50, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.05)' }} />
          {float({ top: insets.top + 70, right: 34, transform: [{ rotate: '8deg' }] }, 'check-square', C.navy)}
          {float({ top: insets.top + 150, right: 96, width: 46, height: 46, borderRadius: 16, transform: [{ rotate: '-8deg' }] }, 'clock', C.gold)}
          {float({ top: insets.top + 196, right: 22, width: 42, height: 42, borderRadius: 14, transform: [{ rotate: '6deg' }] }, 'award', C.navy)}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: '#fff', overflow: 'hidden' }}><Image source={require('../../../assets/ojtrack-mark.png')} resizeMode="contain" style={{ width: '100%', height: '100%' }} /></View>
            <View><Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 1 }}>OJTRACK</Text><Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12 }}>USTP Jasaan · OJT Monitoring</Text></View>
          </View>
          <Text style={{ color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: -1, lineHeight: 38, marginTop: 36, maxWidth: 230 }}>{'TRACK EVERY\nHOUR.'}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, lineHeight: 19, marginTop: 10, maxWidth: 240 }}>Attendance, requirements, journals and certificates in one place.</Text>
        </View>
        {/* Bottom form card */}
        <Animated.View style={{ flex: 1, backgroundColor: C.surface, borderTopLeftRadius: 34, borderTopRightRadius: 34, padding: 24, paddingBottom: insets.bottom + 28, transform: [{ translateY: Animated.add(formEntrance, sheetOffset) }] }}>
          <View accessibilityLabel="Drag login panel" {...sheetPan.panHandlers} style={{ alignItems: 'center', paddingBottom: 12, marginTop: -14 }}>
            <View style={{ width: 42, height: 4, borderRadius: 2, backgroundColor: C.line2 }} />
          </View>
          <Text style={{ color: C.text, fontSize: 24, fontWeight: '800', textAlign: 'center' }}>Login</Text>
          <Text style={[s.muted, { textAlign: 'center', marginTop: 4, marginBottom: 20 }]}>Sign in with your school account</Text>
          {errs.form ? <Notice tone="bad" icon="alert-circle">{errs.form}</Notice> : null}
          <Field label="Student ID or Email" value={login} onChangeText={(t) => { setLogin(t); setErrs({}); }} onFocus={() => revealField(160)} error={errs.login} autoCapitalize="none" autoCorrect={false} autoComplete="username" keyboardType="email-address" placeholder="2022-01234 or name@school.edu.ph" />
          <Field label="Password" value={pass} onChangeText={(t) => { setPass(t); setErrs({}); }} onFocus={() => revealField(250)} error={errs.pass} secureTextEntry={!show} placeholder="Password"
            right={<Tap label={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)}><Icon name={show ? 'eye-off' : 'eye'} size={16} color={C.muted} /></Tap>} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
            <Check on={remember} onChange={setRemember} label="Remember me (30 days)" />
            <Tap label="Forgot password" onPress={() => setForgot(true)}><Text style={{ color: C.navy, fontSize: 13, fontWeight: '700' }}>Forgot password?</Text></Tap>
          </View>
          <Btn label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} icon="log-in" disabled={busy} />
          <Text style={[s.muted, { textAlign: 'center', marginTop: 16 }]}>Use your assigned school credentials.</Text>
        </Animated.View>
      </ScrollView>
      </KeyboardAvoidingView>
      {forgot ? <ForgotSheet onClose={() => setForgot(false)} /> : null}
    </ImageBackground>
  );
}

export function ForgotSheet({ onClose }) {
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const send = () => {
    const loginError = validateLoginIdentifier(v);
    if (loginError) { setErr(loginError); return; }
    setErr('Password recovery will be connected after the authenticated account workflow is verified.');
  };
  return (
    <Sheet title="Reset password" onClose={onClose} footer={<Btn label="Request recovery" onPress={send} />}>
      <Field label="Student ID or Email" value={v} onChangeText={(t) => { setV(t); setErr(''); }} error={err} autoCapitalize="none" autoCorrect={false} hint="Password recovery is being connected to the existing Supabase account workflow." />
    </Sheet>
  );
}
