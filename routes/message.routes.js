// routes/message.routes.js
const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller');

router.post('/send', messageController.sendMessage);
router.get('/fetch', messageController.fetchMessages);
router.post('/:messageId/delete', messageController.deleteMessage);
router.post('/clear', messageController.clearChat);

module.exports = router;
