const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const { encryptMessage, decryptMessage } = require('../services/encryptionService');
const { createNotification } = require('../services/notificationService');
const { isUserOnline } = require('../socket');

/**
 * Get all conversations for current user
 */
const getConversations = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const conversations = await Conversation.find({
      participants: req.userId,
    })
      .sort({ updatedAt: -1 })
      .populate('participants', 'username displayName profilePicture')
      .populate('lastMessage')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    // Decrypt last message if exists
    const formattedConversations = conversations.map(conv => {
      const otherParticipants = conv.participants.filter(
        p => p._id.toString() !== req.userId.toString()
      );
      
      let lastMessage = conv.lastMessage;
      if (lastMessage) {
        try {
          lastMessage.content = decryptMessage(lastMessage.content, lastMessage.iv);
        } catch (e) {
          lastMessage.content = '[Encrypted]';
        }
      }
      
      const unreadCount = conv.unreadCount?.get(req.userId.toString()) || 0;
      
      return {
        _id: conv._id,
        participants: otherParticipants,
        lastMessage,
        unreadCount,
        updatedAt: conv.updatedAt,
        isOnline: isUserOnline(otherParticipants[0]?._id),
      };
    });
    
    res.json({
      success: true,
      data: { conversations: formattedConversations },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get or create conversation with user
 */
const getOrCreateConversation = async (req, res, next) => {
  try {
    const { userId } = req.params;
    
    // Find existing conversation
    let conversation = await Conversation.findOne({
      participants: { $all: [req.userId, userId] },
    }).populate('participants', 'username displayName profilePicture');
    
    if (!conversation) {
      // Create new conversation
      conversation = await Conversation.create({
        participants: [req.userId, userId],
      });
      await conversation.populate('participants', 'username displayName profilePicture');
    }
    
    const otherUser = conversation.participants.find(
      p => p._id.toString() !== req.userId.toString()
    );
    
    res.json({
      success: true,
      data: {
        conversation: {
          _id: conversation._id,
          participants: [otherUser],
          isOnline: isUserOnline(otherUser._id),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get messages in a conversation
 */
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { cursor, limit = 50 } = req.query;
    
    // Verify user is participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.userId,
    });
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    const query = { conversation: conversationId };
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }
    
    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit) + 1)
      .populate('sender', 'username profilePicture');
    
    const hasMore = messages.length > parseInt(limit);
    if (hasMore) {
      messages.pop();
    }
    
    // Decrypt messages
    const decryptedMessages = messages.map(msg => {
      try {
        return {
          ...msg.toObject(),
          content: decryptMessage(msg.content, msg.iv),
        };
      } catch (e) {
        return {
          ...msg.toObject(),
          content: '[Encrypted]',
        };
      }
    });
    
    const nextCursor = hasMore && decryptedMessages.length > 0 
      ? decryptedMessages[decryptedMessages.length - 1].createdAt.toISOString() 
      : null;
    
    res.json({
      success: true,
      data: {
        messages: decryptedMessages.reverse(),
        pagination: {
          cursor: nextCursor,
          hasMore,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Send message
 */
const sendMessage = async (req, res, next) => {
  try {
    const { recipientId, content, conversationId } = req.body;
    
    let conversation;
    
    if (conversationId) {
      // Use existing conversation
      conversation = await Conversation.findOne({
        _id: conversationId,
        participants: { $all: [req.userId, recipientId] },
      });
    } else {
      // Find or create conversation
      conversation = await Conversation.findOne({
        participants: { $all: [req.userId, recipientId] },
      });
      
      if (!conversation) {
        conversation = await Conversation.create({
          participants: [req.userId, recipientId],
        });
      }
    }
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    // Encrypt message
    const { content: encryptedContent, iv } = encryptMessage(content);
    
    // Create message
    const message = await Message.create({
      conversation: conversation._id,
      sender: req.userId,
      content: encryptedContent,
      iv,
      readBy: [req.userId],
    });
    
    await message.populate('sender', 'username profilePicture');
    
    // Update conversation
    conversation.lastMessage = message._id;
    
    // Increment unread count for recipient
    const unreadCount = conversation.unreadCount || new Map();
    const currentCount = unreadCount.get(recipientId.toString()) || 0;
    unreadCount.set(recipientId.toString(), currentCount + 1);
    conversation.unreadCount = unreadCount;
    
    await conversation.save();
    
    // Send real-time message
    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${conversation._id}`).emit('newMessage', {
        ...message.toObject(),
        content, // Send decrypted for real-time
      });
    }
    
    // Send notification if user is offline
    if (!isUserOnline(recipientId)) {
      await createNotification(io, {
        recipient: recipientId,
        sender: req.userId,
        type: 'message',
        reference: message._id,
        referenceModel: 'Message',
        message: 'sent you a message',
      });
    }
    
    res.status(201).json({
      success: true,
      data: {
        message: {
          ...message.toObject(),
          content, // Return decrypted
        },
        conversationId: conversation._id,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark messages as read
 */
const markAsRead = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.userId,
    });
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    // Mark all messages as read
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.userId },
        readBy: { $ne: req.userId },
      },
      { $addToSet: { readBy: req.userId } }
    );
    
    // Reset unread count
    const unreadCount = conversation.unreadCount || new Map();
    unreadCount.set(req.userId.toString(), 0);
    conversation.unreadCount = unreadCount;
    await conversation.save();
    
    // Notify sender
    const io = req.app.get('io');
    const otherParticipant = conversation.participants.find(
      p => p.toString() !== req.userId.toString()
    );
    
    if (io && otherParticipant) {
      io.to(`user:${otherParticipant}`).emit('messagesRead', {
        conversationId,
        readBy: req.userId,
      });
    }
    
    res.json({
      success: true,
      message: 'Messages marked as read',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  getOrCreateConversation,
  getMessages,
  sendMessage,
  markAsRead,
};
