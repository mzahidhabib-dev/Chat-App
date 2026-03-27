(function () {
  const state = window.ChatState;
  const dom = window.ChatDOM;
  const EVENTS = window.EVENTS;

  if (!state || !dom || !EVENTS) return;


  fetch("/api/user/me")
    .then((res) => res.json())
    .then((data) => {
      if (!data.success) return;
      const u = data.user;
      document.getElementById("meName").textContent = u.name || "User";
      document.getElementById("meEmail").textContent = u.email || "";
      document.getElementById("meAvatar").src = u.dp
        ? `/uploads/${u.dp}`
        : "/uploads/avatar.png";
    });


  const socket = window.ChatSocket.initSocket(state, dom);
  if (!socket) return;

  let typingTimer = null;
  dom.messageInput.addEventListener("input", () => {
    socket.emit(EVENTS.TYPING, {
      senderId: state.senderId,
      receiverId: state.receiverId,
    });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(
      () =>
        socket.emit(EVENTS.STOP_TYPING, {
          senderId: state.senderId,
          receiverId: state.receiverId,
        }),
      1500,
    );
  });

  const sendMessage = () => {
    if (state.youBlockedReceiver || state.isBlockedByReceiver) return;
    const text = dom.messageInput.value.trim();
    if (!text) return;
    socket.emit(EVENTS.SEND_MESSAGE, {
      senderId: state.senderId,
      receiverId: state.receiverId,
      message: text,
    });
    dom.messageInput.value = "";
  };

  dom.sendButton.addEventListener("click", sendMessage);
  dom.messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  dom.chatContainer.addEventListener("scroll", () => {
    if (
      dom.chatContainer.scrollTop === 0 &&
      state.hasMore &&
      !state.isLoading
    ) {
      state.isLoading = true;
      socket.emit(EVENTS.FETCH_MESSAGES, {
        senderId: state.senderId,
        receiverId: state.receiverId,
        cursor: state.cursor,
        limit: 20,
      });
    }
  });

  dom.chatContainer.addEventListener("click", (ev) => {
    const msgEl = ev.target.closest(".message");
    if (!msgEl) return;
    if (msgEl.classList.contains("sent")) {
      const id = msgEl.dataset.id;
      if (confirm("Delete this message for everyone?")) {
        socket.emit(EVENTS.DELETE_MESSAGE, {
          messageId: id,
          senderId: state.senderId,
          receiverId: state.receiverId,
        });
      }
    }
  });

  dom.clearChatBtn.addEventListener("click", () => {
    if (confirm("Clear chat for you?")) {
      socket.emit(EVENTS.CLEAR_CHAT, {
        senderId: state.senderId,
        receiverId: state.receiverId,
      });
    }
  });

  dom.blockBtn.addEventListener("click", () => {
    socket.emit(EVENTS.TOGGLE_BLOCK, {
      senderId: state.senderId,
      receiverId: state.receiverId,
    });
  });

  socket.on(EVENTS.CHAT_CLEARED, ({ success }) => {
    if (success) window.ChatUI.clearMessagesUI(dom);
  });

  window.ChatMobile.setupMobile();

  window._chatDebug = {
    socket,
    senderId: state.senderId,
    receiverId: state.receiverId,
  };
})();
