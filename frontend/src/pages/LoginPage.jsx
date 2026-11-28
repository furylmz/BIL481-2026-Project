import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { login } from '../api/unihelpApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { AlertTriangleIcon, ArrowRightIcon, CheckCircleIcon, ShieldCheckIcon } from '../components/Icons.jsx';

export default function LoginPage({ onLoginSuccess }) {
  const { t, translateApiError } = useLanguage();
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const asidePoints = t('auth.asidePoints');

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const account = await login({ email: email.trim(), password });
      loginSuccess(account);
      setSuccessMessage(t('auth.signedInAs', { alias: account.displayAlias }));
      onLoginSuccess?.(account);
      const destination = location.state?.from?.pathname || '/feed';
      navigate(destination, { replace: true });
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

      <section className="auth-card" aria-labelledby="login-heading">
        <div className="auth-card-head">
          <h1 id="login-heading" className="page-title">
            {t('auth.loginTitle')}
          </h1>
          <p className="page-subtitle">{t('auth.loginSubtitle')}</p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="field-group">
            <label htmlFor="login-email">{t('auth.emailLabel')}</label>
            <input
              id="login-email"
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
            <label htmlFor="login-password">{t('auth.passwordLabel')}</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              maxLength={72}
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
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
              <span>{submitting ? t('auth.loggingIn') : t('auth.loginSubmit')}</span>
              <ArrowRightIcon size={16} />
            </button>
          </div>
        </form>

        <p className="auth-switch">
          {t('auth.needAccount')}{' '}
          <Link to="/register" className="text-link">
            {t('auth.goToRegister')}
          </Link>
        </p>
      </section>
    </div>
  );
}
