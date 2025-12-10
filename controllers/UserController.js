


// const express = require('express');
// const bcrypt = require('bcrypt'); 
// const jwt = require('jsonwebtoken');  
// const User = require('../models/User');  
// const { findByPk } = require('../models/BasicChat');
// const multer = require('multer');
// const path = require('path');
// const fs = require('fs');
// const BlockedUser = require('../models/BlockedUser');
// const Chat = require('../models/BasicChat');
// const { Op, Sequelize } = require('sequelize');
// const { onlineUsers } = require('../socketState'); // optional if you move map to separate file


// // exports.getReceiverInfo = async (senderId, receiverId) => {
// //   console.log("🧠 getReceiverInfo CALLED with:", { senderId, receiverId });

// //   try {
// //     if (!senderId || !receiverId) {
// //       console.warn("⚠️ Missing senderId or receiverId");
// //       return { success: false, message: 'senderId and receiverId are required' };
// //     }

// //     const receiver = await User.findOne({ where: { id: receiverId }, raw: true });
// //     if (!receiver) {
// //       console.warn("🚫 Receiver not found for ID:", receiverId);
// //       return { success: false, message: 'Receiver not found' };
// //     }

// //     const isBlocked = await BlockedUser.findOne({
// //       where: { blockerId: receiverId, blockedId: senderId }
// //     });

// //     if (isBlocked) {
// //       console.log(`🚫 Receiver ${receiverId} has blocked sender ${senderId}`);
// //       return {
// //         success: true,
// //         blocked: true,
// //         receiver: {
// //           id: receiver.id,
// //           name: null,
// //           dp: null,
// //           lastSeen: null,
// //           online: false
// //         }
// //       };
// //     }

// //     console.log("✅ Receiver is not blocking sender. Returning full info.");
// //     return {
// //       success: true,
// //       blocked: false,
// //       receiver
// //     };
// //   } catch (err) {
// //     console.error("❌ ERROR in getReceiverInfo:", err);
// //     return {
// //       success: false,
// //       message: 'Something went wrong while fetching user info.'
// //     };
// //   }
// // };

// exports.getReceiverInfo = async (senderId, receiverId) => {
//   console.log("🧠 getReceiverInfo CALLED with:", { senderId, receiverId });

//   try {
//     if (!senderId || !receiverId) {
//       console.warn("⚠️ Missing senderId or receiverId");
//       return { success: false, message: 'senderId and receiverId are required' };
//     }

//     const receiver = await User.findOne({ where: { id: receiverId }, raw: true });
//     if (!receiver) {
//       console.warn("🚫 Receiver not found for ID:", receiverId);
//       return { success: false, message: 'Receiver not found' };
//     }

//     // Check both directions
//     const [isBlockedByReceiver, youBlockedReceiver] = await Promise.all([
//       BlockedUser.findOne({ where: { blockerId: receiverId, blockedId: senderId } }),
//       BlockedUser.findOne({ where: { blockerId: senderId, blockedId: receiverId } })
//     ]);

//     return {
//       success: true,
//       receiver: {
//         id: receiver.id,
//         name: receiver.name,
//         dp: receiver.dp,
//         lastSeen: receiver.lastSeen,
//         online: receiver.online
//       },
//       isBlockedByReceiver: !!isBlockedByReceiver,
//       youBlockedReceiver: !!youBlockedReceiver
//     };

//   } catch (err) {
//     console.error("❌ ERROR in getReceiverInfo:", err);
//     return {
//       success: false,
//       message: 'Something went wrong while fetching user info.'
//     };
//   }
// };

// exports.getBlockedUserIds = async (userId) => {
//   const blocks = await BlockedUser.findAll({
//     where: { blockerId: userId },
//     attributes: ['blockedId'],
//     raw: true
//   });
//   return blocks.map(entry => entry.blockedId);
// };

// // POST /api/chat/send
// // exports.sendMessage = async (req, res) => {
// //   const { senderId, receiverId, message } = req.body;

// //   console.log("🛠️ API hit: /api/chat/send", { senderId, receiverId, message });

// //   if (!senderId || !receiverId || !message) {
// //     console.warn("⚠️ Missing fields");
// //     return res.status(400).json({ success: false, message: "All fields required" });
// //   }

// //   try {
// //     console.log("🔎 Checking block lists...");

// //     const [senderBlockedList, receiverBlockedList] = await Promise.all([
// //       exports.getBlockedUserIds(senderId),
// //       exports.getBlockedUserIds(receiverId),
// //     ]);

// //     console.log("🧱 Block Lists:", {
// //       senderBlockedList,
// //       receiverBlockedList,
// //     });

// //     const senderBlockedReceiver = senderBlockedList.includes(parseInt(receiverId));
// //     const receiverBlockedSender = receiverBlockedList.includes(parseInt(senderId));

// //     if (senderBlockedReceiver || receiverBlockedSender) {
// //       console.log("🚫 Blocked user. Message will not be sent.");
// //       return res.status(403).json({ success: false, message: "Blocked user" });
// //     }

// //     console.log("💾 Saving message to DB...");

// //     const savedMsg = await Chat.create({ senderId, receiverId, message });

// //     console.log("✅ Message saved:", savedMsg.toJSON());

// //     return res.status(200).json({ success: true, message: "Message sent", data: savedMsg });
// //   } catch (err) {
// //     console.error("💥 Error in sendMessage API:", err);
// //     return res.status(500).json({ success: false, message: "Internal server error" });
// //   }
// // };


// function formatTime(dateStr) {
//   const date = new Date(dateStr);
//   const options = {
//     hour: 'numeric',
//     minute: 'numeric',
//     hour12: true,
//     month: 'short',
//     day: 'numeric'
//   };
//   return date.toLocaleString('en-US', options); // e.g. "Jun 23, 2:45 PM"
// }

// exports.getChatMessages = async (senderId, receiverId) => {
//   try {
//    const messages = await Chat.findAll({
//   where: {
//     [Op.or]: [
//       { senderId, receiverId },
//       { senderId: receiverId, receiverId: senderId },
//     ]
//   },
//   order: [['createdAt', 'ASC']],
//   raw: true
// });


//     const filtered = messages.filter(msg => {
//       if (!msg.clearedBy) return true;

//       let clearedBy = [];
//       try {
//         clearedBy = JSON.parse(msg.clearedBy);
//       } catch (e) {
//         console.error(`❌ Error parsing clearedBy for message ${msg.id}:`, e);
//       }

//       return !clearedBy.includes(senderId.toString());
//     });

//     // Attach formatted time to each message
//     const formattedMessages = filtered.map(msg => ({
//       ...msg,
//       time: formatTime(msg.createdAt)
//     }));

//     return {
//       success: true,
//       messages: formattedMessages
//     };

//   } catch (err) {
//     console.error("🔥 Error fetching chat messages:", err);
//     return {
//       success: false,
//       message: "Failed to fetch messages",
//       error: err.message
//     };
//   }
// };


// // exports.getUser =  async (req, res) => {
// //   const userId = req.params.id;
// //   // Replace with real DB call
// // //   const user = await db.query('SELECT name, profile_image FROM users WHERE id = ?', [userId]);
// //   const user = await User.findByPk(userId, {'attributes': ['name', 'dp']});
  
// //   if (!user) {
// //     return res.status(404).json({ message: 'User not found' });
// //   }
// // // console.log(user);

// //   res.json({
// //     name: user.name,
// //     profileImage: user.dp
// //   });
// // };


// // exports.getblocked = async (req, res) => {
// //   const { user1, user2 } = req.query;

// //   const block = await BlockedUser.findOne({
// //     where: {
// //       [Op.or]: [
// //         { blockerId: user1, blockedId: user2 },
// //         { blockerId: user2, blockedId: user1 },
// //       ]
// //     }
// //   });

// //   if (!block) {
// //     return res.json({ 
// //       isBlocked: false,
// //       iBlockedThem: false,
// //       theyBlockedMe: false
// //     });
// //   }

// //   res.json({
// //     isBlocked: true,
// //     iBlockedThem: block.blockerId === user1,
// //     theyBlockedMe: block.blockerId === user2
// //   });
// // };



// // exports.blockUser = async (req, res) => {
// //   try {
// //     const { blockerId, blockedId } = req.body;

// //     if (blockerId === blockedId) {
// //       return res.status(400).json({ message: "Cannot block yourself" });
// //     }

// //     const [block, created] = await BlockedUser.findOrCreate({
// //       where: { blockerId, blockedId },
// //     });

// //     if (!created) {
// //       return res.status(400).json({ message: "User already blocked" });
// //     }

// //     res.status(200).json({ message: "User blocked successfully" });
// //   } catch (err) {
// //     console.error("Error in blockUser:", err);
// //     res.status(500).json({ message: "Internal server error" });
// //   }
// // };

// // exports.unblockUser = async (req, res) => {
// //   try {
// //     const { blockerId, blockedId } = req.body;

// //     const deleted = await BlockedUser.destroy({
// //       where: { blockerId, blockedId },
// //     });

// //     if (!deleted) {
// //       return res.status(404).json({ message: "Block not found" });
// //     }

// //     res.status(200).json({ message: "User unblocked successfully" });
// //   } catch (err) {
// //     console.error("Error in unblockUser:", err);
// //     res.status(500).json({ message: "Internal server error" });
// //   }
// // };



// // exports.isBlocked = async (userA, userB) => {
// //   const result = await BlockedUser.findOne({
// //     where: {
// //       [Op.or]: [
// //         { blockerId: userA, blockedId: userB }, // A blocked B
// //         { blockerId: userB, blockedId: userA }, // B blocked A
// //       ],
// //     },
// //   });

// //   return !!result;
// // };


// // exports.fetchMessages = async (req, res) => {
// //   const { user1, user2 } = req.params;
// //   console.log(`Fetching messages between ${user1} and ${user2}`);

// //   try {
// //     const messages = await Chat.findAll({
// //       where: {
// //         [Op.and]: [
// //           {
// //             [Op.or]: [
// //               { senderId: user1, receiverId: user2 },
// //               { senderId: user2, receiverId: user1 }
// //             ]
// //           },
// //           // Filter: exclude messages where user1 is in clearedBy
// //           Sequelize.literal(`JSON_CONTAINS(IFNULL(clearedBy, '[]'), '"${user1}"') = 0`)
// //         ]
// //       },
// //       order: [["createdAt", "ASC"]],
// //     });

// //     if (!messages.length) {
// //       console.log(`❌ No messages found between ${user1} and ${user2}`);
// //       return res.status(404).json({ success: false, message: "No messages found" });
// //     }

// //     console.log(`📩 Fetched ${messages.length} messages between ${user1} and ${user2}`);
// //     res.json({ success: true, messages });

// //   } catch (err) {
// //     console.error("❌ Error fetching messages:", err);
// //     res.status(500).json({ success: false, message: "Error fetching messages" });
// //   }
// // };



// // exports.deleteMessage = async (req, res) => {
// //   const messageId = req.params.id;

// //   try {
// //     const message = await Chat.findByPk(messageId);

// //     if (!message) {
// //       return res.status(404).json({ success: false, message: "Message not found" });
// //     }

// //     // Optional: check if requester is sender
// //     // if (req.user.id !== message.senderId) {
// //     //   return res.status(403).json({ success: false, message: "Not allowed to delete this message" });
// //     // }

// //     await message.destroy();

// //     res.json({ success: true, message: "Message deleted successfully" });
// //   } catch (err) {
// //     console.error("❌ Error deleting message:", err);
// //     res.status(500).json({ success: false, message: "Internal server error" });
// //   }
// // };

// // // In UserController.js

// // exports.getLastSeen = async (req, res) => {
// //   const { targetUserId } = req.params;   // This is the user being viewed
// //   const { viewerId } = req.query;        // This is the user doing the viewing

// //   console.log("🔍 Fetching lastSeen");
// //   // console.log("👉 viewerId:", viewerId);
// //   // console.log("👉 targetUserId:", targetUserId);

// //   if (!targetUserId || !viewerId) {
// //     console.warn("⚠️ Missing viewerId or targetUserId");
// //     return res.status(400).json({
// //       success: false,
// //       message: "Missing required user IDs"
// //     });
// //   }

// //   try {
// //     const isBlocked = await exports.isBlocked(viewerId, targetUserId);
// //     console.log("🚫 Block status:", isBlocked);

// //     if (isBlocked) {
// //       console.log(`🔒 Access denied. ${viewerId} is blocked from seeing ${targetUserId}`);
// //       return res.json({
// //         success: true,
// //         lastSeen: null,
// //         isOnline: false
// //       });
// //     }

// //     const user = await User.findByPk(targetUserId);
// //     if (!user) {
// //       console.warn("❌ User not found:", targetUserId);
// //       return res.status(404).json({
// //         success: false,
// //         message: "User not found"
// //       });
// //     }

// //     const isOnline = onlineUsers.has(targetUserId);
// //     console.log(`🟢 Online: ${isOnline} | 🕒 Last seen: ${user.lastSeen}`);

// //     return res.json({
// //       success: true,
// //       lastSeen: user.lastSeen,
// //       isOnline
// //     });

// //   } catch (error) {
// //     console.error("💥 Error fetching last seen:", error);
// //     return res.status(500).json({
// //       success: false,
// //       message: "Internal server error"
// //     });
// //   }
// // };



// // exports.clearChat = async (req, res) => {
// //   const { senderId, receiverId } = req.body;

// //   if (!senderId || !receiverId) {
// //     return res.status(400).json({ success: false, message: "Missing senderId or receiverId" });
// //   }

// //   try {
// //     const messages = await Chat.findAll({
// //       where: {
// //         [Op.or]: [
// //           { senderId, receiverId },
// //           { senderId: receiverId, receiverId: senderId }
// //         ]
// //       }
// //     });

// //     for (const msg of messages) {
// //       let cleared;

// //       try {
// //         // Parse clearedBy JSON string or get the array if already parsed
// //         cleared = Array.isArray(msg.clearedBy) 
// //           ? msg.clearedBy 
// //           : msg.clearedBy 
// //             ? JSON.parse(msg.clearedBy) 
// //             : [];
// //       } catch {
// //         cleared = [];
// //       }

// //       // Add senderId if not already in cleared array
// //       if (!cleared.includes(senderId)) {
// //         cleared.push(senderId);
// //         msg.clearedBy = cleared;
// //         await msg.save();
// //       }
// //     }

// //     return res.json({ success: true, message: "Chat cleared for this user only." });
// //   } catch (err) {
// //     console.error("Error clearing chat:", err);
// //     return res.status(500).json({ success: false, message: "Internal server error" });
// //   }
// // };




// // // Ensure "uploads" directory exists
// // const uploadDir = path.join(__dirname, '..', 'uploads');
// // if (!fs.existsSync(uploadDir)) {
// //   fs.mkdirSync(uploadDir, { recursive: true });
// // }

// // const storage = multer.diskStorage({
// //   destination: (req, file, cb) => {
// //     cb(null, uploadDir); // uploads/
// //   },
// //   filename: (req, file, cb) => {
// //     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
// //     cb(null, uniqueSuffix + path.extname(file.originalname));
// //   },
// // });

// // // Only allow image files
// // const fileFilter = (req, file, cb) => {
// //   const allowedTypes = /jpeg|jpg|png|gif/;
// //   const isExtOk = allowedTypes.test(path.extname(file.originalname).toLowerCase());
// //   const isMimeOk = allowedTypes.test(file.mimetype);
// //   if (isExtOk && isMimeOk) cb(null, true);
// //   else cb(new Error('Only JPEG, PNG, and GIF images are allowed.'));
// // };

// // // Multer middleware for single image
// // const upload = multer({ storage, fileFilter }).single('image'); // use `image` in form-data

// // // Upload controller
// // exports.uploadSingleImage = (req, res) => {
// //   upload(req, res, (err) => {
// //     if (err instanceof multer.MulterError || err) {
// //       return res.status(400).json({
// //         success: false,
// //         message: err.message || 'Image upload failed.',
// //       });
// //     }

// //     if (!req.file) {
// //       return res.status(400).json({
// //         success: false,
// //         message: 'No image uploaded.',
// //       });
// //     }

// //     const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
// //     res.status(200).json({
// //       success: true,
// //       message: 'Image uploaded successfully.',
// //       data: { imageUrl },
// //     });
// //   });
// // };




// // exports.fetchMessages = async (req, res) => {
// //   const { user1, user2 } = req.params;

// //   try {
// //     const messages = await Chat.findAll({
// //       where: {
// //         [Op.or]: [
// //           { senderId: user1, receiverId: user2 },
// //           { senderId: user2, receiverId: user1 },
// //         ],
// //       },
// //       order: [["createdAt", "ASC"]],
// //     });

// //     if (messages.length === 0) {
// //       return res.status(404).json({ success: false, message: "No messages found" });
// //     }
// //     else {
// //       console.log(`📩 not messages fount`);
// //     }

// //     // Filter out messages cleared by user1
// //     const filteredMessages = messages.filter(msg => {
// //       let cleared;
// //       try {
// //         cleared = Array.isArray(msg.clearedBy) 
// //           ? msg.clearedBy 
// //           : msg.clearedBy 
// //             ? JSON.parse(msg.clearedBy) 
// //             : [];
// //       } catch {
// //         cleared = [];
// //       }
// //       // Return only messages NOT cleared by user1
// //       return !cleared.includes(user1);
// //     });

// //     if (filteredMessages.length === 0) {
// //       return res.status(404).json({ success: false, message: "No messages found after filtering cleared messages" });
// //     }

// //     res.json({ success: true, messages: filteredMessages });

// //   } catch (err) {
// //     console.error("Error fetching messages:", err);
// //     res.status(500).json({ success: false, message: "Error fetching messages" });
// //   }
// // };



// // exports.isBlocked = async (senderId, receiverId) => {
// //   const result = await BlockedUser.findOne({
// //     where: {
// //       [Op.or]: [
// //         { blockerId: receiverId, blockedId: senderId }, // receiver blocked sender
// //       ],
// //     },
// //   });

// //   return !!result;
// // };
