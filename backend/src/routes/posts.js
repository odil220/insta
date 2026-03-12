const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { postValidation, validate } = require('../middleware/validation');
const { setUploadType, postUpload } = require('../middleware/upload');
const {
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
} = require('../controllers/postController');

// Feed - must be before :postId route
router.get('/feed', auth, getFeed);

// Get user's posts
router.get('/user/:username', getUserPosts);

// Protected routes
router.post('/', auth, setUploadType('post'), postUpload, postValidation.create, createPost);

// Get single post
router.get('/:postId', auth, getPost);

// Delete post
router.delete('/:postId', auth, deletePost);

// Like/unlike
router.post('/:postId/like', auth, likePost);
router.delete('/:postId/like', auth, unlikePost);

// Comments
router.get('/:postId/comments', auth, getComments);
router.post('/:postId/comments', auth, postValidation.comment, addComment);
router.delete('/:postId/comments/:commentId', auth, deleteComment);

module.exports = router;
