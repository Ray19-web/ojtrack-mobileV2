import { randomUUID } from 'expo-crypto';
import { supabase } from './supabase';

export async function recordCompanyAttendance(studentIds, kind) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const ids = [...new Set(studentIds.map(Number).filter((id) => Number.isInteger(id) && id > 0))].sort((a, b) => a - b);
  if (!ids.length) throw new Error('Select at least one active trainee.');
  if (!['in', 'out'].includes(kind)) throw new Error('Choose Time In or Time Out.');
  const { data, error } = await supabase.rpc('mobile_company_bulk_attendance', {
    p_student_ids: ids,
    p_kind: kind,
    p_request_id: randomUUID(),
  });
  if (error) throw new Error(error.message);
  return data || {};
}
