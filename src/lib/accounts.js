import { supabase } from './supabase';
import { randomUUID } from 'expo-crypto';

function client() { if (!supabase) throw new Error('Supabase is not configured for this app.'); return supabase; }

export async function fetchAccountOptions() {
  const { data, error } = await client().rpc('mobile_account_options');
  if (error) throw new Error(error.message);
  return data || { programs: [], terms: [], coordinators: [] };
}

export async function createManagedAccount(account, currentPassword, requestId = null) {
  const { data: sessionData, error: sessionError } = await client().auth.getSession();
  if (sessionError || !sessionData.session?.access_token) throw new Error('Sign in again to create an account.');
  const response = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/account-lifecycle`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${sessionData.session.access_token}` },
    body: JSON.stringify({ action: 'create', account, current_password: currentPassword, request_id: requestId || randomUUID() }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Account creation failed.');
  return result;
}
