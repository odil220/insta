const express = require('express');
const router = express.Router();
const { auth, optionalAuth } = require('../middleware/auth');
const { userValidation, validate } = require('../middleware/validation');
const { setUploadType, profileUpload, coverUpload } = require('../middleware/upload');
const {
  getProfile,
  updateProfile,
  uploadProfilePicture,
  uploadCoverPhoto,
  searchUsers,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
} = require('../controllers/userController');

// Public routes
router.get('/search', auth, userValidation.search, searchUsers);
router.get('/:username', optionalAuth, getProfile);
router.get('/:userId/followers', getFollowers);
router.get('/:userId/following', getFollowing);

// Protected routes
router.put('/profile', auth, userValidation.updateProfile, updateProfile);
router.put('/profile-picture', auth, setUploadType('profile'), profileUpload, uploadProfilePicture);
router.put('/cover-photo', auth, setUploadType('profile'), coverUpload, uploadCoverPhoto);
router.post('/:userId/follow', auth, userValidation.follow, followUser);
router.delete('/:userId/follow', auth, userValidation.follow, unfollowUser);

module.exports = router;
