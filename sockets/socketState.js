// sockets/socketState.js
// Single source of truth for in-memory socket state (userId => socketId(s))
// Keep small and explicit so we can swap to Redis later if needed.

const onlineUsers = new Map(); // userId (string) => Set of socketIds
const activeChatBySocket = new Map(); // socketId => otherUserId

function addSocket(userId, socketId) {
  if (!userId) return;
  const key = String(userId);
  const set = onlineUsers.get(key) || new Set();
  set.add(socketId);
  onlineUsers.set(key, set);
}

function removeSocket(userId, socketId) {
  if (!userId) return;
  const key = String(userId);
  const set = onlineUsers.get(key);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) onlineUsers.delete(key);
  else onlineUsers.set(key, set);
}

function setActiveChat(socketId, otherUserId) {
  if (!socketId) return;
  if (otherUserId) {
    activeChatBySocket.set(socketId, String(otherUserId));
  } else {
    activeChatBySocket.delete(socketId);
  }
}

function clearActiveChat(socketId) {
  if (!socketId) return;
  activeChatBySocket.delete(socketId);
}

function isUserActiveWith(userId, otherUserId) {
  const sockets = getSockets(userId);
  if (!sockets || sockets.length === 0) return false;
  return sockets.some(
    (sid) => activeChatBySocket.get(sid) === String(otherUserId),
  );
}

function getSockets(userId) {
  if (!userId) return null;
  const set = onlineUsers.get(String(userId));
  return set ? Array.from(set) : [];
}

function isOnline(userId) {
  const sockets = getSockets(userId);
  return sockets && sockets.length > 0;
}

function clearAll() {
  onlineUsers.clear();
  activeChatBySocket.clear();
}

module.exports = {
  onlineUsers,
  activeChatBySocket,
  addSocket,
  removeSocket,
  setActiveChat,
  clearActiveChat,
  isUserActiveWith,
  getSockets,
  isOnline,
  clearAll,
};
