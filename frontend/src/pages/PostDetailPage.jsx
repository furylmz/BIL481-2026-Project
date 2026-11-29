import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  deletePost,
  getPostDetail,
  resolvePost,
  startConversation,
  submitReport,
} from '../api/unihelpApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { aliasAccent, aliasInitials } from '../utils/alias.js';
import ReportDialog from '../components/ReportDialog.jsx';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  EditIcon,
  FlagIcon,
  LockIcon,
  MapPinIcon,
  SendIcon,
  TrashIcon,
} from '../components/Icons.jsx';

export default function PostDetailPage({ post: initialPost, isAuthor: isAuthorProp }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, translateApiError, formatDateTime } = useLanguage();
  const reduceMotion = useReducedMotion();

  const [post, setPost] = useState(initialPost || null);
  const [loading, setLoading] = useState(!initialPost);
  const [firstMessage, setFirstMessage] = useState('');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (initialPost) {
      setPost(initialPost);
      setLoading(false);
      return undefined;
    }
    if (!id) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    async function loadDetail() {
      setLoading(true);
      setErrorMessage('');
      try {
        const data = await getPostDetail(id);
        if (active) setPost(data);
      } catch (error) {
        if (active) setErrorMessage(translateApiError(error.message));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [id, initialPost, translateApiError]);

  if (loading) {
    return (
      <section className="panel empty-state" role="status">
        <p className="empty-state-title">{t('postDetail.loading')}</p>
      </section>
    );
  }

  if (!post) {
    return (
      <section className="panel empty-state" role="alert">
        <p className="empty-state-title">{errorMessage || t('postDetail.notFound')}</p>
        <Link to="/feed" className="btn btn-subtle">
          {t('postDetail.backToFeed')}
        </Link>
      </section>
    );
  }

  const isAuthor =
    isAuthorProp !== undefined
      ? isAuthorProp
      : Boolean(user && post.authorAlias && user.displayAlias === post.authorAlias);
  const isResolved = post.status === 'RESOLVED';
  const subtypeKey = (post.subtype || 'OTHER').toLowerCase();
  const accent = aliasAccent(post.authorAlias);

  async function handleResolve() {
    setErrorMessage('');
    setStatusMessage('');
    setBusyAction(true);
    try {
      const updated = await resolvePost(post.id);
      setPost(updated || { ...post, status: 'RESOLVED' });
      setStatusMessage(t('postDetail.resolvedSuccess'));
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setBusyAction(false);
    }
  }

  async function handleDelete() {
    setErrorMessage('');
    setBusyAction(true);
    try {
      await deletePost(post.id);
      navigate('/feed');
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
      setBusyAction(false);
    }
  }

  async function handleStartConversation(event) {
    event.preventDefault();
    if (isResolved) return;
    setErrorMessage('');
    setStatusMessage('');
    setBusyAction(true);
    try {
      const conversation = await startConversation(post.id, { content: firstMessage.trim() });
      navigate(`/conversations/${conversation.id}`);
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setBusyAction(false);
    }
  }

  async function handleReportSubmit(targetPostId, payload) {
    setErrorMessage('');
    setStatusMessage('');
    setBusyAction(true);
    try {
      await submitReport(targetPostId, payload);
      setStatusMessage(t('postDetail.reportSubmitted'));
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setBusyAction(false);
      setIsReportOpen(false);
    }
  }

  return (
    <div className="page-stack">
      <div>
        <Link to="/feed" className="back-link">
          ← {t('postDetail.backToFeed')}
        </Link>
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

      <div className="detail-layout">
        <article className="panel detail-main" aria-labelledby="detail-title">
          <div className="post-card-top">
            <div className="badge-row">
              <span className={`pill pill-subtype pill-subtype-${subtypeKey}`}>
                {t(`subtypes.${post.subtype}`)}
              </span>
              <span className="pill pill-neutral">{t(`categories.${post.category}`)}</span>
            </div>
            <span className={`pill pill-status-${(post.status || 'ACTIVE').toLowerCase()}`}>
              {t(`statuses.${post.status}`)}
            </span>
          </div>

          <h1 id="detail-title" className="detail-title">
            {post.title}
          </h1>

          <div className="detail-meta-bar">
            <span className="meta-item">
              <ClockIcon size={15} />
              <span>{formatDateTime(post.createdAt)}</span>
            </span>
            {post.updatedAt && post.updatedAt !== post.createdAt && (
              <span className="meta-item">
                <span>
                  {t('postDetail.updatedAt')}: {formatDateTime(post.updatedAt)}
                </span>
              </span>
            )}
            {post.locationText && (
              <span className="meta-item">
                <MapPinIcon size={15} />
                <span>{post.locationText}</span>
              </span>
            )}
          </div>

          {post.imageUrl && (
            <div className="detail-image-frame">
              <img src={post.imageUrl} alt={post.title} className="detail-image" />
            </div>
          )}

          <p className="detail-description">{post.description}</p>

          {!isAuthor && (
            <div className="detail-bottom-bar">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setIsReportOpen(true)}
              >
                <FlagIcon size={15} />
                <span>{t('postDetail.reportPost')}</span>
              </button>
            </div>
          )}
        </article>

        <aside className="detail-sidebar">
          <section className="panel sidebar-card" aria-label={t('postDetail.authorCardTitle')}>
            <span className="sidebar-label">{t('postDetail.authorCardTitle')}</span>
            <div className="author-chip author-chip-lg">
              <span className={`alias-avatar alias-avatar-lg alias-${accent}`} aria-hidden="true">
                {aliasInitials(post.authorAlias)}
              </span>
              <div className="author-chip-meta">
                <strong className="author-alias-lg">{post.authorAlias}</strong>
                <span className="privacy-note">
                  <LockIcon size={13} />
                  <span>{t('postDetail.authorPrivacyNote')}</span>
                </span>
              </div>
            </div>
          </section>

          {isAuthor ? (
            <section className="panel sidebar-card" aria-label={t('postDetail.manageTitle')}>
              <span className="sidebar-label">{t('postDetail.manageTitle')}</span>
              <div className="sidebar-action-stack">
                <Link to={`/posts/${post.id}/edit`} className="btn btn-subtle">
                  <EditIcon size={16} />
                  <span>{t('postDetail.editPost')}</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isResolved || busyAction}
                  onClick={handleResolve}
                >
                  <CheckCircleIcon size={16} />
                  <span>
                    {isResolved ? t('postDetail.alreadyResolved') : t('postDetail.markResolved')}
                  </span>
                </button>
                <AnimatePresence mode="wait" initial={false}>
                  {!confirmingDelete ? (
                    <motion.button
                      key="delete-trigger"
                      type="button"
                      className="btn btn-danger-outline"
                      disabled={busyAction}
                      onClick={() => setConfirmingDelete(true)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                    >
                      <TrashIcon size={16} />
                      <span>{t('postDetail.deletePost')}</span>
                    </motion.button>
                  ) : (
                    <motion.div
                      key="delete-confirm"
                      className="confirm-box"
                      role="alert"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    >
                      <p>{t('postDetail.deleteConfirmPrompt')}</p>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busyAction}
                          onClick={handleDelete}
                        >
                          {t('postDetail.deleteConfirmYes')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-subtle btn-sm"
                          onClick={() => setConfirmingDelete(false)}
                        >
                          {t('postDetail.deleteConfirmCancel')}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>
          ) : (
            <section className="panel sidebar-card" aria-labelledby="contact-author-heading">
              <h2 id="contact-author-heading" className="sidebar-heading">
                {t('postDetail.contactTitle', { alias: post.authorAlias })}
              </h2>

              {isResolved && (
                <div className="alert alert-warning" role="status">
                  <LockIcon size={16} />
                  <span>{t('postDetail.resolvedBanner')}</span>
                </div>
              )}

              <form className="form-stack" onSubmit={handleStartConversation}>
                <div className="field-group">
                  <div className="field-label-row">
                    <label htmlFor="initial-message">{t('postDetail.contactLabel')}</label>
                    <span className="char-counter">
                      {t('postForm.charCount', { current: firstMessage.length, max: 1000 })}
                    </span>
                  </div>
                  <textarea
                    id="initial-message"
                    rows={4}
                    maxLength={1000}
                    disabled={isResolved || busyAction}
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    placeholder={
                      isResolved
                        ? t('postDetail.resolvedBanner')
                        : t('postDetail.contactPlaceholder')
                    }
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isResolved || busyAction}
                >
                  <SendIcon size={16} />
                  <span>{busyAction ? t('postDetail.sending') : t('postDetail.sendMessage')}</span>
                </button>
              </form>
            </section>
          )}
        </aside>
      </div>

      <ReportDialog
        postId={post.id}
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        onSubmit={handleReportSubmit}
        submitting={busyAction}
      />
    </div>
  );
}
