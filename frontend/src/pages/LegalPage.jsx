import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { LockIcon, ShieldCheckIcon } from '../components/Icons.jsx';

const TAB_SPRING = { type: 'spring', duration: 0.34, bounce: 0.14 };

export default function LegalPage({ section = 'privacy' }) {
  const { user } = useAuth();
  const { t } = useLanguage();

  const doc = t(`legal.pages.${section}`);
  const sections = Array.isArray(doc?.sections) ? doc.sections : [];
  const tableRows = Array.isArray(doc?.table?.rows) ? doc.table.rows : [];
  const tableHeaders = Array.isArray(doc?.table?.headers) ? doc.table.headers : [];

  const navItems = [
    { key: 'privacy', to: '/privacy', label: t('legal.nav.privacy') },
    { key: 'terms', to: '/terms', label: t('legal.nav.terms') },
    { key: 'cookies', to: '/cookies', label: t('legal.nav.cookies') },
  ];

  return (
    <div className="page-stack legal-page">
      <div>
        <Link to={user ? '/feed' : '/'} className="back-link">
          ← {user ? t('legal.backToFeed') : t('legal.backToHome')}
        </Link>
      </div>

      <div className="legal-layout">
        <aside className="panel legal-sidebar" aria-label={t('legal.navAria')}>
          <span className="sidebar-label">{t('legal.sidebarTitle')}</span>
          <nav className="legal-nav" aria-label={t('legal.navAria')}>
            {navItems.map((item) => {
              const isActive = item.key === section;
              return (
                <NavLink
                  key={item.key}
                  to={item.to}
                  className={`legal-nav-link ${isActive ? 'is-active' : ''}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="legal-nav-active"
                      className="legal-nav-bg"
                      transition={TAB_SPRING}
                      aria-hidden="true"
                    />
                  )}
                  <span className="legal-nav-label">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="legal-project-box">
            <span className="legal-project-badge">
              <ShieldCheckIcon size={14} />
              <span>{t('legal.projectBadge')}</span>
            </span>
            <p className="legal-project-note">{t('legal.projectNote')}</p>
          </div>
        </aside>

        <article className="panel legal-doc" aria-labelledby="legal-doc-heading">
          <header className="legal-doc-header">
            <div className="badge-row">
              <span className="section-eyebrow">
                <LockIcon size={14} />
                <span>{doc?.eyebrow}</span>
              </span>
              <span className="pill pill-neutral">{t('legal.lastUpdated')}</span>
            </div>
            <h1 id="legal-doc-heading" className="page-title">
              {doc?.title}
            </h1>
            <p className="page-subtitle">{doc?.lead}</p>
          </header>

          {tableRows.length > 0 && (
            <div className="legal-table-wrap">
              <table className="data-table legal-table">
                <thead>
                  <tr>
                    {tableHeaders.map((header) => (
                      <th key={header}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row, idx) => (
                    <tr key={`${section}-row-${idx}`}>
                      {row.map((cell, cellIdx) => (
                        <td key={`${section}-cell-${idx}-${cellIdx}`}>
                          {cellIdx === 0 ? <strong>{cell}</strong> : cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="legal-sections">
            {sections.map((item, idx) => (
              <section key={item.heading} className="legal-section">
                <h2 className="legal-section-title">
                  <span className="legal-section-num">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{item.heading}</span>
                </h2>
                <p className="legal-section-body">{item.body}</p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
