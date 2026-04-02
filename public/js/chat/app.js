(function () {
  const state = window.ChatState;
  const dom = window.ChatDOM;
  const EVENTS = window.EVENTS;

  if (!state || !dom || !EVENTS) return;

  const loadCurrentUser = async () => {
    const res = await fetch("/api/user/me");
    const data = await res.json();
    if (!data.success) throw new Error("Failed to load current user");
    const u = data.user;
    state.senderId = u.id;

    document.getElementById("meName").textContent = u.name || "User";
    document.getElementById("meEmail").textContent = u.email || "";
    document.getElementById("meAvatar").src = u.dp
      ? `/uploads/${u.dp}`
      : "/uploads/avatar.png";
  };

  const loadConversations = async () => {
    try {
      const res = await fetch("/api/messages/conversations");
      const data = await res.json();
      if (!data.success) return;
      window.ChatUI.renderChatList(data.conversations || []);
    } catch (err) {
      console.error("Failed to load conversations", err);
    }
  };

  const init = async () => {
    try {
      await loadCurrentUser();
    } catch (err) {
      console.error("Failed to load current user", err);
      return;
    }

    await loadConversations();
    window.ChatApp = { refreshConversations: loadConversations };

    const socket = window.ChatSocket.initSocket(state, dom);
    if (!socket) return;

    const deleteModal = document.getElementById("deleteModal");
    const deleteForMeBtn = document.getElementById("deleteForMeBtn");
    const deleteForAllBtn = document.getElementById("deleteForAllBtn");
    const deleteCancelBtn = document.getElementById("deleteCancelBtn");
    let pendingDelete = { messageId: null, isSent: false };

    const openDeleteModal = ({ messageId, isSent }) => {
      if (!deleteModal) return;
      pendingDelete = { messageId, isSent };
      deleteModal.classList.add("open");
      deleteModal.setAttribute("aria-hidden", "false");
      if (deleteForAllBtn) {
        deleteForAllBtn.style.display = isSent ? "inline-flex" : "none";
      }
    };

    const closeDeleteModal = () => {
      if (!deleteModal) return;
      deleteModal.classList.remove("open");
      deleteModal.setAttribute("aria-hidden", "true");
      pendingDelete = { messageId: null, isSent: false };
    };

    const meToggle = document.getElementById("meToggle");
    const meMenu = document.getElementById("meMenu");
    const logoutBtn = document.getElementById("logoutBtn");

    const closeMeMenu = () => {
      if (!meMenu) return;
      meMenu.classList.remove("open");
      if (meToggle) meToggle.setAttribute("aria-expanded", "false");
      meMenu.setAttribute("aria-hidden", "true");
    };

    const toggleMeMenu = () => {
      if (!meMenu) return;
      const isOpen = meMenu.classList.toggle("open");
      if (meToggle) meToggle.setAttribute("aria-expanded", String(isOpen));
      meMenu.setAttribute("aria-hidden", String(!isOpen));
    };

    if (meToggle) {
      meToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleMeMenu();
      });
      meToggle.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleMeMenu();
        }
      });
    }

    document.addEventListener("click", () => closeMeMenu());

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          await fetch("/api/logout", { method: "POST" });
        } finally {
          window.location.href = "/";
        }
      });
    }

    if (!state.receiverId) {
      window.ChatUI.showEmptyChat(dom);
      window.ChatUI.setHeaderIdle(dom);
    }

    const selectConversation = (btn) => {
      const otherId = btn.dataset.otherId;
      const conversationId = btn.dataset.conversationId;
      if (!otherId) return;

      document.querySelectorAll(".chat-item").forEach((el) => {
        el.classList.toggle("active", el === btn);
      });

      state.receiverId = otherId;
      state.cursor = null;
      state.hasMore = true;
      state.isLoading = false;

      const otherName = btn.dataset.otherName || "User";
      const otherDp = btn.dataset.otherDp || "";
      const otherOnline = btn.dataset.otherOnline === "1";

      window.ChatUI.updateReceiverInfo(dom, state, {
        name: otherName,
        dp: otherDp,
        online: otherOnline,
        lastSeen: null,
      });
      window.ChatUI.setHeaderActive(dom);
      window.ChatUI.updateChatItem({ otherId, resetUnread: true });

      window.ChatUI.clearMessagesUI(dom);
      state.isLoading = true;
      socket.emit(EVENTS.GET_USER_INFO, {
        senderId: state.senderId,
        receiverId: state.receiverId,
      });
      socket.emit(EVENTS.FETCH_MESSAGES, {
        senderId: state.senderId,
        receiverId: state.receiverId,
        cursor: state.cursor,
        limit: 20,
      });

  

      socket.emit(EVENTS.ACTIVE_CHAT, { otherUserId: state.receiverId });
    };

    const chatList = document.querySelector(".chat-list");
    if (chatList) {
      chatList.addEventListener("click", (e) => {
        const btn = e.target.closest(".chat-item");
        if (!btn) return;
        selectConversation(btn);
      });
    }

    document.addEventListener("chat:closed", () => {
      state.receiverId = null;
      state.cursor = null;
      state.hasMore = true;
      state.isLoading = false;
      window.ChatUI.showEmptyChat(dom);
      window.ChatUI.setHeaderIdle(dom);
      socket.emit(EVENTS.ACTIVE_CHAT, { otherUserId: null });
    });

    let typingTimer = null;
    dom.messageInput.addEventListener("input", () => {
      if (!state.receiverId) return;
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
      if (!state.receiverId) return;
      if (state.youBlockedReceiver || state.isBlockedByReceiver) return;
      const text = dom.messageInput.value.trim();
      if (!text) return;
      socket.emit(EVENTS.SEND_MESSAGE, {
        senderId: state.senderId,
        receiverId: state.receiverId,
        message: text,
      });
      dom.messageInput.value = "";

      // Optimistic sidebar update for sender
      window.ChatUI.updateChatItem({
        otherId: state.receiverId,
        previewText: text,
        timestamp: Date.now(),
        incrementUnread: false,
      });
    };

    dom.sendButton.addEventListener("click", sendMessage);
    dom.messageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    dom.chatContainer.addEventListener("scroll", () => {
      if (state.cursor === null) return;
      if (
        dom.chatContainer.scrollTop === 0 &&
        state.receiverId &&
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
      const id = msgEl.dataset.id;
      const isSent = msgEl.classList.contains("sent");
      openDeleteModal({ messageId: id, isSent });
    });

    if (deleteModal) {
      deleteModal.addEventListener("click", (ev) => {
        if (ev.target === deleteModal) closeDeleteModal();
      });
    }

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") closeDeleteModal();
    });

    if (deleteForMeBtn) {
      deleteForMeBtn.addEventListener("click", () => {
        if (!pendingDelete.messageId) return;
        socket.emit(EVENTS.DELETE_MESSAGE_FOR_ME, {
          messageId: pendingDelete.messageId,
          userId: state.senderId,
        });
        closeDeleteModal();
      });
    }

    if (deleteForAllBtn) {
      deleteForAllBtn.addEventListener("click", () => {
        if (!pendingDelete.messageId || !pendingDelete.isSent) return;
        socket.emit(EVENTS.DELETE_MESSAGE, {
          messageId: pendingDelete.messageId,
          senderId: state.senderId,
          receiverId: state.receiverId,
        });
        closeDeleteModal();
      });
    }

    if (deleteCancelBtn) {
      deleteCancelBtn.addEventListener("click", closeDeleteModal);
    }

    dom.clearChatBtn.addEventListener("click", () => {
      if (!state.receiverId) return;
      if (confirm("Clear chat for you?")) {
        socket.emit(EVENTS.CLEAR_CHAT, {
          senderId: state.senderId,
          receiverId: state.receiverId,
        });
      }
    });

    dom.blockBtn.addEventListener("click", () => {
      if (!state.receiverId) return;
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
  };

  init();
})();
