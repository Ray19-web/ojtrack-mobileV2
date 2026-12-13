import React, { useState } from 'react';
import { Image, Platform, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Btn, Field, Icon, Notice, Sheet, Tap } from '../../components/index';
import { C, s } from '../../theme/index';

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

const TOKENS = [
  { k: '{student_name}', l: 'Student name' },
  { k: '{program}', l: 'Program' },
  { k: '{company_name}', l: 'Company' },
  { k: '{rendered_hours}', l: 'Rendered hours' },
  { k: '{coordinator}', l: 'Coordinator' },
  { k: '{date}', l: 'Date' },
];

export function TplSheet({ tpl = {}, onClose, onSave }) {
  const [org, setOrg] = useState(tpl.org || '');
  const [address, setAddress] = useState(tpl.address || '');
  const [phone, setPhone] = useState(tpl.phone || '');
  const [email, setEmail] = useState(tpl.email || '');
  const [title, setTitle] = useState(tpl.title || 'Certificate of Completion');
  const [body, setBody] = useState(
    tpl.body ||
      'This is to certify that {student_name} of {program} has successfully completed the required OJT training hours at {company_name}, with a total of {rendered_hours} rendered hours.',
  );
  const [signatory, setSignatory] = useState(tpl.signatory || '');
  const [signatoryTitle, setSignatoryTitle] = useState(tpl.signatoryTitle || 'Training Supervisor');
  const [nameExt, setNameExt] = useState(tpl.nameExt || '');
  const [footerText, setFooterText] = useState(tpl.footerText || '');
  const [leftLogo, setLeftLogo] = useState(tpl.leftLogo || '');
  const [rightLogo, setRightLogo] = useState(tpl.rightLogo || '');
  const [err, setErr] = useState('');

  const pickLogo = async (setter) => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: true });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      if (Platform.OS === 'web' && a.uri) {
        const normalized = await normalizeLogoOnWeb(a.uri);
        if (normalized) {
          setter(normalized);
          return;
        }
      }
      let rawB64 = a.base64 ? String(a.base64) : '';
      if (!rawB64 && a.uri && Platform.OS !== 'web') {
        try {
          rawB64 = await FileSystem.readAsStringAsync(a.uri, { encoding: FileSystem.EncodingType.Base64 });
        } catch {}
      }
      if (rawB64) {
        while (/^data:[^;]+;base64,/i.test(rawB64)) {
          rawB64 = rawB64.replace(/^data:[^;]+;base64,/i, '');
        }
        rawB64 = rawB64.replace(/\s+/g, '');
        const mime = detectMimeFromBase64(rawB64, a.mimeType);
        setter(`data:${mime};base64,${rawB64}`);
      } else if (a.uri) {
        setter(a.uri);
      }
    }
  };

  const save = () => {
    if (!org.trim()) return setErr('Company or Organization Name is required.');
    if (!title.trim()) return setErr('Certificate Title is required.');
    if (!body.trim()) return setErr('Body Text is required.');
    onSave?.({
      org: org.trim(),
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      title: title.trim(),
      body: body.trim(),
      signatory: signatory.trim(),
      signatoryTitle: signatoryTitle.trim(),
      nameExt: nameExt.trim(),
      footerText: footerText.trim(),
      leftLogo,
      rightLogo,
    });
  };

  return (
    <Sheet title="Editable Template" onClose={onClose} footer={<Btn label="Save template" onPress={save} />}>
      <Text style={[s.muted, { marginBottom: 10 }]}>
        Company details are detected from your profile and can be edited below. Student and training details are filled in automatically when you issue a certificate.
      </Text>

      {err ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {err}</Text> : null}

      <Text style={s.label}>Left Logo (University or Institution)</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        {leftLogo ? <Image source={{ uri: leftLogo }} style={{ width: 48, height: 48, borderRadius: 8, borderWidth: 1, borderColor: C.border }} /> : null}
        <Tap onPress={() => pickLogo(setLeftLogo)} style={{ flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.navy, alignItems: 'center', backgroundColor: C.surfaceAlt }}>
          <Icon name="upload" size={16} color={C.navy} />
          <Text style={{ color: C.navy, fontWeight: '600', fontSize: 12, marginTop: 4 }}>{leftLogo ? 'Change Left Logo' : 'Select Left Logo (JPG, PNG)'}</Text>
        </Tap>
      </View>

      <Text style={s.label}>Right Logo (Company or Organization)</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        {rightLogo ? <Image source={{ uri: rightLogo }} style={{ width: 48, height: 48, borderRadius: 8, borderWidth: 1, borderColor: C.border }} /> : null}
        <Tap onPress={() => pickLogo(setRightLogo)} style={{ flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.navy, alignItems: 'center', backgroundColor: C.surfaceAlt }}>
          <Icon name="upload" size={16} color={C.navy} />
          <Text style={{ color: C.navy, fontWeight: '600', fontSize: 12, marginTop: 4 }}>{rightLogo ? 'Change Right Logo' : 'Select Right Logo (JPG, PNG)'}</Text>
        </Tap>
      </View>

      <Field label="Company or Organization Name *" value={org} onChangeText={(v) => { setOrg(v); setErr(''); }} placeholder="e.g. MCC: MINDANAO CONTAINER CORPORATION" />
      <Field label="Address" value={address} onChangeText={setAddress} placeholder="e.g. Jasaan, Misamis Oriental" />
      <Field label="Cellphone Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="e.g. 09930825179" />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="e.g. info@mincon.com.ph" />

      <Field label="Certificate Title *" value={title} onChangeText={(v) => { setTitle(v); setErr(''); }} placeholder="Certificate of Completion" />

      <Notice tone="info" icon="info">
        You can keep the existing automatic details or edit the surrounding wording.
      </Notice>
      <Text style={[s.label, { marginTop: 10, marginBottom: 6 }]}>Insert automatic value</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
        {TOKENS.map((t) => (
          <Tap
            key={t.k}
            onPress={() => setBody((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${t.k}`)}
            style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: C.surfaceAlt }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: C.navy }}>+ {t.l}</Text>
          </Tap>
        ))}
      </View>

      <Field label="Body Text *" multiline value={body} onChangeText={(v) => { setBody(v); setErr(''); }} />
      <Field label="Signatory Name" value={signatory} onChangeText={setSignatory} placeholder="e.g. COMPANY COMPANY COMPANY" />
      <Field label="Signatory Title" value={signatoryTitle} onChangeText={setSignatoryTitle} placeholder="Training Supervisor" />
      <Field label="Name Extension" value={nameExt} onChangeText={setNameExt} placeholder="e.g. Dr., PhD, CPA, Jr." />
      <Field label="Footer Text" value={footerText} onChangeText={setFooterText} placeholder="Optional footer note..." />
      <View style={{ height: 10 }} />
    </Sheet>
  );
}
