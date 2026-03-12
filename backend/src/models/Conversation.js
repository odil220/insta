const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }],
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null,
  },
  unreadCount: {
    type: Map,
    of: Number,
    default: new Map(),
  },
  isGroup: {
    type: Boolean,
    default: false,
  },
  groupName: {
    type: String,
    maxlength: [100, 'Group name cannot exceed 100 characters'],
  },
  groupAvatar: {
    type: String,
    default: null,
  },
}, {
  timestamps: true,
});

// Indexes for performance
conversationSchema.index({ participants: 1 });
conversationSchema.index({ updatedAt: -1 });
conversationSchema.index({ lastMessage: 1 });

// Virtual to get unread count for a specific user
conversationSchema.methods.getUnreadCount = function(userId) {
  const userIdStr = userId.toString();
  return this.unreadCount?.get(userIdStr) || 0;
};

module.exports = mongoose.model('Conversation', conversationSchema);
