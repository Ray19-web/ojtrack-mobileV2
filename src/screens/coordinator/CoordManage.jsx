import React, { useCallback, useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { Tap, Btn, Pill, Card, Seg, Screen, SearchBar, Chips, Fab } from '../../components/index';
import { s } from '../../theme/index';
import { useApp, usePersist } from '../../context/AppContext';
import { REP_TPL } from '../../data/coordinator';
import { AssignSheet } from './sheets/AssignSheet';
import { TemplateSheet } from './sheets/TemplateSheet';
import { RequirementAuthoringSheet } from './sheets/RequirementAuthoringSheet';
import { fetchArchivedRequirementTemplates, fetchRequirementAuthoring, restoreRequirementTemplate } from '../../lib/requirements';
import { fetchAdminReportsOversight } from '../../lib/admin';
import { supabase } from '../../lib/supabase';
import { fetchEvaluationWorkspace } from '../../lib/evaluations';
import { LiveEvalSheet } from './sheets/LiveEvalSheet';
import { SendEvalSheet } from './sheets/SendEvalSheet';
import { EvalSubmissionsSheet } from './sheets/EvalSubmissionsSheet';

export function CoordManage() {
  const { nav, notify } = useApp();
  const [seg, setSeg] = useState('req');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [repT, setRepT] = usePersist('repT', REP_TPL);
  const [liveEvals, setLiveEvals] = useState(null);
  const [evalError, setEvalError] = useState('');
  const [sheet, setSheet] = useState(null);
  const [authoring, setAuthoring] = useState({ templates: [], students: [] });
  const [archivedReqs, setArchivedReqs] = useState([]);
  const [sentReports, setSentReports] = useState([]);
  const [reqFilter, setReqFilter] = useState('active');
  const [reqLoading, setReqLoading] = useState(true);
  const [reqError, setReqError] = useState('');
  const refreshAuthoring = useCallback(async () => {
    try {
      const [data, archived] = await Promise.all([
        fetchRequirementAuthoring(),
        fetchArchivedRequirementTemplates().catch(() => []),
      ]);
      setAuthoring(data);
      setArchivedReqs(archived);
      setReqError('');
    } catch (error) { setReqError(error.message || 'Could not load your requirement library.'); }
    finally { setReqLoading(false); }
  }, []);
  const refreshEvals = useCallback(async () => { try { const data = await fetchEvaluationWorkspace(); setLiveEvals(data.forms || []); setEvalError(''); } catch (error) { setEvalError(error.message || 'Could not load evaluation forms.'); } }, []);
  const refreshReports = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('mobile_list_report_templates');
      if (!error && Array.isArray(data)) {
        setRepT(data.map((t) => ({
          id: t.id,
          title: t.title,
          info: t.instructions || '',
          status: t.version_status || t.status || 'published',
        })));
      }
    } catch {}
  }, [setRepT]);

  useEffect(() => { refreshReports(); }, [refreshReports]);

  useEffect(() => { let active = true; fetchEvaluationWorkspace().then((data) => { if (active) { setLiveEvals(data.forms || []); setEvalError(''); } }).catch((error) => { if (active) setEvalError(error.message || 'Could not load evaluation forms.'); }); return () => { active = false; }; }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchRequirementAuthoring(),
      fetchArchivedRequirementTemplates().catch(() => []),
    ])
      .then(([data, archived]) => { if (active) { setAuthoring(data); setArchivedReqs(archived); setReqError(''); } })
      .catch((error) => { if (active) setReqError(error.message || 'Could not load your requirement library.'); })
      .finally(() => { if (active) setReqLoading(false); });
    return () => { active = false; };
  }, []);
  const upsert = (setter, it, base) => setter((l) => (it.id ? l.map((x) => (x.id === it.id ? it : x)) : [{ ...base, ...it, id: 'x' + Date.now() }, ...l]));

  useEffect(() => {
    if (seg !== 'rep' || statusFilter !== 'sent') return;
    let active = true;
    fetchAdminReportsOversight()
      .then((rows) => { if (active) setSentReports(rows || []); })
      .catch(() => { if (active) setSentReports([]); });
    return () => { active = false; };
  }, [seg, statusFilter]);

  const needle = q.trim().toLowerCase();
  const activeReqSource = reqFilter === 'archived' ? archivedReqs : authoring.templates;
  const filteredReqs = activeReqSource.filter((t) => !needle || `${t.name || ''} ${t.description || ''}`.toLowerCase().includes(needle));
  const templateNameById = new Map(authoring.templates.map((t) => [Number(t.id), t.name]));
  const sentStudents = (authoring.students || []).filter((st) => {
    const ids = Array.isArray(st.assigned_definition_ids) ? st.assigned_definition_ids : [];
    if (!ids.length) return false;
    if (!needle) return true;
    const reqNames = ids.map((id) => templateNameById.get(Number(id)) || '').join(' ');
    return `${st.name || ''} ${st.student_id_no || ''} ${st.program || ''} ${reqNames}`.toLowerCase().includes(needle);
  });
  const handleRestoreReq = async (definitionId) => {
    try {
      await restoreRequirementTemplate(definitionId);
      notify('Requirement template restored.');
      await refreshAuthoring();
    } catch (cause) {
      notify(cause.message || 'Could not restore requirement template.', 'bad');
    }
  };
  const filteredReps = repT.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (needle && !`${t.title || ''} ${t.info || ''}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  const filteredEvals = (liveEvals || []).filter((e) => {
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (needle && !`${e.title || ''} ${e.score_mode || ''}`.toLowerCase().includes(needle)) return false;
    return true;
  });
  const openAdd = () => (seg === 'eval' ? setSheet({ t: 'liveEval' }) : setSheet(seg === 'req' ? { t: 'liveReq', mode: 'add' } : { t: seg, item: null }));

  return (
    <Screen title="Templates" fab={<Fab label="Add" onPress={openAdd} />}>
      <Seg value={seg} onChange={(next) => { setSeg(next); setQ(''); setStatusFilter('all'); }} options={[{ k: 'req', l: 'Requirements' }, { k: 'rep', l: 'Reports' }, { k: 'eval', l: 'Evaluations' }]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <SearchBar value={q} onChange={setQ} placeholder={`Search ${seg === 'req' ? 'requirements' : seg === 'rep' ? 'reports' : 'evaluations'}…`} />
        </View>
        {seg !== 'eval' ? (
          <View style={{ marginBottom: 10 }}>
            <Btn variant="ghost" icon="users" label="Assign" onPress={() => setSheet(seg === 'req' ? { t: 'liveReq', mode: 'assign' } : { t: 'assign' })} style={{ height: 46, paddingHorizontal: 14 }} />
          </View>
        ) : null}
      </View>
      {seg === 'req' ? (
        <>
          <Chips wrap={false} value={reqFilter} onChange={setReqFilter} options={[{ k: 'active', l: 'Active' }, { k: 'sent', l: `Sent (${sentStudents.length})` }, { k: 'archived', l: `Archived (${archivedReqs.length})` }]} />
          <View style={{ height: 12 }} />
        </>
      ) : (
        <>
          <Chips wrap={false} value={statusFilter} onChange={setStatusFilter} options={seg === 'rep' ? [{ k: 'all', l: 'All' }, { k: 'published', l: 'Published' }, { k: 'draft', l: 'Draft' }, { k: 'sent', l: 'Sent' }] : [{ k: 'all', l: 'All' }, { k: 'published', l: 'Published' }, { k: 'draft', l: 'Draft' }]} />
          <View style={{ height: 12 }} />
        </>
      )}
      {seg === 'req' && reqLoading ? <Text style={s.muted}>Loading your requirement library…</Text> : null}
      {seg === 'req' && reqError ? <Text style={s.err}>⚠ {reqError}</Text> : null}
      {seg === 'req' && reqFilter === 'sent' ? (
        sentStudents.length ? sentStudents.map((st) => {
          const names = (st.assigned_definition_ids || []).map((id) => templateNameById.get(Number(id)) || `Requirement #${id}`);
          return (
            <Card key={st.id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={[s.h2, { flex: 1 }]}>{st.name}</Text>
                <Pill status="submitted" label={`${names.length} sent`} />
              </View>
              <Text style={[s.muted, { marginTop: 2 }]}>{st.student_id_no || '—'} · {st.program || '—'}</Text>
              <Text style={[s.muted, { marginTop: 6 }]}>{names.join(', ')}</Text>
            </Card>
          );
        }) : <Card><Text style={s.muted}>No requirements have been sent to students yet.</Text></Card>
      ) : null}
      {seg === 'req' && reqFilter !== 'sent' ? filteredReqs.map((t) => (
        reqFilter === 'archived' ? (
          <Card key={t.id} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[s.h2, { flex: 1 }]}>{t.name}</Text>
              <Pill status="archived" label="Archived" />
            </View>
            {t.description ? <Text style={[s.muted, { marginTop: 6 }]}>{t.description}</Text> : null}
            <Btn small variant="ghost" icon="rotate-ccw" label="Restore" onPress={() => handleRestoreReq(t.id)} style={{ marginTop: 10 }} />
          </Card>
        ) : (
          <Tap key={t.id} label={t.name} onPress={() => setSheet({ t: 'liveReq', mode: 'edit', item: t })} style={s.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={[s.h2, { flex: 1 }]}>{t.name}</Text><Pill status="active" /></View>
            <Text style={[s.muted, { marginTop: 6 }]}>Version {t.version_no}{t.description ? ` · ${t.description}` : ''}</Text>
          </Tap>
        )
      )) : null}
      {seg === 'req' && reqFilter !== 'sent' && !reqLoading && !filteredReqs.length ? <Card><Text style={s.muted}>No matching requirement templates.</Text></Card> : null}
      {seg === 'rep' && statusFilter === 'sent' ? (
        sentReports.filter((r) => !needle || `${r.title} ${r.studentName} ${r.studentId} ${r.program}`.toLowerCase().includes(needle)).map((r) => (
          <Card key={r.id} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[s.h2, { flex: 1 }]}>{r.title}</Text>
              <Pill status={r.latestStatus} />
            </View>
            <Text style={[s.muted, { marginTop: 4 }]}>{r.studentName} ({r.studentId}) · {r.program}</Text>
            {r.dueDate ? <Text style={[s.muted, { marginTop: 2 }]}>Due {r.dueDate}</Text> : null}
          </Card>
        ))
      ) : null}
      {seg === 'rep' && statusFilter !== 'sent' ? filteredReps.map((t) => (
        <Tap key={t.id} label={t.title} onPress={() => setSheet({ t: 'rep', item: t })} style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={[s.h2, { flex: 1 }]}>{t.title}</Text><Pill status={t.status === 'published' ? 'published' : 'draft'} label={t.status === 'published' ? 'Published' : 'Draft'} /></View>
          <Text style={[s.muted, { marginTop: 6 }]}>{t.info}</Text>
        </Tap>
      )) : null}
      {seg === 'eval' ? (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <Btn style={{ flex: 1 }} small icon="send" label="Send to Company" onPress={() => setSheet({ t: 'sendEval' })} />
          <Btn style={{ flex: 1 }} small variant="ghost" icon="file-text" label="Submissions" onPress={() => setSheet({ t: 'evalSubs' })} />
        </View>
      ) : null}
      {seg === 'eval' && liveEvals === null ? <Text style={s.muted}>Loading official evaluation forms…</Text> : null}
      {seg === 'eval' && evalError ? <Text style={s.err}>⚠ {evalError}</Text> : null}
      {seg === 'eval' ? filteredEvals.map((e, idx) => (
        <Card key={`${e.id ?? 'eval'}-${idx}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text style={[s.h2, { flex: 1 }]}>{e.title}</Text><Pill status={e.status === 'published' ? 'published' : 'draft'} label={e.status === 'published' ? 'Published' : 'Draft'} /></View>
          <Text style={[s.muted, { marginVertical: 6 }]}>{e.score_mode === 'percentage' ? 'Percentage-based' : 'Point-based'} · {e.criterion_count || 0} criteria · {e.sent_count || 0} sent · {e.submitted_count || 0} responses</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {e.status !== 'published' ? (
              <Btn style={{ flex: 1 }} small variant="ghost" label="Build / Edit" onPress={() => setSheet({ t: 'liveEval', item: e })} />
            ) : null}
            <Btn style={{ flex: 1 }} small label="Results" onPress={() => nav.push('evalResults', { form: e })} />
          </View>
        </Card>
      )) : null}
      {sheet && sheet.t === 'rep' ? (
        <TemplateSheet
          kind="rep"
          item={sheet.item}
          onClose={() => setSheet(null)}
          onSave={async (it, msg) => {
            try {
              const { error: rpcErr } = await supabase.rpc('mobile_save_report_template', {
                p_id: typeof it.id === 'number' ? it.id : null,
                p_title: it.title,
                p_info: it.info || '',
                p_status: it.status || 'published',
              });
              if (rpcErr) throw new Error(rpcErr.message);
              await refreshReports();
              setSheet(null);
              notify(msg);
            } catch (cause) {
              upsert(setRepT, it, {});
              setSheet(null);
              notify(cause.message || msg);
            }
          }}
        />
      ) : null}
      {sheet && sheet.t === 'assign' ? <AssignSheet kind="rep" templates={repT.filter((t) => t.status === 'published')} students={authoring.students || []} onClose={() => setSheet(null)} /> : null}
      {sheet && sheet.t === 'liveReq' ? (
        <RequirementAuthoringSheet
          mode={sheet.mode}
          template={sheet.item}
          authoring={authoring}
          onClose={() => setSheet(null)}
          onChanged={async (msg) => {
            await refreshAuthoring();
            notify(typeof msg === 'string' && msg ? msg : (sheet.mode === 'assign' ? 'Requirements assigned successfully.' : sheet.mode === 'add' ? 'Requirement template created.' : 'Requirement template updated.'));
          }}
        />
      ) : null}
      {sheet && sheet.t === 'liveEval' ? (
        <LiveEvalSheet
          form={sheet.item || null}
          onClose={() => setSheet(null)}
          onChanged={async (msg) => {
            await refreshEvals();
            notify(typeof msg === 'string' && msg ? msg : 'Evaluation form saved.');
          }}
        />
      ) : null}
      {sheet && sheet.t === 'sendEval' ? (
        <SendEvalSheet
          forms={liveEvals || []}
          onClose={() => setSheet(null)}
          onSent={async (msg) => {
            await refreshEvals();
            notify(msg || 'Evaluation forms sent.');
          }}
        />
      ) : null}
      {sheet && sheet.t === 'evalSubs' ? (
        <EvalSubmissionsSheet onClose={() => setSheet(null)} />
      ) : null}
    </Screen>
  );
}
