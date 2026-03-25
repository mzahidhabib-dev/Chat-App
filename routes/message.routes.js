// routes/message.routes.js
const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');
const { authenticate } = require("../middlewares/middleware");

router.post('/send', authenticate, messageController.sendMessage);
router.get('/fetch', authenticate, messageController.fetchMessages);
router.post('/:messageId/delete', authenticate, messageController.deleteMessage);
router.post('/clear', authenticate, messageController.clearChat);

module.exports = router;
