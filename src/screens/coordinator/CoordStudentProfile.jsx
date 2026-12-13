import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Avatar, Btn, Card, Chips, DtrCustomizeSheet, Empty, Field, KV, Notice, Pill, PrivateImage, Screen, SegBar, Sheet } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { fetchAdminStudentDtr } from '../../lib/admin';
import { saveCoordinatorStudentAssignment } from '../../lib/coordinator';
import { supabase } from '../../lib/supabase';
import { pctOf } from '../../utils/format';

const OJT_STATUSES = [
  { k: 'pending', l: 'Pending' },
  { k: 'not_started', l: 'Not Started' },
  { k: 'ongoing', l: 'Ongoing' },
  { k: 'completed', l: 'Completed' },
  { k: 'on_hold', l: 'On Hold' },
  { k: 'withdrawn', l: 'Withdrawn' },
];

export function CoordStudentProfile({ params }) {
  const { nav, notify, setStore } = useApp();
  const [student, setStudent] = useState(params.student);
  const companies = params.companies || [];
  const [dtr, setDtr] = useState(null);
  const [dtrLoading, setDtrLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null); // 'attendance' | 'requirements' | 'assignment'
  const [dtrCustomizeOpen, setDtrCustomizeOpen] = useState(false);
  const [reqs, setReqs] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    companyId: student.companyId ? String(student.companyId) : '',
    ojtStatus: student.status || 'pending',
    requiredHours: String(student.required || 486),
    startDate: student.startDate || '',
    endDate: student.endDate || '',
  });

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setDtrLoading(true);
      fetchAdminStudentDtr(student.id)
        .then((res) => { if (active) setDtr(res); })
        .catch(() => { if (active) setDtr({ days: [], totalDays: 0, totalHours: 0 }); })
        .finally(() => { if (active) setDtrLoading(false); });
    });
    return () => { active = false; };
  }, [student.id]);

  const openRequirements = async () => {
    setActiveModal('requirements');
    if (reqs !== null) return;
    setModalLoading(true);
    try {
      const { data } = await supabase
        .from('requirement_assignments')
        .select('id,status,due_date,assignment_note,requirement_submissions(id,attachment_id)')
        .eq('ojt_enrollment_id', student.enrollmentId)
        .order('id', { ascending: false });
      setReqs(data || []);
    } catch {
      setReqs([]);
    } finally {
      setModalLoading(false);
    }
  };

  const saveAssignment = async () => {
    setSaving(true);
    try {
      await saveCoordinatorStudentAssignment({
        studentId: student.id,
        enrollmentId: student.enrollmentId,
        programId: student.programId,
        companyId: form.companyId ? Number(form.companyId) : null,
        ojtStatus: form.ojtStatus,
        requiredHours: Number(form.requiredHours || 486),
        startDate: form.startDate.trim() || null,
        endDate: form.endDate.trim() || null,
      });
      const matchedCompany = companies.find((c) => String(c.id) === String(form.companyId));
      setStudent((old) => ({
        ...old,
        companyId: form.companyId ? Number(form.companyId) : null,
        company: matchedCompany?.name || '',
        status: form.ojtStatus,
        required: Number(form.requiredHours || 486),
        startDate: form.startDate.trim(),
        endDate: form.endDate.trim(),
      }));
      setStore((p) => ({ ...p, refreshTick: (p.refreshTick || 0) + 1 }));
      setActiveModal(null);
      notify('Student assignment updated successfully.');
    } catch (cause) {
      notify(cause.message || 'Could not update assignment.', 'bad');
    } finally {
      setSaving(false);
    }
  };

  const rendered = dtr ? Math.round(dtr.totalHours * 10) / 10 : student.rendered;
  const pct = pctOf(rendered, student.required);

  return (
    <Screen title="Student Details" back>
      <Card style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <Avatar name={student.name} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={s.h2}>{student.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <Text style={s.muted}>{student.studentId || student.id}</Text>
              <Pill status={student.status} />
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <Text style={s.muted}>OJT Hours</Text>
          <Text style={{ color: C.navy, fontWeight: '700', fontSize: 13.5 }}>{rendered.toFixed(1)} / {student.required}h ({pct}%)</Text>
        </View>
        <SegBar pct={pct} ticks={30} height={10} />
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={[s.h2, { marginBottom: 8 }]}>Academic & Contact Details</Text>
        <KV k="Program" v={student.program || 'Not provided'} />
        <KV k="Year Level" v={student.yearLevel || 'Not provided'} />
        <KV k="Email" v={student.email || 'Not provided'} />
        <KV k="Contact Number" v={student.contactNumber || 'Not provided'} last />
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Text style={[s.h2, { marginBottom: 8 }]}>OJT Placement</Text>
        <KV k="Company" v={student.company || 'Not assigned'} />
        <KV k="Supervisor" v={student.supervisor || 'Not provided'} />
        <KV k="Start Date" v={student.startDate || '—'} />
        <KV k="End Date" v={student.endDate || '—'} last />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Btn small variant="ghost" label="Attendance" onPress={() => setActiveModal('attendance')} style={{ flex: 1 }} />
          <Btn small variant="ghost" label="Requirements" onPress={openRequirements} style={{ flex: 1 }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          <Btn small variant="ghost" label="Daily Journals" onPress={() => nav.go('reviews', { seg: 'jrn' })} style={{ flex: 1 }} />
          <Btn small label="Manage Assignment" onPress={() => setActiveModal('assignment')} style={{ flex: 1 }} />
        </View>
      </Card>

      {activeModal === 'attendance' ? (
        <Sheet
          title="Attendance / DTR"
          onClose={() => setActiveModal(null)}
          footer={<Btn icon="download" label="Download DTR PDF" disabled={!dtr?.days?.length} onPress={() => { setActiveModal(null); setDtrCustomizeOpen(true); }} />}
        >
          {dtrLoading ? <Notice tone="warn" icon="clock">Loading DTR records…</Notice> : null}
          {!dtrLoading && dtr?.days?.length ? dtr.days.map((d) => (
            <Card key={d.id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <Text style={s.h2}>{d.date}</Text>
                <Text style={{ color: C.navy, fontWeight: '700', fontSize: 13.5 }}>{d.hours.toFixed(2)}h</Text>
              </View>
              <Text style={s.muted}>AM: {d.amIn} – {d.amOut}  ·  PM: {d.pmIn} – {d.pmOut}</Text>
              {d.remarks ? <Text style={[s.muted, { marginTop: 4 }]}>{d.remarks}</Text> : null}
            </Card>
          )) : !dtrLoading ? <Empty icon="clock" title="No attendance records" text="Attendance days will appear here once recorded." /> : null}
        </Sheet>
      ) : null}

      {dtrCustomizeOpen ? (
        <DtrCustomizeSheet
          student={student}
          days={dtr?.days || []}
          onClose={() => setDtrCustomizeOpen(false)}
          onDownloaded={(msg) => notify(msg)}
          onError={(msg) => notify(msg, 'bad')}
        />
      ) : null}

      {activeModal === 'requirements' ? (
        <Sheet title="Requirements" onClose={() => setActiveModal(null)}>
          {modalLoading ? <Notice tone="warn" icon="clock">Loading requirements…</Notice> : null}
          {!modalLoading && reqs?.length ? reqs.map((r) => {
            const sub = Array.isArray(r.requirement_submissions) ? r.requirement_submissions[0] : null;
            const hasFile = Boolean(sub?.id && sub?.attachment_id);
            return (
              <Card key={r.id} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[s.h2, { flex: 1 }]}>{r.assignment_note || `Requirement #${r.id}`}</Text>
                  <Pill status={r.status} />
                </View>
                {r.due_date ? <Text style={[s.muted, { marginTop: 4 }]}>Due: {r.due_date}</Text> : null}
                <View style={{ marginTop: 8 }}>
                  {hasFile ? (
                    <PrivateImage kind="requirement" target={sub.id} filename={r.assignment_note || `Requirement #${r.id}`} height={180} />
                  ) : (
                    <Text style={s.muted}>No file uploaded.</Text>
                  )}
                </View>
              </Card>
            );
          }) : !modalLoading ? <Empty icon="file-text" title="No requirements" text="No requirement assignments found for this student." /> : null}
        </Sheet>
      ) : null}

      {activeModal === 'assignment' ? (
        <Sheet
          title="Manage Assignment"
          onClose={() => !saving && setActiveModal(null)}
          footer={<Btn label={saving ? 'Saving…' : 'Save Assignment'} disabled={saving} onPress={saveAssignment} />}
        >
          <Text style={s.label}>PARTNER COMPANY</Text>
          <Chips
            stack
            value={form.companyId}
            onChange={(val) => setForm((old) => ({ ...old, companyId: val }))}
            options={[{ k: '', l: 'No company assigned yet' }, ...companies.map((c) => ({ k: String(c.id), l: c.name }))]}
          />
          <View style={{ height: 12 }} />
          <Text style={s.label}>OJT STATUS</Text>
          <Chips wrap value={form.ojtStatus} onChange={(val) => setForm((old) => ({ ...old, ojtStatus: val }))} options={OJT_STATUSES} />
          <View style={{ height: 12 }} />
          <Field
            label="Required Hours"
            required
            value={form.requiredHours}
            onChangeText={(val) => setForm((old) => ({ ...old, requiredHours: val }))}
            keyboardType="numeric"
            maxLength={4}
          />
          <Field
            label="Start Date (YYYY-MM-DD)"
            value={form.startDate}
            onChangeText={(val) => setForm((old) => ({ ...old, startDate: val }))}
            placeholder="2026-08-10"
            maxLength={10}
          />
          <Field
            label="End Date (YYYY-MM-DD)"
            value={form.endDate}
            onChangeText={(val) => setForm((old) => ({ ...old, endDate: val }))}
            placeholder="2026-10-23"
            maxLength={10}
          />
        </Sheet>
      ) : null}
    </Screen>
  );
}
