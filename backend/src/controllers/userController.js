const User = require('../models/User');
const Post = require('../models/Post');
const { processProfilePicture, deleteImage } = require('../services/imageService');
const { createNotification } = require('../services/notificationService');

/**
 * Get user profile by username
 */
const getProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    
    const user = await User.findOne({ username })
      .select('-refreshToken');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Check if viewing own profile or following
    const isOwnProfile = req.userId?.toString() === user._id.toString();
    const isFollowing = req.userId && user.followers.includes(req.userId);
    
    // Get recent posts
    const posts = await Post.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(12)
      .populate('user', 'username profilePicture');
    
    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          username: user.username,
          displayName: user.displayName,
          bio: user.bio,
          profilePicture: user.profilePicture,
          coverPhoto: user.coverPhoto,
          followers: user.followers,
          following: user.following,
          followerCount: user.followerCount,
          followingCount: user.followingCount,
          isPrivate: user.isPrivate,
          isFollowing,
          isOwnProfile,
          createdAt: user.createdAt,
        },
        posts,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update own profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const { displayName, bio, isPrivate } = req.body;
    
    const updateData = {};
    if (displayName !== undefined) updateData.displayName = displayName;
    if (bio !== undefined) updateData.bio = bio;
    if (isPrivate !== undefined) updateData.isPrivate = isPrivate;
    
    const user = await User.findByIdAndUpdate(
      req.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-refreshToken');
    
    res.json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload profile picture
 */
const uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }
    
    // Process image
    const result = await processProfilePicture(req.file.path);
    
    // Get old picture for deletion
    const user = await User.findById(req.userId);
    const oldPicture = user.profilePicture;
    
    // Update user
    await User.findByIdAndUpdate(req.userId, {
      profilePicture: result.url,
    });
    
    // Delete old picture if exists
    if (oldPicture) {
      await deleteImage(oldPicture);
    }
    
    res.json({
      success: true,
      data: {
        profilePicture: result.url,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload cover photo
 */
const uploadCoverPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }
    
    // Process image (reuse profile picture function)
    const result = await processProfilePicture(req.file.path);
    
    // Get old cover photo
    const user = await User.findById(req.userId);
    const oldCover = user.coverPhoto;
    
    // Update user
    await User.findByIdAndUpdate(req.userId, {
      coverPhoto: result.url,
    });
    
    // Delete old cover
    if (oldCover) {
      await deleteImage(oldCover);
    }
    
    res.json({
      success: true,
      data: {
        coverPhoto: result.url,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Search users with fuzzy matching
 */
const searchUsers = async (req, res, next) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    
    // Build search query
    const searchQuery = {
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { displayName: { $regex: q, $options: 'i' } },
      ],
    };
    
    const users = await User.find(searchQuery)
      .select('username displayName profilePicture bio followerCount followingCount')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ followers: -1 });
    
    const total = await User.countDocuments(searchQuery);
    
    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Follow user
 */
const followUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    
    if (userId === req.userId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot follow yourself',
      });
    }
    
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Check if already following
    if (targetUser.followers.includes(req.userId)) {
      return res.status(400).json({
        success: false,
        message: 'Already following this user',
      });
    }
    
    // Add to target's followers
    await User.findByIdAndUpdate(userId, {
      $addToSet: { followers: req.userId },
    });
    
    // Add to current user's following
    await User.findByIdAndUpdate(req.userId, {
      $addToSet: { following: userId },
    });
    
    // Send notification
    const io = req.app.get('io');
    await createNotification(io, {
      recipient: userId,
      sender: req.userId,
      type: 'follow',
      reference: req.userId,
      referenceModel: 'User',
      message: 'started following you',
    });
    
    res.json({
      success: true,
      message: 'Successfully followed user',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Unfollow user
 */
const unfollowUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Remove from target's followers
    await User.findByIdAndUpdate(userId, {
      $pull: { followers: req.userId },
    });
    
    // Remove from current user's following
    await User.findByIdAndUpdate(req.userId, {
      $pull: { following: userId },
    });
    
    res.json({
      success: true,
      message: 'Successfully unfollowed user',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get followers
 */
const getFollowers = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const user = await User.findById(userId)
      .populate({
        path: 'followers',
        select: 'username displayName profilePicture bio',
        options: {
          skip: (page - 1) * limit,
          limit: parseInt(limit),
        },
      });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    const total = user.followers.length;
    
    res.json({
      success: true,
      data: {
        followers: user.followers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get following
 */
const getFollowing = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const user = await User.findById(userId)
      .populate({
        path: 'following',
        select: 'username displayName profilePicture bio',
        options: {
          skip: (page - 1) * limit,
          limit: parseInt(limit),
        },
      });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    const total = user.following.length;
    
    res.json({
      success: true,
      data: {
        following: user.following,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  uploadCoverPhoto,
  searchUsers,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
};
