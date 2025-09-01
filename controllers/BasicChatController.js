const axios = require("axios");
const User = require("../models/User");
const BlockedUser = require("../models/BlockedUser");
const Chat = require("../models/BasicChat");
const { Op, Sequelize } = require("sequelize");

// socket/ChatController.js
const {
  getReceiverInfo,
  getChatMessages,
  getBlockedUserIds,
} = require("./UserController");

const onlineUsers = new Map(); // userId => socket.id

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log("🔌 Client connected:", socket.id);

    socket.on("register_user", async (userId) => {
      if (!userId) return;

      console.log(`🟢 User ${userId} connected via socket ${socket.id}`);
      onlineUsers.set(userId, socket.id);
      socket.userId = userId;

      try {
        const blockedByUser = await getBlockedUserIds(userId); // You blocked them

        // Preload all online users and who THEY blocked
        const blockedYouMap = new Map();
        for (const otherUserId of onlineUsers.keys()) {
          if (parseInt(otherUserId) === parseInt(userId)) continue;

          const blocked = await getBlockedUserIds(otherUserId);
          blockedYouMap.set(
            otherUserId,
            blocked.includes(parseInt(userId)) // did they block you?
          );
        }

        // 🔁 Step 1: Inform others you're online (if not blocked either way)
        for (const [otherUserId, socketId] of onlineUsers.entries()) {
          if (parseInt(otherUserId) === parseInt(userId)) continue;

          const theyBlockedYou = blockedYouMap.get(otherUserId);
          const youBlockedThem = blockedByUser.includes(parseInt(otherUserId));

          if (!theyBlockedYou && !youBlockedThem) {
            io.to(socketId).emit("user_online", parseInt(userId));
          }
        }

        // 🔁 Step 2: Inform YOU who is online (if not blocked either way)
        for (const [otherUserId, socketId] of onlineUsers.entries()) {
          if (parseInt(otherUserId) === parseInt(userId)) continue;

          const theyBlockedYou = blockedYouMap.get(otherUserId);
          const youBlockedThem = blockedByUser.includes(parseInt(otherUserId));

          if (!theyBlockedYou && !youBlockedThem) {
            socket.emit("user_online", parseInt(otherUserId));
          }
        }
      } catch (err) {
        console.error("⚠️ Error in online sync:", err);
      }
    });

    socket.on("disconnect", async () => {
      const userId = socket.userId;
      if (!userId) return;

      console.log(`🔴 User ${userId} disconnected`);
      onlineUsers.delete(userId);

      try {
        // ✅ STEP: Update last seen
        const lastSeen = await User.update(
          { lastSeen: new Date() },
          { where: { id: userId } }
        );
        if (lastSeen) {
          console.log(`⏱️ Updated lastSeen for user ${userId}`);
        }
        const blockedByUser = await getBlockedUserIds(userId);

        onlineUsers.forEach((sId, otherUserId) => {
          if (!blockedByUser.includes(parseInt(otherUserId))) {
            io.to(sId).emit("user_offline", parseInt(userId));
          }
        });
      } catch (err) {
        console.error("⚠️ Error broadcasting offline status:", err);
      }
    });

    // 🔤 User started typing
    socket.on("typing", async ({ senderId, receiverId }) => {
      const [senderBlockedList, receiverBlockedList] = await Promise.all([
        getBlockedUserIds(senderId),
        getBlockedUserIds(receiverId),
      ]);

      if (
        !senderBlockedList.includes(parseInt(receiverId)) &&
        !receiverBlockedList.includes(parseInt(senderId))
      ) {
        const receiverSocketId = onlineUsers.get(String(receiverId));
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("typing", parseInt(senderId));
        }
      }
    });

    // 🛑 User stopped typing
    socket.on("stop_typing", ({ senderId, receiverId }) => {
      const receiverSocketId = onlineUsers.get(String(receiverId));
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("stop_typing", parseInt(senderId));
      }
    });

    /////// delete message
    socket.on("delete_message", async ({ messageId, senderId, receiverId }) => {
      console.log("🗑️ Received delete_message event:", {
        messageId,
        senderId,
        receiverId,
      });

      try {
        const result = await Chat.update(
          { deletedAt: new Date() },
          { where: { id: messageId, senderId } }
        );

        console.log("✅ DB update result:", result);

        const senderSocketId = onlineUsers.get(senderId.toString());
        const receiverSocketId = onlineUsers.get(receiverId.toString());

        if (senderSocketId) {
          io.to(senderSocketId).emit("message_deleted", { messageId });
        }

        if (receiverSocketId) {
          io.to(receiverSocketId).emit("message_deleted", { messageId });
        }
      } catch (error) {
        console.error("❌ Delete message error:", error);
      }
    });

    // /// //////// clear chat
    socket.on("clear_chat", async ({ senderId, receiverId }) => {
      try {
        const messages = await Chat.findAll({
          where: {
            [Op.or]: [
              { senderId, receiverId },
              { senderId: receiverId, receiverId: senderId },
            ],
            deletedAt: null,
          },
        });

        // Update clearedBy for each message
        const updatePromises = messages.map(async (msg) => {
          const clearedBy = Array.isArray(msg.clearedBy) ? msg.clearedBy : [];
          if (!clearedBy.includes(senderId)) {
            clearedBy.push(senderId);
            return msg.update({ clearedBy });
          }
        });

        await Promise.all(updatePromises);

        socket.emit("chat_cleared", { success: true });
      } catch (error) {
        console.error("❌ Error clearing chat:", error);
        socket.emit("chat_cleared", { success: false });
      }
    });

    // //////// block/unblock user

    socket.on("toggle_block", async ({ senderId, receiverId }) => {
      try {
        const existing = await BlockedUser.findOne({
          where: { blockerId: senderId, blockedId: receiverId },
        });

        let isBlocked = true;

        if (existing) {
          await existing.destroy(); // Unblock
          isBlocked = false;
          console.log(`🔓 User ${senderId} unblocked ${receiverId}`);
        } else {
          await BlockedUser.create({
            blockerId: senderId,
            blockedId: receiverId,
          });
          isBlocked = true;
          console.log(`🚫 User ${senderId} blocked ${receiverId}`);
        }

        const senderSocketId = onlineUsers.get(String(senderId));
        const receiverSocketId = onlineUsers.get(String(receiverId));

        // 👤 Update sender’s UI
        if (senderSocketId) {
          console.log(
            `📤 Emitting to sender ${senderId}: youBlockedReceiver = ${isBlocked}`
          );
          io.to(senderSocketId).emit("block_status_updated", {
            youBlockedReceiver: isBlocked,
            isBlockedByReceiver: false,
            action: isBlocked ? "blocked" : "unblocked",
          });
        }

        // 👥 Update receiver’s UI
        if (receiverSocketId) {
          console.log(
            `📤 Emitting to receiver ${receiverId}: isBlockedByReceiver = ${isBlocked}`
          );
          io.to(receiverSocketId).emit("block_status_updated", {
            youBlockedReceiver: false,
            isBlockedByReceiver: isBlocked,
            action: isBlocked ? "blocked" : "unblocked",
          });
        }
      } catch (err) {
        console.error("❌ Error in toggle_block:", err);
        socket.emit("block_status_updated", {
          error: "Failed to toggle block.",
        });
      }
    });

    socket.on("get_user_info", async ({ senderId, receiverId }) => {
      console.log(
        `🔍 Fetching user info for sender: ${senderId}, receiver: ${receiverId}`
      );
      try {
        const result = await getReceiverInfo(senderId, receiverId);
        socket.emit("user_info_result", result);
      } catch (err) {
        console.error("🔥 Socket error (get_user_info):", err);
        socket.emit("user_info_result", {
          success: false,
          message: "Unexpected server error while fetching user info",
        });
      }
    });

    socket.on("send_message", async ({ senderId, receiverId, message }) => {
      try {
        console.log("📤 send_message received:", {
          senderId,
          receiverId,
          message,
        });

        if (!senderId || !receiverId || !message) {
          console.warn("⚠️ Missing fields");
          socket.emit("error", { message: "All fields are required." });
          return;
        }

        // 🔍 Get block lists for both users
        const [senderBlockedList, receiverBlockedList] = await Promise.all([
          getBlockedUserIds(senderId),
          getBlockedUserIds(receiverId),
        ]);

        const senderBlockedReceiver = senderBlockedList.includes(
          parseInt(receiverId)
        );
        const receiverBlockedSender = receiverBlockedList.includes(
          parseInt(senderId)
        );

        if (senderBlockedReceiver || receiverBlockedSender) {
          console.log("🚫 Blocked user. Message will not be sent.");
          socket.emit("message_blocked", {
            message: "Message not sent. Block exists between users.",
          });
          return;
        }

        // 💾 Save the message to DB
        const savedMsg = await Chat.create({
          senderId,
          receiverId,
          message,
          status: "sent", // Default status
        });

        console.log("✅ Message saved:", savedMsg.toJSON());

        // 🔄 Update message status if receiver is online
        const receiverSocketId = onlineUsers.get(String(receiverId));

        if (receiverSocketId) {
          await Chat.update(
            { status: "delivered" },
            { where: { id: savedMsg.id } }
          );

          savedMsg.status = "delivered"; // Update object locally

          // Emit to receiver
          io.to(receiverSocketId).emit("new_message", savedMsg);

          // Emit tick update to sender
          io.to(senderId.toString()).emit("message_status_updated", {
            messageId: savedMsg.id,
            status: "delivered",
          });
        } else {
          // Receiver offline, emit only to sender
          console.log("❌ Receiver offline, status remains 'sent'");
        }

        // Always emit to sender to show their own message
        socket.emit("new_message", savedMsg);

        // Update chat list UI for both users (if implemented)
        if (
          chatListManager &&
          typeof chatListManager.updateChatListAfterNewMessage === "function"
        ) {
          await chatListManager.updateChatListAfterNewMessage(
            senderId,
            receiverId
          );
        }
      } catch (err) {
        console.error("❌ Error sending message:", err);
        socket.emit("error", { message: "Internal server error" });
      }
    });

    // // ///////// mark messages as seen
    socket.on("mark_as_seen", async ({ senderId, receiverId }) => {
      try {
        console.log(
          `👁️ mark_as_seen triggered by ${senderId} for messages from ${receiverId}`
        );

        // Update messages in DB
        const [updatedCount] = await Chat.update(
          { status: "seen" },
          {
            where: {
              senderId: receiverId, // original sender
              receiverId: senderId, // viewer is the original receiver
              status: { [Op.ne]: "seen" },
            },
          }
        );

        console.log(`✅ ${updatedCount} messages marked as seen`);

        // Get updated message IDs
        const seenMessages = await Chat.findAll({
          where: {
            senderId: receiverId,
            receiverId: senderId,
            status: "seen",
          },
          attributes: ["id"],
          raw: true,
        });

        // 🔁 Notify the original sender if online
        const senderSocketId = onlineUsers.get(String(receiverId)); // ✅ Correct: receiverId is original sender

        if (senderSocketId) {
          seenMessages.forEach((msg) => {
            io.to(senderSocketId).emit("message_status_updated", {
              messageId: msg.id,
              status: "seen",
            });
            console.log(
              "📤 Seen update sent to",
              senderSocketId,
              "for msg",
              msg.id
            );
          });
        } else {
          console.log("📴 Original sender offline; skipping live tick update");
        }
      } catch (err) {
        console.error("❌ Error in mark_as_seen handler:", err);
      }
    });

    // fetch messages
    socket.on("fetch_messages", async ({ senderId, receiverId }) => {
      senderId = String(senderId);
      receiverId = String(receiverId);

      if (!senderId || !receiverId) {
        return socket.emit("chat_messages", {
          success: false,
          message: "senderId and receiverId are required",
        });
      }

      console.log(`📨 Fetching messages between ${senderId} and ${receiverId}`);

      try {
        const result = await getChatMessages(senderId, receiverId);
        socket.emit("chat_messages", result);
      } catch (err) {
        console.error("❌ Socket error (fetch_messages):", err);
        socket.emit("chat_messages", {
          success: false,
          message: "Server error while fetching messages",
        });
      }
    });
  });
};

// io.on("connection", (socket) => {
//   console.log("🟢 New client connected:", socket.id);

//   socket.on("join", ({ userId }) => {
//     onlineUsers.set(userId, socket.id);
//     connectedUsers[userId] = socket.id; // ✅ Add this line
//     socket.userId = userId;

//     socket.broadcast.emit("userOnline", { userId });

//     const currentlyOnline = Array.from(onlineUsers.keys()).filter(
//       (id) => id !== userId
//     );
//     socket.emit("onlineUsers", { userIds: currentlyOnline });
//   });

//   socket.on("typing", async ({ userId, receiverId }) => {
//     const receiverSocket = onlineUsers.get(receiverId);
//     if (!receiverSocket) return;

//     const isBlocked = await userController.isBlocked(userId, receiverId); // 🔄 Checks both directions
//     if (isBlocked) {
//       console.log(
//         `🚫 Blocked: typing not sent from ${userId} to ${receiverId}`
//       );
//       return;
//     }

//     io.to(receiverSocket).emit("typing", { userId });
//   });

//   socket.on("stopTyping", async ({ userId, receiverId }) => {
//     const receiverSocket = onlineUsers.get(receiverId);
//     if (!receiverSocket) return;

//     const isBlocked = await userController.isBlocked(userId, receiverId); // 🔄 Checks both directions
//     if (isBlocked) {
//       console.log(
//         `🚫 Blocked: stopTyping not sent from ${userId} to ${receiverId}`
//       );
//       return;
//     }

//     io.to(receiverSocket).emit("stopTyping", { userId });
//   });

//   // Assuming connectedUsers = { userId: socketId }
//   socket.on("blockStatusChanged", ({ blockerId, blockedId, isBlocked }) => {
//     console.log("🧱 Block event received");
//     console.log("Blocker ID:", blockerId);
//     console.log("Blocked ID:", blockedId);
//     console.log("Is Blocked:", isBlocked);

//     const blockerSocketId = connectedUsers[blockerId];
//     const blockedSocketId = connectedUsers[blockedId];

//     console.log("🔌 Blocker socket:", blockerSocketId);
//     console.log("🔌 Blocked socket:", blockedSocketId);

//     // ✅ Notify the blocker — so their own UI updates accordingly
//     if (blockerSocketId) {
//       io.to(blockerSocketId).emit("blockStatusUpdate", {
//         from: blockedId, // so the client knows WHO was blocked
//         to: blockerId, // me (blocker)
//         isBlocked: isBlocked, // true if I blocked them
//       });
//       console.log(`✅ Notified blocker (${blockerId})`);
//     }

//     // ✅ Notify the blocked user — so their chat is disabled if blocked
//     if (blockedSocketId) {
//       io.to(blockedSocketId).emit("blockStatusUpdate", {
//         from: blockerId, // so they know WHO blocked them
//         to: blockedId, // me (blocked user)
//         isBlocked: isBlocked, // true = I'm blocked by them
//       });
//       console.log(`✅ Notified blocked user (${blockedId})`);
//     }
//   });

//   socket.on("deleteMessage", async ({ messageId, senderId, receiverId }) => {
//     try {
//       // Delete from DB
//       await Chat.destroy({ where: { id: messageId } });

//       // Use the correct map
//       const senderSocketId = onlineUsers.get(senderId);
//       const receiverSocketId = onlineUsers.get(receiverId);

//       console.log("🧹 Emitting delete to:", {
//         senderSocketId,
//         receiverSocketId,
//       });

//       // Emit to both sender and receiver
//       if (senderSocketId)
//         io.to(senderSocketId).emit("messageDeleted", { messageId });
//       if (receiverSocketId)
//         io.to(receiverSocketId).emit("messageDeleted", { messageId });
//     } catch (err) {
//       console.error("❌ Failed to delete message:", err);
//     }
//   });

//   socket.on("sendMessage", async ({ senderId, receiverId, message }) => {
//     try {
//       if (!senderId || !receiverId) {
//         console.error(
//           "❌ senderId or receiverId is undefined. Aborting message fetch."
//         );
//         return;
//       }

//       const isBlocked = await userController.isBlocked(senderId, receiverId);
//       if (isBlocked) {
//         console.log(
//           `🚫 Message from ${senderId} to ${receiverId} was blocked.`
//         );
//         return;
//       }

//       const chat = await Chat.create({ senderId, receiverId, message });

//       if (!chat) {
//         console.log(`❌ Failed to save message to DB.`);
//         return;
//       }

//       console.log(
//         `📨 Message saved: ${message} from ${senderId} to ${receiverId}`
//       );

//       // Fetch all messages between the two users
//       const allMessages = await Chat.findAll({
//         where: {
//           [Op.or]: [
//             { senderId, receiverId },
//             { senderId: receiverId, receiverId: senderId },
//           ],
//         },
//         order: [["createdAt", "ASC"]],
//       });

//       // Properly filter out messages cleared by a given user
//       const filterClearedMessages = (messages, userId) => {
//         return messages.filter((msg) => {
//           try {
//             const clearedByArray = Array.isArray(msg.clearedBy)
//               ? msg.clearedBy
//               : JSON.parse(msg.clearedBy || "[]");

//             return !clearedByArray.includes(String(userId)); // Ensure string comparison
//           } catch (e) {
//             return true; // Fail-safe if clearedBy is malformed
//           }
//         });
//       };

//       const senderMessages = filterClearedMessages(allMessages, senderId);
//       const receiverMessages = filterClearedMessages(allMessages, receiverId);

//       const senderSocket = onlineUsers.get(senderId);
//       const receiverSocket = onlineUsers.get(receiverId);

//       if (senderSocket) {
//         io.to(senderSocket).emit("chatUpdated", { messages: senderMessages });
//         console.log(`✅ Sent updated chat to sender (${senderId})`);
//       }

//       if (receiverSocket) {
//         io.to(receiverSocket).emit("chatUpdated", {
//           messages: receiverMessages,
//         });
//         console.log(`✅ Sent updated chat to receiver (${receiverId})`);
//       }
//     } catch (err) {
//       console.error("❌ Error in sendMessage:", err);
//     }
//   });

//   socket.on("disconnect", async () => {
//     const userId = socket.userId;
//     if (userId) {
//       onlineUsers.delete(userId); // remove from online users
//       console.log(`🔴 User disconnected: ${userId}`);

//       try {
//         await User.update({ lastSeen: new Date() }, { where: { id: userId } });
//         console.log(`⏱️ Updated lastSeen for user ${userId}`);
//       } catch (error) {
//         console.error("❌ Failed to update lastSeen:", error);
//       }

//       socket.broadcast.emit("userOffline", { userId });
//     }
//   });
// });
