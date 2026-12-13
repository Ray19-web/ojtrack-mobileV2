import { supabase } from './supabase';
const { parseFileDownloadResponse } = require('./fileDownloadContract');

async function endpoint(action, body, headers = {}) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in again to continue.');
  const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/feature-files?action=${action}`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, ...headers }, body });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'File action failed.');
  return action === 'download' ? parseFileDownloadResponse(result) : result;
}

export function downloadFeatureFile(kind, target) { return endpoint('download', JSON.stringify({ kind, target }), { 'Content-Type': 'application/json' }); }
export async function uploadFeatureFile({ kind, target, context = {}, requestId, name, bytes, fields = {} }) {
  await endpoint('upload', bytes, { 'Content-Type': 'application/octet-stream', 'x-kind': kind, 'x-target': String(target), 'x-context': encodeURIComponent(JSON.stringify(context || {})), 'x-request-id': requestId, 'x-filename': encodeURIComponent(name) });
  const { data, error } = await supabase.rpc('mobile_commit_feature_upload', { p_request: requestId, p_fields: fields });
  if (error) throw new Error(error.message);
  return data || {};
}

export async function attachJournalFile({ placementId, date, journalDayId = null, revisionId, requestId, name, bytes }) {
  const context = { date, journal_day_id: journalDayId };
  await endpoint('upload', bytes, { 'Content-Type': 'application/octet-stream', 'x-kind': 'journal', 'x-target': String(placementId), 'x-context': encodeURIComponent(JSON.stringify(context)), 'x-request-id': requestId, 'x-filename': encodeURIComponent(name) });
  const { error } = await supabase.rpc('mobile_attach_journal_file', { p_request: requestId, p_revision_id: Number(revisionId) });
  if (error) throw new Error(error.message);
}

export async function attachAnnouncementFile({ announcementId, requestId, name, bytes }) {
  await endpoint('upload', bytes, { 'Content-Type': 'application/octet-stream', 'x-kind': 'announcement', 'x-target': String(announcementId), 'x-context': encodeURIComponent('{}'), 'x-request-id': requestId, 'x-filename': encodeURIComponent(name) });
  const { error } = await supabase.rpc('mobile_attach_announcement_file', { p_request: requestId, p_announcement_id: announcementId });
  if (error) throw new Error(error.message);
}
