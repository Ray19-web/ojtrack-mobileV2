import React from 'react';
import { Text } from 'react-native';
import { Btn, Card, Row, Screen } from '../../components/index';
import { s } from '../../theme/index';
import { ROLE_LABEL } from '../../constants/roles';
import { useApp } from '../../context/AppContext';

export function MoreScreen({ title = 'More', items }) {
  const { nav, signOut, session } = useApp();
  return (
    <Screen title={title}>
      <Text style={s.h1}>More</Text>
      <Card style={{ paddingVertical: 4 }}>
        {items.map((it, i) => <Row key={it.go} icon={it.icon} title={it.label} sub={it.sub} last={i === items.length - 1} onPress={() => nav.push(it.go)} />)}
      </Card>
      <Card><Row avatar={session.name} title={session.name} sub={`${ROLE_LABEL[session.role]} · ${session.login}`} last onPress={() => nav.push('profile')} /></Card>
      <Btn variant="danger" label="Sign out" icon="log-out" onPress={signOut} />
    </Screen>
  );
}
