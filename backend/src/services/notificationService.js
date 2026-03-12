const Notification = require('../models/Notification');

/**
 * Create and send notification
 */
const createNotification = async (io, data) => {
  try {
    const { recipient, sender, type, reference, referenceModel, message } = data;
    
    // Don't notify self
    if (recipient.toString() === sender.toString()) {
      return null;
    }
    
    const notification = await Notification.createNotification({
      recipient,
      sender,
      type,
      reference,
      referenceModel,
      message,
    });
    
    // Populate sender info for real-time
    await notification.populate('sender', 'username displayName profilePicture');
    
    // Send real-time notification via Socket.io
    if (io) {
      io.to(`user:${recipient}`).emit('notification', notification);
    }
    
    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
};

/**
 * Get notifications for user
 */
const getNotifications = async (userId, options = {}) => {
  const { page = 1, limit = 20, unreadOnly = false } = options;
  
  const query = { recipient: userId };
  if (unreadOnly) {
    query.read = false;
  }
  
  const notifications = await Notification.find(query)
    .populate('sender', 'username displayName profilePicture')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  
  const total = await Notification.countDocuments(query);
  
  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

/**
 * Mark notification as read
 */
const markAsRead = async (notificationId, userId) => {
  return await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { read: true },
    { new: true }
  );
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (userId) => {
  return await Notification.updateMany(
    { recipient: userId, read: false },
    { read: true }
  );
};

/**
 * Get unread count
 */
const getUnreadCount = async (userId) => {
  return await Notification.countDocuments({ recipient: userId, read: false });
};

/**
 * Delete old notifications (cleanup)
 */
const cleanupOldNotifications = async (daysOld = 30) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  return await Notification.deleteMany({
    createdAt: { $lt: cutoffDate },
    read: true,
  });
};

module.exports = {
  createNotification,
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  cleanupOldNotifications,
};
