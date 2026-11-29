import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API_ERROR_MAP, translations } from '../i18n/translations.js';

const STORAGE_KEY = 'unihelp_lang';

const LanguageContext = createContext(null);

function resolveInitialLang(initialLang) {
  if (initialLang === 'tr' || initialLang === 'en') return initialLang;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'tr';
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children, initialLang }) {
  const [lang, setLangState] = useState(() => resolveInitialLang(initialLang));

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures
    }
  }, [lang]);

  const setLang = useCallback((nextLang) => {
    if (nextLang === 'tr' || nextLang === 'en') {
      setLangState(nextLang);
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'tr' ? 'en' : 'tr'));
  }, []);

  const t = useCallback(
    (key, vars) => {
      const value =
        getNestedValue(translations[lang], key) ??
        getNestedValue(translations.en, key) ??
        key;
      if (typeof value !== 'string') return value;
      if (!vars) return value;
      return value.replace(/\{(\w+)\}/g, (_, name) =>
        vars[name] !== undefined && vars[name] !== null ? String(vars[name]) : `{${name}}`,
      );
    },
    [lang],
  );

  const translateApiError = useCallback(
    (message) => {
      if (!message || typeof message !== 'string') return '';
      const trimmed = message.trim();
      if (lang === 'en') {
        return trimmed;
      }
      return API_ERROR_MAP[trimmed] || trimmed;
    },
    [lang],
  );

  const formatDateTime = useCallback(
    (isoString) => {
      if (!isoString) return '';
      const date = new Date(isoString);
      if (Number.isNaN(date.getTime())) return String(isoString);
      try {
        return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-US', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(date);
      } catch {
        return isoString;
      }
    },
    [lang],
  );

  const formatRelativeTime = useCallback(
    (isoString) => {
      if (!isoString) return '';
      const date = new Date(isoString);
      if (Number.isNaN(date.getTime())) return String(isoString);
      const diffMs = Date.now() - date.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      if (diffMin >= 0 && diffMin < 1) return t('time.justNow');
      if (diffMin >= 1 && diffMin < 60) return t('time.minutesAgo', { count: diffMin });
      const diffHours = Math.floor(diffMin / 60);
      if (diffHours >= 1 && diffHours < 24) return t('time.hoursAgo', { count: diffHours });
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays >= 1 && diffDays < 14) return t('time.daysAgo', { count: diffDays });
      return formatDateTime(isoString);
    },
    [formatDateTime, t],
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
      translateApiError,
      formatDateTime,
      formatRelativeTime,
    }),
    [lang, setLang, toggleLang, t, translateApiError, formatDateTime, formatRelativeTime],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
