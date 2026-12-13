import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View, Text } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Btn, Avatar, Pill, SegBar, Card, KV, SectionTitle, Field, Notice, Sheet, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { ROLE_LABEL } from '../../constants/roles';
import { useApp } from '../../context/AppContext';
import { useForm } from '../../hooks/useForm';
import { pctOf } from '../../utils/format';
import { supabase, updatePassword, updateProfile } from '../../lib/supabase';

export function Profile() {
  const { session, setSession, notify, signOut, store, setStore } = useApp();
  const live = store.liveProfile;
  const avatarUri = store.avatarUri || (live && live.avatar_url) || (typeof localStorage !== 'undefined' ? localStorage.getItem(`ojtrack_avatar_${session.id || session.email || 'user'}`) : null) || null;
  const pickAvatar = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        const dataUri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        if (session?.id) {
          const { error: upErr } = await supabase.rpc('mobile_update_avatar', { p_avatar_url: dataUri });
          if (upErr) throw new Error(upErr.message);
        }
        setStore((p) => ({ ...p, avatarUri: dataUri }));
        notify('Profile picture saved to your account.');
      }
    } catch (cause) {
      notify(cause.message || 'Could not pick profile picture.', 'bad');
    }
  };
  const profileReady = live !== null && typeof live === 'object' && !Array.isArray(live);
  const f = useForm({ firstName: '', middleName: '', lastName: '', email: '', phone: '' });
  const { setV: setProfileValues } = f;
  useEffect(() => {
    if (!profileReady) return;
    const hasSplitName = Boolean(
      live.first_name || live.middle_name || live.last_name
      || live.supervisor_first_name || live.supervisor_middle_name || live.supervisor_last_name,
    );
    setProfileValues((current) => ({
      ...current,
      firstName: hasSplitName ? (live.first_name || live.supervisor_first_name || '') : (session.name?.split(' ')[0] || ''),
      middleName: live.middle_name || live.supervisor_middle_name || '',
      lastName: live.last_name || live.supervisor_last_name || '',
      email: live.email || live.login_email || session.email || '',
      phone: live.contact_number || '',
    }));
  }, [profileReady, live, session.name, session.email, setProfileValues]);
  const [pw, setPw] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const savingProfileRef = useRef(false);
  const locked = profileReady ? ({
    student: [['Student ID', live.student_id_no || 'Not assigned'], ['Program', [live.program_code, live.program_name, live.year_level].filter(Boolean).join(' · ') || 'Not assigned'], ['Coordinator', live.coordinator_name || 'Not assigned'], ['Company', live.company_name || 'Not assigned'], ['Required hours', live.required_hours ? `${live.required_hours} hrs` : 'Not assigned']],
    coordinator: [['Coordinator ID', live.coordinator_id_no || 'Not assigned'], ['Department', live.department || 'Not assigned']],
    supervisor: [['Company', live.company_name || 'Not assigned'], ['Assigned trainees', live.trainee_count != null ? String(live.trainee_count) : '—']],
    admin: [],
  }[session.role] || []) : [];
  const save = async () => {
    if (savingProfileRef.current) return;
    const first = f.v.firstName.trim();
    const middle = f.v.middleName.trim();
    const last = f.v.lastName.trim();
    const email = f.v.email.trim();
    const phone = f.v.phone.trim();
    const combinedName = session.role === 'student' && first && last
      ? `${last}, ${[first, middle].filter(Boolean).join(' ')}`
      : [first, middle, last].filter(Boolean).join(' ');
    const e = {};
    if (combinedName.length < 2 || combinedName.length > 100) {
      e.firstName = 'Name must contain 2–100 characters.';
    }
    if (session.role !== 'student' && !email) {
      e.email = 'Please enter a valid email address.';
    }
    if (Object.keys(e).length) { f.setE(e); return; }
    savingProfileRef.current = true;
    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        first_name: first,
        middle_name: middle,
        last_name: last,
        email,
        contact_number: phone,
      });
      setStore((p) => ({
        ...p,
        liveProfile: updated && typeof updated === 'object' ? updated : (p.liveProfile ? {
          ...p.liveProfile,
          name: combinedName,
          first_name: first,
          middle_name: middle,
          last_name: last,
          email,
          login_email: email || p.liveProfile.login_email,
          contact_number: phone,
        } : p.liveProfile),
      }));
      if (setSession) {
        setSession((prev) => (prev ? {
          ...prev,
          name: (updated && updated.name) || combinedName,
          email: (updated && updated.email) ?? email,
        } : prev));
      }
      notify('Profile updated.');
    } catch (failure) {
      notify(failure instanceof Error ? failure.message : 'Unable to update your profile.', 'bad');
    } finally {
      savingProfileRef.current = false;
      setSavingProfile(false);
    }
  };
  return (
    <Screen title="Profile" back>
      <View style={[s.hero, { alignItems: 'center' }]}>
        <Pressable onPress={pickAvatar} style={{ alignItems: 'center' }}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: '#fff' }} />
          ) : (
            <Avatar name={session.name} size={84} tone={C.navyDeep} />
          )}
          <Text style={{ color: '#FDE68A', fontSize: 12, fontWeight: '700', marginTop: 6 }}>Change photo</Text>
        </Pressable>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 10 }}>{session.name}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, marginBottom: 12 }}>{ROLE_LABEL[session.role]} · {(profileReady && live.login_email) || session.email || 'School account'}</Text>
      </View>
      <SectionTitle title="Account record" />
      <Card>
        <KV k="Account ID" v={live?.user_id || session.id ? `#${live?.user_id || session.id}` : '—'} />
        <KV k="Account role" v={ROLE_LABEL[session.role]} />
        <KV k="Account status" right={<Pill status={session.status || 'active'} />} />
        <KV k="Access scope" v={session.role === 'admin' ? 'System administration' : session.role === 'coordinator' ? 'Program coordination' : session.role === 'supervisor' ? 'Host supervision' : 'Trainee portal'} />
        <KV k="Sign-in method" v={session.role === 'student' ? 'Student ID' : 'Email address'} last={locked.length === 0} />
        {locked.map(([k, v], i) => <KV key={k} k={k} v={v} last={i === locked.length - 1} />)}
      </Card>
      <Notice icon="lock">Account IDs, roles, status, and academic or training assignments are managed by the administration. Official training hours come from attendance records.</Notice>
      <SectionTitle title="Editable profile details" />
      {!profileReady ? <Notice tone={store.workspaceStatus === 'error' ? 'bad' : 'warn'} icon={store.workspaceStatus === 'error' ? 'alert-circle' : 'clock'}>{store.workspaceStatus === 'error' ? 'Official profile details could not be loaded. Please try again later.' : 'Loading official profile details…'}</Notice> : null}
      <Field label="First name" value={f.v.firstName} onChangeText={f.set('firstName')} error={f.e.firstName} />
      <Field label="Middle name" value={f.v.middleName} onChangeText={f.set('middleName')} />
      <Field label="Last name" value={f.v.lastName} onChangeText={f.set('lastName')} />
      <Field label="Email address" value={f.v.email} onChangeText={f.set('email')} error={f.e.email} keyboardType="email-address" />
      <Field label="Contact number" value={f.v.phone} onChangeText={f.set('phone')} error={f.e.phone} keyboardType="phone-pad" />
      <Btn label={savingProfile ? 'Saving…' : 'Save changes'} onPress={save} disabled={savingProfile || !profileReady} />
      <View style={{ height: 18 }} />
      <Btn variant="ghost" label="Update password" icon="key" onPress={() => setPw(true)} />
      <View style={{ height: 12 }} />
      <Btn variant="danger" label="Sign out" icon="log-out" onPress={signOut} />
      {pw ? <PasswordSheet onClose={() => setPw(false)} /> : null}
    </Screen>
  );
}

export function PasswordSheet({ onClose }) {
  const { notify } = useApp();
  const f = useForm({ cur: '', nw: '', cf: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const savingPasswordRef = useRef(false);
  const save = async () => {
    if (savingPasswordRef.current) return;
    const e = {};
    if (!f.v.cur) e.cur = 'Enter your current password.';
    if (f.v.nw.length < 12) e.nw = 'Password must be at least 12 characters.';
    if (f.v.cf !== f.v.nw) e.cf = 'Passwords do not match.';
    if (Object.keys(e).length) { f.setE(e); return; }
    savingPasswordRef.current = true;
    setSavingPassword(true);
    try { await updatePassword(f.v.cur, f.v.nw); }
    catch (failure) { f.setE({ cur: failure instanceof Error ? failure.message : 'Unable to update password.' }); return; }
    finally { savingPasswordRef.current = false; setSavingPassword(false); }
    onClose();
    notify('Password updated.');
  };
  return (
    <Sheet title="Update password" onClose={onClose} footer={<Btn label={savingPassword ? 'Updating…' : 'Update password'} onPress={save} disabled={savingPassword} />}>
      <Field label="Current password" secureTextEntry value={f.v.cur} onChangeText={f.set('cur')} error={f.e.cur} />
      <Field label="New password" secureTextEntry value={f.v.nw} onChangeText={f.set('nw')} error={f.e.nw} hint="At least 12 characters." />
      <SegBar pct={pctOf(f.v.nw.length, 12)} ticks={12} height={6} />
      <View style={{ height: 14 }} />
      <Field label="Confirm new password" secureTextEntry value={f.v.cf} onChangeText={f.set('cf')} error={f.e.cf} />
    </Sheet>
  );
}
