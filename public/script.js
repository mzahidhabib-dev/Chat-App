

document.addEventListener("DOMContentLoaded", () => {
  try {
    
    const params = new URLSearchParams(window.location.search);
    const senderId = params.get("senderId");
    const receiverId = params.get("receiverId");
    let isReceiverOnline = false;

    console.log("📦 Sender ID:", senderId);
    console.log("📦 Receiver ID:", receiverId);

    const socket = io(); // Connect to socket server

    // socket.emit("register_user", senderId);

    socket.on("connect", () => {
      console.log("✅ Socket connected:", socket.id);
      isReceiverOnline = true;

      socket.emit("register_user", senderId);
    });

    socket.on("user_online", (userId) => {
      if (userId == receiverId) {
        isReceiverOnline = true;
        document.getElementById("lastSeenStatus").textContent = "Online";
      }
    });

    socket.on("user_offline", (userId) => {
      if (userId == receiverId) {
        console.log("🔁 User went offline, requesting updated info...");
        socket.emit("get_user_info", { senderId, receiverId });
      }
    });

    // //////// typing indicator senction

    const messageInput = document.getElementById("messageInput");

    let typingTimeout;

    messageInput.addEventListener("input", () => {
      socket.emit("typing", { senderId, receiverId });

      // Debounce stop_typing to avoid spam
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => {
        socket.emit("stop_typing", { senderId, receiverId });
      }, 1500); // 1.5 seconds after last keystroke
    });

    socket.on("typing", (userId) => {
      if (userId == receiverId) {
        document.getElementById("lastSeenStatus").textContent = "Typing...";
      }
    });

    socket.on("stop_typing", (userId) => {
      if (userId == receiverId) {
        // Refetch user info to show correct lastSeen or Online
        // socket.emit("get_user_info", { senderId, receiverId });
        document.getElementById("lastSeenStatus").textContent = isReceiverOnline
          ? "Online"
          : "Offline";
      }
    });

    // ///////////// bloclk/unblock section

    const blockButton = document.getElementById("blockButton");
    const blockedNotice = document.getElementById("blockedNotice");
    const blockStatusText = document.getElementById("blockStatusText");

    let youBlockedReceiver = false;
    let isBlockedByReceiver = false;

    blockButton.addEventListener("click", () => {
      socket.emit("toggle_block", { senderId, receiverId });
    });

    function fetchUserInfo() {
      socket.emit("get_user_info", {
        senderId,
        receiverId,
      });
    }

    // Listen for block status update
    socket.on("block_status_updated", (data) => {
      console.log("📥 block_status_updated event received:", data);
      const { youBlockedReceiver, isBlockedByReceiver, initiator, action } =
        data;

      window.youBlockedReceiver = youBlockedReceiver;
      window.isBlockedByReceiver = isBlockedByReceiver;

      // ✅ Define currentUserId correctly
      const currentUserId = window.senderId;

      if (parseInt(currentUserId) === parseInt(initiator)) {
        if (action === "blocked") {
          alert("✅ User Blocked");
        } else if (action === "unblocked") {
          alert("🟢 User Unblocked");
        }
      }

      updateBlockUI();
      fetchUserInfo(); // Refresh user info (dp/name)
    });

    // Helper to update the UI
    function appendMessageToUI(msg) {
      const chatContainer = document.querySelector(".chat-messages");
      const msgTime = new Date(msg.createdAt);

      const msgDiv = document.createElement("div");
      msgDiv.classList.add(
        "message",
        msg.senderId == senderId ? "sent" : "received"
      );
      msgDiv.setAttribute("data-id", msg.id);

      let ticks = "";
      if (msg.senderId == senderId) {
        if (msg.status === "seen") {
          ticks = `<span class="tick seen">✔✔</span>`;
        } else if (msg.status === "delivered") {
          ticks = `<span class="tick delivered">✔✔</span>`;
        } else {
          ticks = `<span class="tick sent">✔</span>`;
        }
      }

      msgDiv.innerHTML = `
    <div class="message-content">
      <span class="text">${msg.message}</span>
      ${ticks}
    </div>
    <div class="message-time">${formatTimeOnly(msgTime)}</div>
  `;

      chatContainer.appendChild(msgDiv);
      chatContainer.scrollTop = chatContainer.scrollHeight;

      console.log("✅ Message appended:", msg.message, "ID:", msg.id);
    }

    // 🔄 Request user info
    socket.emit("get_user_info", { senderId, receiverId });
    console.log("🔄 Requesting user info for:", { senderId, receiverId });

    function updateBlockUI() {
      console.log("🔄 Running updateBlockUI()");
      console.log("➡ youBlockedReceiver:", window.youBlockedReceiver);
      console.log("➡ isBlockedByReceiver:", window.isBlockedByReceiver);

      const blockBtn = document.getElementById("blockButton");
      const inputBox = document.getElementById("messageInput");
      const sendBtn = document.getElementById("sendButton");
      const notice = document.getElementById("blockedNotice");
      const noticeText = document.getElementById("blockStatusText");

      // ✅ Block/Unblock button should ALWAYS be visible
      blockBtn.style.display = "inline-block";

      if (window.youBlockedReceiver) {
        blockBtn.textContent = "Unblock";
        inputBox.disabled = true;
        sendBtn.disabled = true;
        notice.style.display = "block";
        noticeText.textContent = "You blocked this user.";
      } else if (window.isBlockedByReceiver) {
        blockBtn.textContent = "Block"; // You can still block them back
        inputBox.disabled = true;
        sendBtn.disabled = true;
        notice.style.display = "block";
        noticeText.textContent = "You are blocked by this user.";
      } else {
        blockBtn.textContent = "Block";
        inputBox.disabled = false;
        sendBtn.disabled = false;
        notice.style.display = "none";
      }
    }

    socket.on("user_info_result", (data) => {
      console.log("📥 Received user_info_result:");

      const nameEl = document.getElementById("receiver-name");
      const imgEl = document.getElementById("receiver-img");
      const lastSeenEl = document.getElementById("lastSeenStatus");

      if (data.success) {
        const nameEl = document.getElementById("receiver-name");
        const imgEl = document.getElementById("receiver-img");
        const lastSeenEl = document.getElementById("lastSeenStatus");

        const { receiver, isBlockedByReceiver, youBlockedReceiver } = data;

        // Store latest block status
        window.isBlockedByReceiver = isBlockedByReceiver;
        window.youBlockedReceiver = youBlockedReceiver;

        updateBlockUI();

        if (isBlockedByReceiver) {
          nameEl.textContent = "Blocked";
          imgEl.src = "/uploads/default.jpg";
          lastSeenEl.textContent = "";
        } else {
          nameEl.textContent = receiver.name || "No Name";
          imgEl.src = receiver.dp ? receiver.dp : "/uploads/default.jpg";
          lastSeenEl.textContent = receiver.online
            ? "Online"
            : receiver.lastSeen
            ? `Last seen: ${formatTimeAgo(receiver.lastSeen)}`
            : "Offline";
        }
      } else {
        console.error("❌ Error:", data.message);
        document.getElementById("receiver-name").textContent =
          "Error loading user";
      }
    });

    // //////////////send message section

    sendButton.addEventListener("click", () => {
      if (window.youBlockedReceiver || window.isBlockedByReceiver) {
        console.warn("❌ Sending blocked due to user block status.");
        return;
      }

      const message = messageInput.value.trim();
      if (!message) return;

      socket.emit("send_message", { senderId, receiverId, message });
      messageInput.value = "";
    });

    // Send message on pressing Enter
    messageInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault(); // prevent newline
        sendButton.click(); // trigger the same send logic
      }
    });

    socket.on("new_message", (msg) => {
      console.log("📩 Received live new_message event:", msg);

      if (window.youBlockedReceiver || window.isBlockedByReceiver) {
        console.log("🚫 Skipping message due to block status.");
        return;
      }

      appendMessageToUI(msg);

      // 👇 Mark as seen after rendering
      console.log("📤 Sending mark_as_seen for new live message");
      socket.emit("mark_as_seen", { senderId, receiverId });
    });

    // ////// message status section
    // socket.emit("mark_as_seen", { senderId, receiverId });

    socket.on("message_status_updated", ({ messageId, status }) => {
      console.log("📝 Tick update received for:", messageId, "→", status);

      const msgEl = document.querySelector(`.message[data-id="${messageId}"]`);
      if (!msgEl) {
        console.warn("⚠️ No message element found for ID:", messageId);
        return;
      }

      const contentEl = msgEl.querySelector(".message-content");
      if (!contentEl) {
        console.warn("⚠️ No .message-content inside message ID:", messageId);
        return;
      }

      const oldTick = contentEl.querySelector(".tick")?.outerHTML;

      let newTick = "";
      if (status === "seen") newTick = `<span class="tick seen">✔✔</span>`;
      else if (status === "delivered")
        newTick = `<span class="tick delivered">✔✔</span>`;
      else newTick = `<span class="tick sent">✔</span>`;

      if (oldTick === newTick) {
        console.log("⏸️ Tick already up to date for", messageId);
        return;
      }

      if (contentEl.querySelector(".tick")) {
        contentEl.querySelector(".tick").outerHTML = newTick;
        console.log("🔁 Updated tick:", messageId, "→", newTick);
      } else {
        contentEl.insertAdjacentHTML("beforeend", newTick);
        console.log("➕ Inserted new tick:", messageId, "→", newTick);
      }
    });

    document
      .querySelector(".chat-messages")
      .addEventListener("click", (event) => {
        const messageEl = event.target.closest(".message");
        if (!messageEl) return;

        const messageId = messageEl.getAttribute("data-id");
        const isSentByYou = messageEl.classList.contains("sent");

        if (isSentByYou) {
          const confirmed = confirm("Do you want to delete this message?");
          if (confirmed) {
            console.log("🧠 Emitting delete_message:", {
              messageId,
              senderId,
              receiverId,
            });
            socket.emit("delete_message", { messageId, senderId, receiverId });

            // Optimistic remove (test only)
            // messageEl.remove(); ❌ remove this for testing
          }
        }
      });

    socket.on("message_deleted", ({ messageId }) => {
      console.log("🧹 Server confirmed message deleted:", messageId);
      const msgEl = document.querySelector(`.message[data-id="${messageId}"]`);
      if (msgEl) {
        msgEl.remove();
      } else {
        console.warn("⚠️ No DOM message found with ID:", messageId);
      }
    });

    // ///// clear chat section
    const clearChatBtn = document.getElementById("clearChatBtn");

    clearChatBtn.addEventListener("click", () => {
      const confirmed = confirm("Are you sure you want to clear this chat?");
      if (confirmed) {
        socket.emit("clear_chat", { senderId, receiverId });
      }
    });

    socket.on("chat_cleared", ({ success }) => {
      if (success) {
        console.log("🧹 Chat cleared successfully");
        const chatContainer = document.querySelector(".chat-messages");
        chatContainer.innerHTML = ""; // remove all messages from UI
      } else {
        alert("❌ Failed to clear chat.");
      }
    });

    // 🔄 Request chat messages
    socket.emit("fetch_messages", { senderId, receiverId });
    console.log("📨 Requesting chat messages...");

    socket.on("chat_messages", (data) => {
      console.log("💬 Received messages:", data.messages);

      if (data.success && Array.isArray(data.messages)) {
        const chatContainer = document.querySelector(".chat-messages");
        chatContainer.innerHTML = "";

        let lastDate = "";

        data.messages.forEach((msg) => {
          const msgTime = new Date(msg.createdAt);
          const msgDateStr = msgTime.toDateString();

          if (msgDateStr !== lastDate) {
            lastDate = msgDateStr;
            const dateSeparator = document.createElement("div");
            dateSeparator.className = "date-separator";
            dateSeparator.textContent = formatFullDate(msgTime);
            chatContainer.appendChild(dateSeparator);
          }

          appendMessageToUI(msg);
        });

        chatContainer.scrollTop = chatContainer.scrollHeight;

        // ✅ Mark seen only AFTER messages displayed
        console.log("👁️ Emitting mark_as_seen after message load");
        socket.emit("mark_as_seen", { senderId, receiverId });
      }
    });

    // Helper: Relative "Last seen" time
    function formatTimeAgo(timestamp) {
      const now = new Date();
      const past = new Date(timestamp);
      const diff = Math.floor((now - past) / 1000);

      if (diff < 60) return "just now";
      if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
      if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
      return past.toLocaleDateString();
    }

    // Helper: Show time like "11:42 AM"
    function formatTimeOnly(date) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }

    // Helper: Show date like "Tuesday, June 25, 2025"
    function formatFullDate(date) {
      return date.toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
  } catch (err) {
    console.error("❌ Error in DOMContentLoaded handler:", err);
  }
});

