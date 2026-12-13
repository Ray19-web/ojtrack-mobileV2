import React, { useEffect, useState } from 'react';
import { Image, Platform, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { C, s } from '../theme/index';
import { supabase } from '../lib/supabase';
import { buildDtrPdfUint8, computeDtrPeriod } from '../utils/dtrPdf';
import { uint8ToBase64 } from '../utils/certificatePdfLib';
import { Btn } from './Btn';
import { Card } from './Card';
import { Field } from './Field';
import { Notice } from './Notice';
import { SectionTitle } from './SectionTitle';
import { Sheet } from './Sheet';

const STORAGE_KEY = 'ojtrack_dtr_customization_v1';

const DEFAULT_CUSTOM = {
  organizationName: 'UNIVERSITY OF SCIENCE AND TECHNOLOGY OF SOUTHERN PHILIPPINES',
  municipality: 'USTP Jasaan Campus',
  organizationAddress: 'Jasaan, Misamis Oriental',
  contactNumber: '',
  otherContacts: [{ label: '', value: '' }],
  certificationStatement: 'I certify that the above is a true and correct record of the hours of work performed.',
  leftLogoUri: '',
  rightLogoUri: '',
};

function normalizeLogoOnWeb(uri) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const maxDim = 400;
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || 200) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || 200) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = uri;
    } catch {
      resolve(null);
    }
  });
}

function detectMimeFromBase64(b64, fallback) {
  if (b64.startsWith('iVBOR')) return 'image/png';
  if (b64.startsWith('/9j/')) return 'image/jpeg';
  return fallback || 'image/jpeg';
}

function normalizeProfile(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const contacts = Array.isArray(raw.otherContacts || raw.other_contacts)
    ? (raw.otherContacts || raw.other_contacts).slice(0, 5).map((c) => ({
      label: String(c?.label || ''),
      value: String(c?.value || ''),
    }))
    : [];
  return {
    organizationName: raw.organizationName ?? raw.organization_name ?? DEFAULT_CUSTOM.organizationName,
    municipality: raw.municipality ?? DEFAULT_CUSTOM.municipality,
    organizationAddress: raw.organizationAddress ?? raw.organization_address ?? DEFAULT_CUSTOM.organizationAddress,
    contactNumber: raw.contactNumber ?? raw.contact_number ?? '',
    otherContacts: contacts.length ? contacts : [{ label: '', value: '' }],
    certificationStatement: raw.certificationStatement ?? raw.certification_statement ?? DEFAULT_CUSTOM.certificationStatement,
    leftLogoUri: raw.leftLogoUri ?? raw.left_logo_data ?? '',
    rightLogoUri: raw.rightLogoUri ?? raw.right_logo_data ?? '',
  };
}

export function DtrCustomizeSheet({ student, days, onClose, onDownloaded, onError }) {
  const [form, setForm] = useState(DEFAULT_CUSTOM);
  const [busy, setBusy] = useState(false);
  const [sheetErr, setSheetErr] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (supabase) {
          const { data, error } = await supabase.rpc('mobile_get_dtr_profile');
          if (!error && data && Object.keys(data).length && active) {
            const remote = normalizeProfile(data);
            if (remote) {
              setForm(remote);
              AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(remote)).catch(() => {});
              return;
            }
          }
        }
      } catch {
        // Fallback to local cache below
      }
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!active || !raw) return;
        const local = normalizeProfile(JSON.parse(raw));
        if (local) setForm(local);
      } catch {
        // Ignore storage read errors
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const periodLabel = computeDtrPeriod(days);
  const traineeName = student?.name || 'Student';
  const signatoryName = student?.supervisor || 'No company supervisor recorded';
  const signatoryRole = 'Company Supervisor / Authorized Representative';

  const setField = (key) => (val) => {
    setSheetErr('');
    setSavedNotice('');
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const updateContact = (index, field, val) => {
    setSheetErr('');
    setSavedNotice('');
    setForm((prev) => ({
      ...prev,
      otherContacts: prev.otherContacts.map((item, idx) => (idx === index ? { ...item, [field]: val } : item)),
    }));
  };

  const addContact = () => {
    setForm((prev) => {
      if (prev.otherContacts.length >= 5) return prev;
      return { ...prev, otherContacts: [...prev.otherContacts, { label: '', value: '' }] };
    });
  };

  const removeContact = (index) => {
    setForm((prev) => {
      if (prev.otherContacts.length <= 1) return { ...prev, otherContacts: [{ label: '', value: '' }] };
      return { ...prev, otherContacts: prev.otherContacts.filter((_, idx) => idx !== index) };
    });
  };

  const pickLogo = async (side) => {
    setSheetErr('');
    setSavedNotice('');
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        base64: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      const key = side === 'left' ? 'leftLogoUri' : 'rightLogoUri';

      if (Platform.OS === 'web' && a.uri) {
        const normalized = await normalizeLogoOnWeb(a.uri);
        if (normalized) {
          setForm((prev) => ({ ...prev, [key]: normalized }));
          return;
        }
      }

      let rawB64 = a.base64 ? String(a.base64) : '';
      if (!rawB64 && a.uri && Platform.OS !== 'web') {
        try {
          rawB64 = await FileSystem.readAsStringAsync(a.uri, { encoding: FileSystem.EncodingType.Base64 });
        } catch {
          // ignore
        }
      }

      if (rawB64) {
        while (/^data:[^;]+;base64,/i.test(rawB64)) {
          rawB64 = rawB64.replace(/^data:[^;]+;base64,/i, '');
        }
        rawB64 = rawB64.replace(/\s+/g, '');
        const mime = detectMimeFromBase64(rawB64, a.mimeType);
        setForm((prev) => ({ ...prev, [key]: `data:${mime};base64,${rawB64}` }));
      } else if (a.uri) {
        setForm((prev) => ({ ...prev, [key]: a.uri }));
      }
    } catch (cause) {
      setSheetErr(cause.message || 'Could not select logo image.');
    }
  };

  const persistProfile = async () => {
    const cleanedContacts = form.otherContacts
      .map((c) => ({ label: String(c.label || '').trim(), value: String(c.value || '').trim() }))
      .filter((c) => c.label || c.value)
      .slice(0, 5);

    const payload = {
      organizationName: form.organizationName.trim() || DEFAULT_CUSTOM.organizationName,
      municipality: form.municipality.trim(),
      organizationAddress: form.organizationAddress.trim(),
      contactNumber: form.contactNumber.trim(),
      otherContacts: cleanedContacts,
      certificationStatement: form.certificationStatement.trim() || DEFAULT_CUSTOM.certificationStatement,
      leftLogoUri: form.leftLogoUri || '',
      rightLogoUri: form.rightLogoUri || '',
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...payload,
      otherContacts: cleanedContacts.length ? cleanedContacts : [{ label: '', value: '' }],
    })).catch(() => {});

    if (supabase) {
      const { error: rpcErr } = await supabase.rpc('mobile_save_dtr_profile', {
        p_payload: {
          organization_name: payload.organizationName,
          municipality: payload.municipality,
          organization_address: payload.organizationAddress,
          contact_number: payload.contactNumber,
          other_contacts: cleanedContacts,
          certification_statement: payload.certificationStatement,
          left_logo_data: payload.leftLogoUri,
          right_logo_data: payload.rightLogoUri,
        },
      });
      if (rpcErr) throw new Error(rpcErr.message);
    }

    return payload;
  };

  const handleSaveOnly = async () => {
    setBusy(true);
    setSheetErr('');
    setSavedNotice('');
    try {
      await persistProfile();
      setSavedNotice('DTR customization saved and synced to all users.');
    } catch (cause) {
      const msg = cause.message || 'Could not save DTR customization.';
      setSheetErr(msg);
      onError?.(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAndDownload = async () => {
    if (!days?.length) {
      setSheetErr('No attendance records available to export.');
      return;
    }
    setBusy(true);
    setSheetErr('');
    setSavedNotice('');
    try {
      const payload = await persistProfile();

      const readFileBase64 = Platform.OS !== 'web'
        ? (uri) => FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
        : undefined;

      const pdfBytes = await buildDtrPdfUint8(
        student || {},
        days,
        {
          ...payload,
          signatoryName: student?.supervisor || '',
          signatoryRole,
        },
        readFileBase64,
      );

      const safeId = String(student?.studentId || student?.studentIdNo || student?.student_id_no || student?.id || 'student').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `DTR-${safeId}.pdf`;

      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
        await FileSystem.writeAsStringAsync(fileUri, uint8ToBase64(pdfBytes), {
          encoding: FileSystem.EncodingType.Base64,
        });
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) throw new Error('File sharing is not available on this device.');
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: `DTR - ${traineeName}`,
          UTI: 'com.adobe.pdf',
        });
      }

      onDownloaded?.('DTR customization saved and PDF downloaded.');
      onClose?.();
    } catch (cause) {
      const msg = cause.message || 'Could not save and download DTR PDF.';
      setSheetErr(msg);
      onError?.(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      title="Customize DTR PDF"
      onClose={() => !busy && onClose?.()}
      footer={(
        <View style={{ gap: 8 }}>
          <Btn variant="ghost" icon="save" label={busy ? 'Saving…' : 'Save changes'} disabled={busy} onPress={handleSaveOnly} />
          <Btn icon="download" label={busy ? 'Saving & generating…' : 'Save & download PDF'} disabled={busy || !days?.length} onPress={handleSaveAndDownload} />
        </View>
      )}
    >
      <Text style={[s.muted, { marginBottom: 12 }]}>
        Saved details sync across Student, Coordinator, Company, and Admin DTR downloads.
      </Text>
      {sheetErr ? <Notice tone="bad" icon="alert-circle">{sheetErr}</Notice> : null}
      {savedNotice ? <Notice tone="ok" icon="check-circle">{savedNotice}</Notice> : null}

      <SectionTitle title="Organization details" />
      <Field label="Organization name" value={form.organizationName} onChangeText={setField('organizationName')} maxLength={140} />
      <Field label="Municipality" value={form.municipality} onChangeText={setField('municipality')} maxLength={140} />
      <Field label="Organization address" value={form.organizationAddress} onChangeText={setField('organizationAddress')} maxLength={255} />
      <Field label="Contact number" value={form.contactNumber} onChangeText={setField('contactNumber')} maxLength={140} keyboardType="phone-pad" />

      <Text style={[s.label, { marginTop: 4 }]}>Other contact information (Facebook, email, website, etc.)</Text>
      {form.otherContacts.map((item, idx) => (
        <Card key={idx} style={{ marginBottom: 8 }}>
          <Field label="Label (e.g., Email)" value={item.label} onChangeText={(v) => updateContact(idx, 'label', v)} maxLength={60} />
          <Field label="Contact detail" value={item.value} onChangeText={(v) => updateContact(idx, 'value', v)} maxLength={255} />
          {form.otherContacts.length > 1 ? (
            <Btn small variant="ghost" label="Remove" onPress={() => removeContact(idx)} />
          ) : null}
        </Card>
      ))}
      {form.otherContacts.length < 5 ? (
        <Btn small variant="ghost" icon="plus" label="Add contact detail" onPress={addContact} style={{ marginBottom: 12 }} />
      ) : null}

      <SectionTitle title="DTR details" />
      <Field label="Period label" value={periodLabel} readOnly hint="Automatically detected from company-recorded attendance." />
      <Field label="Trainee name" value={traineeName} readOnly hint="Automatically detected from the student account." />
      <Field label="Certification statement" multiline value={form.certificationStatement} onChangeText={setField('certificationStatement')} maxLength={500} hint="Centered above the signature lines in the DTR PDF." />

      <SectionTitle title="Signatory details" />
      <Field label="Signatory name" value={signatoryName} readOnly hint="Automatically resolved from the company placement." />
      <Field label="Signatory role" value={signatoryRole} readOnly hint="Automatically assigned from the official attendance record." />

      <SectionTitle title="Document branding (optional)" />
      <Card style={{ marginBottom: 10 }}>
        <Text style={s.label}>Left logo</Text>
        {form.leftLogoUri ? (
          <View style={{ marginBottom: 8, gap: 6 }}>
            <Image source={{ uri: form.leftLogoUri }} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: C.surface2 }} resizeMode="contain" />
            <Btn small variant="ghost" label="Remove left logo" onPress={() => setField('leftLogoUri')('')} />
          </View>
        ) : null}
        <Btn small variant="ghost" icon="image" label={form.leftLogoUri ? 'Change left logo' : 'Choose left logo (JPG/PNG)'} onPress={() => pickLogo('left')} />
      </Card>
      <Card style={{ marginBottom: 10 }}>
        <Text style={s.label}>Right logo</Text>
        {form.rightLogoUri ? (
          <View style={{ marginBottom: 8, gap: 6 }}>
            <Image source={{ uri: form.rightLogoUri }} style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: C.surface2 }} resizeMode="contain" />
            <Btn small variant="ghost" label="Remove right logo" onPress={() => setField('rightLogoUri')('')} />
          </View>
        ) : null}
        <Btn small variant="ghost" icon="image" label={form.rightLogoUri ? 'Change right logo' : 'Choose right logo (JPG/PNG)'} onPress={() => pickLogo('right')} />
      </Card>
    </Sheet>
  );
}
