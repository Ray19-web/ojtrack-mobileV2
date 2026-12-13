import React from 'react';
import { View, Text } from 'react-native';
import { Pill, Card, Stat, Row, Screen } from '../../components/index';
import { C, s } from '../../theme/index';
import { EVAL_RESULTS } from '../../data/coordinator';
import { fmt } from '../../utils/dates';

export function EvalResults({ params }) {
  const done = EVAL_RESULTS.filter((r) => r.score);
  return (
    <Screen title="Results" back>
      <Text style={s.h1}>{params.form.title}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}><Stat label="Submitted" value={done.length} /><Stat label="Awaiting" value={EVAL_RESULTS.length - done.length} /></View>
      <Card>{EVAL_RESULTS.map((r, i) => (
        <Row key={r.student} avatar={r.student} title={r.student} sub={r.score ? `${r.by} · ${fmt(r.date)}` : `Waiting for ${r.by}`} last={i === EVAL_RESULTS.length - 1}
          right={r.score ? <Text style={{ color: C.navy, fontSize: 16, fontWeight: '800' }}>{r.score}</Text> : <Pill status="waiting" />} />
      ))}</Card>
    </Screen>
  );
}
