import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
const { parseProfileWorkspace, parseProfileWorkspaceResponse } = require('./profileWorkspaceContract');
const { parseDashboardWorkspaceResponse } = require('./dashboardWorkspaceContract');
const { parseNotificationsWorkspaceResponse } = require('./notificationsWorkspaceContract');
const { parseAnnouncementsWorkspaceResponse } = require('./announcementsWorkspaceContract');
const { parseMessagesWorkspaceResponse, parseThreadsWorkspace } = require('./messagesWorkspaceContract');
const { parseAttendanceWorkspaceResponse } = require('./attendanceWorkspaceContract');
const { parseJournalWorkspaceResponse } = require('./journalWorkspaceContract');
const { parseMonthlyReportMutationResponse } = require('./monthlyReportMutationContract');
const { studentAuthEmail } = require('../navigation/loginIdentifier');

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigured = Boolean(url && key && url.startsWith('https://') && !url.includes('your-project'));

const sessionStorage = Platform.OS === 'web' ? AsyncStorage : {
  getItem: (storageKey) => SecureStore.getItemAsync(storageKey),
  setItem: (storageKey, value) => SecureStore.setItemAsync(storageKey, value, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }),
  removeItem: (storageKey) => SecureStore.deleteItemAsync(storageKey),
};

export const supabase = supabaseConfigured
  ? createClient(url, key, {
    auth: {
      storage: sessionStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  })
  : null;

export { studentAuthEmail };

export async function fetchDashboardWorkspace() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_dashboard_workspace');
  return parseDashboardWorkspaceResponse({ data, error });
}

export async function fetchProfileWorkspace() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_profile_workspace');
  return parseProfileWorkspaceResponse({ data, error });
}

export async function fetchNotificationsWorkspace() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_notifications_workspace', { p_filter: 'all' });
  return parseNotificationsWorkspaceResponse({ data, error });
}

export async function markNotificationRead(id) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { error } = await supabase.rpc('mobile_read_notification', { p_id: id });
  if (error) throw new Error(error.message);
}

export async function markAllNotificationsRead() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { error } = await supabase.rpc('mobile_mark_all_notifications_read');
  if (error) throw new Error(error.message);
}

export async function fetchAnnouncementsWorkspace() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_announcements_workspace');
  const parsed = parseAnnouncementsWorkspaceResponse({ data, error });
  const ids = parsed.feed.map((item) => Number(item.id)).filter(Number.isFinite);
  if (ids.length) {
    const { data: rows } = await supabase
      .from('announcement_post_attachments')
      .select('announcement_post_id,attachment_id')
      .in('announcement_post_id', ids);
    if (Array.isArray(rows) && rows.length) {
      const attIds = [...new Set(rows.map((r) => Number(r.attachment_id)).filter(Number.isFinite))];
      const metaById = new Map();
      if (attIds.length) {
        const { data: attRows } = await supabase.from('attachments').select('id,original_filename,detected_mime,storage_key').in('id', attIds);
        for (const a of attRows || []) metaById.set(Number(a.id), a);
      }
      const byAnn = new Map();
      for (const row of rows) {
        const key = Number(row.announcement_post_id);
        const meta = metaById.get(Number(row.attachment_id));
        if (!byAnn.has(key)) byAnn.set(key, []);
        byAnn.get(key).push({
          id: row.attachment_id,
          name: meta?.original_filename || `Attachment #${row.attachment_id}`,
          mime_type: meta?.detected_mime || '',
          storage_key: meta?.storage_key || '',
        });
      }
      parsed.feed = parsed.feed.map((item) => ({
        ...item,
        attachments: Array.isArray(item.attachments) && item.attachments.length ? item.attachments : (byAnn.get(Number(item.id)) || []),
      }));
    }
  }
  return parsed;
}

export async function fetchThreadsWorkspace(folder = 'active') {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_threads_workspace', { p_folder: folder, p_search: '', p_offset: 0, p_limit: 50 });
  return parseMessagesWorkspaceResponse({ data, error }, parseThreadsWorkspace);
}

export async function updatePassword(currentPassword, nextPassword) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user?.email) throw new Error('Your session has expired. Please sign in again.');
  const { error: verifyError } = await supabase.auth.signInWithPassword({ email: userData.user.email, password: currentPassword });
  if (verifyError) throw new Error('Your current password is incorrect.');
  const { error } = await supabase.auth.updateUser({ password: nextPassword });
  if (error) throw new Error(error.message);
}

export async function updateProfile(payload) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_update_profile', { p_payload: payload });
  if (error) throw new Error(error.message);
  return data && typeof data === 'object' && !Array.isArray(data)
    ? parseProfileWorkspace(data)
    : data;
}

export async function fetchAttendanceWorkspace() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_attendance_workspace', {});
  return parseAttendanceWorkspaceResponse({ data, error });
}

export async function fetchJournalWorkspace() {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_journal_workspace', { p_student_id: null, p_search: null });
  return parseJournalWorkspaceResponse({ data, error });
}

export async function saveJournalEntry({ placementId, date, activities, learnings, challenges, minutes, journalDayId = null }) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_save_journal_entry', { p_placement_id: placementId ? Number(placementId) : null, p_date: date, p_activities: activities.trim(), p_learnings: learnings.trim(), p_challenges: challenges.trim(), p_minutes: Number(minutes), p_journal_day_id: journalDayId });
  if (error) throw new Error(error.message);
  return data;
}

export async function submitMonthlyReport(month) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc('mobile_submit_monthly_report', { p_month: month });
  return parseMonthlyReportMutationResponse({ data, error });
}

export async function reviewJournal(revisionId, decision, notes) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { error } = await supabase.rpc('mobile_review_journal', { p_revision_id: Number(revisionId), p_decision: decision, p_notes: notes.trim() });
  if (error) throw new Error(error.message);
}
