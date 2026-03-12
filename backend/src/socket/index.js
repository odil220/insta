const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Store connected users
const connectedUsers = new Map();

/**
 * Setup Socket.io handlers
 */
const setupSocket = (io) => {
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || 
                    socket.handshake.query.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      
      if (!user) {
        return next(new Error('User not found'));
      }
      
      socket.user = user;
      socket.userId = user._id.toString();
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.username}`);
    
    // Add to connected users
    connectedUsers.set(socket.userId, socket.id);
    
    // Join user-specific room
    socket.join(`user:${socket.userId}`);
    
    // Handle typing indicator
    socket.on('typing', (data) => {
      const { conversationId, recipientId } = data;
      socket.to(`user:${recipientId}`).emit('userTyping', {
        conversationId,
        userId: socket.userId,
        username: socket.user.username,
      });
    });
    
    // Handle stop typing
    socket.on('stopTyping', (data) => {
      const { recipientId } = data;
      socket.to(`user:${recipientId}`).emit('userStoppedTyping', {
        userId: socket.userId,
      });
    });
    
    // Handle message read
    socket.on('messageRead', async (data) => {
      const { conversationId, messageId, recipientId } = data;
      socket.to(`user:${recipientId}`).emit('messageReadBy', {
        conversationId,
        messageId,
        readBy: socket.userId,
        readAt: new Date(),
      });
    });
    
    // Handle joining conversation room
    socket.on('joinConversation', (conversationId) => {
      socket.join(`conversation:${conversationId}`);
      console.log(`User ${socket.user.username} joined conversation ${conversationId}`);
    });
    
    // Handle leaving conversation room
    socket.on('leaveConversation', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
    });
    
    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username}`);
      connectedUsers.delete(socket.userId);
    });
  });
};

/**
 * Get socket ID for a user
 */
const getUserSocketId = (userId) => {
  return connectedUsers.get(userId.toString());
};

/**
 * Check if user is online
 */
const isUserOnline = (userId) => {
  return connectedUsers.has(userId.toString());
};

module.exports = {
  setupSocket,
  getUserSocketId,
  isUserOnline,
  connectedUsers,
};
