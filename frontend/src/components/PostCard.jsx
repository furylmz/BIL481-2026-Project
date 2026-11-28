import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { aliasAccent, aliasInitials } from '../utils/alias.js';
import { ArrowRightIcon, ClockIcon, FlagIcon, MapPinIcon } from './Icons.jsx';

export default function PostCard({ post, onReportClick }) {
  const { user } = useAuth();
  const { t, formatRelativeTime } = useLanguage();

  const subtypeKey = (post.subtype || 'OTHER').toLowerCase();
  const accent = aliasAccent(post.authorAlias);
  const categoryLabel = t(`categories.${post.category}`);
  const subtypeLabel = t(`subtypes.${post.subtype}`);
  const isResolved = post.status === 'RESOLVED';
  const isOwnPost = Boolean(user && post.authorAlias && user.displayAlias === post.authorAlias);

  return (
    <article className="post-card" aria-label={post.title}>
      <div className="post-card-top">
        <div className="badge-row">
          <span className={`pill pill-subtype pill-subtype-${subtypeKey}`}>
            {subtypeLabel}
          </span>
          <span className="pill pill-neutral">{categoryLabel}</span>
        </div>
        {isResolved && (
          <span className="pill pill-resolved">{t('postCard.resolvedBadge')}</span>
        )}
      </div>

      <h2 className="post-card-title">
        <Link to={`/posts/${post.id}`}>{post.title}</Link>
      </h2>

      <p className="post-card-snippet">{post.descriptionSnippet}</p>

      {post.locationText && (
        <div className="post-card-location">
          <MapPinIcon size={14} />
          <span>{post.locationText}</span>
        </div>
      )}

      <div className="post-card-footer">
        <div className="author-chip">
          <span className={`alias-avatar alias-${accent}`} aria-hidden="true">
            {aliasInitials(post.authorAlias)}
          </span>
          <div className="author-chip-meta">
            <span className="author-alias">{post.authorAlias}</span>
            <span className="author-time">
              <ClockIcon size={12} />
              <span>{formatRelativeTime(post.createdAt)}</span>
            </span>
          </div>
        </div>

        <div className="post-card-actions">
          {onReportClick && !isOwnPost && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onReportClick(post.id)}
              aria-label={`${t('postCard.report')}: ${post.title}`}
            >
              <FlagIcon size={14} />
              <span>{t('postCard.report')}</span>
            </button>
          )}
          <Link to={`/posts/${post.id}`} className="btn btn-subtle btn-sm">
            <span>{t('postCard.details')}</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
