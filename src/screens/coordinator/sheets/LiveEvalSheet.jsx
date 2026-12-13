import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Card, Field, Icon, Pill, Seg, Sheet, Tap } from '../../../components/index';
import { C, s } from '../../../theme/index';
import {
  addEvalCriterion,
  addEvalRule,
  addEvalSection,
  deleteEvalCriterion,
  deleteEvalRule,
  deleteEvalSection,
  fetchEvaluationBuilder,
  publishEvalForm,
  saveEvaluationForm,
} from '../../../lib/evaluations';

const STEPS = [
  { k: 1, l: 'Details' },
  { k: 2, l: 'Questions' },
  { k: 3, l: 'Rules' },
  { k: 4, l: 'Review' },
];

export function LiveEvalSheet({ form = null, onClose, onChanged }) {
  const [versionId, setVersionId] = useState(form?.id || null);
  const [step, setStep] = useState(form?.id ? 2 : 1);
  const [title, setTitle] = useState(form?.title || '');
  const [description, setDescription] = useState(form?.description || '');
  const [scoreMode, setScoreMode] = useState(form?.score_mode === 'points' ? 'points' : 'percentage');
  const [sections, setSections] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Section & criterion inputs
  const [secTitle, setSecTitle] = useState('');
  const [critInputs, setCritInputs] = useState({});

  // Rating rule inputs
  const [ruleMin, setRuleMin] = useState('');
  const [ruleMax, setRuleMax] = useState('');
  const [ruleLabel, setRuleLabel] = useState('');
  const [ruleDesc, setRuleDesc] = useState('');

  const loadBuilder = useCallback(async (vid) => {
    if (!vid) return;
    setLoading(true);
    try {
      const data = await fetchEvaluationBuilder(vid);
      if (data?.title) setTitle(data.title);
      if (data?.description !== undefined) setDescription(data.description || '');
      if (data?.score_mode) setScoreMode(data.score_mode === 'points' ? 'points' : 'percentage');
      setSections(Array.isArray(data?.sections) ? data.sections : []);
      setRules(Array.isArray(data?.rules) ? data.rules : []);
    } catch (cause) {
      setError(cause.message || 'Could not load evaluation form details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!versionId) return;
    let active = true;
    fetchEvaluationBuilder(versionId)
      .then((data) => {
        if (!active) return;
        if (data?.title) setTitle(data.title);
        if (data?.description !== undefined) setDescription(data.description || '');
        if (data?.score_mode) setScoreMode(data.score_mode === 'points' ? 'points' : 'percentage');
        setSections(Array.isArray(data?.sections) ? data.sections : []);
        setRules(Array.isArray(data?.rules) ? data.rules : []);
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load evaluation form details.');
      });
    return () => { active = false; };
  }, [versionId]);

  const handleSaveDetails = async () => {
    if (!title.trim()) {
      setError('Form title is required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await saveEvaluationForm({ versionId, title, description, scoreMode });
      const newId = res?.version_id || res?.id || versionId;
      if (newId) setVersionId(newId);
      await onChanged?.();
      setStep(2);
    } catch (cause) {
      setError(cause.message || 'Could not save evaluation form.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSection = async () => {
    if (!secTitle.trim() || !versionId) return;
    setBusy(true);
    setError('');
    try {
      await addEvalSection({ versionId, title: secTitle });
      setSecTitle('');
      await loadBuilder(versionId);
    } catch (cause) {
      setError(cause.message || 'Could not add section.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSection = async (sectionId) => {
    if (!versionId) return;
    setBusy(true);
    setError('');
    try {
      await deleteEvalSection({ versionId, sectionId });
      await loadBuilder(versionId);
    } catch (cause) {
      setError(cause.message || 'Could not delete section.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddCriterion = async (sectionId) => {
    const inp = critInputs[sectionId] || {};
    if (!inp.label?.trim() || !versionId) {
      setError('Enter a criterion label.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await addEvalCriterion({
        versionId,
        sectionId,
        label: inp.label,
        maxScore: scoreMode === 'points' ? (Number(inp.maxScore) || 5) : 100,
      });
      setCritInputs((prev) => ({ ...prev, [sectionId]: { label: '', maxScore: '' } }));
      await loadBuilder(versionId);
    } catch (cause) {
      setError(cause.message || 'Could not add criterion.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCriterion = async (criterionId) => {
    if (!versionId) return;
    setBusy(true);
    setError('');
    try {
      await deleteEvalCriterion({ versionId, criterionId });
      await loadBuilder(versionId);
    } catch (cause) {
      setError(cause.message || 'Could not delete criterion.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddRule = async () => {
    if (!ruleLabel.trim() || ruleMin === '' || ruleMax === '' || !versionId) {
      setError('Enter min score, max score, and rating label.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await addEvalRule({
        versionId,
        minScore: ruleMin,
        maxScore: ruleMax,
        label: ruleLabel,
        description: ruleDesc,
      });
      setRuleMin('');
      setRuleMax('');
      setRuleLabel('');
      setRuleDesc('');
      await loadBuilder(versionId);
    } catch (cause) {
      setError(cause.message || 'Could not add rating rule.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRule = async (ruleId) => {
    if (!versionId) return;
    setBusy(true);
    setError('');
    try {
      await deleteEvalRule({ versionId, ruleId });
      await loadBuilder(versionId);
    } catch (cause) {
      setError(cause.message || 'Could not delete rating rule.');
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!versionId) return;
    const totalCrit = sections.reduce((sum, sec) => sum + (sec.criteria?.length || 0), 0);
    if (totalCrit === 0) {
      setError('Add at least one section and criterion before publishing.');
      setStep(2);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await publishEvalForm(versionId);
      await onChanged?.();
      onClose();
    } catch (cause) {
      setError(cause.message || 'Could not publish evaluation form.');
    } finally {
      setBusy(false);
    }
  };

  const totalCriteria = sections.reduce((sum, sec) => sum + (sec.criteria?.length || 0), 0);

  const footer = step === 1 ? (
    <Btn label={busy ? 'Saving…' : (versionId ? 'Save & Continue' : 'Create & Build')} disabled={busy} onPress={handleSaveDetails} />
  ) : step === 2 ? (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Btn style={{ flex: 1 }} variant="ghost" label="Back" onPress={() => setStep(1)} />
      <Btn style={{ flex: 1 }} label="Continue to Rules" onPress={() => setStep(3)} />
    </View>
  ) : step === 3 ? (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Btn style={{ flex: 1 }} variant="ghost" label="Back" onPress={() => setStep(2)} />
      <Btn style={{ flex: 1 }} label="Continue to Review" onPress={() => setStep(4)} />
    </View>
  ) : (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Btn style={{ flex: 1 }} variant="ghost" label="Save Draft" onPress={async () => { await onChanged?.(); onClose(); }} />
      <Btn style={{ flex: 1 }} label={busy ? 'Publishing…' : 'Publish Form'} disabled={busy} onPress={handlePublish} />
    </View>
  );

  return (
    <Sheet title={versionId ? 'Evaluation Form Builder' : 'Create Evaluation Form'} onClose={onClose} footer={footer}>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
        {STEPS.map((st) => {
          const active = step === st.k;
          const disabled = st.k > 1 && !versionId;
          return (
            <Tap
              key={st.k}
              disabled={disabled}
              onPress={() => !disabled && setStep(st.k)}
              style={{
                flex: 1,
                paddingVertical: 7,
                borderRadius: 10,
                alignItems: 'center',
                backgroundColor: active ? C.navy : C.surfaceAlt,
                opacity: disabled ? 0.45 : 1,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : C.text }}>
                {st.k}. {st.l}
              </Text>
            </Tap>
          );
        })}
      </View>

      {error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {error}</Text> : null}
      {loading ? <Text style={[s.muted, { marginBottom: 10 }]}>Loading form builder…</Text> : null}

      {step === 1 ? (
        <View>
          <Field label="Form title *" value={title} onChangeText={(t) => { setTitle(t); setError(''); }} placeholder="e.g. BSIT OJT Performance Evaluation" />
          <Field label="Description" multiline value={description} onChangeText={setDescription} placeholder="Instructions reviewers will see..." />
          <Text style={s.label}>Scoring mode</Text>
          <Seg
            value={scoreMode}
            onChange={setScoreMode}
            options={[{ k: 'percentage', l: 'Percentage (0–100)' }, { k: 'points', l: 'Point-based' }]}
          />
          <Text style={[s.muted, { marginTop: 8 }]}>
            {scoreMode === 'percentage'
              ? 'Each criterion is scored from 0 to 100; the final score is their average.'
              : 'Each criterion has a custom maximum point value; the final score is the sum of points.'}
          </Text>
        </View>
      ) : null}

      {step === 2 ? (
        <View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Field label="New section title" value={secTitle} onChangeText={setSecTitle} placeholder="e.g. Work Attitude & Ethics" />
            </View>
            <Btn small label="Add" disabled={busy || !secTitle.trim()} onPress={handleAddSection} style={{ marginBottom: 12 }} />
          </View>

          {sections.length === 0 ? (
            <Text style={s.muted}>No sections yet. Add a section above, then add criteria inside it.</Text>
          ) : (
            sections.map((sec) => {
              const inp = critInputs[sec.id] || { label: '', maxScore: '' };
              return (
                <Card key={sec.id} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={[s.h2, { flex: 1 }]}>{sec.title}</Text>
                    <Tap label="Delete section" onPress={() => handleDeleteSection(sec.id)}>
                      <Icon name="trash-2" size={16} color={C.danger} />
                    </Tap>
                  </View>

                  {(sec.criteria || []).map((c) => (
                    <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: C.border }}>
                      <Text style={{ flex: 1, color: C.text, fontSize: 13 }}>{c.label}</Text>
                      <Text style={[s.muted, { marginHorizontal: 8 }]}>
                        {scoreMode === 'points' ? `${c.max_score || 5} pts` : '0–100%'}
                      </Text>
                      <Tap label="Delete criterion" onPress={() => handleDeleteCriterion(c.id)}>
                        <Icon name="x" size={15} color={C.danger} />
                      </Tap>
                    </View>
                  ))}

                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end', marginTop: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Field
                        label="Add criterion"
                        value={inp.label}
                        onChangeText={(t) => setCritInputs((p) => ({ ...p, [sec.id]: { ...inp, label: t } }))}
                        placeholder="Criterion question or statement"
                      />
                    </View>
                    {scoreMode === 'points' ? (
                      <View style={{ width: 68 }}>
                        <Field
                          label="Max"
                          keyboardType="numeric"
                          value={inp.maxScore}
                          onChangeText={(t) => setCritInputs((p) => ({ ...p, [sec.id]: { ...inp, maxScore: t } }))}
                          placeholder="5"
                        />
                      </View>
                    ) : null}
                    <Btn small label="+" disabled={busy} onPress={() => handleAddCriterion(sec.id)} style={{ marginBottom: 12 }} />
                  </View>
                </Card>
              );
            })
          )}
        </View>
      ) : null}

      {step === 3 ? (
        <View>
          <Text style={[s.muted, { marginBottom: 10 }]}>Define score ranges and their descriptive ratings (optional).</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Field label="Min score" keyboardType="numeric" value={ruleMin} onChangeText={setRuleMin} placeholder="90" /></View>
            <View style={{ flex: 1 }}><Field label="Max score" keyboardType="numeric" value={ruleMax} onChangeText={setRuleMax} placeholder="100" /></View>
          </View>
          <Field label="Rating label" value={ruleLabel} onChangeText={setRuleLabel} placeholder="e.g. Excellent" />
          <Field label="Meaning / description" value={ruleDesc} onChangeText={setRuleDesc} placeholder="Exceeds expectations..." />
          <Btn small label="Add rating rule" disabled={busy} onPress={handleAddRule} style={{ marginBottom: 14 }} />

          {rules.map((r) => (
            <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.h2}>{r.label} ({r.min_score}–{r.max_score})</Text>
                {r.description ? <Text style={s.muted}>{r.description}</Text> : null}
              </View>
              <Tap label="Delete rule" onPress={() => handleDeleteRule(r.id)}>
                <Icon name="trash-2" size={16} color={C.danger} />
              </Tap>
            </Card>
          ))}
        </View>
      ) : null}

      {step === 4 ? (
        <View>
          <Card style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={[s.h2, { flex: 1 }]}>{title}</Text>
              <Pill status="draft" label="Ready to Publish" />
            </View>
            {description ? <Text style={[s.muted, { marginBottom: 8 }]}>{description}</Text> : null}
            <Text style={s.muted}>
              Scoring: {scoreMode === 'points' ? 'Point-based' : 'Percentage (0–100)'} · {sections.length} section(s) · {totalCriteria} criteria · {rules.length} rating rule(s)
            </Text>
          </Card>
          <Text style={s.muted}>
            Publishing activates this evaluation form so it can be sent to companies. You can also save as a draft to finish later.
          </Text>
        </View>
      ) : null}

      <View style={{ height: 10 }} />
    </Sheet>
  );
}
