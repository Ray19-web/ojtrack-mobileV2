const INVALID_MESSAGES_WORKSPACE_MESSAGE = 'Official messages could not be loaded. Please try again later.';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isId(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function isOptionalString(value) {
  return value == null || typeof value === 'string';
}

function isOptionalFiniteNumber(value) {
  return value == null || (typeof value === 'number' && Number.isFinite(value));
}

function parseThreadsWorkspace(value) {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
  }

  for (const item of value.items) {
    if (!isRecord(item)
      || !isId(item.id)
      || typeof item.title !== 'string'
      || typeof item.thread_type !== 'string'
      || !isOptionalString(item.latest_message)
      || !isOptionalString(item.updated_at)
      || (item.unread_count != null
        && !(typeof item.unread_count === 'number' && Number.isFinite(item.unread_count))
        && !(typeof item.unread_count === 'string' && Number.isFinite(Number(item.unread_count))))) {
      throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
    }
  }

  return value;
}

function parseMessageContacts(value) {
  if (!isRecord(value)
    || !Array.isArray(value.contacts)
    || (value.can_create_group != null && typeof value.can_create_group !== 'boolean')) {
    throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
  }

  for (const contact of value.contacts) {
    if (!isRecord(contact)
      || !isId(contact.user_id)
      || typeof contact.name !== 'string'
      || !isOptionalString(contact.subtitle)
      || !isOptionalString(contact.role)) {
      throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
    }
  }

  return value;
}

function parseMessagePage(value) {
  if (!isRecord(value) || !Array.isArray(value.messages)) {
    throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
  }

  for (const message of value.messages) {
    if (!isRecord(message)
      || !isId(message.id)
      || typeof message.mine !== 'boolean'
      || typeof message.message !== 'string'
      || !isOptionalString(message.sent_at)) {
      throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
    }
  }

  return value;
}

function parseMessageReceipts(value) {
  if (!Array.isArray(value)) {
    throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
  }

  for (const receipt of value) {
    if (!isRecord(receipt)
      || !isId(receipt.id)
      || (receipt.read_by != null && !Array.isArray(receipt.read_by))
      || !isOptionalFiniteNumber(receipt.recipient_count)) {
      throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
    }
  }

  return value;
}

function parseOpenedMessageThread(value) {
  if (!isRecord(value) || !isId(value.thread_id)) {
    throw new Error(INVALID_MESSAGES_WORKSPACE_MESSAGE);
  }

  return value;
}

function parseMessagesWorkspaceResponse({ data, error }, parseData) {
  if (error) throw new Error(error.message);
  return parseData(data);
}

module.exports = {
  INVALID_MESSAGES_WORKSPACE_MESSAGE,
  parseThreadsWorkspace,
  parseMessageContacts,
  parseMessagePage,
  parseMessageReceipts,
  parseOpenedMessageThread,
  parseMessagesWorkspaceResponse,
};
