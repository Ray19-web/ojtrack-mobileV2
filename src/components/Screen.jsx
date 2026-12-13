import React, { useState, useCallback } from 'react';
import { View, ScrollView, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from './Header';
import { C, s } from '../theme/index';
import { useApp } from '../context/AppContext';

export function Screen({ title, back, children, scroll = true, fab, onRefresh, refreshing: controlledRefreshing }) {
  const insets = useSafeAreaInsets();
  const app = useApp();
  const [internalRefreshing, setInternalRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = useCallback(async () => {
    setInternalRefreshing(true);
    try {
      if (typeof onRefresh === 'function') {
        await onRefresh();
      } else {
        setRefreshKey((k) => k + 1);
        if (app?.setStore) {
          app.setStore((p) => ({ ...p, refreshTick: (p.refreshTick || 0) + 1 }));
        }
      }
    } finally {
      setTimeout(() => setInternalRefreshing(false), 350);
    }
  }, [onRefresh, app]);

  const isRefreshing = controlledRefreshing !== undefined ? controlledRefreshing : internalRefreshing;

  return (
    <View style={[s.fill, { paddingTop: insets.top }]}>
      <Header title={title} back={back} />
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={C.navy}
              colors={[C.navy]}
            />
          }
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: (back ? insets.bottom + 40 : Math.max(insets.bottom, 10) + 110) + (fab ? 68 : 0) }}>
          <View key={refreshKey}>{children}</View>
        </ScrollView>
      ) : <View style={{ flex: 1 }}>{children}</View>}
      {fab}
    </View>
  );
}
