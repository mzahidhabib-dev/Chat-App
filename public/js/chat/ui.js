(function () {
  const { formatTimeOnly, formatFullDate, formatTimeAgo, escapeHtml } =
    window.ChatUtils || {};

  const createMessageElement = (msg, state) => {
    const msgTime = new Date(msg.createdAt);
    const div = document.createElement("div");
    div.className = `message ${String(msg.senderId) === String(state.senderId) ? "sent" : "received"}`;
    div.dataset.id = msg.id;

    const isSender = String(msg.senderId) === String(state.senderId);
    const isSeen =
      isSender &&
      typeof state.otherLastReadId === "number" &&
      Number(msg.id) <= Number(state.otherLastReadId);
    const isDelivered = msg.status === "delivered";

    const ticks = isSender
      ? isSeen
        ? '<span class="tick seen">&#10003;&#10003;</span>'
        : isDelivered
          ? '<span class="tick delivered">&#10003;&#10003;</span>'
          : '<span class="tick sent">&#10003;</span>'
      : "";

    const isDeleted = !!msg.isDeleted;
    const deletedText =
      String(msg.senderId) === String(state.senderId)
        ? "You deleted this message."
        : "This message was deleted.";
    const displayText = isDeleted ? deletedText : msg.message;

    div.innerHTML = `<div class="message-content"><span class="text">${escapeHtml(
      displayText,
    )}</span>${ticks}</div><div class="message-time">${formatTimeOnly(
      msgTime,
    )}</div>`;
    return div;
  };

  const appendMessageToUI = (msg, dom, state) => {
    if (!msg) return;
    const div = createMessageElement(msg, state);
    dom.chatContainer.appendChild(div);
    dom.chatContainer.scrollTop = dom.chatContainer.scrollHeight;
  };

  const renderMessages = (messages, dom, state, { prepend = false } = {}) => {
    if (!Array.isArray(messages) || messages.length === 0) return;

    const prevHeight = dom.chatContainer.scrollHeight;
    let lastDate = null;
    const existingTopSeparator = (() => {
      const firstSep = dom.chatContainer.querySelector(".date-separator");
      return firstSep ? firstSep.textContent || "" : "";
    })();
    const existingBottomSeparator = (() => {
      const seps = dom.chatContainer.querySelectorAll(".date-separator");
      if (!seps || seps.length === 0) return "";
      const lastSep = seps[seps.length - 1];
      return lastSep ? lastSep.textContent || "" : "";
    })();
    let isFirstSeparator = true;

    const list = prepend ? [...messages].reverse() : messages;

    list.forEach((m) => {
      const dt = new Date(m.createdAt);
      const dStr = dt.toDateString();

      if (dStr !== lastDate) {
        lastDate = dStr;
        const sep = document.createElement("div");
        sep.className = "date-separator";
        sep.textContent = formatFullDate(dt);

        if (prepend) {
          if (isFirstSeparator && existingTopSeparator === sep.textContent) {
            // skip duplicate separator at boundary
          } else {
            dom.chatContainer.prepend(sep);
          }
          isFirstSeparator = false;
        } else {
          if (isFirstSeparator && existingBottomSeparator === sep.textContent) {
            // skip duplicate separator at boundary
          } else {
            dom.chatContainer.appendChild(sep);
          }
          isFirstSeparator = false;
        }
      }

      const msgEl = createMessageElement(m, state);
      if (prepend) dom.chatContainer.prepend(msgEl);
      else dom.chatContainer.appendChild(msgEl);
    });

    if (prepend) {
      dom.chatContainer.scrollTop = dom.chatContainer.scrollHeight - prevHeight;
    } else {
      dom.chatContainer.scrollTop = dom.chatContainer.scrollHeight;
    }
  };

  const clearMessagesUI = (dom) => {
    dom.chatContainer.innerHTML = "";
  };

  const updateBlockUI = (dom, state) => {
    dom.blockBtn.style.display = "inline-block";
    if (state.youBlockedReceiver) {
      dom.blockBtn.textContent = "Unblock";
      dom.messageInput.disabled = true;
      dom.sendButton.disabled = true;
      dom.blockedNotice.style.display = "block";
      dom.blockStatusText.textContent = "You blocked this user. Unblock to send messages.";
    } else if (state.isBlockedByReceiver) {
      dom.blockBtn.textContent = "Block";
      dom.messageInput.disabled = true;
      dom.sendButton.disabled = true;
      dom.blockedNotice.style.display = "block";
      dom.blockStatusText.textContent = "You are blocked by this user.";
    } else {
      dom.blockBtn.textContent = "Block";
      dom.messageInput.disabled = false;
      dom.sendButton.disabled = false;
      dom.blockedNotice.style.display = "none";
    }
  };

  const updateStatusDot = (dom, online) => {
    if (!dom.statusDot) return;
    if (online) {
      dom.statusDot.classList.remove("offline");
      dom.statusDot.classList.add("online");
    } else {
      dom.statusDot.classList.remove("online");
      dom.statusDot.classList.add("offline");
    }
  };

  const updateReceiverInfo = (dom, state, receiver) => {
    dom.nameEl.textContent = receiver?.name || "No Name";

    if (receiver?.dp) {
      if (receiver.dp.startsWith("http")) {
        dom.imgEl.src = receiver.dp;
      } else {
        dom.imgEl.src = `/uploads/${receiver.dp}`;
      }
    } else {
      dom.imgEl.src = "/uploads/default.jpg";
    }

    dom.lastSeenEl.textContent = receiver?.online
      ? "Online"
      : receiver?.lastSeen
        ? formatTimeAgo(receiver.lastSeen)
        : "Last seen unavailable";

    updateStatusDot(dom, !!receiver?.online);
  };

  const renderChatList = (list) => {
    const container = document.querySelector(".chat-list");
    if (!container) return;

    if (!Array.isArray(list) || list.length === 0) {
      container.innerHTML =
        '<div class="chat-empty">No conversations yet.</div>';
      return;
    }

    container.innerHTML = list
      .map((item) => {
        const other = item.otherUser || {};
        const name = other.name || "Unknown";
        const dp = other.dp
          ? `/uploads/${other.dp}`
          : "/uploads/default-avatar.png";
        const time = item.lastMessageAt
          ? new Date(item.lastMessageAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "";
        const preview = item.lastMessageText || "No messages yet";

        const unread = Number(item.unreadCount || 0);
        const unreadBadge =
          unread > 0 ? `<span class="chat-badge">${unread}</span>` : "";

        return `
          <button class="chat-item" type="button"
            data-conversation-id="${item.conversationId || ""}"
            data-other-id="${other.id || ""}"
            data-other-name="${name}"
            data-other-dp="${other.dp || ""}"
            data-other-online="${other.online ? "1" : "0"}"
            data-unread="${unread}">
            <div class="avatar">
              <img src="${dp}" alt="${name}" />
              <span class="presence ${other.online ? "online" : "offline"}"></span>
            </div>
            <div class="chat-meta">
              <div class="chat-top">
                <span class="chat-name">${name}</span>
                <span class="chat-time">${time}</span>
                ${unreadBadge}
              </div>
              <div class="chat-preview">${preview}</div>
            </div>
          </button>
        `;
      })
      .join("");
  };

  const showEmptyChat = (
    dom,
    text = "Select a conversation to start messaging.",
  ) => {
    dom.chatContainer.innerHTML = `<div class="chat-empty-state">${text}</div>`;
  };

  const updateChatItem = ({
    otherId,
    previewText,
    timestamp,
    incrementUnread = false,
    resetUnread = false,
  }) => {
    const container = document.querySelector(".chat-list");
    if (!container) return false;
    const item = container.querySelector(
      `.chat-item[data-other-id="${otherId}"]`,
    );
    if (!item) return false;

    if (previewText) {
      const preview = item.querySelector(".chat-preview");
      if (preview) preview.textContent = previewText;
    }

    if (timestamp) {
      const timeEl = item.querySelector(".chat-time");
      if (timeEl) {
        timeEl.textContent = new Date(timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }

    let unread = Number(item.dataset.unread || 0);
    if (resetUnread) unread = 0;
    if (incrementUnread) unread += 1;
    item.dataset.unread = String(unread);

    const badge = item.querySelector(".chat-badge");
    if (unread > 0) {
      if (badge) badge.textContent = String(unread);
      else {
        const top = item.querySelector(".chat-top");
        if (top)
          top.insertAdjacentHTML(
            "beforeend",
            `<span class="chat-badge">${unread}</span>`,
          );
      }
    } else if (badge) {
      badge.remove();
    }

    container.prepend(item);
    return true;
  };

  const setHeaderIdle = (dom) => {
    dom.nameEl.textContent = "Select a chat";
    dom.lastSeenEl.textContent = "";
    dom.imgEl.src = "/uploads/default-avatar.png";
    updateStatusDot(dom, false);
    if (dom.headerRight) dom.headerRight.style.display = "none";
    if (dom.headerLeft) dom.headerLeft.classList.add("header-idle");
  };

  const setHeaderActive = (dom) => {
    if (dom.headerRight) dom.headerRight.style.display = "flex";
    if (dom.headerLeft) dom.headerLeft.classList.remove("header-idle");
  };

  window.ChatUI = {
    renderChatList,
    appendMessageToUI,
    renderMessages,
    clearMessagesUI,
    showEmptyChat,
    setHeaderIdle,
    setHeaderActive,
    updateChatItem,
    updateBlockUI,
    updateReceiverInfo,
    updateStatusDot,
  };
})();
