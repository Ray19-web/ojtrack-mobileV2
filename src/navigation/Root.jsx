import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { View, StatusBar, BackHandler } from 'react-native';
import { TabBar, Toast } from '../components/index';
import { C, s } from '../theme/index';
import { Ctx } from '../context/AppContext';
import { STACK } from './stack';
import { TABS } from './tabs';
import { Login } from '../screens/auth/Login';
import { StudentTasks } from '../screens/student/StudentTasks';
import { fetchDashboardWorkspace, fetchNotificationsWorkspace, fetchProfileWorkspace, supabase, supabaseConfigured } from '../lib/supabase';
const { createClearedSessionState, createRequestGeneration } = require('./sessionLifecycle');
const { parseAuthenticatedProfileResponse } = require('./profileContract');
const { resolveSignInEmail } = require('./loginIdentifier');

export function Root({ onReady }) {
  const [session, setSession] = useState(null);
  const [tab, setTab] = useState('home');
  const [tabParams, setTabParams] = useState(null);
  const [stack, setStack] = useState([]);
  const [toast, setToast] = useState(null);
  const [store, setStore] = useState({});
  const [authReady, setAuthReady] = useState(!supabaseConfigured);
  const timer = useRef(null);
  const seenNotifIds = useRef(null);
  const workspaceRequest = useRef(createRequestGeneration());
  const notify = useCallback((msg, tone = 'ok') => {
    setToast({ msg, tone });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2800);
  }, []);
  const nav = useMemo(() => ({
    params: tabParams,
    push: (name, params) => setStack((x) => [...x, { name, params }]),
    pop: () => setStack((x) => x.slice(0, -1)),
    go: (t, params = null) => { setStack([]); setTab(t); setTabParams(params); },
  }), [tabParams]);
  const patch = useCallback((id, obj) => setStore((p) => ({ ...p, ovr: { ...(p.ovr || {}), [id]: { ...((p.ovr || {})[id] || {}), ...obj } } })), []);
  const clearLocalSession = useCallback(() => {
    workspaceRequest.current.invalidate();
    const cleared = createClearedSessionState();
    setSession(cleared.session);
    setStack(cleared.stack);
    setTab(cleared.tab);
    setStore(cleared.store);
  }, []);
  const loadProfile = useCallback(async () => {
    if (!supabase) throw new Error('Supabase is not configured for this app.');
    const request = workspaceRequest.current.begin();
    const { data, error } = await supabase.rpc('mobile_me');
    if (!workspaceRequest.current.isCurrent(request)) throw new Error('Sign-in was interrupted. Please try again.');
    const profile = parseAuthenticatedProfileResponse({ data, error });
    setSession(profile);
    setStore((state) => ({ ...state, liveDashboard: null, liveProfile: null, workspaceStatus: 'loading', workspaceError: '' }));
    Promise.allSettled([fetchDashboardWorkspace(), fetchProfileWorkspace()])
      .then(([dashRes, profRes]) => {
        if (!workspaceRequest.current.isCurrent(request)) return;
        const dashboard = dashRes.status === 'fulfilled' ? dashRes.value : null;
        const liveProfile = profRes.status === 'fulfilled' ? profRes.value : null;
        const err = dashRes.status === 'rejected' ? dashRes.reason : profRes.status === 'rejected' ? profRes.reason : null;
        setStore((state) => ({
          ...state,
          liveDashboard: dashboard,
          liveProfile,
          workspaceStatus: liveProfile || dashboard ? 'ready' : 'error',
          workspaceError: err?.message || (liveProfile || dashboard ? '' : 'Could not load your official workspace.'),
        }));
      });
    setTab('home');
    return profile;
  }, []);
  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut({ scope: 'local' });
    clearLocalSession();
  }, [clearLocalSession]);
  const signIn = useCallback(async ({ identifier, password }) => {
    if (!supabase) throw new Error('Supabase is not configured for this app.');
    const email = resolveSignInEmail(identifier);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Invalid credentials. Please try again.');
    try {
      await loadProfile();
    } catch (error) {
      await supabase.auth.signOut({ scope: 'local' });
      clearLocalSession();
      throw error;
    }
  }, [loadProfile, clearLocalSession]);
  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    const restore = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session && active) {
        try { await loadProfile(); } catch { await supabase.auth.signOut({ scope: 'local' }); clearLocalSession(); }
      }
      if (active) setAuthReady(true);
    };
    restore();
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!next) { clearLocalSession(); setAuthReady(true); }
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [loadProfile, clearLocalSession]);
  useEffect(() => {
    if (!session) {
      seenNotifIds.current = null;
      return undefined;
    }
    let active = true;
    const poll = () => {
      fetchNotificationsWorkspace()
        .then((res) => {
          if (!active) return;
          const items = res.items || [];
          const unread = items.filter((item) => !item.is_read);
          if (seenNotifIds.current !== null) {
            const fresh = unread.find((item) => !seenNotifIds.current.has(String(item.id)));
            if (fresh) notify(fresh.message || 'New update received.', 'info');
          }
          seenNotifIds.current = new Set(items.map((item) => String(item.id)));
          setStore((prev) => ({ ...prev, notifications: items }));
        })
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 30000);
    return () => { active = false; clearInterval(id); };
  }, [session, notify]);
  useEffect(() => {
    if (authReady) onReady?.();
  }, [authReady, onReady]);
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => { if (stack.length) { setStack((x) => x.slice(0, -1)); return true; } return false; });
    return () => h.remove();
  }, [stack.length]);
  const ctx = useMemo(() => ({ session, setSession, nav, notify, store, setStore, ovr: store.ovr || {}, patch, signOut }), [session, nav, notify, store, patch, signOut]);
  const tabs = session ? TABS[session.role] : [];
  const Active = (tabs.find((t) => t.k === tab) || tabs[0] || {}).C;
  const top = stack.length ? stack[stack.length - 1] : null;
  const Top = top ? STACK[top.name] : null;
  const isStudentOnboarding = session?.role === 'student' && (session?.ojt_status === 'pending' || /onboarding/i.test(store.workspaceError || ''));
  return (
    <Ctx.Provider value={ctx}>
      <View style={s.fill}>
        <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
        {!authReady ? null : !session ? <Login onLogin={signIn} configured={supabaseConfigured} /> : (
          <>
            <View style={[s.fill, Top && { display: 'none' }]}>
              {isStudentOnboarding ? <StudentTasks onboardingOnly /> : <Active params={tabParams} />}
            </View>
            {Top ? <Top key={stack.length} params={top.params} /> : null}
            {!Top && !isStudentOnboarding ? <TabBar tabs={tabs} active={tab} onChange={(k) => { setStack([]); setTab(k); setTabParams(null); }} /> : null}
          </>
        )}
        <Toast toast={toast} />
      </View>
    </Ctx.Provider>
  );
}
