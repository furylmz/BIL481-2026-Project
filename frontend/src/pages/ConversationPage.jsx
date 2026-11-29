import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getConversationMessages,
  listConversations,
  sendMessage,
} from '../api/unihelpApi.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { aliasAccent, aliasInitials } from '../utils/alias.js';
import {
  AlertTriangleIcon,
  LockIcon,
  MessageSquareIcon,
  SendIcon,
} from '../components/Icons.jsx';

export default function ConversationPage({
  conversations: initialConversations,
  initialMessages,
}) {
  const { id } = useParams();
  const { t, translateApiError, formatRelativeTime } = useLanguage();

  const hasInitialConversations = initialConversations !== undefined;
  const hasInitialMessages = initialMessages !== undefined;

  const [conversations, setConversations] = useState(
    hasInitialConversations ? initialConversations : [],
  );
  const [loadingList, setLoadingList] = useState(!hasInitialConversations);

  const activeConversationId =
    (id ? Number(id) : null) || conversations[0]?.id || null;
  const activeSummary =
    conversations.find((c) => Number(c.id) === Number(activeConversationId)) ||
    conversations[0] ||
    null;

  const [messages, setMessages] = useState(hasInitialMessages ? initialMessages : []);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const messagesEndRef = useRef(null);
  const readConversationIdsRef = useRef(new Set());

  useEffect(() => {
    if (hasInitialConversations) return undefined;
    let active = true;

    async function loadList() {
      setLoadingList(true);
      setErrorMessage('');
      try {
        const list = await listConversations();
        if (active) {
          const items = Array.isArray(list) ? list : list?.content || [];
          setConversations(
            items.map((conv) =>
              readConversationIdsRef.current.has(Number(conv.id)) && conv.unreadCount > 0
                ? { ...conv, unreadCount: 0 }
                : conv,
            ),
          );
        }
      } catch (error) {
        if (active) setErrorMessage(translateApiError(error.message));
      } finally {
        if (active) setLoadingList(false);
      }
    }

    loadList();
    return () => {
      active = false;
    };
  }, [hasInitialConversations, translateApiError]);

  useEffect(() => {
    if (hasInitialMessages || !activeConversationId) return undefined;
    let active = true;

    async function loadMessages() {
      setLoadingMessages(true);
      setErrorMessage('');
      try {
        const data = await getConversationMessages(activeConversationId);
        if (active) {
          const openedId = Number(activeConversationId);
          readConversationIdsRef.current.add(openedId);
          setMessages(Array.isArray(data) ? data : data?.content || []);
          setConversations((prev) =>
            prev.map((conv) =>
              Number(conv.id) === openedId && conv.unreadCount > 0
                ? { ...conv, unreadCount: 0 }
                : conv,
            ),
          );
        }
      } catch (error) {
        if (active) setErrorMessage(translateApiError(error.message));
      } finally {
        if (active) setLoadingMessages(false);
      }
    }

    loadMessages();
    return () => {
      active = false;
    };
  }, [activeConversationId, hasInitialMessages, translateApiError]);

  useEffect(() => {
    if (messagesEndRef.current && typeof messagesEndRef.current.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'auto', block: 'end' });
    }
  }, [messages.length, activeConversationId]);

  async function handleSend(event) {
    event.preventDefault();
    if (!activeConversationId || !content.trim()) return;
    setErrorMessage('');
    setSending(true);
    try {
      const trimmed = content.trim();
      const created = await sendMessage(activeConversationId, { content: trimmed });
      setMessages((prev) => [...prev, created]);
      setConversations((prev) =>
        prev.map((conv) =>
          Number(conv.id) === Number(activeConversationId)
            ? {
                ...conv,
                lastMessagePreview: created?.content || trimmed,
                lastMessageAt: created?.sentAt || new Date().toISOString(),
                unreadCount: 0,
              }
            : conv,
        ),
      );
      setContent('');
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setSending(false);
    }
  }

  if (loadingList) {
    return (
      <section className="panel empty-state" role="status">
        <p className="empty-state-title">{t('conversations.loading')}</p>
      </section>
    );
  }

  if (conversations.length === 0) {
    return (
      <section className="panel empty-state" role="status">
        <span className="empty-icon" aria-hidden="true">
          <MessageSquareIcon size={28} />
        </span>
        <h1 className="empty-state-title">{t('conversations.emptyInboxTitle')}</h1>
        <p className="empty-state-hint">{t('conversations.emptyInboxHint')}</p>
        <Link to="/feed" className="btn btn-primary">
          {t('conversations.browseFeed')}
        </Link>
      </section>
    );
  }

  const counterpartName =
    activeSummary?.counterpartAlias || t('conversations.fallbackCounterpart');

  return (
    <div className="conversation-layout">
      <aside className="panel inbox-panel" aria-label={t('conversations.inboxAria')}>
        <div className="inbox-header">
          <h2 className="inbox-title">{t('conversations.inboxTitle')}</h2>
          <span className="results-pill">{conversations.length}</span>
        </div>

        <ul className="inbox-list">
          {conversations.map((conv) => {
            const isSelected = Number(conv.id) === Number(activeSummary?.id);
            const accent = aliasAccent(conv.counterpartAlias);
            return (
              <li key={conv.id}>
                <Link
                  to={`/conversations/${conv.id}`}
                  className={`inbox-item ${isSelected ? 'is-active' : ''}`}
                  aria-current={isSelected ? 'page' : undefined}
                >
                  <span className={`alias-avatar alias-${accent}`} aria-hidden="true">
                    {aliasInitials(conv.counterpartAlias)}
                  </span>
                  <div className="inbox-item-body">
                    <div className="inbox-item-top">
                      <strong className="inbox-alias">{conv.counterpartAlias}</strong>
                      {conv.unreadCount > 0 && (
                        <span className="pill pill-unread">
                          {t('conversations.unread', { count: conv.unreadCount })}
                        </span>
                      )}
                    </div>
                    <div className="inbox-post-title">{conv.postTitle}</div>
                    {conv.lastMessagePreview && (
                      <div className="inbox-preview">{conv.lastMessagePreview}</div>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="panel thread-panel" aria-labelledby="thread-heading">
        <div className="thread-header">
          <div className="thread-header-left">
            <span
              className={`alias-avatar alias-avatar-lg alias-${aliasAccent(counterpartName)}`}
              aria-hidden="true"
            >
              {aliasInitials(counterpartName)}
            </span>
            <div>
              <h1 id="thread-heading" className="thread-title">
                {t('conversations.threadTitle', { alias: counterpartName })}
              </h1>
              {activeSummary && (
                <p className="thread-post-ref">
                  {t('conversations.regardingPost')}{' '}
                  <Link to={`/posts/${activeSummary.postId}`} className="text-link">
                    {activeSummary.postTitle}
                  </Link>
                </p>
              )}
            </div>
          </div>
          <span className="privacy-pill">
            <LockIcon size={13} />
            <span>{t('conversations.privacyShield')}</span>
          </span>
        </div>

        <div className="thread-messages" aria-live="polite">
          {loadingMessages ? (
            <p className="empty-state-hint">{t('conversations.loadingMessages')}</p>
          ) : messages.length === 0 ? (
            <p className="empty-state-hint">{t('conversations.noMessagesYet')}</p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`message-row ${msg.sentByMe ? 'is-mine' : 'is-theirs'}`}
              >
                <div className="message-bubble">
                  <div className="message-meta">
                    <strong>{msg.senderAlias}</strong>
                    <span>{formatRelativeTime(msg.sentAt)}</span>
                  </div>
                  <p className="message-text">{msg.content}</p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} aria-hidden="true" />
        </div>

        {errorMessage && (
          <div className="alert alert-danger" role="alert">
            <AlertTriangleIcon size={17} />
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="thread-composer" onSubmit={handleSend}>
          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="message-input">{t('conversations.messageLabel')}</label>
              <span className="char-counter">
                {t('postForm.charCount', { current: content.length, max: 1000 })}
              </span>
            </div>
            <textarea
              id="message-input"
              rows={3}
              maxLength={1000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t('conversations.messagePlaceholder')}
              required
            />
          </div>
          <div className="composer-actions">
            <button type="submit" className="btn btn-primary" disabled={sending}>
              <SendIcon size={15} />
              <span>{sending ? t('conversations.sending') : t('conversations.send')}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
