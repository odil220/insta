const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const { processImage, deleteImage } = require('../services/imageService');
const { createNotification } = require('../services/notificationService');

/**
 * Get home feed (posts from followed users)
 */
const getFeed = async (req, res, next) => {
  try {
    const { cursor, limit = 10 } = req.query;
    
    // Get current user's following list
    const user = await User.findById(req.userId);
    const following = user.following;
    
    // Build query
    const query = {
      user: { $in: following },
    };
    
    // Cursor-based pagination
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }
    
    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit) + 1) // Get one extra to check if there's more
      .populate('user', 'username displayName profilePicture')
      .populate({
        path: 'comments',
        options: { limit: 3, sort: { createdAt: -1 } },
        populate: {
          path: 'user',
          select: 'username profilePicture',
        },
      });
    
    // Check if there are more posts
    const hasMore = posts.length > parseInt(limit);
    if (hasMore) {
      posts.pop();
    }
    
    // Get next cursor
    const nextCursor = hasMore && posts.length > 0 
      ? posts[posts.length - 1].createdAt.toISOString() 
      : null;
    
    res.json({
      success: true,
      data: {
        posts,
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
 * Get user's posts
 */
const getUserPosts = async (req, res, next) => {
  try {
    const { username } = req.params;
    const { cursor, limit = 12 } = req.query;
    
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Build query
    const query = { user: user._id };
    
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }
    
    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit) + 1)
      .populate('user', 'username profilePicture');
    
    const hasMore = posts.length > parseInt(limit);
    if (hasMore) {
      posts.pop();
    }
    
    const nextCursor = hasMore && posts.length > 0 
      ? posts[posts.length - 1].createdAt.toISOString() 
      : null;
    
    res.json({
      success: true,
      data: {
        posts,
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
 * Get single post
 */
const getPost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    
    const post = await Post.findById(postId)
      .populate('user', 'username displayName profilePicture')
      .populate({
        path: 'comments',
        populate: {
          path: 'user',
          select: 'username profilePicture',
        },
      });
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }
    
    res.json({
      success: true,
      data: { post },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create post
 */
const createPost = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image uploaded',
      });
    }
    
    const { caption, location } = req.body;
    
    // Process image
    const imageResult = await processImage(req.file.path, 'post');
    
    const post = await Post.create({
      user: req.userId,
      imageUrl: imageResult.original,
      thumbnailUrl: imageResult.thumbnail,
      caption: caption || '',
      location: location || '',
      exifData: imageResult.exifData,
    });
    
    await post.populate('user', 'username displayName profilePicture');
    
    // Emit socket event for real-time update
    const io = req.app.get('io');
    if (io) {
      // Could emit to followers' feeds
    }
    
    res.status(201).json({
      success: true,
      data: { post },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete post
 */
const deletePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    
    const post = await Post.findOne({ _id: postId, user: req.userId });
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found or unauthorized',
      });
    }
    
    // Delete images
    await deleteImage(post.imageUrl);
    if (post.thumbnailUrl) {
      await deleteImage(post.thumbnailUrl);
    }
    
    // Delete post (comments will be cascade deleted)
    await post.deleteOne();
    
    res.json({
      success: true,
      message: 'Post deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Like post
 */
const likePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    
    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }
    
    // Check if already liked
    if (post.likes.includes(req.userId)) {
      return res.status(400).json({
        success: false,
        message: 'Already liked this post',
      });
    }
    
    // Add like
    post.likes.push(req.userId);
    await post.save();
    
    // Send notification
    if (post.user.toString() !== req.userId.toString()) {
      const io = req.app.get('io');
      await createNotification(io, {
        recipient: post.user,
        sender: req.userId,
        type: 'like',
        reference: post._id,
        referenceModel: 'Post',
        message: 'liked your post',
      });
      
      // Real-time like update
      if (io) {
        io.to(`user:${post.user}`).emit('postLiked', {
          postId: post._id,
          userId: req.userId,
        });
      }
    }
    
    res.json({
      success: true,
      message: 'Post liked',
      data: { likeCount: post.likes.length },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Unlike post
 */
const unlikePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    
    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }
    
    // Remove like
    post.likes = post.likes.filter(id => id.toString() !== req.userId.toString());
    await post.save();
    
    res.json({
      success: true,
      message: 'Post unliked',
      data: { likeCount: post.likes.length },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add comment
 */
const addComment = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { text } = req.body;
    
    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }
    
    const comment = await Comment.create({
      post: postId,
      user: req.userId,
      text,
    });
    
    await comment.populate('user', 'username profilePicture');
    
    // Add comment to post
    post.comments.push(comment._id);
    await post.save();
    
    // Send notification
    if (post.user.toString() !== req.userId.toString()) {
      const io = req.app.get('io');
      await createNotification(io, {
        recipient: post.user,
        sender: req.userId,
        type: 'comment',
        reference: comment._id,
        referenceModel: 'Comment',
        message: 'commented on your post',
      });
      
      // Real-time comment update
      if (io) {
        io.to(`user:${post.user}`).emit('newComment', {
          postId: post._id,
          comment,
        });
      }
    }
    
    res.status(201).json({
      success: true,
      data: { comment },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete comment
 */
const deleteComment = async (req, res, next) => {
  try {
    const { postId, commentId } = req.params;
    
    const comment = await Comment.findOne({
      _id: commentId,
      post: postId,
      user: req.userId,
    });
    
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found or unauthorized',
      });
    }
    
    // Remove from post
    await Post.findByIdAndUpdate(postId, {
      $pull: { comments: commentId },
    });
    
    await comment.deleteOne();
    
    res.json({
      success: true,
      message: 'Comment deleted',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get post comments
 */
const getComments = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { cursor, limit = 20 } = req.query;
    
    const query = { post: postId };
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }
    
    const comments = await Comment.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit) + 1)
      .populate('user', 'username profilePicture');
    
    const hasMore = comments.length > parseInt(limit);
    if (hasMore) {
      comments.pop();
    }
    
    const nextCursor = hasMore && comments.length > 0 
      ? comments[comments.length - 1].createdAt.toISOString() 
      : null;
    
    res.json({
      success: true,
      data: {
        comments,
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

module.exports = {
  getFeed,
  getUserPosts,
  getPost,
  createPost,
  deletePost,
  likePost,
  unlikePost,
  addComment,
  deleteComment,
  getComments,
};
