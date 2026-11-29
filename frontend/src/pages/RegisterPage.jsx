import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { register, verifyEmail } from '../api/unihelpApi.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
} from '../components/Icons.jsx';

export default function RegisterPage({ onRegistered }) {
  const { t, translateApiError } = useLanguage();
  const [searchParams] = useSearchParams();
  const verificationToken = searchParams.get('token');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const asidePoints = t('auth.asidePoints');

  const hasValidLength = password.length >= 8 && password.length <= 72;
  const hasUppercase = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);

  async function handleRegister(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const response = await register({ email: email.trim(), password });
      setSuccessMessage(response?.message || t('auth.registerSuccessFallback'));
      onRegistered?.(response);
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyToken() {
    if (!verificationToken) return;
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const response = await verifyEmail(verificationToken);
      setSuccessMessage(response?.message || t('auth.verifySuccessFallback'));
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-aside" aria-label={t('auth.asideEyebrow')}>
        <span className="auth-aside-eyebrow">
          <ShieldCheckIcon size={16} />
          <span>{t('auth.asideEyebrow')}</span>
        </span>
        <h2 className="auth-aside-title">{t('auth.asideTitle')}</h2>
        <p className="auth-aside-subtitle">{t('auth.asideSubtitle')}</p>
        <ul className="auth-aside-list">
          {Array.isArray(asidePoints) &&
            asidePoints.map((point) => (
              <li key={point}>
                <CheckCircleIcon size={16} />
                <span>{point}</span>
              </li>
            ))}
        </ul>
      </aside>

      {verificationToken ? (
        <section className="auth-card" aria-labelledby="verify-heading">
          <div className="auth-card-head">
            <h1 id="verify-heading" className="page-title">
              {t('auth.verifyTitle')}
            </h1>
            <p className="page-subtitle">{t('auth.verifySubtitle')}</p>
          </div>

          {errorMessage && (
            <div className="alert alert-danger" role="alert">
              <AlertTriangleIcon size={17} />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="alert alert-success" role="status">
              <CheckCircleIcon size={17} />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="row-actions" style={{ marginTop: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleVerifyToken}
              disabled={submitting}
            >
              <span>{submitting ? t('auth.verifying') : t('auth.verifyButton')}</span>
              <ArrowRightIcon size={16} />
            </button>
            <Link to="/login" className="btn btn-subtle btn-lg">
              {t('auth.proceedToLogin')}
            </Link>
          </div>
        </section>
      ) : (
        <section className="auth-card" aria-labelledby="register-heading">
          <div className="auth-card-head">
            <h1 id="register-heading" className="page-title">
              {t('auth.registerTitle')}
            </h1>
            <p className="page-subtitle">{t('auth.registerSubtitle')}</p>
          </div>

          <form className="form-stack" onSubmit={handleRegister}>
            <div className="field-group">
              <label htmlFor="register-email">{t('auth.emailLabel')}</label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="register-password">{t('auth.registerPasswordLabel')}</label>
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                pattern="^(?=.*[A-Z])(?=.*\d).+$"
                placeholder={t('auth.registerPasswordPlaceholder')}
                aria-describedby="register-password-rules"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <ul id="register-password-rules" className="password-checklist">
                <li className={hasValidLength ? 'is-met' : ''}>
                  <CheckCircleIcon size={14} />
                  <span>{t('auth.passwordChecks.length')}</span>
                </li>
                <li className={hasUppercase ? 'is-met' : ''}>
                  <CheckCircleIcon size={14} />
                  <span>{t('auth.passwordChecks.uppercase')}</span>
                </li>
                <li className={hasDigit ? 'is-met' : ''}>
                  <CheckCircleIcon size={14} />
                  <span>{t('auth.passwordChecks.digit')}</span>
                </li>
              </ul>
            </div>

            {errorMessage && (
              <div className="alert alert-danger" role="alert">
                <AlertTriangleIcon size={17} />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="alert alert-success" role="status">
                <CheckCircleIcon size={17} />
                <span>{successMessage}</span>
              </div>
            )}

            <div className="auth-actions">
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                <span>{submitting ? t('auth.registering') : t('auth.registerSubmit')}</span>
                <ArrowRightIcon size={16} />
              </button>
              <p className="auth-legal-note">
                {t('auth.registerLegalPrefix')}{' '}
                <Link to="/terms" className="text-link">
                  {t('auth.registerLegalTerms')}
                </Link>{' '}
                {t('auth.registerLegalAnd')}{' '}
                <Link to="/privacy" className="text-link">
                  {t('auth.registerLegalPrivacy')}
                </Link>
                {t('auth.registerLegalSuffix').startsWith('.')
                  ? t('auth.registerLegalSuffix')
                  : ` ${t('auth.registerLegalSuffix')}`}
              </p>
            </div>
          </form>

          <p className="auth-switch">
            {t('auth.alreadyHaveAccount')}{' '}
            <Link to="/login" className="text-link">
              {t('auth.goToLogin')}
            </Link>
          </p>
        </section>
      )}
    </div>
  );
}
