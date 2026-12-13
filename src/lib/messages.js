import { randomUUID } from 'expo-crypto';
import { supabase } from './supabase';
const {
  parseMessagesWorkspaceResponse,
  parseMessageContacts,
  parseMessagePage,
  parseMessageReceipts,
  parseOpenedMessageThread,
} = require('./messagesWorkspaceContract');
async function rpc(name, args, parseData) { if (!supabase) throw new Error('Supabase is not configured for this app.'); const { data, error } = await supabase.rpc(name, args); if (error) throw new Error(error.message); if (parseData) return parseMessagesWorkspaceResponse({ data, error }, parseData); return data || {}; }
export const fetchMessagePage = async (threadId) => {
  const data = await rpc('mobile_message_page', { p_thread_id: Number(threadId), p_before_id: null, p_after_id: null, p_limit: 50 });
  return { messages: Array.isArray(data?.messages) ? data.messages : Array.isArray(data) ? data : [] };
};
export const archiveMessageThread = (threadId, archived) => rpc('mobile_archive_thread', { p_thread_id: Number(threadId), p_archived: archived });
export const sendMessage = (threadId, message) => rpc('mobile_send_message_once', { p_thread_id: Number(threadId), p_message: message.trim(), p_request: randomUUID() });
export const markMessagesRead = (threadId, ids) => ids.length ? rpc('mobile_read_messages', { p_thread_id: Number(threadId), p_message_ids: ids }) : Promise.resolve(0);
export const fetchMessageReceipts = (threadId, ids) => ids.length ? rpc('mobile_message_receipts', { p_thread_id: Number(threadId), p_message_ids: ids }, parseMessageReceipts) : Promise.resolve([]);
export const fetchMessageContacts = () => rpc('mobile_message_contacts', {}, parseMessageContacts);
export const openMessageThread = ({ type, name, participantIds }) => rpc('mobile_open_thread_once', { p_thread_type: type, p_name: name || '', p_description: '', p_participant_ids: participantIds, p_initial_message: '', p_request: randomUUID() }, parseOpenedMessageThread);
