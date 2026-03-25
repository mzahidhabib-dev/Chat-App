// public/js/chat.ui.js
// Compact, modular frontend logic for chat UI.
// Requires socket.io client and public/js/events.js to be loaded first.
let cursor = null;
let hasMore = true;
let isLoading = false;

(function () {
  const EVENTS = window.EVENTS;
  if (!EVENTS) {
    console.error(
      "EVENTS not loaded. Make sure public/js/events.js is included before chat.ui.js",
    );
    return;
  }

  // Helpers
  const $ = (sel) => document.querySelector(sel);
  const formatTimeOnly = (date) =>
    new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  const formatFullDate = (date) =>
    new Date(date).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  const formatTimeAgo = (timestamp) => {
    const now = Date.now();
    const past = new Date(timestamp).getTime();
    const diff = Math.floor((now - past) / 1000);
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  // Read sender/receiver from query string (same as before)
  const params = new URLSearchParams(window.location.search);
  const senderId = params.get("senderId");
  const receiverId = params.get("receiverId");
  const statusDot = document.getElementById("status-dot");

  // Elements
  const lastSeenEl = $("#lastSeenStatus");
  const nameEl = $("#receiver-name");
  const imgEl = $("#receiver-img");
  const blockBtn = $("#blockButton");
  const clearChatBtn = $("#clearChatBtn");
  const chatContainer = $(".chat-messages");
  const messageInput = $("#messageInput");
  const sendButton = $("#sendButton");
  const blockedNotice = $("#blockedNotice");
  const blockStatusText = $("#blockStatusText");

  // State
  let isReceiverOnline = false;
  window.youBlockedReceiver = false;
  window.isBlockedByReceiver = false;

  // Socket
  // const socket = io();
 const socket = io(BASE_URL, {
  auth: {
    token: localStorage.getItem('token'),
  },
});


  socket.on("connect", () => {
    socket.emit(EVENTS.REGISTER_USER, senderId);
    socket.emit(EVENTS.GET_USER_INFO, { senderId, receiverId });

    socket.emit(EVENTS.FETCH_MESSAGES, {
      senderId,
      receiverId,
      cursor,
      limit: 20,
    });

    // socket.emit("fetch_messages", {
    //   senderId: 1,
    //   receiverId: 2,
    //   cursor: null, // optional
    //   limit: 20,
    // });
    // socket.emit(EVENTS.FETCH_MESSAGES, { senderId, receiverId });
  });

  // ---------- UI rendering helpers ----------
  // function appendMessageToUI(msg) {
  //   if (!msg) return;
  //   const msgTime = new Date(msg.createdAt);
  //   // Skip if message cleared for this user (server already filters on fetch)
  //   const div = document.createElement("div");
  //   div.className = `message ${String(msg.senderId) === String(senderId) ? "sent" : "received"}`;
  //   div.dataset.id = msg.id;
  //   const ticks =
  //     String(msg.senderId) === String(senderId)
  //       ? msg.status === "delivered" || msg.status === "seen"
  //         ? '<span class="tick delivered">✔✔</span>'
  //         : '<span class="tick sent">✔</span>'
  //       : "";
  //   div.innerHTML = `<div class="message-content"><span class="text">${escapeHtml(msg.message)}</span>${ticks}</div><div class="message-time">${formatTimeOnly(msgTime)}</div>`;
  //   chatContainer.appendChild(div);
  //   chatContainer.scrollTop = chatContainer.scrollHeight;
  // }


  function createMessageElement(msg) {
    const msgTime = new Date(msg.createdAt);
    const div = document.createElement("div");
    div.className = `message ${String(msg.senderId) === String(senderId) ? "sent" : "received"}`;
    div.dataset.id = msg.id;

    const ticks =
      String(msg.senderId) === String(senderId)
        ? msg.status === "delivered" || msg.status === "seen"
          ? '<span class="tick delivered">✔✔</span>'
          : '<span class="tick sent">✔</span>'
        : "";

    div.innerHTML = `<div class="message-content"><span class="text">${escapeHtml(msg.message)}</span>${ticks}</div><div class="message-time">${formatTimeOnly(msgTime)}</div>`;
    return div;
  }

  function appendMessageToUI(msg) {
    if (!msg) return;
    const div = createMessageElement(msg);
    chatContainer.appendChild(div);
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }

  function renderMessages(messages, { prepend = false } = {}) {
    if (!Array.isArray(messages) || messages.length === 0) return;

    const prevHeight = chatContainer.scrollHeight;
    let lastDate = null;

    const list = prepend ? [...messages].reverse() : messages;

    list.forEach((m) => {
      const dt = new Date(m.createdAt);
      const dStr = dt.toDateString();

      if (dStr !== lastDate) {
        lastDate = dStr;
        const sep = document.createElement("div");
        sep.className = "date-separator";
        sep.textContent = formatFullDate(dt);
        if (prepend) chatContainer.prepend(sep);
        else chatContainer.appendChild(sep);
      }

      const msgEl = createMessageElement(m);
      if (prepend) chatContainer.prepend(msgEl);
      else chatContainer.appendChild(msgEl);
    });

    if (prepend) {
      chatContainer.scrollTop = chatContainer.scrollHeight - prevHeight;
    } else {
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }
  }
  function escapeHtml(str) {
    if (!str) return "";
    return String(str).replace(
      /[&<>"']/g,
      (s) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[s],
    );
  }

  function clearMessagesUI() {
    chatContainer.innerHTML = "";
  }

  function updateBlockUI() {
    blockBtn.style.display = "inline-block";
    if (window.youBlockedReceiver) {
      blockBtn.textContent = "Unblock";
      messageInput.disabled = true;
      sendButton.disabled = true;
      blockedNotice.style.display = "block";
      blockStatusText.textContent = "You blocked this user.";
    } else if (window.isBlockedByReceiver) {
      blockBtn.textContent = "Block";
      messageInput.disabled = true;
      sendButton.disabled = true;
      blockedNotice.style.display = "block";
      blockStatusText.textContent = "You are blocked by this user.";
    } else {
      blockBtn.textContent = "Block";
      messageInput.disabled = false;
      sendButton.disabled = false;
      blockedNotice.style.display = "none";
    }
  }

  // ---------- Socket event handlers ----------
  // socket.on(EVENTS.USER_ONLINE, (id) => {
  //   if (String(id) === String(receiverId)) {
  //     isReceiverOnline = true;
  //     lastSeenEl.textContent = 'Online';
  //   }
  // });

  // socket.on(EVENTS.USER_OFFLINE, (id) => {
  //   if (String(id) === String(receiverId)) {
  //     isReceiverOnline = false;
  //     // Ask for fresh info to get lastSeen
  //     socket.emit(EVENTS.GET_USER_INFO, { senderId, receiverId });
  //   }
  // });

  socket.on(EVENTS.USER_ONLINE, (id) => {
    console.log("✅ USER_ONLINE EVENT RECEIVED:", id);

    if (String(id) === String(receiverId)) {
      isReceiverOnline = true;
      lastSeenEl.textContent = "Online";
      if (statusDot) statusDot.classList.remove("offline");
      if (statusDot) statusDot.classList.add("online");
    }
  });

  socket.on(EVENTS.USER_OFFLINE, (id) => {
    console.log("❌ USER_OFFLINE EVENT RECEIVED:", id);

    if (String(id) === String(receiverId)) {
      isReceiverOnline = false;
      if (statusDot) statusDot.classList.remove("online");
      if (statusDot) statusDot.classList.add("offline");
      socket.emit(EVENTS.GET_USER_INFO, { senderId, receiverId });
    }
  });

  socket.on(EVENTS.TYPING, (id) => {
    if (String(id) === String(receiverId)) lastSeenEl.textContent = "Typing...";
  });

  socket.on(EVENTS.STOP_TYPING, (id) => {
    if (String(id) === String(receiverId)) {
      lastSeenEl.textContent = isReceiverOnline
        ? "Online"
        : lastSeenEl.textContent;
      // we request fresh info to show accurate last seen if offline
      if (!isReceiverOnline)
        socket.emit(EVENTS.GET_USER_INFO, { senderId, receiverId });
    }
  });

  socket.on(EVENTS.USER_INFO_RESULT, (data) => {
    if (!data || !data.success) return;

    const { receiver, isBlockedByReceiver, youBlockedReceiver } = data;
    window.isBlockedByReceiver = isBlockedByReceiver;
    window.youBlockedReceiver = youBlockedReceiver;
    updateBlockUI();

    if (isBlockedByReceiver) {
      nameEl.textContent = "Blocked";
      imgEl.src = "/uploads/default.jpg";
      lastSeenEl.textContent = "";
      return;
    }

    nameEl.textContent = receiver?.name || "No Name";

    // ✅ handle both full URL and filename cases
    if (receiver?.dp) {
      if (receiver.dp.startsWith("http")) {
        imgEl.src = receiver.dp;
      } else {
        imgEl.src = `/uploads/${receiver.dp}`;
      }
    } else {
      imgEl.src = "/uploads/default.jpg";
    }

    lastSeenEl.textContent = receiver?.online
      ? "Online"
      : receiver?.lastSeen
        ? `Last seen: ${formatTimeAgo(receiver.lastSeen)}`
        : "Offline";

    // ✅ handle status dot here too
    if (statusDot) {
      if (receiver?.online) {
        statusDot.classList.remove("offline");
        statusDot.classList.add("online");
      } else {
        statusDot.classList.remove("online");
        statusDot.classList.add("offline");
      }
    }
  });

  // socket.on(EVENTS.USER_INFO_RESULT, (data) => {
  //   if (!data || !data.success) return;
  //   const { receiver, isBlockedByReceiver, youBlockedReceiver } = data;
  //   window.isBlockedByReceiver = isBlockedByReceiver;
  //   window.youBlockedReceiver = youBlockedReceiver;
  //   updateBlockUI();
  //   if (isBlockedByReceiver) {
  //     nameEl.textContent = 'Blocked';
  //     imgEl.src = '/uploads/default.jpg';
  //     lastSeenEl.textContent = '';
  //   } else {
  //     nameEl.textContent = receiver.name || 'No Name';
  //     imgEl.src = receiver.dp || '/uploads/default.png';
  //     lastSeenEl.textContent = receiver.online ? 'Online' : receiver.lastSeen ? `Last seen: ${formatTimeAgo(receiver.lastSeen)}` : 'Offline';
  //   }
  // });

  socket.on(EVENTS.BLOCK_STATUS_UPDATED, (data) => {
    // update flags based on server payload
    if (!data) return;
    if (typeof data.youBlockedReceiver !== "undefined")
      window.youBlockedReceiver = data.youBlockedReceiver;
    if (typeof data.isBlockedByReceiver !== "undefined")
      window.isBlockedByReceiver = data.isBlockedByReceiver;
    updateBlockUI();
    // refresh info and messages if needed
    socket.emit(EVENTS.GET_USER_INFO, { senderId, receiverId });
  });

  socket.on(EVENTS.NEW_MESSAGE, (msg) => {
    // skip if blocked view state prevents showing (server handles)
    appendMessageToUI(msg);
    // mark as seen (viewer) if the incoming message is for me and chat visible
    if (String(msg.receiverId) === String(senderId)) {
      socket.emit(EVENTS.MARK_AS_SEEN, { senderId, receiverId });
    }
  });

  socket.on(EVENTS.MESSAGE_STATUS_UPDATED, ({ messageId, status }) => {
    const el = document.querySelector(`.message[data-id="${messageId}"]`);
    if (!el) return;
    const contentEl = el.querySelector(".message-content");
    const oldTick = contentEl.querySelector(".tick");
    const newTickHtml =
      status === "delivered" || status === "seen"
        ? '<span class="tick delivered">✔✔</span>'
        : '<span class="tick sent">✔</span>';
    if (oldTick) oldTick.outerHTML = newTickHtml;
    else contentEl.insertAdjacentHTML("beforeend", newTickHtml);
  });

  socket.on(EVENTS.MESSAGE_DELETED, ({ messageId }) => {
    const el = document.querySelector(`.message[data-id="${messageId}"]`);
    if (el) el.remove();
  });

  // socket.on(EVENTS.CHAT_MESSAGES, (data) => {
  //   if (!data || !data.success) return;
  //   clearMessagesUI();
  //   let lastDate = "";
  //   data.messages.forEach((m) => {
  //     const dt = new Date(m.createdAt);
  //     const dStr = dt.toDateString();
  //     if (dStr !== lastDate) {
  //       lastDate = dStr;
  //       const sep = document.createElement("div");
  //       sep.className = "date-separator";
  //       sep.textContent = formatFullDate(dt);
  //       chatContainer.appendChild(sep);
  //     }
  //     appendMessageToUI(m);
  //   });
  //   chatContainer.scrollTop = chatContainer.scrollHeight;
  //   // mark as seen after load
  //   socket.emit(EVENTS.MARK_AS_SEEN, { senderId, receiverId });
  // });

  socket.on(EVENTS.CHAT_MESSAGES, (data) => {
    if (!data || !data.success) return;

    const { messages, nextCursor, hasMore: more } = data;
    if (!messages || messages.length === 0) return;

    const isFirstLoad = !cursor;

    renderMessages(messages, { prepend: !isFirstLoad });

    cursor = nextCursor;
    hasMore = more;
    isLoading = false;

    // mark as seen after load
    socket.emit(EVENTS.MARK_AS_SEEN, { senderId, receiverId });
  });

  socket.on(EVENTS.ERROR, (err) => {
    if (!err) return;
    console.error("Server error:", err);
  });

  // ---------- UI event wiring ----------
  // Typing with debounce
  let typingTimer = null;
  messageInput.addEventListener("input", () => {
    socket.emit(EVENTS.TYPING, { senderId, receiverId });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(
      () => socket.emit(EVENTS.STOP_TYPING, { senderId, receiverId }),
      1500,
    );
  });

  // Send message
  function sendMessage() {
    if (window.youBlockedReceiver || window.isBlockedByReceiver) return;
    const text = messageInput.value.trim();
    if (!text) return;
    socket.emit(EVENTS.SEND_MESSAGE, { senderId, receiverId, message: text });
    messageInput.value = "";
  }
  sendButton.addEventListener("click", sendMessage);
  messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });


chatContainer.addEventListener("scroll", () => {
  if (chatContainer.scrollTop === 0 && hasMore && !isLoading) {
    isLoading = true;

    socket.emit(EVENTS.FETCH_MESSAGES, {
      senderId,
      receiverId,
      cursor,
      limit: 20,
    });
  }
});

  
  // Delete on click (sender only)
  chatContainer.addEventListener("click", (ev) => {
    const msgEl = ev.target.closest(".message");
    if (!msgEl) return;
    if (msgEl.classList.contains("sent")) {
      const id = msgEl.dataset.id;
      if (confirm("Delete this message for everyone?")) {
        socket.emit(EVENTS.DELETE_MESSAGE, {
          messageId: id,
          senderId,
          receiverId,
        });
      }
    }
  });

  // Clear chat
  clearChatBtn.addEventListener("click", () => {
    if (confirm("Clear chat for you?")) {
      socket.emit(EVENTS.CLEAR_CHAT, { senderId, receiverId });
    }
  });

  // Block toggle
  blockBtn.addEventListener("click", () => {
    socket.emit(EVENTS.TOGGLE_BLOCK, { senderId, receiverId });
  });

  socket.on(EVENTS.CHAT_CLEARED, ({ success }) => {
    if (success) clearMessagesUI();
  });

  // Expose some state for debugging in console
  window._chatDebug = { socket, senderId, receiverId };
})();

