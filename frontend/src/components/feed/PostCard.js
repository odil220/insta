'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { postsAPI } from '../../lib/api';
import styles from './PostCard.module.css';

const PostCard = ({ post, onUpdate }) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(
    post.likes?.some(id => id === user?.id) || false
  );
  const [likeCount, setLikeCount] = useState(post.likes?.length || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [newComment, setNewComment] = useState('');
  const [loadingComment, setLoadingComment] = useState(false);
  const [showHeart, setShowHeart] = useState(false);

  const handleLike = async () => {
    try {
      setLiked(!liked);
      setLikeCount(prev => liked ? prev - 1 : prev + 1);
      
      if (liked) {
        await postsAPI.unlikePost(post._id);
      } else {
        await postsAPI.likePost(post._id);
      }
    } catch (error) {
      setLiked(liked);
      setLikeCount(likeCount);
    }
  };

  const handleDoubleTap = () => {
    if (!liked) {
      handleLike();
    }
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 1000);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setLoadingComment(true);
    try {
      const response = await postsAPI.addComment(post._id, newComment);
      setComments([...comments, response.data.data.comment]);
      setNewComment('');
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
    setLoadingComment(false);
  };

  return (
    <article className={styles.card}>
      {/* Header */}
      <header className={styles.header}>
        <Link
          href={`/profile/${post.user?.username}`}
          className={styles.userInfo}
        >
          <div className={styles.avatar}>
            {post.user?.profilePicture ? (
              <img src={post.user.profilePicture} alt={post.user.username} />
            ) : (
              <span>{post.user?.username?.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className={styles.userDetails}>
            <span className={styles.username}>{post.user?.username}</span>
            {post.location && (
              <span className={styles.location}>{post.location}</span>
            )}
          </div>
        </Link>
      </header>

      {/* Image */}
      <div className={styles.imageContainer} onDoubleClick={handleDoubleTap}>
        <img
          src={post.imageUrl}
          alt={post.caption || 'Post'}
          className={styles.image}
        />
        {showHeart && (
          <motion.div
            className={styles.heartOverlay}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1.3, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            ❤️
          </motion.div>
        )}
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <button
          className={`${styles.actionBtn} ${liked ? styles.liked : ''}`}
          onClick={handleLike}
        >
          {liked ? '❤️' : '🤍'}
        </button>
        <button
          className={styles.actionBtn}
          onClick={() => setShowComments(!showComments)}
        >
          💬
        </button>
      </div>

      {/* Likes */}
      <div className={styles.likes}>
        <strong>{likeCount}</strong> likes
      </div>

      {/* Caption */}
      {post.caption && (
        <div className={styles.caption}>
          <Link
            href={`/profile/${post.user?.username}`}
            className={styles.captionUser}
          >
            {post.user?.username}
          </Link>
          <span>{post.caption}</span>
        </div>
      )}

      {/* Comments */}
      {showComments && (
        <div className={styles.commentsSection}>
          {comments.length > 0 && (
            <div className={styles.commentsList}>
              {comments.map((comment) => (
                <div key={comment._id} className={styles.comment}>
                  <Link
                    href={`/profile/${comment.user?.username}`}
                    className={styles.commentUser}
                  >
                    {comment.user?.username}
                  </Link>
                  <span>{comment.text}</span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddComment} className={styles.commentForm}>
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className={styles.commentInput}
            />
            <button
              type="submit"
              disabled={!newComment.trim() || loadingComment}
              className={styles.commentSubmit}
            >
              Post
            </button>
          </form>
        </div>
      )}

      {/* Time */}
      <div className={styles.time}>
        {new Date(post.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })}
      </div>
    </article>
  );
};

export default PostCard;
