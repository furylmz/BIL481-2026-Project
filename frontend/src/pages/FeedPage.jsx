import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { searchPosts, submitReport } from '../api/unihelpApi.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import PostCard from '../components/PostCard.jsx';
import ReportDialog from '../components/ReportDialog.jsx';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  PlusIcon,
  SearchIcon,
} from '../components/Icons.jsx';

const TAB_SPRING = { type: 'spring', duration: 0.34, bounce: 0.14 };

export default function FeedPage({ initialPosts }) {
  const { t, translateApiError } = useLanguage();
  const hasInitialPosts = initialPosts !== undefined;

  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [subtype, setSubtype] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(0);

  const [posts, setPosts] = useState(hasInitialPosts ? initialPosts : []);
  const [totalElements, setTotalElements] = useState(hasInitialPosts ? initialPosts.length : null);
  const [totalPages, setTotalPages] = useState(hasInitialPosts ? 1 : null);
  const [isLastPage, setIsLastPage] = useState(false);

  const [loading, setLoading] = useState(!hasInitialPosts);
  const [reportPostId, setReportPostId] = useState(null);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const fetchFeed = useCallback(
    async (criteria) => {
      setLoading(true);
      setErrorMessage('');
      try {
        const resultPage = await searchPosts({
          keyword: criteria.keyword?.trim() || undefined,
          category: criteria.category || undefined,
          subtype: criteria.subtype || undefined,
          status: criteria.status || 'ACTIVE',
          from: criteria.fromDate ? `${criteria.fromDate}T00:00:00Z` : undefined,
          to: criteria.toDate ? `${criteria.toDate}T23:59:59Z` : undefined,
          page: criteria.page ?? 0,
        });
        const items = Array.isArray(resultPage) ? resultPage : resultPage?.content || [];
        setPosts(items);
        if (resultPage && typeof resultPage.totalElements === 'number') {
          setTotalElements(resultPage.totalElements);
        } else {
          setTotalElements(items.length);
        }
        if (resultPage && typeof resultPage.totalPages === 'number') {
          setTotalPages(resultPage.totalPages);
        } else {
          setTotalPages(null);
        }
        if (resultPage && typeof resultPage.last === 'boolean') {
          setIsLastPage(resultPage.last);
        } else {
          setIsLastPage(items.length < 20);
        }
      } catch (error) {
        setErrorMessage(translateApiError(error.message));
      } finally {
        setLoading(false);
      }
    },
    [translateApiError],
  );

  useEffect(() => {
    if (hasInitialPosts) return;
    fetchFeed({ keyword: '', category: '', subtype: '', status: 'ACTIVE', fromDate: '', toDate: '', page: 0 });
  }, [hasInitialPosts, fetchFeed]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setStatusMessage('');
    setPage(0);
    fetchFeed({ keyword, category, subtype, status, fromDate, toDate, page: 0 });
  }

  function handleQuickTab(nextCategory, nextStatus) {
    setCategory(nextCategory);
    setSubtype('');
    setStatus(nextStatus);
    setPage(0);
    setStatusMessage('');
    fetchFeed({
      keyword,
      category: nextCategory,
      subtype: '',
      status: nextStatus,
      fromDate,
      toDate,
      page: 0,
    });
  }

  function handleResetFilters() {
    setKeyword('');
    setCategory('');
    setSubtype('');
    setStatus('ACTIVE');
    setFromDate('');
    setToDate('');
    setPage(0);
    setStatusMessage('');
    fetchFeed({
      keyword: '',
      category: '',
      subtype: '',
      status: 'ACTIVE',
      fromDate: '',
      toDate: '',
      page: 0,
    });
  }

  function handlePageChange(nextPage) {
    setPage(nextPage);
    fetchFeed({ keyword, category, subtype, status, fromDate, toDate, page: nextPage });
  }

  async function handleReportSubmit(targetPostId, payload) {
    setErrorMessage('');
    setStatusMessage('');
    setReportSubmitting(true);
    try {
      await submitReport(targetPostId, payload);
      setStatusMessage(t('feed.reportSubmitted'));
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setReportSubmitting(false);
      setReportPostId(null);
    }
  }

  const activeQuickTab =
    status === 'RESOLVED'
      ? 'resolved'
      : category === 'LOST_FOUND'
        ? 'lostFound'
        : category === 'STUDENT_COOPERATION'
          ? 'cooperation'
          : 'all';

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-title">{t('feed.title')}</h1>
          <p className="page-subtitle">{t('feed.subtitle')}</p>
        </div>
        <Link to="/posts/new" className="btn btn-primary">
          <PlusIcon size={17} />
          <span>{t('feed.createPost')}</span>
        </Link>
      </div>

      <div className="quick-tabs" role="tablist" aria-label={t('feed.categoryLabel')}>
        {[
          { key: 'all', label: t('feed.quickTabs.all'), cat: '', st: 'ACTIVE' },
          { key: 'lostFound', label: t('feed.quickTabs.lostFound'), cat: 'LOST_FOUND', st: 'ACTIVE' },
          {
            key: 'cooperation',
            label: t('feed.quickTabs.cooperation'),
            cat: 'STUDENT_COOPERATION',
            st: 'ACTIVE',
          },
          { key: 'resolved', label: t('feed.quickTabs.resolved'), cat: '', st: 'RESOLVED' },
        ].map((tab) => {
          const isActive = activeQuickTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`quick-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => handleQuickTab(tab.cat, tab.st)}
            >
              {isActive && (
                <motion.span
                  layoutId="feed-quick-tab-pill"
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

      <form
        className="panel filter-panel"
        aria-label={t('feed.searchFormAria')}
        onSubmit={handleSearchSubmit}
      >
        <div className="filter-grid">
          <div className="field-group filter-keyword">
            <label htmlFor="feed-search-input">{t('feed.keywordLabel')}</label>
            <div className="input-with-icon">
              <SearchIcon size={16} className="input-icon" />
              <input
                id="feed-search-input"
                type="search"
                placeholder={t('feed.keywordPlaceholder')}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="feed-category">{t('feed.categoryLabel')}</label>
            <select
              id="feed-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubtype('');
              }}
            >
              <option value="">{t('categories.ALL')}</option>
              <option value="LOST_FOUND">{t('categories.LOST_FOUND')}</option>
              <option value="STUDENT_COOPERATION">{t('categories.STUDENT_COOPERATION')}</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="feed-subtype">{t('feed.subtypeLabel')}</label>
            <select id="feed-subtype" value={subtype} onChange={(e) => setSubtype(e.target.value)}>
              <option value="">{t('subtypes.ALL')}</option>
              {(!category || category === 'LOST_FOUND') && (
                <>
                  <option value="LOST">{t('subtypes.LOST')}</option>
                  <option value="FOUND">{t('subtypes.FOUND')}</option>
                </>
              )}
              {(!category || category === 'STUDENT_COOPERATION') && (
                <>
                  <option value="BOOK">{t('subtypes.BOOK')}</option>
                  <option value="ROOMMATE">{t('subtypes.ROOMMATE')}</option>
                  <option value="OTHER">{t('subtypes.OTHER')}</option>
                </>
              )}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="feed-status">{t('feed.statusLabel')}</label>
            <select id="feed-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ACTIVE">{t('statuses.ACTIVE')}</option>
              <option value="RESOLVED">{t('statuses.RESOLVED')}</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="feed-from">{t('feed.fromLabel')}</label>
            <input
              id="feed-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="feed-to">{t('feed.toLabel')}</label>
            <input
              id="feed-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-footer">
          <div className="row-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <SearchIcon size={15} />
              <span>{t('feed.applyFilters')}</span>
            </button>
            <button type="button" className="btn btn-subtle" onClick={handleResetFilters}>
              {t('feed.resetFilters')}
            </button>
          </div>
          {totalElements !== null && !loading && (
            <span className="results-pill">
              {t('feed.resultsCount', { count: totalElements })}
            </span>
          )}
        </div>
      </form>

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

      {loading ? (
        <div className="panel empty-state" role="status">
          <p className="empty-state-title">{t('feed.loading')}</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="panel empty-state" role="status">
          <p className="empty-state-title">{t('feed.emptyTitle')}</p>
          <p className="empty-state-hint">{t('feed.emptyHint')}</p>
        </div>
      ) : (
        <div className="feed-grid">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onReportClick={setReportPostId} />
          ))}
        </div>
      )}

      {!loading && (posts.length > 0 || page > 0) && (
        <nav className="pagination-bar" aria-label={t('feed.paginationAria')}>
          <button
            type="button"
            className="btn btn-subtle"
            disabled={page === 0 || loading}
            onClick={() => handlePageChange(Math.max(0, page - 1))}
          >
            {t('feed.prevPage')}
          </button>
          <span className="pagination-label">
            {totalPages && totalPages > 0
              ? t('feed.pageStatus', { page: page + 1, totalPages })
              : t('feed.pageSimple', { page: page + 1 })}
          </span>
          <button
            type="button"
            className="btn btn-subtle"
            disabled={isLastPage || (totalPages !== null && page + 1 >= totalPages) || loading}
            onClick={() => handlePageChange(page + 1)}
          >
            {t('feed.nextPage')}
          </button>
        </nav>
      )}

      <ReportDialog
        postId={reportPostId}
        isOpen={reportPostId !== null}
        onClose={() => setReportPostId(null)}
        onSubmit={handleReportSubmit}
        submitting={reportSubmitting}
      />
    </div>
  );
}
