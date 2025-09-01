const express = require("express");
const multer = require("multer");
// const { getUser,uploadSingleImage,blockUser,unblockUser,getblocked,
//     fetchMessages,deleteMessage,clearChat,getLastSeen,sendMessage } = require("../controllers/UserController");
const { sendMessage } = require("../controllers/UserController");
const { authenticate } = require("../middlewares/middleware");

const router = express.Router();

// router.get("/users/:id", getUser);
// router.post('/send', sendMessage);
// router.post('/block', blockUser);
// router.post('/unblock',unblockUser);
// router.get('/status',getblocked);

// router.get('/messages/:user1/:user2',fetchMessages);
// router.delete("/messages/:id", deleteMessage);
// router.post('/clear-chat', clearChat);
// router.get('/user/last-seen/:targetUserId', getLastSeen);

module.exports = router;
