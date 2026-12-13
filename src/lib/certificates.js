import { supabase } from './supabase';
import { parseCertificateMutationResponse } from './certificateMutationContract';

async function rpc(name, args = {}, parseResponse) {
  if (!supabase) throw new Error('Supabase is not configured for this app.');
  const { data, error } = await supabase.rpc(name, args);
  if (parseResponse) return parseResponse({ data, error });
  if (error) throw new Error(error.message);
  return data || {};
}

export const fetchCertificateWorkspace = (studentId = null) => rpc('mobile_certificate_workspace', { p_student_id: studentId });
export const issueCertificate = (studentId) => rpc('mobile_issue_certificate', { p_student_id: Number(studentId) }, parseCertificateMutationResponse);
