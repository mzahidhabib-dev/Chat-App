(function () {
  const EVENTS = window.EVENTS;

  const initSocket = (state, dom) => {
    if (!EVENTS) {
      console.error(
        "EVENTS not loaded. Make sure public/js/events.js is loaded first.",
      );
      return null;
    }

    const socket = io(BASE_URL, {
      withCredentials: true,
    });

    socket.on("connect", () => {
      socket.emit(EVENTS.REGISTER_USER, state.senderId);
      socket.emit(EVENTS.GET_USER_INFO, {
        senderId: state.senderId,
        receiverId: state.receiverId,
      });
      // socket.emit(EVENTS.FETCH_MESSAGES, {
      //   senderId: state.senderId,
      //   receiverId: state.receiverId,
      //   cursor: state.cursor,
      //   limit: 20,
      // });

      if (window.ChatApp?.refreshConversations) {
        window.ChatApp.refreshConversations();
      }
    });

    socket.on(EVENTS.USER_ONLINE, (id) => {
      if (String(id) === String(state.receiverId)) {
        state.isReceiverOnline = true;
        dom.lastSeenEl.textContent = "Online";
        window.ChatUI.updateStatusDot(dom, true);
      }
    });

    socket.on(EVENTS.USER_OFFLINE, (id) => {
      if (String(id) === String(state.receiverId)) {
        state.isReceiverOnline = false;
        window.ChatUI.updateStatusDot(dom, false);
        socket.emit(EVENTS.GET_USER_INFO, {
          senderId: state.senderId,
          receiverId: state.receiverId,
        });
      }
    });

    socket.on(EVENTS.TYPING, (id) => {
      if (String(id) === String(state.receiverId)) {
        dom.lastSeenEl.textContent = "Typing...";
      }
    });

    socket.on(EVENTS.STOP_TYPING, (id) => {
      if (String(id) === String(state.receiverId)) {
        dom.lastSeenEl.textContent = state.isReceiverOnline
          ? "Online"
          : dom.lastSeenEl.textContent;
        if (!state.isReceiverOnline) {
          socket.emit(EVENTS.GET_USER_INFO, {
            senderId: state.senderId,
            receiverId: state.receiverId,
          });
        }
      }
    });

    socket.on(EVENTS.USER_INFO_RESULT, (data) => {
      if (!data || !data.success) return;

      const { receiver, isBlockedByReceiver, youBlockedReceiver } = data;
      state.isBlockedByReceiver = isBlockedByReceiver;
      state.youBlockedReceiver = youBlockedReceiver;
      window.ChatUI.updateBlockUI(dom, state);

      if (isBlockedByReceiver) {
        dom.nameEl.textContent = "Blocked";
        dom.imgEl.src = "/uploads/default.jpg";
        dom.lastSeenEl.textContent = "";
        return;
      }

      window.ChatUI.updateReceiverInfo(dom, state, receiver);
    });

    socket.on(EVENTS.BLOCK_STATUS_UPDATED, (data) => {
      if (!data) return;
      if (typeof data.youBlockedReceiver !== "undefined") {
        state.youBlockedReceiver = data.youBlockedReceiver;
      }
      if (typeof data.isBlockedByReceiver !== "undefined") {
        state.isBlockedByReceiver = data.isBlockedByReceiver;
      }
      window.ChatUI.updateBlockUI(dom, state);
      socket.emit(EVENTS.GET_USER_INFO, {
        senderId: state.senderId,
        receiverId: state.receiverId,
      });
    });

    socket.on(EVENTS.NEW_MESSAGE, (msg) => {
      window.ChatUI.appendMessageToUI(msg, dom, state);
      if (String(msg.receiverId) === String(state.senderId)) {
        socket.emit(EVENTS.MARK_AS_SEEN, {
          senderId: state.senderId,
          receiverId: state.receiverId,
        });
      }

      const otherId =
        String(msg.senderId) === String(state.senderId)
          ? msg.receiverId
          : msg.senderId;
      const incrementUnread =
        String(otherId) !== String(state.receiverId) &&
        String(msg.senderId) !== String(state.senderId);

      const updated = window.ChatUI.updateChatItem({
        otherId,
        previewText: msg.message || "New message",
        timestamp: msg.createdAt || Date.now(),
        incrementUnread,
      });

      if (!updated && window.ChatApp?.refreshConversations) {
        window.ChatApp.refreshConversations();
      }
    });

    socket.on(EVENTS.MESSAGE_STATUS_UPDATED, ({ messageId, status }) => {
      const el = document.querySelector(`.message[data-id="${messageId}"]`);
      if (!el) return;
      const contentEl = el.querySelector(".message-content");
      const oldTick = contentEl.querySelector(".tick");
      const newTickHtml =
        status === "seen"
          ? '<span class="tick seen">&#10003;&#10003;</span>'
          : status === "delivered"
            ? '<span class="tick delivered">&#10003;&#10003;</span>'
            : '<span class="tick sent">&#10003;</span>';
      if (oldTick) oldTick.outerHTML = newTickHtml;
      else contentEl.insertAdjacentHTML("beforeend", newTickHtml);
    });

    socket.on(EVENTS.MESSAGE_DELETED, ({ messageId }) => {
      const el = document.querySelector(`.message[data-id="${messageId}"]`);
      if (el) el.remove();
    });

    socket.on(EVENTS.CHAT_MESSAGES, (data) => {
      if (!data || !data.success) return;
      

      const { messages, nextCursor, hasMore: more } = data;
      if (!messages || messages.length === 0) {
        state.isLoading = false;
        state.hasMore = false;
        return;
      }

      const isFirstLoad = !state.cursor;
      window.ChatUI.renderMessages(messages, dom, state, {
        prepend: !isFirstLoad,
      });

      state.cursor = nextCursor;
      state.hasMore = more;
      state.isLoading = false;

      if (isFirstLoad) {
        requestAnimationFrame(() => {
          dom.chatContainer.scrollTop = dom.chatContainer.scrollHeight;
          requestAnimationFrame(() => {
            dom.chatContainer.scrollTop = dom.chatContainer.scrollHeight;
          });
        });
      }

      socket.emit(EVENTS.MARK_AS_SEEN, {
        senderId: state.senderId,
        receiverId: state.receiverId,
      });
    });

    socket.on(EVENTS.ERROR, (err) => {
      if (!err) return;
      console.error("Server error:", err);
    });

    return socket;
  };

  window.ChatSocket = { initSocket };
})();
