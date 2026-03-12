const Notification = require('../models/Notification');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
} = require('../services/notificationService');

/**
 * Get notifications
 */
const getNotificationsHandler = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, unreadOnly = false } = req.query;
    
    const result = await getNotifications(req.userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      unreadOnly: unreadOnly === 'true',
    });
    
    res.json({
      success: true,
      data: {
        notifications: result.notifications,
        pagination: result.pagination,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark notification as read
 */
const markAsReadHandler = async (req, res, next) => {
  try {
    const { notificationId } = req.params;
    
    const notification = await markAsRead(notificationId, req.userId);
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }
    
    res.json({
      success: true,
      data: { notification },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark all notifications as read
 */
const markAllAsReadHandler = async (req, res, next) => {
  try {
    await markAllAsRead(req.userId);
    
    res.json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get unread count
 */
const getUnreadCountHandler = async (req, res, next) => {
  try {
    const count = await getUnreadCount(req.userId);
    
    res.json({
      success: true,
      data: { count },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications: getNotificationsHandler,
  markAsRead: markAsReadHandler,
  markAllAsRead: markAllAsReadHandler,
  getUnreadCount: getUnreadCountHandler,
};
