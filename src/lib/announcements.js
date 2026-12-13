import { supabase } from './supabase';
const { parseAnnouncementMutationResponse } = require('./announcementMutationContract');
const { buildAnnouncementCreatePayload, buildAnnouncementUpdatePayload } = require('./announcementAudience');

async function rpc(name, args = {}, parseResponse) { if (!supabase) throw new Error('Supabase is not configured for this app.'); const { data, error } = await supabase.rpc(name, args); if (parseResponse) return parseResponse({ data, error }); if (error) throw new Error(error.message); return data || {}; }
export function createAnnouncement(input) { return rpc('mobile_create_announcement', buildAnnouncementCreatePayload(input), parseAnnouncementMutationResponse); }
export function updateAnnouncement(input) { return rpc('mobile_update_announcement', buildAnnouncementUpdatePayload(input)); }
export function archiveAnnouncement(id) { return rpc('mobile_archive_announcement', { p_post_id: id }); }
export function fetchArchivedAnnouncements() { return rpc('mobile_admin_archived_announcements_workspace', { p_search: '', p_tag: '', p_audience: '' }); }
export function restoreAnnouncement(id) { return rpc('mobile_restore_announcement', { p_post_id: id }); }
