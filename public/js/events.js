// public/js/events.js
// Expose event constants to the browser via a global object.
// Keep in sync with server utils/events.js

window.EVENTS = {
  REGISTER_USER: 'register_user',
  USER_ONLINE: 'user_online',
  USER_OFFLINE: 'user_offline',
  TYPING: 'typing',
  STOP_TYPING: 'stop_typing',
  SEND_MESSAGE: 'send_message',
  NEW_MESSAGE: 'new_message',
  MESSAGE_STATUS_UPDATED: 'message_status_updated',
  MARK_AS_SEEN: 'mark_as_seen',
  ACTIVE_CHAT: 'active_chat',
  DELETE_MESSAGE: 'delete_message',
  MESSAGE_DELETED: 'message_deleted',
  DELETE_MESSAGE_FOR_ME: 'delete_message_for_me',
  MESSAGE_DELETED_FOR_ME: 'message_deleted_for_me',
  FETCH_MESSAGES: 'fetch_messages',
  CHAT_MESSAGES: 'chat_messages',
  CLEAR_CHAT: 'clear_chat',
  CHAT_CLEARED: 'chat_cleared',
  TOGGLE_BLOCK: 'toggle_block',
  BLOCK_STATUS_UPDATED: 'block_status_updated',
  GET_USER_INFO: 'get_user_info',
  USER_INFO_RESULT: 'user_info_result',
  ERROR: 'error',
};
