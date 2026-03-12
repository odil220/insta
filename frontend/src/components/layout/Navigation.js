'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import styles from './Navigation.module.css';

const Navigation = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const navLinks = [
    { href: '/feed', label: 'Feed', icon: '🏠' },
    { href: '/search', label: 'Search', icon: '🔍' },
    { href: '/notifications', label: 'Notifications', icon: '🔔' },
    { href: '/messages', label: 'Messages', icon: '💬' },
  ];

  return (
    <>
      <nav className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`}>
        <div className={styles.container}>
          <Link href={user ? '/feed' : '/'} className={styles.logo}>
            <span className={styles.logoText}>Luxe</span>
            <span className={styles.logoAccent}>Social</span>
          </Link>

          {user && (
            <>
              <div className={styles.navLinks}>
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`${styles.navLink} ${
                      pathname === link.href ? styles.active : ''
                    }`}
                  >
                    <span className={styles.navIcon}>{link.icon}</span>
                    <span className={styles.navLabel}>{link.label}</span>
                  </Link>
                ))}
              </div>

              <div className={styles.userMenu}>
                <Link
                  href={`/profile/${user.username}`}
                  className={styles.profileLink}
                >
                  <div className={styles.avatar}>
                    {user.profilePicture ? (
                      <img src={user.profilePicture} alt={user.username} />
                    ) : (
                      <span>{user.username.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                </Link>
                <button onClick={logout} className={styles.logoutBtn}>
                  Logout
                </button>
              </div>

              <button
                className={styles.hamburger}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle menu"
              >
                <span className={`${styles.hamburgerLine} ${mobileMenuOpen ? styles.open : ''}`} />
                <span className={`${styles.hamburgerLine} ${mobileMenuOpen ? styles.open : ''}`} />
                <span className={`${styles.hamburgerLine} ${mobileMenuOpen ? styles.open : ''}`} />
              </button>
            </>
          )}

          {!user && (
            <div className={styles.authButtons}>
              <Link href="/login" className={styles.loginBtn}>
                Login
              </Link>
              <Link href="/register" className={styles.registerBtn}>
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && user && (
          <motion.div
            className={styles.mobileMenu}
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
          >
            <div className={styles.mobileMenuContent}>
              {navLinks.map((link, index) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link
                    href={link.href}
                    className={`${styles.mobileNavLink} ${
                      pathname === link.href ? styles.active : ''
                    }`}
                  >
                    <span className={styles.navIcon}>{link.icon}</span>
                    <span>{link.label}</span>
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: navLinks.length * 0.1 }}
              >
                <Link
                  href={`/profile/${user.username}`}
                  className={styles.mobileNavLink}
                >
                  <span>👤</span>
                  <span>Profile</span>
                </Link>
              </motion.div>
              <motion.button
                onClick={logout}
                className={styles.mobileLogoutBtn}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: (navLinks.length + 1) * 0.1 }}
              >
                Logout
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default Navigation;
