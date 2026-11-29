import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { FlagIcon, XIcon } from './Icons.jsx';

const REPORT_REASON_VALUES = ['FRAUD', 'SPAM', 'OFFENSIVE_CONTENT', 'OTHER'];
const EASE_OUT = [0.23, 1, 0.32, 1];

export default function ReportDialog({ postId, isOpen, onClose, onSubmit, submitting = false }) {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [reason, setReason] = useState('FRAUD');
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setReason('FRAUD');
      setComment('');
    }
  }, [isOpen]);

  const showModal = isOpen && postId !== null && postId !== undefined;

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit?.(postId, { reason, comment: comment.trim() });
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose?.();
    }
  }

  return (
    <AnimatePresence>
      {showModal && (
        <motion.div
          className="modal-backdrop"
          role="presentation"
          onClick={handleBackdropClick}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.13, ease: EASE_OUT } }}
        >
          <motion.div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-dialog-title"
            aria-describedby="report-dialog-subtitle"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { duration: 0.22, ease: EASE_OUT },
            }}
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: 0.12 } }
                : { opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.14, ease: EASE_OUT } }
            }
          >
            <div className="modal-header">
              <div className="modal-title-group">
                <span className="modal-icon-badge" aria-hidden="true">
                  <FlagIcon size={18} />
                </span>
                <div>
                  <h2 id="report-dialog-title" className="modal-title">
                    {t('reportDialog.title', { id: postId })}
                  </h2>
                  <p id="report-dialog-subtitle" className="modal-subtitle">
                    {t('reportDialog.subtitle')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label={t('reportDialog.closeAria')}
              >
                <XIcon size={18} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="field-group">
                <label htmlFor="report-reason">{t('reportDialog.reasonLabel')}</label>
                <select
                  id="report-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                >
                  {REPORT_REASON_VALUES.map((value) => (
                    <option key={value} value={value}>
                      {t(`reportReasons.${value}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <div className="field-label-row">
                  <label htmlFor="report-comment">{t('reportDialog.commentLabel')}</label>
                  <span className="char-counter">
                    {t('postForm.charCount', { current: comment.length, max: 500 })}
                  </span>
                </div>
                <textarea
                  id="report-comment"
                  rows={4}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t('reportDialog.commentPlaceholder')}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-subtle"
                  onClick={onClose}
                  disabled={submitting}
                >
                  {t('reportDialog.cancel')}
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? t('reportDialog.submitting') : t('reportDialog.submit')}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
