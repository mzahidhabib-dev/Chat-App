(function () {
  const { formatTimeOnly, formatFullDate, formatTimeAgo, escapeHtml } =
    window.ChatUtils || {};

  const createMessageElement = (msg, state) => {
    const msgTime = new Date(msg.createdAt);
    const div = document.createElement("div");
    div.className = `message ${String(msg.senderId) === String(state.senderId) ? "sent" : "received"}`;
    div.dataset.id = msg.id;

    const ticks =
      String(msg.senderId) === String(state.senderId)
        ? msg.status === "delivered" || msg.status === "seen"
          ? '<span class="tick delivered">??</span>'
          : '<span class="tick sent">?</span>'
        : "";

    div.innerHTML = `<div class="message-content"><span class="text">${escapeHtml(
      msg.message,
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

    const list = prepend ? [...messages].reverse() : messages;

    list.forEach((m) => {
      const dt = new Date(m.createdAt);
      const dStr = dt.toDateString();

      if (dStr !== lastDate) {
        lastDate = dStr;
        const sep = document.createElement("div");
        sep.className = "date-separator";
        sep.textContent = formatFullDate(dt);
        if (prepend) dom.chatContainer.prepend(sep);
        else dom.chatContainer.appendChild(sep);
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
      dom.blockStatusText.textContent = "You blocked this user.";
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
        ? `Last seen: ${formatTimeAgo(receiver.lastSeen)}`
        : "Offline";

    updateStatusDot(dom, !!receiver?.online);
  };

  window.ChatUI = {
    appendMessageToUI,
    renderMessages,
    clearMessagesUI,
    updateBlockUI,
    updateReceiverInfo,
    updateStatusDot,
  };
})();
