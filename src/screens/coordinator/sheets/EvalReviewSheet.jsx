import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Sheet } from '../../../components/index';
import { C, s } from '../../../theme/index';
import { fetchEvalSubmissionDetail } from '../../../lib/evaluations';
import { buildEvaluationPdfBytes } from '../../../utils/evaluationPdf';

function strToBase64(str) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < str.length; i += 3) {
    const a = str.charCodeAt(i) & 0xff;
    const b = i + 1 < str.length ? str.charCodeAt(i + 1) & 0xff : 0;
    const c = i + 2 < str.length ? str.charCodeAt(i + 2) & 0xff : 0;
    const n = (a << 16) | (b << 8) | c;
    out += chars[(n >> 18) & 63] + chars[(n >> 12) & 63] + (i + 1 < str.length ? chars[(n >> 6) & 63] : '=') + (i + 2 < str.length ? chars[n & 63] : '=');
  }
  return out;
}

export function EvalReviewSheet({ item, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!item?.id) return;
    let active = true;
    fetchEvalSubmissionDetail(item.id)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load evaluation details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [item?.id]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    setError('');
    try {
      const studentObj = {
        name: detail?.student_name || item?.student_name || 'Student',
        studentId: detail?.student_id_no || '—',
        program: detail?.program_code || '—',
        company: detail?.company_name || item?.company_name || '—',
        ojtStatus: 'Completed',
      };
      const evalObj = {
        title: detail?.form_title || item?.form_title || 'Evaluation',
        overall_score: detail?.overall_score ?? item?.score,
        overall_equivalent: detail?.overall_equivalent ?? detail?.overall_score ?? item?.score,
        ratingLabel: item?.rating_label || '',
        submitted_at: detail?.submitted_at,
        comments: detail?.comments || '',
        sections: (detail?.sections || []).map((sec) => ({
          title: sec.title,
          questions: (sec.answers || []).map((ans) => ({
            question: ans.label,
            score: ans.raw_score != null ? Number(ans.raw_score).toFixed(2) : '—',
            maxScore: ans.max_score ?? 5,
            rating: ans.rating != null ? Number(ans.rating).toFixed(2) : '—',
          })),
        })),
      };
      const bytes = buildEvaluationPdfBytes(studentObj, [evalObj]);
      const filename = `evaluation-${item?.id || 'result'}.pdf`;

      if (Platform.OS === 'web') {
        const u8 = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i += 1) u8[i] = bytes.charCodeAt(i) & 0xff;
        const blob = new Blob([u8], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const uri = `${FileSystem.documentDirectory}${filename}`;
        const base64 = strToBase64(bytes);
        await FileSystem.writeAsStringAsync(uri, base64, { encoding: FileSystem.EncodingType.Base64 });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Download Evaluation PDF', UTI: 'com.adobe.pdf' });
        } else {
          setError(`Saved PDF to ${uri}`);
        }
      }
    } catch (cause) {
      setError(cause.message || 'Could not generate PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const completedText = detail?.submitted_at
    ? new Date(detail.submitted_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    : '';

  return (
    <Sheet
      title="Review Evaluation"
      onClose={onClose}
      footer={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn style={{ flex: 1 }} variant="ghost" label="Close" onPress={onClose} />
          <Btn style={{ flex: 1 }} icon="download" label={downloading ? 'Preparing…' : 'Download PDF'} disabled={downloading || loading} onPress={handleDownloadPdf} />
        </View>
      }
    >
      {error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {error}</Text> : null}

      <Card style={{ marginBottom: 12 }}>
        <Text style={[s.muted, { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 2 }]}>
          {detail?.form_title || item?.form_title || 'Evaluation Form'}
        </Text>
        <Text style={[s.h2, { marginBottom: 2 }]}>{detail?.student_name || item?.student_name}</Text>
        <Text style={s.muted}>
          {[detail?.student_id_no, detail?.program_code].filter(Boolean).join(' · ')}
        </Text>
        <Text style={s.muted}>{detail?.company_name || item?.company_name}</Text>
        {completedText ? <Text style={[s.muted, { marginTop: 2 }]}>Completed {completedText}</Text> : null}
        {(detail?.overall_score ?? item?.score) != null ? (
          <Text style={{ marginTop: 6, fontWeight: '700', color: C.navy }}>
            Overall Score: {detail?.overall_score ?? item?.score}
          </Text>
        ) : null}
      </Card>

      {loading ? <Text style={s.muted}>Loading evaluation answers…</Text> : null}

      {(detail?.sections || []).map((sec, sIdx) => (
        <Card key={`${sec.id ?? 'sec'}-${sIdx}`} style={{ marginBottom: 12 }}>
          <Text style={[s.h2, { fontSize: 13, textTransform: 'uppercase', marginBottom: 8 }]}>{sec.title}</Text>
          <View style={{ flexDirection: 'row', paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: C.border }}>
            <Text style={[s.muted, { flex: 1, fontSize: 11, fontWeight: '700' }]}>QUESTION</Text>
            <Text style={[s.muted, { width: 64, textAlign: 'right', fontSize: 11, fontWeight: '700' }]}>SCORE</Text>
            <Text style={[s.muted, { width: 58, textAlign: 'right', fontSize: 11, fontWeight: '700' }]}>RATING</Text>
          </View>
          {(sec.answers || []).map((ans, aIdx) => (
            <View key={`${ans.id ?? 'ans'}-${aIdx}`} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border }}>
              <Text style={{ flex: 1, color: C.text, fontSize: 13, paddingRight: 8 }}>{ans.label}</Text>
              <Text style={{ width: 64, textAlign: 'right', color: C.text, fontSize: 13 }}>
                {ans.raw_score != null ? `${Number(ans.raw_score).toFixed(2)} / ${ans.max_score ?? 5}` : '—'}
              </Text>
              <Text style={{ width: 58, textAlign: 'right', color: C.text, fontSize: 13, fontWeight: '600' }}>
                {ans.rating != null ? Number(ans.rating).toFixed(2) : '—'}
              </Text>
            </View>
          ))}
        </Card>
      ))}

      {detail?.comments ? (
        <Card style={{ marginBottom: 10 }}>
          <Text style={[s.label, { marginBottom: 4 }]}>Evaluator Comments</Text>
          <Text style={{ color: C.text }}>{detail.comments}</Text>
        </Card>
      ) : null}

      <View style={{ height: 10 }} />
    </Sheet>
  );
}
