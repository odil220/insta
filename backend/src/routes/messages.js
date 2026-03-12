const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { messageValidation, validate } = require('../middleware/validation');
const {
  getConversations,
  getOrCreateConversation,
  getMessages,
  sendMessage,
  markAsRead,
} = require('../controllers/messageController');

// All routes require authentication
router.use(auth);

// Conversations
router.get('/conversations', getConversations);
router.get('/conversations/user/:userId', getOrCreateConversation);
router.get('/conversations/:conversationId', getMessages);
router.put('/conversations/:conversationId/read', markAsRead);

// Send message
router.post('/', messageValidation.send, sendMessage);

module.exports = router;
