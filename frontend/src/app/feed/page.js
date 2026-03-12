'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useInView } from 'react-intersection-observer';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { postsAPI } from '../../lib/api';
import PostCard from '../../components/feed/PostCard';
import styles from './page.module.css';

export default function FeedPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState(null);
  const [error, setError] = useState('');
  
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  
  const { ref, inView } = useInView({
    threshold: 0,
    rootMargin: '100px',
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  const fetchPosts = useCallback(async (cursor = null, isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      
      const response = await postsAPI.getFeed(cursor);
      const { data } = response.data;
      
      if (cursor) {
        setPosts(prev => [...prev, ...data.posts]);
      } else {
        setPosts(data.posts);
      }
      
      setCursor(data.pagination.cursor);
      setHasMore(data.pagination.hasMore);
    } catch (err) {
      setError('Failed to load posts');
      console.error(err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchPosts(null, true);
    }
  }, [authLoading, isAuthenticated, fetchPosts]);

  useEffect(() => {
    if (inView && hasMore && !loadingMore && !loading) {
      fetchPosts(cursor);
    }
  }, [inView, hasMore, loadingMore, loading, cursor, fetchPosts]);

  if (authLoading || loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className={styles.container}>
      <div className={styles.feed}>
        <motion.h1
          className={styles.title}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Your Feed
        </motion.h1>

        {error && (
          <div className={styles.error}>
            {error}
          </div>
        )}

        {posts.length === 0 && !loading && (
          <div className={styles.empty}>
            <p>No posts yet. Follow some users to see their posts here!</p>
          </div>
        )}

        <div className={styles.posts}>
          {posts.map((post, index) => (
            <motion.div
              key={post._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <PostCard post={post} />
            </motion.div>
          ))}
        </div>

        {hasMore && (
          <div ref={ref} className={styles.loadMore}>
            {loadingMore ? (
              <div className={styles.spinner} />
            ) : (
              <span>Load more</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
