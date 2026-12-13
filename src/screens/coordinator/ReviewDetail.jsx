import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Btn, Card, KV, PrivateImage, Row, SectionTitle, Field, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fmt } from '../../utils/dates';
import { reviewReport, reviewRequirement } from '../../lib/requirements';
import { reviewJournal } from '../../lib/supabase';

export function ReviewDetail({ params }) {
  const { nav, notify, patch, setStore } = useApp();
  const { item: q, kind } = params;
  const [remarks, setRemarks] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const act = async (status) => {
    if (status === 'returned' && !remarks.trim()) { setErr('Add revision remarks before returning.'); return; }
    if (q.liveRequirement) {
      setBusy(true);
      setErr('');
      try {
        const result = await reviewRequirement(q.submissionId, status, remarks);
        setStore((state) => ({ ...state, requirementReviewVersion: (state.requirementReviewVersion || 0) + 1 }));
        notify(result.onboarding_complete ? 'Approved. This completed the student’s onboarding requirements.' : status === 'approved' ? 'Approved. The record is now protected.' : 'Returned to the student with your remarks.');
        nav.pop();
      } catch (error) {
        setErr(error.message || 'Could not complete the review. Refresh and try again.');
      } finally { setBusy(false); }
      return;
    }
    if (q.liveReport) {
      setBusy(true); setErr('');
      try {
        await reviewReport(q.submissionId, status, remarks);
        setStore((state) => ({ ...state, requirementReviewVersion: (state.requirementReviewVersion || 0) + 1 }));
        notify(status === 'approved' ? 'Report approved. The record is now protected.' : 'Report returned to the student with your remarks.');
        nav.pop();
      } catch (error) { setErr(error.message || 'Could not complete the review.'); } finally { setBusy(false); }
      return;
    }
    if (q.liveJournal) {
      setBusy(true); setErr('');
      try {
        await reviewJournal(q.submissionId, status, remarks);
        setStore((state) => ({ ...state, requirementReviewVersion: (state.requirementReviewVersion || 0) + 1 }));
        notify(status === 'approved' ? 'Journal approved. The record is now protected.' : 'Journal returned to the student with your remarks.');
        nav.pop();
      } catch (error) { setErr(error.message || 'Could not complete the review.'); } finally { setBusy(false); }
      return;
    }
    patch(q.id, { status, remarks: remarks.trim() });
    notify(status === 'approved' ? 'Approved. The record is now protected.' : 'Returned to the student with your remarks.');
    nav.pop();
  };

  const attachments = Array.isArray(q.files) ? q.files : [];

  return (
    <Screen title="Review" back>
      <Text style={s.h1}>{q.title}</Text>
      <Card><Row avatar={q.student} title={q.student} sub={`Submitted ${fmt(q.sent)}`} last /></Card>
      {kind === 'jrn' || q.liveReport ? (
        <Card>
          <Text style={{ color: C.text, fontSize: 14, lineHeight: 20 }}>{q.text || 'No narrative was provided.'}</Text>
          {kind === 'jrn' && q.learnings ? <Text style={[s.muted, { marginTop: 8 }]}>Learnings: {q.learnings}</Text> : null}
          {kind === 'jrn' && q.challenges ? <Text style={[s.muted, { marginTop: 8 }]}>Challenges: {q.challenges}</Text> : null}
        </Card>
      ) : null}

      {kind === 'jrn' ? (
        <>
          <SectionTitle title="Proof image" />
          <Card>
            {attachments.length > 0 ? (
              <View style={{ gap: 12 }}>
                {attachments.map((f, i) => (
                  <PrivateImage key={f.id || f.name || i} kind="journal" target={f.id || q.submissionId} filename={f.name || 'Journal proof image'} />
                ))}
              </View>
            ) : (
              <Text style={s.muted}>No proof image attached.</Text>
            )}
          </Card>
        </>
      ) : (
        <>
          <SectionTitle title="Attachments" />
          <Card>
            {attachments.length > 0 ? (
              <View style={{ gap: 12 }}>
                {attachments.map((f, i) => (
                  <PrivateImage
                    key={f.submissionId || f.id || f.name || i}
                    kind={q.liveRequirement ? 'requirement' : q.liveReport ? 'report' : (f.kind || 'report')}
                    target={f.submissionId || f.id || q.submissionId}
                    filename={f.name || 'Attached file'}
                  />
                ))}
              </View>
            ) : (
              <Text style={s.muted}>No file attached.</Text>
            )}
          </Card>
        </>
      )}

      {q.history?.length ? <Card>{q.history.map((h, i) => <KV key={i} k={h.label} v={h.note} last={i === q.history.length - 1} />)}</Card> : null}
      <Field label="Revision remarks" multiline value={remarks} onChangeText={(t) => { setRemarks(t); setErr(''); }} error={err} hint="Required when returning for revision." />
      <Btn label={busy ? 'Saving…' : 'Approve'} icon="check" disabled={busy} onPress={() => act('approved')} />
      <View style={{ height: 10 }} />
      <Btn variant="danger" label="Return for revision" icon="rotate-ccw" disabled={busy} onPress={() => act('returned')} />
    </Screen>
  );
}
