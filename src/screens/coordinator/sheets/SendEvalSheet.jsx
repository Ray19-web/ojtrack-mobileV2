import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Field, Icon, Sheet, Tap } from '../../../components/index';
import { C, s } from '../../../theme/index';
import { fetchEvalCompanies, sendEvalForms } from '../../../lib/evaluations';

export function SendEvalSheet({ forms = [], onClose, onSent }) {
  const activeForms = useMemo(
    () => (forms || []).filter((f) => f.status === 'published' || f.status === 'active'),
    [forms],
  );
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selForms, setSelForms] = useState([]);
  const [selComps, setSelComps] = useState([]);
  const [formQ, setFormQ] = useState('');
  const [compQ, setCompQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchEvalCompanies()
      .then((data) => {
        if (active) setCompanies(Array.isArray(data) ? data : []);
      })
      .catch((cause) => {
        if (active) setError(cause.message || 'Could not load companies.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filteredForms = useMemo(() => {
    const q = formQ.trim().toLowerCase();
    return q ? activeForms.filter((f) => (f.title || '').toLowerCase().includes(q)) : activeForms;
  }, [activeForms, formQ]);

  const filteredComps = useMemo(() => {
    const q = compQ.trim().toLowerCase();
    return q ? companies.filter((c) => (c.company_name || '').toLowerCase().includes(q)) : companies;
  }, [companies, compQ]);

  const toggle = (list, setList, id) => {
    setError('');
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSend = async () => {
    if (selForms.length === 0) return setError('Select at least one evaluation form.');
    if (selComps.length === 0) return setError('Select at least one company.');
    setBusy(true);
    setError('');
    try {
      const res = await sendEvalForms({ versionIds: selForms, companyIds: selComps });
      const count = res?.assignments ?? selComps.length;
      await onSent?.(`Sent ${selForms.length} form(s) to ${selComps.length} company/companies (${count} assignment(s)).`);
      onClose();
    } catch (cause) {
      setError(cause.message || 'Could not send evaluation forms.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      title="Send Form to Company"
      onClose={onClose}
      footer={
        <Btn
          label={busy ? 'Sending…' : `Send (${selForms.length} form · ${selComps.length} company)`}
          disabled={busy}
          onPress={handleSend}
        />
      }
    >
      {error ? <Text style={[s.err, { marginBottom: 10 }]}>⚠ {error}</Text> : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <Text style={s.label}>Evaluation Forms *</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tap onPress={() => setSelForms(filteredForms.map((f) => f.version_id ?? f.id ?? f.evaluation_definition_version_id).filter(Boolean))}>
            <Text style={{ color: C.navy, fontWeight: '700', fontSize: 12 }}>Select All</Text>
          </Tap>
          <Tap onPress={() => setSelForms([])}>
            <Text style={{ color: C.muted, fontWeight: '600', fontSize: 12 }}>Clear</Text>
          </Tap>
        </View>
      </View>
      <Field value={formQ} onChangeText={setFormQ} placeholder="Search evaluation forms..." />
      {filteredForms.length === 0 ? (
        <Text style={[s.muted, { marginBottom: 12 }]}>No published evaluation forms available.</Text>
      ) : (
        <View style={{ marginBottom: 14 }}>
          {filteredForms.map((f, idx) => {
            const fid = f.version_id ?? f.id ?? f.evaluation_definition_version_id;
            const on = fid != null && selForms.includes(fid);
            return (
              <Tap
                key={`${fid ?? 'form'}-${idx}`}
                onPress={() => fid != null && toggle(selForms, setSelForms, fid)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border }}
              >
                <Icon name={on ? 'check-square' : 'square'} size={18} color={on ? C.navy : C.muted} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontWeight: '600' }}>{f.title}</Text>
                  <Text style={s.muted}>{f.score_mode === 'points' ? 'Point-based' : 'Percentage-based'}</Text>
                </View>
              </Tap>
            );
          })}
        </View>
      )}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <Text style={s.label}>Companies *</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tap onPress={() => setSelComps(filteredComps.map((c) => c.id))}>
            <Text style={{ color: C.navy, fontWeight: '700', fontSize: 12 }}>Select All</Text>
          </Tap>
          <Tap onPress={() => setSelComps([])}>
            <Text style={{ color: C.muted, fontWeight: '600', fontSize: 12 }}>Clear</Text>
          </Tap>
        </View>
      </View>
      <Field value={compQ} onChangeText={setCompQ} placeholder="Search companies..." />
      {loading ? (
        <Text style={s.muted}>Loading companies…</Text>
      ) : filteredComps.length === 0 ? (
        <Text style={s.muted}>No companies with active student placements found.</Text>
      ) : (
        filteredComps.map((c) => {
          const on = selComps.includes(c.id);
          return (
            <Tap
              key={c.id}
              onPress={() => toggle(selComps, setSelComps, c.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border }}
            >
              <Icon name={on ? 'check-square' : 'square'} size={18} color={on ? C.navy : C.muted} />
              <Text style={{ flex: 1, color: C.text, fontWeight: '600' }}>{c.company_name}</Text>
            </Tap>
          );
        })
      )}

      <View style={{ height: 10 }} />
    </Sheet>
  );
}
