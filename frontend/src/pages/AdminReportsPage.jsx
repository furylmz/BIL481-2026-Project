import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  listAuditLog,
  listReportedPosts,
  moderatePost,
  setUserSuspension,
} from '../api/unihelpApi.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ShieldCheckIcon,
} from '../components/Icons.jsx';

const TAB_SPRING = { type: 'spring', duration: 0.34, bounce: 0.14 };

export default function AdminReportsPage({ initialQueue, initialAuditLog }) {
  const { lang, t, translateApiError, formatDateTime } = useLanguage();
  const hasInitialQueue = initialQueue !== undefined;
  const hasInitialAudit = initialAuditLog !== undefined;

  const [activeTab, setActiveTab] = useState('queue');
  const [queue, setQueue] = useState(hasInitialQueue ? initialQueue : []);
  const [queuePage, setQueuePage] = useState(0);
  const [loadingQueue, setLoadingQueue] = useState(!hasInitialQueue);
  const [expandedPosts, setExpandedPosts] = useState({});

  const [auditEntries, setAuditEntries] = useState(hasInitialAudit ? initialAuditLog : []);
  const [auditPage, setAuditPage] = useState(0);
  const [auditLoaded, setAuditLoaded] = useState(hasInitialAudit);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadQueue = useCallback(
    async (page = 0) => {
      setLoadingQueue(true);
      setErrorMessage('');
      try {
        const result = await listReportedPosts(page);
        const items = Array.isArray(result) ? result : result?.content || [];
        setQueue(items);
      } catch (error) {
        setErrorMessage(translateApiError(error.message));
      } finally {
        setLoadingQueue(false);
      }
    },
    [translateApiError],
  );

  const loadAudit = useCallback(
    async (page = 0) => {
      setLoadingAudit(true);
      setErrorMessage('');
      try {
        const result = await listAuditLog(page);
        const items = Array.isArray(result) ? result : result?.content || [];
        setAuditEntries(items);
        setAuditLoaded(true);
      } catch (error) {
        setErrorMessage(translateApiError(error.message));
      } finally {
        setLoadingAudit(false);
      }
    },
    [translateApiError],
  );

  useEffect(() => {
    if (hasInitialQueue) return;
    loadQueue(queuePage);
  }, [hasInitialQueue, loadQueue, queuePage]);

  function handleSelectTab(nextTab) {
    setActiveTab(nextTab);
    if (nextTab === 'audit' && !auditLoaded && !hasInitialAudit) {
      loadAudit(auditPage);
    }
  }

  function toggleExpand(postId) {
    setExpandedPosts((prev) => ({ ...prev, [postId]: !prev[postId] }));
  }

  async function handleModeration(postId, action) {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const updated = await moderatePost(postId, action);
      if (action === 'REMOVE') {
        setQueue((prev) => prev.filter((item) => item.postId !== postId));
      } else if (updated) {
        setQueue((prev) => prev.map((item) => (item.postId === postId ? updated : item)));
      }
      setAuditLoaded(false);
      const displayAction = lang === 'tr' ? t(`admin.actions.${action}`) : action;
      setStatusMessage(t('admin.actionApplied', { action: displayAction, postId }));
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    }
  }

  async function handleSuspension(userId, suspended) {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = await setUserSuspension(userId, suspended);
      setAuditLoaded(false);
      setStatusMessage(
        t('admin.accountUpdated', {
          alias: result.displayAlias,
          status: t(`statuses.${result.status}`),
        }),
      );
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    }
  }

  const autoHiddenCount = queue.filter((entry) => entry.alert).length;
  const totalOpenReports = queue.reduce((sum, entry) => sum + (Number(entry.openReportCount) || 0), 0);

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <span className="section-eyebrow">
            <ShieldCheckIcon size={15} />
            <span>{t('nav.adminBadge')}</span>
          </span>
          <h1 id="admin-reports-heading" className="page-title">
            {t('admin.title')}
          </h1>
          <p className="page-subtitle">{t('admin.subtitle')}</p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">{t('admin.kpiQueue')}</span>
          <strong className="kpi-value">{queue.length}</strong>
        </div>
        <div className="kpi-card kpi-card-alert">
          <span className="kpi-label">{t('admin.kpiAutoHidden')}</span>
          <strong className="kpi-value">{autoHiddenCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">{t('admin.kpiOpenReports')}</span>
          <strong className="kpi-value">{totalOpenReports}</strong>
        </div>
      </div>

      <div className="quick-tabs" role="tablist" aria-label={t('admin.title')}>
        {[
          { key: 'queue', label: t('admin.tabQueue') },
          { key: 'audit', label: t('admin.tabAudit') },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`quick-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => handleSelectTab(tab.key)}
            >
              {isActive && (
                <motion.span
                  layoutId="admin-tab-pill"
                  className="quick-tab-bg"
                  transition={TAB_SPRING}
                  aria-hidden="true"
                />
              )}
              <span className="tab-label-text">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          <AlertTriangleIcon size={17} />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="alert alert-success" role="status">
          <CheckCircleIcon size={17} />
          <span>{statusMessage}</span>
        </div>
      )}

      {activeTab === 'queue' ? (
        <section className="panel table-panel" aria-labelledby="admin-reports-heading">
          {loadingQueue ? (
            <div className="empty-state" role="status">
              <p className="empty-state-title">{t('admin.loadingQueue')}</p>
            </div>
          ) : queue.length === 0 ? (
            <div className="empty-state" role="status">
              <p className="empty-state-title">{t('admin.emptyQueue')}</p>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('admin.colPost')}</th>
                    <th>{t('admin.colAuthor')}</th>
                    <th>{t('admin.colStatus')}</th>
                    <th>{t('admin.colOpenReports')}</th>
                    <th>{t('admin.colPostActions')}</th>
                    <th>{t('admin.colAccountActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((entry) => {
                    const isExpanded = Boolean(expandedPosts[entry.postId]);
                    const reportList = Array.isArray(entry.reports) ? entry.reports : [];
                    return (
                      <React.Fragment key={entry.postId}>
                        <tr>
                          <td>
                            <div className="admin-post-cell">
                              <strong>{entry.title}</strong>
                              {entry.alert && (
                                <span className="pill pill-alert">
                                  <AlertTriangleIcon size={13} />
                                  <span>{t('admin.autoHiddenAlert')}</span>
                                </span>
                              )}
                              <button
                                type="button"
                                className="expand-btn"
                                aria-expanded={isExpanded}
                                onClick={() => toggleExpand(entry.postId)}
                              >
                                <ChevronDownIcon
                                  size={14}
                                  className={isExpanded ? 'chevron-open' : ''}
                                />
                                <span>
                                  {isExpanded
                                    ? t('admin.collapseReports')
                                    : t('admin.expandReports', {
                                        count: reportList.length || entry.openReportCount || 0,
                                      })}
                                </span>
                              </button>
                            </div>
                          </td>
                          <td>
                            <span className="mono-alias">{entry.authorAlias}</span>
                          </td>
                          <td>
                            <span className={`pill pill-status-${(entry.status || '').toLowerCase()}`}>
                              {t(`statuses.${entry.status}`)}
                            </span>
                          </td>
                          <td>
                            <strong className="mono-num">{entry.openReportCount}</strong>
                          </td>
                          <td>
                            <div className="row-actions">
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleModeration(entry.postId, 'RESTORE')}
                              >
                                {t('admin.restore')}
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleModeration(entry.postId, 'REMOVE')}
                              >
                                {t('admin.remove')}
                              </button>
                            </div>
                          </td>
                          <td>
                            <div className="row-actions">
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() => handleSuspension(entry.authorId, true)}
                              >
                                {t('admin.suspend')}
                              </button>
                              <button
                                type="button"
                                className="btn btn-subtle btn-sm"
                                onClick={() => handleSuspension(entry.authorId, false)}
                              >
                                {t('admin.unsuspend')}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="expanded-row">
                            <td colSpan={6}>
                              {reportList.length === 0 ? (
                                <p className="empty-state-hint">{t('admin.noReportsDetail')}</p>
                              ) : (
                                <ul className="report-detail-list">
                                  {reportList.map((rep) => (
                                    <li key={rep.reportId} className="report-detail-item">
                                      <div className="report-detail-head">
                                        <span className="pill pill-neutral">
                                          {t(`reportReasons.${rep.reason}`)}
                                        </span>
                                        <span className="mono-alias">
                                          {t('admin.reporter')}: {rep.reporterAlias}
                                        </span>
                                        <span className="report-detail-time">
                                          {formatDateTime(rep.createdAt)}
                                        </span>
                                        <span className="pill pill-neutral">
                                          {rep.reviewed
                                            ? t('admin.reviewed')
                                            : t('admin.pendingReview')}
                                        </span>
                                      </div>
                                      {rep.comment && (
                                        <p className="report-detail-comment">{rep.comment}</p>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!hasInitialQueue && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-subtle btn-sm"
                disabled={queuePage === 0 || loadingQueue}
                onClick={() => setQueuePage((p) => Math.max(0, p - 1))}
              >
                {t('admin.prevPage')}
              </button>
              <span className="pagination-label">
                {t('admin.pageLabel', { page: queuePage + 1 })}
              </span>
              <button
                type="button"
                className="btn btn-subtle btn-sm"
                disabled={queue.length < 20 || loadingQueue}
                onClick={() => setQueuePage((p) => p + 1)}
              >
                {t('admin.nextPage')}
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="panel table-panel" aria-label={t('admin.tabAudit')}>
          {loadingAudit ? (
            <div className="empty-state" role="status">
              <p className="empty-state-title">{t('admin.auditLoading')}</p>
            </div>
          ) : auditEntries.length === 0 ? (
            <div className="empty-state" role="status">
              <p className="empty-state-title">{t('admin.auditEmpty')}</p>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('admin.auditColTime')}</th>
                    <th>{t('admin.auditColActor')}</th>
                    <th>{t('admin.auditColAction')}</th>
                    <th>{t('admin.auditColTarget')}</th>
                    <th>{t('admin.auditColDetails')}</th>
                  </tr>
                </thead>
                <tbody>
                  {auditEntries.map((log, index) => (
                    <tr key={log.id ?? `${log.action}-${index}`}>
                      <td>{formatDateTime(log.createdAt || log.timestamp)}</td>
                      <td>
                        <span className="mono-alias">
                          {log.adminAlias || log.actorAlias || 'ADMIN'}
                        </span>
                      </td>
                      <td>
                        <span className="pill pill-neutral">{log.action}</span>
                      </td>
                      <td>
                        {log.targetAlias ||
                          (log.targetType && log.targetId
                            ? `${log.targetType} #${log.targetId}`
                            : log.targetId
                              ? `#${log.targetId}`
                              : '—')}
                      </td>
                      <td>{log.details || log.summary || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!hasInitialAudit && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn btn-subtle btn-sm"
                disabled={auditPage === 0 || loadingAudit}
                onClick={() => {
                  const next = Math.max(0, auditPage - 1);
                  setAuditPage(next);
                  loadAudit(next);
                }}
              >
                {t('admin.prevPage')}
              </button>
              <span className="pagination-label">
                {t('admin.pageLabel', { page: auditPage + 1 })}
              </span>
              <button
                type="button"
                className="btn btn-subtle btn-sm"
                disabled={auditEntries.length < 20 || loadingAudit}
                onClick={() => {
                  const next = auditPage + 1;
                  setAuditPage(next);
                  loadAudit(next);
                }}
              >
                {t('admin.nextPage')}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
