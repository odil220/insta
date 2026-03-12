'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import Button from '../components/ui/Button';
import styles from './page.module.css';

export default function Home() {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push('/feed');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.spinner} />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <motion.div
          className={styles.heroContent}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className={styles.title}>
            <span className={styles.titleAccent}>Luxe</span>Social
          </h1>
          <p className={styles.subtitle}>
            A refined social experience for the discerning few
          </p>
          <div className={styles.cta}>
            <Button size="large" onClick={() => router.push('/register')}>
              Get Started
            </Button>
            <Button variant="ghost" size="large" onClick={() => router.push('/login')}>
              Sign In
            </Button>
          </div>
        </motion.div>

        {/* Decorative elements */}
        <motion.div
          className={styles.decoration1}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
        />
        <motion.div
          className={styles.decoration2}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
        />
      </section>

      {/* Features Section */}
      <section className={styles.features}>
        <motion.div
          className={styles.featureGrid}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.8 }}
        >
          <div className={styles.feature}>
            <div className={styles.featureIcon}>✨</div>
            <h3>Elegant Design</h3>
            <p>Minimalist aesthetics inspired by classic luxury</p>
          </div>
          <div className={styles.feature}>
            <div className={styles.featureIcon}>🔒</div>
            <h3>Secure</h3>
            <p>End-to-end encryption for your messages</p>
          </div>
          <div className={styles.feature}>
            <div className={styles.featureIcon}>⚡</div>
            <h3>Real-time</h3>
            <p>Instant updates and notifications</p>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
