import React, { useEffect, useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { Icon, Tap, Pill, Seg, Empty, Screen, SearchBar, Chips } from '../../components/index';
import { C, s } from '../../theme/index';
import { useApp } from '../../context/AppContext';
import { short } from '../../utils/dates';
import { fetchCoordinatorReportsOverview, fetchCoordinatorRequirementReviews } from '../../lib/requirements';
import { fetchEvalSubmissions } from '../../lib/evaluations';
import { EvalReviewSheet } from './sheets/EvalReviewSheet';
import { fetchJournalWorkspace } from '../../lib/supabase';

const fmtDate = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v).slice(0, 10) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export function CoordReviews({ params }) {
  const { nav, store } = useApp();
  const [seg, setSeg] = useState(params?.seg || 'req');
  const [repFilter, setRepFilter] = useState('submitted');
  const [repQ, setRepQ] = useState('');
  const [reqFilter, setReqFilter] = useState('submitted');
  const [reqQ, setReqQ] = useState('');
  const [jrnFilter, setJrnFilter] = useState('submitted');
  const [jrnQ, setJrnQ] = useState('');
  const [evalItem, setEvalItem] = useState(null);
  useEffect(() => {
    if (params?.seg && ['req', 'rep', 'jrn'].includes(params.seg)) {
      Promise.resolve().then(() => setSeg(params.seg));
    }
  }, [params?.seg]);
  const [liveRequirements, setLiveRequirements] = useState(null);
  const [liveReports, setLiveReports] = useState(null);
  const [liveEvalSubs, setLiveEvalSubs] = useState(null);
  const [liveJournals, setLiveJournals] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const kinds = { req: 'Requirements', rep: 'Reports', jrn: 'Journals' };

  useEffect(() => {
    let active = true;
    fetchCoordinatorRequirementReviews()
      .then((assignments) => {
        if (!active) return;
        setLiveRequirements(assignments.map((assignment) => {
          const latest = assignment.submissions[0];
          const student = assignment.enrollment?.students;
          return {
            id: `review-requirement-${assignment.id}`,
            liveRequirement: true,
            submissionId: latest.id,
            status: latest.status || 'submitted',
            student: student?.users?.name || student?.student_id_no || 'Student',
            title: assignment.version?.definition?.title || 'Requirement',
            sent: latest.submitted_at,
            files: [{ name: latest.attachment?.original_filename || `Version ${latest.version_no}`, submissionId: latest.id }],
            history: assignment.submissions.slice(1).map((submission) => ({
              label: `Version ${submission.version_no} · ${submission.status}`,
              note: submission.review_notes || (submission.submitted_at ? `Submitted ${short(submission.submitted_at)}` : 'No feedback recorded'),
            })),
          };
        }));
        setError('');
      })
      .catch((loadError) => { if (active) setError(loadError.message || 'Could not load requirement reviews.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [store.requirementReviewVersion]);

  useEffect(() => {
    let active = true;
    fetchCoordinatorReportsOverview()
      .then((rows) => {
        if (!active) return;
        setLiveReports(rows.map((r) => ({
          id: `review-report-${r.assignment_id}`,
          assignmentId: r.assignment_id,
          liveReport: true,
          submissionId: r.submission_id,
          student: r.student_name || r.student_id_no || 'Student',
          studentIdNo: r.student_id_no || '',
          program: r.program_code || '',
          reportType: r.report_type || 'Progress report',
          title: r.report_title || 'Report',
          deadline: r.due_at,
          sent: r.submitted_at,
          status: r.status || 'not_submitted',
          text: r.student_note || '',
          files: r.submission_id && (r.file_name || r.attachment_id)
            ? [{ id: r.submission_id, name: r.file_name || 'Submitted report', submissionId: r.submission_id, kind: 'report' }]
            : [],
          history: [],
        })));
      })
      .catch((cause) => { if (active) setError(cause.message || 'Could not load report reviews.'); });
    return () => { active = false; };
  }, [store.requirementReviewVersion]);

  useEffect(() => {
    let active = true;
    fetchEvalSubmissions()
      .then((rows) => { if (active) setLiveEvalSubs(rows); })
      .catch(() => { if (active) setLiveEvalSubs([]); });
    return () => { active = false; };
  }, [store.requirementReviewVersion]);

  useEffect(() => {
    let active = true;
    fetchJournalWorkspace()
      .then((data) => {
        if (active) {
          setLiveJournals((data.entries || []).filter((entry) => ['submitted', 'approved', 'returned', 'rejected'].includes(entry.status)).map((entry) => {
            const revId = entry.revision_id || entry.latest_revision_id || entry.revisions?.[0]?.id || entry.id;
            const attId = entry.attachment_id || entry.latest_attachment_id || entry.revisions?.[0]?.attachment_id || null;
            return {
              id: `review-journal-${entry.id}`,
              liveJournal: true,
              submissionId: revId,
              status: entry.status || 'submitted',
              student: entry.student_name || entry.student_id_no || 'Student',
              title: `Journal · ${entry.entry_date}`,
              sent: entry.submitted_at,
              text: entry.activities || '',
              hours: Number(entry.claimed_minutes || 0) / 60,
              learnings: entry.learnings || '',
              challenges: entry.challenges || '',
              proofs: attId ? 1 : 0,
              files: attId && revId
                ? [{ id: revId, name: 'Journal proof image', kind: 'journal' }]
                : [],
              history: (entry.revisions || []).slice(1).map((revision) => ({
                label: `Revision ${revision.revision_no} · ${revision.status}`,
                note: revision.review_notes || 'No feedback recorded',
              })),
            };
          }));
        }
      })
      .catch((cause) => { if (active) setError(cause.message || 'Could not load journal reviews.'); });
    return () => { active = false; };
  }, [store.requirementReviewVersion]);

  const repCounts = useMemo(() => {
    const list = liveReports || [];
    return {
      submitted: list.filter((r) => r.status === 'submitted' || r.status === 'for_review').length,
      approved: list.filter((r) => r.status === 'approved').length,
      returned: list.filter((r) => r.status === 'returned').length,
      not_submitted: list.filter((r) => r.status === 'not_submitted' || r.status === 'pending').length,
      evals: (liveEvalSubs || []).length,
    };
  }, [liveReports, liveEvalSubs]);

  const filteredReports = useMemo(() => {
    const q = repQ.trim().toLowerCase();
    const list = (liveReports || []).filter((r) => {
      if (repFilter === 'submitted') return r.status === 'submitted' || r.status === 'for_review';
      if (repFilter === 'approved') return r.status === 'approved';
      if (repFilter === 'returned') return r.status === 'returned';
      if (repFilter === 'not_submitted') return r.status === 'not_submitted' || r.status === 'pending';
      return false;
    });
    if (!q) return list;
    return list.filter((r) =>
      `${r.student} ${r.studentIdNo} ${r.program} ${r.title} ${r.reportType}`.toLowerCase().includes(q),
    );
  }, [liveReports, repFilter, repQ]);

  const filteredEvalSubs = useMemo(() => {
    const q = repQ.trim().toLowerCase();
    const list = liveEvalSubs || [];
    if (!q) return list;
    return list.filter((e) =>
      `${e.form_title || ''} ${e.student_name || ''} ${e.company_name || ''}`.toLowerCase().includes(q),
    );
  }, [liveEvalSubs, repQ]);

  const reqCounts = useMemo(() => {
    const list = liveRequirements || [];
    return {
      submitted: list.filter((r) => r.status === 'submitted' || r.status === 'pending' || r.status === 'for_review').length,
      approved: list.filter((r) => r.status === 'approved').length,
      returned: list.filter((r) => r.status === 'returned' || r.status === 'rejected').length,
    };
  }, [liveRequirements]);

  const jrnCounts = useMemo(() => {
    const list = liveJournals || [];
    return {
      submitted: list.filter((j) => j.status === 'submitted' || j.status === 'pending').length,
      approved: list.filter((j) => j.status === 'approved').length,
      returned: list.filter((j) => j.status === 'returned' || j.status === 'rejected').length,
    };
  }, [liveJournals]);

  const filteredReqs = useMemo(() => {
    const q = reqQ.trim().toLowerCase();
    const list = (liveRequirements || []).filter((r) => {
      if (reqFilter === 'submitted') return r.status === 'submitted' || r.status === 'pending' || r.status === 'for_review';
      if (reqFilter === 'approved') return r.status === 'approved';
      return r.status === 'returned' || r.status === 'rejected';
    });
    return q ? list.filter((r) => `${r.title} ${r.student}`.toLowerCase().includes(q)) : list;
  }, [liveRequirements, reqFilter, reqQ]);

  const filteredJrns = useMemo(() => {
    const q = jrnQ.trim().toLowerCase();
    const list = (liveJournals || []).filter((j) => {
      if (jrnFilter === 'submitted') return j.status === 'submitted' || j.status === 'pending';
      if (jrnFilter === 'approved') return j.status === 'approved';
      return j.status === 'returned' || j.status === 'rejected';
    });
    return q ? list.filter((j) => `${j.title} ${j.student} ${j.text}`.toLowerCase().includes(q)) : list;
  }, [liveJournals, jrnFilter, jrnQ]);

  const rows = seg === 'req' ? filteredReqs : filteredJrns;
  const countFor = (key) => (key === 'req' ? reqCounts.submitted : key === 'rep' ? repCounts.submitted : jrnCounts.submitted);

  return (
    <Screen title="Reviews">
      <Seg value={seg} onChange={setSeg} options={Object.keys(kinds).map((k) => ({ k, l: `${kinds[k]} (${countFor(k)})` }))} />
      {seg === 'req' && loading ? <Text style={s.muted}>Loading submitted requirements…</Text> : null}
      {error ? <Text style={s.err}>⚠ {error}</Text> : null}

      {seg === 'rep' ? (
        <View>
          <SearchBar value={repQ} onChangeText={setRepQ} placeholder="Search student or report..." />
          <Chips
            value={repFilter}
            onChange={setRepFilter}
            options={[
              { k: 'submitted', l: `For Review (${repCounts.submitted})` },
              { k: 'approved', l: `Approved (${repCounts.approved})` },
              { k: 'returned', l: `Returned (${repCounts.returned})` },
              { k: 'not_submitted', l: `Not Submitted (${repCounts.not_submitted})` },
              { k: 'evals', l: `Company Evaluations (${repCounts.evals})` },
            ]}
          />
          <View style={{ height: 10 }} />
          {liveReports === null ? <Text style={s.muted}>Loading reports…</Text> : null}
          {repFilter === 'evals' ? (
            filteredEvalSubs.length ? filteredEvalSubs.map((e, idx) => {
              const done = e.status === 'submitted' || e.status === 'completed';
              return (
                <Tap key={`${e.id ?? 'ev'}-${idx}`} disabled={!done} onPress={() => done && setEvalItem(e)} style={s.card}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={[s.h2, { flex: 1 }]}>{e.form_title}</Text>
                    <Pill status={done ? 'approved' : 'pending'} label={done ? 'Completed' : 'Pending'} />
                  </View>
                  <Text style={{ fontWeight: '600', marginTop: 4 }}>{e.student_name}</Text>
                  <Text style={s.muted}>{e.company_name}</Text>
                  {done && e.score != null ? <Text style={{ marginTop: 4, fontWeight: '700' }}>Score: {e.score} · Tap to view</Text> : null}
                </Tap>
              );
            }) : <Empty icon="check-circle" title="No company evaluations" text="No company evaluation requests found." />
          ) : filteredReports.length ? filteredReports.map((q) => {
            const pillStatus = q.status === 'approved' ? 'approved' : q.status === 'returned' ? 'rejected' : 'pending';
            const pillLabel = q.status === 'approved' ? 'Approved' : q.status === 'returned' ? 'Returned' : q.status === 'not_submitted' || q.status === 'pending' ? 'Not Submitted' : 'For Review';
            return (
              <Tap
                key={q.id}
                label={q.title}
                disabled={!q.submissionId}
                onPress={() => q.submissionId && nav.push('review', { kind: 'rep', item: q })}
                style={s.card}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={[s.h2, { flex: 1 }]}>{q.title}</Text>
                  <Pill status={pillStatus} label={pillLabel} />
                </View>
                <Text style={{ fontWeight: '600', marginTop: 4 }}>
                  {q.student}{q.studentIdNo ? ` · ${q.studentIdNo}` : ''}{q.program ? ` · ${q.program}` : ''}
                </Text>
                <Text style={[s.muted, { marginTop: 2 }]}>
                  {q.reportType}{q.deadline ? ` · Due ${fmtDate(q.deadline)}` : ''}{q.sent ? ` · Submitted ${fmtDate(q.sent)}` : ''}
                </Text>
                {q.files?.length ? (
                  <Text style={[s.muted, { marginTop: 2 }]}>📎 {q.files[0].name}</Text>
                ) : null}
              </Tap>
            );
          }) : liveReports !== null ? <Empty icon="check-circle" title="All caught up" text="No reports in this filter." /> : null}
        </View>
      ) : (
        <>
          <SearchBar
            value={seg === 'req' ? reqQ : jrnQ}
            onChangeText={seg === 'req' ? setReqQ : setJrnQ}
            placeholder={seg === 'req' ? 'Search student or requirement...' : 'Search student or journal...'}
          />
          <Chips
            value={seg === 'req' ? reqFilter : jrnFilter}
            onChange={seg === 'req' ? setReqFilter : setJrnFilter}
            options={seg === 'req' ? [
              { k: 'submitted', l: `For Review (${reqCounts.submitted})` },
              { k: 'approved', l: `Approved (${reqCounts.approved})` },
              { k: 'returned', l: `Returned (${reqCounts.returned})` },
            ] : [
              { k: 'submitted', l: `For Review (${jrnCounts.submitted})` },
              { k: 'approved', l: `Approved (${jrnCounts.approved})` },
              { k: 'returned', l: `Returned (${jrnCounts.returned})` },
            ]}
          />
          <View style={{ height: 10 }} />
          {seg === 'jrn' && liveJournals === null ? <Text style={s.muted}>Loading submitted journals…</Text> : null}
          {rows.length ? rows.map((q) => {
            const pillStatus = q.status === 'approved' ? 'approved' : q.status === 'returned' || q.status === 'rejected' ? 'rejected' : 'pending';
            const pillLabel = q.status === 'approved' ? 'Approved' : q.status === 'returned' || q.status === 'rejected' ? 'Returned' : 'For Review';
            return (
              <Tap key={q.id} label={q.title} onPress={() => nav.push('review', { kind: seg, item: q })} style={s.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={[s.h2, { flex: 1 }]}>{q.title}</Text><Pill status={pillStatus} label={pillLabel} /></View>
                <Text style={[s.muted, { marginTop: 6 }]}>{q.student} · Submitted {fmtDate(q.sent)}</Text>
                {seg === 'jrn' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 }}>
                    <Icon name="image" size={13} color={q.proofs > 0 ? C.navy : C.muted} />
                    <Text style={q.proofs > 0 ? { fontSize: 12, fontWeight: '600', color: C.navy } : s.muted}>
                      {q.proofs > 0 ? 'Proof image attached' : 'No proof image'}
                    </Text>
                  </View>
                ) : q.files?.length ? (
                  <Text style={[s.muted, { marginTop: 4 }]}>📎 {q.files[0].name}</Text>
                ) : null}
              </Tap>
            );
          }) : !(seg === 'req' && loading) && <Empty icon="check-circle" title="All caught up" text="No submissions in this filter." />}
        </>
      )}
      {evalItem ? <EvalReviewSheet item={evalItem} onClose={() => setEvalItem(null)} /> : null}
    </Screen>
  );
}
