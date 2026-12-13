import React, { useMemo, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Icon, Notice, Screen, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fetchAttendanceWorkspace, fetchJournalWorkspace, submitMonthlyReport } from '../../lib/supabase';
import { buildMonthlyCompilationPdfBytes } from '../../utils/monthlyCompilationPdf';

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

function monthLabel(value) {
  const [year, month] = String(value).split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function isFutureMonth(value) {
  const now = new Date();
  const current = now.getFullYear() * 12 + now.getMonth();
  const [year, month] = String(value).split('-').map(Number);
  return (year * 12 + month - 1) > current;
}

function OptionCard({ icon, title, description, selected, onPress }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}>
      <View style={[styles.checkbox, selected && styles.checkboxSelected]}>{selected ? <Icon name="check" size={13} color="#fff" /> : null}</View>
      <View style={styles.optionCopy}>
        <View style={styles.optionTitleRow}><Icon name={icon} size={16} color={C.navy} /><Text style={styles.optionTitle}>{title}</Text></View>
        <Text style={styles.optionDescription}>{description}</Text>
      </View>
    </Pressable>
  );
}

export function Compilations() {
  const { notify, session, store } = useApp();
  const now = new Date();
  const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const initialMonth = `${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}`;
  const [month, setMonth] = useState(initialMonth);
  const [includeAttendance, setIncludeAttendance] = useState(true);
  const [includeJournal, setIncludeJournal] = useState(true);
  const [step, setStep] = useState('select');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const selectedCount = Number(includeAttendance) + Number(includeJournal);
  const monthName = useMemo(() => monthLabel(month), [month]);
  const validate = () => {
    if (!monthPattern.test(month)) return 'Enter a completed month using YYYY-MM.';
    if (isFutureMonth(month)) return 'The current and future months cannot be submitted.';
    if (!selectedCount) return 'Select at least one section for the PDF.';
    return '';
  };

  const downloadPdf = async () => {
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setBusy(true);
    setError('');
    try {
      const [attendanceWorkspace, journalWorkspace] = await Promise.all([
        includeAttendance ? fetchAttendanceWorkspace() : Promise.resolve({ records: [] }),
        includeJournal ? fetchJournalWorkspace() : Promise.resolve({ entries: [] }),
      ]);
      const profile = store.liveProfile || {};
      const bytes = await buildMonthlyCompilationPdfBytes({
        month,
        student: session,
        profile,
        attendance: attendanceWorkspace.records || [],
        journals: journalWorkspace.entries || [],
        includeAttendance,
        includeJournal,
      });
      let snapshot = null;
      try {
        const saved = await submitMonthlyReport(month);
        snapshot = saved.snapshot || null;
      } catch (submitError) {
        // PDF generation remains useful even if the review snapshot endpoint is unavailable.
        notify(`PDF created, but submission was not saved: ${submitError.message || 'try again later.'}`, 'info');
      }
      const fileName = `ojtrack-monthly-compilation-${month}.pdf`;
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        const file = new File(Paths.cache, fileName);
        file.write(bytes);
        if (!(await Sharing.isAvailableAsync())) throw new Error('File sharing is not available on this device.');
        await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: 'Monthly compilation', UTI: 'com.adobe.pdf' });
      }
      setResult({ snapshot, month });
      setStep('select');
      notify(snapshot ? 'Monthly compilation PDF created and submitted.' : 'Monthly compilation PDF created.');
    } catch (cause) {
      setError(cause.message || 'The monthly compilation PDF could not be created.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Compilations" back>
      <View style={styles.pageHeader}>
        <View>
          <Text style={s.h1}>Monthly compilations</Text>
          <Text style={s.muted}>Build a review-ready PDF from your official OJT records.</Text>
        </View>
        <Btn small label="Build PDF" icon="file-text" onPress={() => { setError(''); setStep('select'); }} />
      </View>
      <Card>
        <Text style={s.h2}>Create a monthly compilation</Text>
        <Text style={[s.muted, { marginTop: 6 }]}>Select a completed month and choose what to include in your PDF.</Text>
        <Btn variant="ghost" small icon="calendar" label={monthName} onPress={() => { setError(''); setStep('select'); }} style={{ alignSelf: 'flex-start', marginTop: 14 }} />
      </Card>
      {result ? <Card><Text style={s.h2}>Latest compilation</Text><Text style={[s.muted, { marginTop: 6 }]}>{monthLabel(result.month)} · PDF created</Text><Notice tone="ok" icon="check-circle">Your official snapshot is available for coordinator review.</Notice></Card> : null}
      {error && step === 'select' ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {step === 'select' ? (
        <Sheet title="Build your compilation" onClose={() => setStep('closed')} footer={(
          <View style={styles.footerButtons}>
            <Btn variant="ghost" label="Reset" onPress={() => { setMonth(initialMonth); setIncludeAttendance(true); setIncludeJournal(true); setError(''); }} />
            <Btn label="Review selection" icon="arrow-right" disabled={busy} onPress={() => { const issue = validate(); if (issue) setError(issue); else { setError(''); setStep('review'); } }} style={{ flex: 1 }} />
          </View>
        )}>
          <Text style={styles.eyebrow}>MONTHLY REPORT</Text>
          <Text style={styles.sheetHeading}>Build your compilation</Text>
          <Text style={styles.sheetSubtitle}>Select one month and exactly what you want to include.</Text>
          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>COMPLETED MONTH</Text>
          <View style={styles.monthInputRow}>
            <Icon name="calendar" size={18} color={C.navy} />
            <TextInput value={month} onChangeText={setMonth} placeholder="YYYY-MM" placeholderTextColor={C.muted} style={styles.monthInput} accessibilityLabel="Completed month" />
          </View>
          {error ? <Text style={styles.error}>⚠ {error}</Text> : null}
          <Text style={styles.sectionLabel}>INCLUDE IN THIS PDF</Text>
          <View style={styles.optionsRow}>
            <OptionCard icon="clock" title="Attendance DTR" description="Clock-in/out records and official hours" selected={includeAttendance} onPress={() => setIncludeAttendance((value) => !value)} />
            <OptionCard icon="book-open" title="Daily journal" description="Activities, learnings, challenges, and feedback" selected={includeJournal} onPress={() => setIncludeJournal((value) => !value)} />
          </View>
          <View style={styles.divider} />
          <Btn variant="ghost" label="Close" onPress={() => setStep('closed')} style={{ alignSelf: 'flex-end' }} />
        </Sheet>
      ) : null}
      {step === 'review' ? (
        <Sheet title="Review compilation" onClose={() => setStep('select')} footer={(
          <View style={styles.footerButtons}><Btn variant="ghost" label="Back" onPress={() => setStep('select')} /><Btn label={busy ? 'Generating…' : 'Generate PDF'} icon="download" disabled={busy} onPress={downloadPdf} style={{ flex: 1 }} /></View>
        )}>
          <Text style={styles.eyebrow}>READY TO EXPORT</Text>
          <Text style={styles.sheetHeading}>{monthName}</Text>
          <Text style={styles.sheetSubtitle}>Your PDF will use the official records currently available in OJTRACK.</Text>
          <View style={styles.reviewCard}><Text style={styles.reviewTitle}>Included sections</Text>{includeAttendance ? <Text style={styles.reviewLine}>✓ Attendance DTR</Text> : null}{includeJournal ? <Text style={styles.reviewLine}>✓ Daily journal</Text> : null}</View>
          {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
        </Sheet>
      ) : null}
    </Screen>
  );
}

const styles = {
  pageHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 },
  eyebrow: { color: C.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginBottom: 5 },
  sheetHeading: { color: C.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  sheetSubtitle: { color: C.muted, fontSize: 14, lineHeight: 20, marginTop: 7, maxWidth: 340 },
  divider: { height: 1, backgroundColor: C.line, marginVertical: 18 },
  sectionLabel: { color: C.text, fontSize: 12, fontWeight: '800', letterSpacing: 1.1, marginBottom: 9 },
  monthInputRow: { minHeight: 54, borderWidth: 1.5, borderColor: '#AFC7E5', borderRadius: 16, backgroundColor: '#F8FBFF', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 9 },
  monthInput: { flex: 1, color: C.text, fontSize: 15, fontWeight: '600' },
  optionsRow: { gap: 12 },
  option: { flexDirection: 'row', alignItems: 'flex-start', borderWidth: 1.5, borderColor: '#B7CCE8', borderRadius: 16, padding: 13, backgroundColor: '#F8FBFF', gap: 10 },
  optionSelected: { backgroundColor: '#EEF5FF', borderColor: '#8EB3DF' },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: C.line2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkboxSelected: { backgroundColor: C.navy, borderColor: C.navy },
  optionCopy: { flex: 1 },
  optionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  optionTitle: { color: C.text, fontSize: 15, fontWeight: '800' },
  optionDescription: { color: C.muted, fontSize: 12.5, lineHeight: 17, marginTop: 6 },
  error: { color: C.danger, fontSize: 12, marginTop: 7 },
  footerButtons: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  reviewCard: { backgroundColor: C.surface2, borderRadius: 16, padding: 15, marginTop: 22 },
  reviewTitle: { color: C.navy, fontWeight: '800', fontSize: 14, marginBottom: 8 },
  reviewLine: { color: C.text, fontSize: 14, lineHeight: 25 },
};
