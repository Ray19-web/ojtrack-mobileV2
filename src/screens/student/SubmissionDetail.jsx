import React, { useState } from 'react';
import { Image, Platform, View, Text } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { randomUUID } from 'expo-crypto';
import { Icon, Tap, Btn, Pill, PrivateImage, Card, KV, Row, SectionTitle, Field, Notice, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { TODAY, fmt, short, isOverdue } from '../../utils/dates';
import { merge } from '../../utils/format';
import { uploadRequirement, validateRequirementFile } from '../../lib/requirements';
import { uploadFeatureFile } from '../../lib/featureFiles';

async function chosenFile(asset) {
  validateRequirementFile({ name: asset.name || asset.fileName, size: asset.size || asset.fileSize });
  const bytes = Platform.OS === 'web' && asset.file
    ? await asset.file.arrayBuffer()
    : await (await fetch(asset.uri)).arrayBuffer();
  validateRequirementFile({ name: asset.name || asset.fileName, size: bytes.byteLength });
  return { name: asset.name || asset.fileName || `requirement-${Date.now()}.jpg`, bytes, uri: asset.uri || null, requestId: randomUUID() };
}

export function SubmissionDetail({ params }) {
  const { nav, notify, ovr, patch } = useApp();
  const { kind } = params;
  const it = merge(ovr, params.item);
  const isLiveRequirement = kind === 'requirement' && it.live;
  const isLiveReport = kind === 'report' && it.live;
  const isLiveSubmission = isLiveRequirement || isLiveReport;
  const editable = it.status === 'draft' || it.status === 'returned';
  const [files, setFiles] = useState(it.files || []);
  const [notes, setNotes] = useState(it.notes || '');
  const [err, setErr] = useState('');
  const submit = async () => {
    if (!files.length) { setErr('Attach at least one file before submitting.'); return; }
    if (isLiveReport && files.length !== 1) { setErr('Attach exactly one file to a report submission.'); return; }
    if (isLiveSubmission) {
      try {
        setErr('');
        if (isLiveRequirement) for (const file of files) await uploadRequirement(it.assignmentId, file.requestId, file.name, file.bytes);
        if (isLiveReport) for (const file of files) await uploadFeatureFile({ kind: 'report', target: it.assignmentId, requestId: file.requestId, name: file.name, bytes: file.bytes, fields: { student_note: notes.trim() } });
        notify(isLiveReport ? 'Report submitted for coordinator review.' : 'Document submitted for coordinator review. Earlier versions are protected.');
        nav.pop();
      } catch (error) {
        setErr(error.message || 'Could not submit the document. Please retry.');
      }
      return;
    }
    const n = (it.history || []).length + 1;
    patch(it.id, { status: 'pending', files, notes, remarks: undefined, history: [...(it.history || []), { label: `Revision ${n}`, note: `Submitted ${short(TODAY)} · Awaiting review` }] });
    notify(kind === 'onboarding' ? 'Document submitted for coordinator review.' : 'Submission sent to your coordinator.');
    nav.pop();
  };
  const chooseFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
        multiple: true,
      });
      if (!result.canceled) {
        const selected = await Promise.all(result.assets.map(chosenFile));
        setFiles((current) => [...current, ...selected]);
        setErr('');
      }
    } catch (error) { setErr(error.message || 'Could not open the file picker.'); }
  };
  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) throw new Error('Camera permission is required to capture a document.');
      const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.85 });
      if (!result.canceled && result.assets[0]) {
        const selected = await chosenFile(result.assets[0]);
        setFiles((current) => [...current, selected]);
        setErr('');
      }
    } catch (error) { setErr(error.message || 'Could not open the camera.'); }
  };
  return (
    <Screen title={kind === 'onboarding' ? 'Onboarding document' : kind === 'report' ? 'Report' : 'Requirement'} back>
      <Text style={s.h1}>{it.title}</Text>
      <Card>
        <KV k="Status" right={<Pill status={isOverdue(it) ? 'overdue' : it.status} />} />
        {it.due ? <KV k="Deadline" v={fmt(it.due)} last={!it.info} /> : null}
        {it.info ? <Text style={{ color: C.text, fontSize: 13.5, lineHeight: 20, paddingTop: 12 }}>{kind === 'report' ? 'Coordinator instructions: ' : ''}{it.info}</Text> : null}
      </Card>
      {it.status === 'returned' && it.remarks ? <Notice tone="bad" icon="message-square">Coordinator remarks: {it.remarks}</Notice> : null}
      {it.status === 'approved' ? <Notice tone="ok" icon="lock">Approved records are protected and cannot be changed.</Notice> : null}
      {it.status === 'pending' ? <Notice tone="warn" icon="info">Under review. You can revise it if your coordinator returns it.</Notice> : null}
      <SectionTitle title="Files" />
      <Card>
        {files.length ? files.map((f, i) => {
          const fname = f.name || f;
          const isLocalImg = Boolean(f.uri) && /\.(jpe?g|png|gif|webp)$/i.test(fname);
          return (
            <View key={fname + i} style={{ paddingVertical: 6, borderBottomWidth: i === files.length - 1 ? 0 : 1, borderBottomColor: C.line }}>
              {isLocalImg ? (
                <Image source={{ uri: f.uri }} style={{ width: '100%', height: 160, borderRadius: 10, backgroundColor: C.surface2, marginBottom: 6 }} resizeMode="contain" />
              ) : null}
              <Row icon={isLocalImg ? 'image' : 'paperclip'} title={fname} last
                right={editable || isLiveRequirement && it.status !== 'approved' ? <Tap label={`Remove ${fname}`} onPress={() => setFiles(files.filter((_, j) => j !== i))}><Icon name="trash-2" size={16} color={C.danger} /></Tap> : <Icon name="eye" size={16} color={C.muted} />} />
            </View>
          );
        }) : <Text style={s.muted}>No files attached yet.</Text>}
      </Card>
      {isLiveSubmission && it.submissions?.length ? (
        <>
          <SectionTitle title="Submission history" />
          {it.submissions.map((submission) => (
            <Card key={submission.id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <Text style={s.h2}>Version {submission.version_no}</Text>
                <Pill status={submission.status} />
              </View>
              <Text style={[s.muted, { marginBottom: 8 }]}>{submission.review_notes || 'No coordinator feedback'}</Text>
              {submission.attachment_id ? (
                <PrivateImage
                  kind={isLiveReport ? 'report' : 'requirement'}
                  target={submission.id}
                  filename={`Version ${submission.version_no}`}
                  height={180}
                />
              ) : (
                <Text style={s.muted}>No file attached.</Text>
              )}
            </Card>
          ))}
        </>
      ) : null}
      {err ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {err}</Text> : null}
      {isLiveSubmission && (editable || it.status !== 'approved' && it.status !== 'waived') ? (
        <>
          {kind === 'report' ? <Field label="Notes (optional)" multiline value={notes} onChangeText={setNotes} /> : null}
          <Btn variant="ghost" icon="upload" label="Choose file" onPress={chooseFiles} />
          <View style={{ height: 10 }} /><Btn variant="ghost" icon="camera" label="Take photo" onPress={takePhoto} />
          <View style={{ height: 10 }} />
          <Btn label={it.status === 'returned' ? 'Resubmit for review' : 'Submit for review'} onPress={submit} />
        </>
      ) : !isLiveRequirement ? <Notice tone="warn" icon="info">Submission and file upload for this feature are not connected yet. No document can be uploaded or marked submitted from this screen.</Notice> : null}
      {(it.history || []).length ? (
        <><SectionTitle title="Revision history" /><Card>{it.history.map((h, i) => <KV key={i} k={h.label} v={h.note} last={i === it.history.length - 1} />)}</Card></>
      ) : null}
    </Screen>
  );
}
