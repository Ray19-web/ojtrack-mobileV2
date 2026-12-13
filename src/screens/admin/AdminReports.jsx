import React, { useEffect, useState } from 'react';
import { Platform, View, Text, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Btn, Card, Chips, Empty, Notice, Pill, Screen, SearchBar, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
import {
  fetchAdminAccounts,
  fetchAdminAttendanceOversight,
  fetchAdminReportsOversight,
  fetchAdminStudentDetails,
  fetchAdminStudents,
  fetchAdminTerms,
} from '../../lib/admin';
import { buildReportCenterPdfBytes } from '../../utils/reportCenterPdf';
import { useApp } from '../../context/AppContext';

const REPORT_TYPES = [
  { k: 'students', l: 'Student Progress Summary' },
  { k: 'coordinators', l: 'Coordinator Summary' },
  { k: 'companies', l: 'Company Summary' },
  { k: 'reports', l: 'Report Submissions Summary' },
];

const PDF_LAYOUTS = [
  { k: 'auto', l: 'Automatic (recommended)' },
  { k: 'summary', l: 'Summary' },
  { k: 'detailed', l: 'Detailed' },
];

const OJT_STATUSES = [
  { k: 'all', l: 'All OJT statuses' },
  { k: 'ongoing', l: 'Ongoing' },
  { k: 'completed', l: 'Completed' },
  { k: 'pending', l: 'Pending' },
  { k: 'not_started', l: 'Not Started' },
];

export function AdminReports() {
  const { notify } = useApp();
  const [reportType, setReportType] = useState('students');
  const [termId, setTermId] = useState('all');
  const [pdfLayout, setPdfLayout] = useState('auto');
  const [statusFilter, setStatusFilter] = useState('all');
  const [q, setQ] = useState('');
  const [terms, setTerms] = useState([]);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [filterOpen, setFilterOpen] = useState(false);

  // Draft filter state inside modal
  const [draftType, setDraftType] = useState('students');
  const [draftTermId, setDraftTermId] = useState('all');
  const [draftLayout, setDraftLayout] = useState('auto');
  const [draftStatus, setDraftStatus] = useState('all');

  useEffect(() => {
    fetchAdminTerms()
      .then((res) => setTerms(Array.isArray(res) ? res : (res?.terms || res?.rows || [])))
      .catch(() => setTerms([]));
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setRows(null);
      setSelectedIds([]);
      const loader =
        reportType === 'students' ? Promise.all([
          fetchAdminStudents({ limit: 500 }),
          fetchAdminAttendanceOversight({ limit: 500 }).catch(() => ({ rows: [] })),
        ]).then(([stRes, attRes]) => {
          const byId = new Map((attRes.rows || []).map((a) => [Number(a.id), a]));
          return (stRes.rows || []).map((st) => {
            const att = byId.get(Number(st.id));
            return {
              ...st,
              name: att?.name || st.users?.name || st.name || 'Student',
              studentId: att?.studentId || st.student_id_no || '—',
              program: att?.program || st.program_code || '—',
              company: att?.company || st.company_name || 'Unassigned',
              ojtStatus: att?.ojtStatus || st.ojt_status || st.users?.status || 'pending',
            };
          });
        })
          : reportType === 'coordinators' ? fetchAdminAccounts({ role: 'coordinator', limit: 200 }).then((r) => r.rows || [])
            : reportType === 'companies' ? fetchAdminAccounts({ role: 'company', limit: 200 }).then((r) => r.rows || [])
              : fetchAdminReportsOversight();

      loader
        .then((res) => { if (active) { setRows(res); setError(''); } })
        .catch((cause) => { if (active) setError(cause.message || 'Could not load report records.'); });
    });
    return () => { active = false; };
  }, [reportType]);

  const openFilters = () => {
    setDraftType(reportType);
    setDraftTermId(termId);
    setDraftLayout(pdfLayout);
    setDraftStatus(statusFilter);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setReportType(draftType);
    setTermId(draftTermId);
    setPdfLayout(draftLayout);
    setStatusFilter(draftStatus);
    setFilterOpen(false);
  };

  const resetFilters = () => {
    setDraftType('students');
    setDraftTermId('all');
    setDraftLayout('auto');
    setDraftStatus('all');
  };

  const needle = q.trim().toLowerCase();
  const filtered = (rows || []).filter((r) => {
    const status = String(r.ojt_status || r.account_status || r.latestStatus || r.status || '').toLowerCase();
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    if (termId !== 'all' && r.term_id != null && String(r.term_id) !== String(termId)) return false;
    if (needle && !JSON.stringify(r).toLowerCase().includes(needle)) return false;
    return true;
  });

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const downloadPdf = async () => {
    const exportRows = selectedIds.length
      ? filtered.filter((r) => selectedIds.includes(r.id))
      : filtered;
    if (!exportRows.length) {
      notify('No matching records to export.', 'warn');
      return;
    }

    const resolvedLayout = pdfLayout === 'auto'
      ? (exportRows.length === 1 ? 'detailed' : 'summary')
      : pdfLayout;

    const titleObj = REPORT_TYPES.find((t) => t.k === reportType);
    const columnsMap = {
      students: [
        { key: 'studentId', label: 'ID' },
        { key: 'name', label: 'Student' },
        { key: 'program', label: 'Program' },
        { key: 'company', label: 'Company' },
        { key: 'ojtStatus', label: 'Status' },
      ],
      coordinators: [
        { key: 'name', label: 'Coordinator' },
        { key: 'email', label: 'Email' },
        { key: 'status', label: 'Status' },
      ],
      companies: [
        { key: 'name', label: 'Company' },
        { key: 'email', label: 'Email' },
        { key: 'status', label: 'Status' },
      ],
      reports: [
        { key: 'title', label: 'Report' },
        { key: 'studentName', label: 'Student' },
        { key: 'program', label: 'Program' },
        { key: 'latestStatus', label: 'Status' },
      ],
    };

    try {
      let enrichedRows = exportRows;
      if (reportType === 'students' && resolvedLayout === 'detailed') {
        enrichedRows = await Promise.all(exportRows.map(async (rec) => {
          try {
            const det = await fetchAdminStudentDetails(rec.id, rec.user_id, rec);
            return {
              ...rec,
              ...det,
              required_hours: det?.enrollment?.required_hours ?? rec.required_hours ?? null,
              ojt_status: det?.enrollment?.status || rec.ojtStatus || rec.ojt_status || 'pending',
            };
          } catch {
            return rec;
          }
        }));
      }
      const pdfContent = buildReportCenterPdfBytes({
        title: titleObj?.l || 'OJT Report',
        columns: columnsMap[reportType],
        rows: enrichedRows,
        filtersText: q.trim() ? `Search: ${q.trim()}` : 'All matching records',
        layout: resolvedLayout,
      });
      const fileName = `ojtrack-${reportType}-${resolvedLayout}.pdf`;
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([pdfContent], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        notify('Report PDF downloaded.');
      } else {
        const file = new File(Paths.cache, fileName);
        file.write(pdfContent);
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) throw new Error('File sharing is not available on this device.');
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/pdf',
          dialogTitle: titleObj?.l || 'OJT Report',
          UTI: 'com.adobe.pdf',
        });
      }
    } catch (cause) {
      notify(cause.message || 'Could not export Report PDF.', 'bad');
    }
  };

  const termOptions = [
    { k: 'all', l: 'All Terms' },
    ...(Array.isArray(terms) ? terms : []).map((t) => ({ k: String(t.id), l: `${t.school_year || ''} · ${t.semester || ''}${t.status === 'active' ? ' · Active' : ''}` })),
  ];

  return (
    <Screen title="Reports & Exports" back>
      <Notice icon="shield">Configure report filters, select records, and export a formatted PDF.</Notice>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <SearchBar value={q} onChange={setQ} placeholder="Search authorized records…" />
        </View>
        <View style={{ marginBottom: 10 }}>
          <Btn variant="ghost" icon="filter" label="Filters" onPress={openFilters} style={{ height: 46, paddingHorizontal: 14 }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn small variant="ghost" label="Select All" onPress={() => setSelectedIds(filtered.map((r) => r.id))} />
          {selectedIds.length > 0 ? <Btn small variant="ghost" label={`Clear (${selectedIds.length})`} onPress={() => setSelectedIds([])} /> : null}
        </View>
        <Btn small icon="download" label={selectedIds.length ? `Export (${selectedIds.length})` : 'Download PDF'} onPress={downloadPdf} />
      </View>
      {!rows && !error ? <Notice tone="warn" icon="clock">Loading official report records…</Notice> : null}
      {error ? <Notice tone="bad" icon="alert-circle">{error}</Notice> : null}
      {rows && !error && filtered.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {filtered.map((r, i) => {
            const isSelected = selectedIds.includes(r.id);
            const title = r.title || r.name || 'Record';
            const sub = reportType === 'reports'
              ? `${r.studentName} (${r.studentId}) · ${r.program}`
              : reportType === 'students'
                ? `${r.studentId || '—'} · ${r.program || '—'} · ${r.company || '—'}`
                : r.email || '—';
            const pillStatus = r.latestStatus || r.ojtStatus || r.status || 'active';
            return (
              <Pressable key={r.id || i} onPress={() => toggleSelect(r.id)}
                style={[s.row, i < filtered.length - 1 && s.kvLine, isSelected && { backgroundColor: '#EFF6FF' }]}>
                <Feather name={isSelected ? 'check-square' : 'square'} size={18} color={isSelected ? C.navy : C.muted} style={{ marginRight: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{title}</Text>
                  <Text style={s.muted}>{sub}</Text>
                </View>
                <Pill status={pillStatus} />
              </Pressable>
            );
          })}
        </Card>
      ) : rows && !error ? <Empty icon="file-text" title="No records found" text="Try another search or filter." /> : null}

      {filterOpen ? (
        <Sheet title="Filters" onClose={() => setFilterOpen(false)}
          footer={(
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <Btn variant="ghost" label="Reset" onPress={resetFilters} style={{ flex: 1 }} />
              <Btn label="Apply filters" onPress={applyFilters} style={{ flex: 1 }} />
            </View>
          )}>
          <Text style={[s.muted, { marginBottom: 12 }]}>Configure the report and refine the records shown in this list.</Text>
          <Text style={[s.h2, { fontSize: 12, marginBottom: 6 }]}>REPORT TYPE</Text>
          <Chips wrap value={draftType} onChange={setDraftType} options={REPORT_TYPES} />
          <Text style={[s.h2, { fontSize: 12, marginTop: 14, marginBottom: 6 }]}>ACADEMIC TERM</Text>
          <Chips wrap value={draftTermId} onChange={setDraftTermId} options={termOptions} />
          <Text style={[s.h2, { fontSize: 12, marginTop: 14, marginBottom: 6 }]}>PDF LAYOUT</Text>
          <Chips wrap value={draftLayout} onChange={setDraftLayout} options={PDF_LAYOUTS} />
          <Text style={[s.muted, { marginTop: 6 }]}>No selection exports all matching records as a summary. One selected record uses the detailed layout automatically.</Text>
          <Text style={[s.h2, { fontSize: 12, marginTop: 14, marginBottom: 6 }]}>OJT STATUS</Text>
          <Chips wrap value={draftStatus} onChange={setDraftStatus} options={OJT_STATUSES} />
        </Sheet>
      ) : null}
    </Screen>
  );
}
