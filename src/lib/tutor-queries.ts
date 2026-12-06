export function conversationQuery(): string {
  return `SELECT c.*,
    (SELECT content FROM tutor_messages m WHERE m.conversation_id = c.id
      ORDER BY m.rowid DESC LIMIT 1) AS last_message,
    (SELECT COUNT(*) FROM tutor_messages m WHERE m.conversation_id = c.id) AS message_count
    FROM tutor_conversations c`;
}
