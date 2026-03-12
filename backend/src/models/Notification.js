const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    required: true,
    enum: ['like', 'comment', 'follow', 'message', 'mention'],
  },
  reference: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  referenceModel: {
    type: String,
    required: true,
    enum: ['Post', 'Comment', 'User', 'Message'],
  },
  read: {
    type: Boolean,
    default: false,
  },
  message: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

// Compound indexes for performance
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ sender: 1 });

// Static method to create notification
notificationSchema.statics.createNotification = async function(data) {
  return await this.create({
    recipient: data.recipient,
    sender: data.sender,
    type: data.type,
    reference: data.reference,
    referenceModel: data.referenceModel,
    message: data.message,
  });
};

module.exports = mongoose.model('Notification', notificationSchema);
