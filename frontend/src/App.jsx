import React, { useEffect, useMemo, useState } from 'react';
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LanguageProvider, useLanguage } from './context/LanguageContext.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import { aliasAccent, aliasInitials } from './utils/alias.js';
import {
  CompassIcon,
  LogOutIcon,
  MenuIcon,
  MessageSquareIcon,
  MoonIcon,
  PlusIcon,
  ShieldCheckIcon,
  SunIcon,
  UserIcon,
  XIcon,
} from './components/Icons.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import FeedPage from './pages/FeedPage.jsx';
import PostDetailPage from './pages/PostDetailPage.jsx';
import PostFormPage from './pages/PostFormPage.jsx';
import ConversationPage from './pages/ConversationPage.jsx';
import AdminReportsPage from './pages/AdminReportsPage.jsx';
import LegalPage from './pages/LegalPage.jsx';

const NAV_SPRING = { type: 'spring', duration: 0.36, bounce: 0.14 };
const HOVER_SPRING = { type: 'spring', duration: 0.26, bounce: 0.08 };
const EASE_OUT = [0.23, 1, 0.32, 1];
const EASE_DRAWER = [0.32, 0.72, 0, 1];

function HomeOrFeed() {
  const { user } = useAuth();
  if (user) {
    return <Navigate to="/feed" replace />;
  }
  return <HomePage />;
}

function GuestOnly({ children, allowWithToken = false }) {
  const { user } = useAuth();
  const location = useLocation();
  if (allowWithToken && new URLSearchParams(location.search).get('token')) {
    return children;
  }
  if (user) {
    return <Navigate to="/feed" replace />;
  }
  return children;
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="panel empty-state" role="status">
        <p className="empty-state-title">{t('feed.loading')}</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="panel empty-state" role="status">
        <p className="empty-state-title">{t('admin.loadingQueue')}</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== 'ADMIN') {
    return (
      <section className="panel empty-state" role="alert">
        <span className="empty-icon" aria-hidden="true">
          <ShieldCheckIcon size={28} />
        </span>
        <h1 className="empty-state-title">{t('admin.accessDeniedTitle')}</h1>
        <p className="empty-state-hint">{t('admin.accessDeniedBody')}</p>
        <Link to="/feed" className="btn btn-primary">
          {t('admin.returnToFeed')}
        </Link>
      </section>
    );
  }

  return children;
}

function getRouteGroupKey(pathname) {
  if (pathname.startsWith('/conversations')) return '/conversations';
  if (pathname === '/privacy' || pathname === '/terms' || pathname === '/cookies') return '/legal';
  if (pathname.startsWith('/posts/new')) return '/posts/new';
  if (pathname.endsWith('/edit')) return '/posts/edit';
  if (pathname.startsWith('/posts/')) return '/posts/detail';
  return pathname;
}

export function AppShell() {
  const { user, signOut } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  async function handleSignOut() {
    await signOut();
    navigate('/', { replace: true });
  }

  const isAdmin = user?.role === 'ADMIN';

  const navItems = useMemo(() => {
    if (user) {
      const items = [
        { to: '/feed', label: t('nav.feed'), Icon: CompassIcon, end: false },
        { to: '/posts/new', label: t('nav.createPost'), Icon: PlusIcon, end: false },
        {
          to: '/conversations',
          label: t('nav.conversations'),
          Icon: MessageSquareIcon,
          end: false,
        },
      ];
      if (isAdmin) {
        items.push({
          to: '/admin/reports',
          label: t('nav.adminQueue'),
          Icon: ShieldCheckIcon,
          end: false,
        });
      }
      return items;
    }

    return [
      { to: '/', label: t('nav.home'), Icon: CompassIcon, end: true },
      { to: '/login', label: t('nav.login'), Icon: UserIcon, end: false },
      { to: '/register', label: t('nav.register'), Icon: PlusIcon, end: false },
    ];
  }, [user, isAdmin, t]);

  const isNavItemActive = (item) => {
    if (item.end) return location.pathname === item.to;
    if (item.to === '/feed') {
      return (
        location.pathname === '/feed' ||
        (location.pathname.startsWith('/posts/') && location.pathname !== '/posts/new')
      );
    }
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  const navLinkClass = ({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`;
  const routeKey = getRouteGroupKey(location.pathname);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        {t('brand.skipToContent')}
      </a>

      <header className="app-header">
        <div className="app-header-inner">
          <Link to={user ? '/feed' : '/'} className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <CompassIcon size={18} />
            </span>
            <span className="brand-wordmark">{t('brand.name')}</span>
          </Link>

          <nav
            className="nav-links nav-desktop nav-rail"
            aria-label={t('nav.mainAria')}
            onMouseLeave={() => setHoveredNav(null)}
          >
            {navItems.map((item) => {
              const Icon = item.Icon;
              const active = isNavItemActive(item);
              const hovered = hoveredNav === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={() => `nav-link nav-rail-item ${active ? 'is-active' : ''}`}
                  onMouseEnter={() => setHoveredNav(item.to)}
                  onFocus={() => setHoveredNav(item.to)}
                  onBlur={() => setHoveredNav(null)}
                >
                  {hovered && !active && (
                    <motion.span
                      layoutId="desktop-nav-hover"
                      className="nav-hover-bg"
                      transition={HOVER_SPRING}
                      aria-hidden="true"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-active"
                      className="nav-active-bg"
                      transition={NAV_SPRING}
                      aria-hidden="true"
                    />
                  )}
                  <span className="nav-item-content">
                    <Icon size={15} className="nav-item-icon" />
                    <span>{item.label}</span>
                  </span>
                </NavLink>
              );
            })}
          </nav>

          <div className="header-utilities">
            {user && (
              <div className="user-pill-desktop">
                <span className="user-alias-pill">
                  <span
                    className={`alias-avatar alias-avatar-xs alias-${aliasAccent(user.displayAlias)}`}
                    aria-hidden="true"
                  >
                    {aliasInitials(user.displayAlias)}
                  </span>
                  <span className="user-alias-text">{user.displayAlias}</span>
                  {isAdmin && <span className="admin-role-tag">{t('nav.adminBadge')}</span>}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleSignOut}
                >
                  <LogOutIcon size={15} />
                  <span>{t('nav.logout')}</span>
                </button>
              </div>
            )}

            <div className="lang-switch" role="group" aria-label={t('nav.switchLangAria')}>
              {['tr', 'en'].map((code) => {
                const isSelected = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    className={`lang-btn ${isSelected ? 'is-active' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => setLang(code)}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="lang-switch-pill"
                        className="lang-active-bg"
                        transition={NAV_SPRING}
                        aria-hidden="true"
                      />
                    )}
                    <span className="lang-btn-text">{code.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="icon-btn theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark')
              }
              title={theme === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark')}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  className="icon-morph-wrap"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: -28, scale: 0.86 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: 28, scale: 0.86 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                >
                  {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
                </motion.span>
              </AnimatePresence>
            </button>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? t('nav.menuClose') : t('nav.menuOpen')}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={mobileMenuOpen ? 'close' : 'open'}
                  className="icon-morph-wrap"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: -20, scale: 0.88 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, rotate: 20, scale: 0.88 }}
                  transition={{ duration: 0.14, ease: EASE_OUT }}
                >
                  {mobileMenuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              id="mobile-nav-drawer"
              className="mobile-nav-drawer"
              aria-label={t('nav.mainAria')}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: EASE_DRAWER }}
            >
              {user && (
                <div className="mobile-user-row">
                  <span className="user-alias-pill">
                    <span
                      className={`alias-avatar alias-avatar-xs alias-${aliasAccent(user.displayAlias)}`}
                      aria-hidden="true"
                    >
                      {aliasInitials(user.displayAlias)}
                    </span>
                    <span className="user-alias-text">{user.displayAlias}</span>
                    {isAdmin && <span className="admin-role-tag">{t('nav.adminBadge')}</span>}
                  </span>
                </div>
              )}

              {navItems.map((item, idx) => {
                const Icon = item.Icon;
                return (
                  <motion.div
                    key={item.to}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.18,
                      delay: idx * 0.035,
                      ease: EASE_OUT,
                    }}
                  >
                    <NavLink to={item.to} end={item.end} className={navLinkClass}>
                      <span className="nav-item-content">
                        <Icon size={16} className="nav-item-icon" />
                        <span>{item.label}</span>
                      </span>
                    </NavLink>
                  </motion.div>
                );
              })}

              {user && (
                <button
                  type="button"
                  className="btn btn-subtle mobile-logout-btn"
                  onClick={handleSignOut}
                >
                  <LogOutIcon size={16} />
                  <span>{t('nav.logout')}</span>
                </button>
              )}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main-content" className="app-main">
        <motion.div
          key={routeKey}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
        >
          <Routes>
            <Route path="/" element={<HomeOrFeed />} />
            <Route
              path="/login"
              element={
                <GuestOnly>
                  <LoginPage />
                </GuestOnly>
              }
            />
            <Route
              path="/register"
              element={
                <GuestOnly allowWithToken>
                  <RegisterPage />
                </GuestOnly>
              }
            />
            <Route path="/verify" element={<RegisterPage />} />
            <Route path="/privacy" element={<LegalPage section="privacy" />} />
            <Route path="/terms" element={<LegalPage section="terms" />} />
            <Route path="/cookies" element={<LegalPage section="cookies" />} />
            <Route
              path="/feed"
              element={
                <RequireAuth>
                  <FeedPage />
                </RequireAuth>
              }
            />
            <Route
              path="/posts/new"
              element={
                <RequireAuth>
                  <PostFormPage key="new" />
                </RequireAuth>
              }
            />
            <Route
              path="/posts/:id"
              element={
                <RequireAuth>
                  <PostDetailPage />
                </RequireAuth>
              }
            />
            <Route
              path="/posts/:id/edit"
              element={
                <RequireAuth>
                  <PostFormPage key="edit" />
                </RequireAuth>
              }
            />
            <Route
              path="/conversations"
              element={
                <RequireAuth>
                  <ConversationPage />
                </RequireAuth>
              }
            />
            <Route
              path="/conversations/:id"
              element={
                <RequireAuth>
                  <ConversationPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <RequireAdmin>
                  <AdminReportsPage />
                </RequireAdmin>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <div className="footer-brand-col">
            <span className="footer-brand">{t('footer.rights')}</span>
            <span className="footer-note">{t('footer.campusNote')}</span>
          </div>
          <nav className="footer-legal-links" aria-label={t('footer.linksAria')}>
            <Link to="/privacy" className="footer-link">
              {t('footer.privacyLink')}
            </Link>
            <Link to="/terms" className="footer-link">
              {t('footer.termsLink')}
            </Link>
            <Link to="/cookies" className="footer-link">
              {t('footer.cookiesLink')}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default function App({ initialUser, initialLang, initialTheme } = {}) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider initialTheme={initialTheme}>
        <LanguageProvider initialLang={initialLang}>
          <AuthProvider initialUser={initialUser}>
            <AppShell />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
