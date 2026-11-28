import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { aliasAccent, aliasInitials } from '../utils/alias.js';
import {
  ArrowRightIcon,
  CompassIcon,
  FlagIcon,
  LockIcon,
  MapPinIcon,
  MessageSquareIcon,
  ShieldCheckIcon,
} from '../components/Icons.jsx';

const FEATURE_ICONS = [ShieldCheckIcon, CompassIcon, LockIcon, FlagIcon];
const SPRING_TAB = { type: 'spring', duration: 0.36, bounce: 0.14 };
const CARD_TILT_SPRING = { stiffness: 240, damping: 22, mass: 0.55 };
const EASE_OUT = [0.23, 1, 0.32, 1];

function InteractiveLandingCard({
  as = 'article',
  className,
  delay = 0,
  finePointer,
  reduceMotion,
  children,
}) {
  const cardRef = useRef(null);
  const spotlightRef = useRef(null);
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rawScale = useMotionValue(1);
  const rotateX = useSpring(rawRx, CARD_TILT_SPRING);
  const rotateY = useSpring(rawRy, CARD_TILT_SPRING);
  const scale = useSpring(rawScale, CARD_TILT_SPRING);

  const enabled = finePointer && !reduceMotion;
  const MotionTag = as === 'li' ? motion.li : motion.article;

  function handlePointerMove(event) {
    if (!enabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const relX = event.clientX - rect.left;
    const relY = event.clientY - rect.top;
    const nx = relX / rect.width - 0.5;
    const ny = relY / rect.height - 0.5;
    rawRy.set(nx * 10);
    rawRx.set(-ny * 9);
    rawScale.set(1.018);
    if (spotlightRef.current) {
      spotlightRef.current.style.transform = `translate3d(${relX - 130}px, ${relY - 130}px, 0)`;
    }
  }

  function handlePointerLeave() {
    rawRx.set(0);
    rawRy.set(0);
    rawScale.set(1);
  }

  return (
    <MotionTag
      ref={cardRef}
      className={`${className} interactive-card`}
      style={enabled ? { transformPerspective: 900, rotateX, rotateY, scale } : undefined}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.28, delay, ease: EASE_OUT }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <span ref={spotlightRef} className="card-spotlight" aria-hidden="true" />
      <div className="interactive-card-inner">{children}</div>
    </MotionTag>
  );
}

export default function HomePage() {
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();

  const [activeFilter, setActiveFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState('demo-1');
  const [finePointer, setFinePointer] = useState(false);

  const stageRef = useRef(null);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 150, damping: 22, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 150, damping: 22, mass: 0.6 });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    setFinePointer(window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }, []);

  const showcaseItems = t('home.showcase.items');
  const features = t('home.features');
  const steps = t('home.steps');

  const filteredItems = useMemo(() => {
    if (!Array.isArray(showcaseItems)) return [];
    if (activeFilter === 'ALL') return showcaseItems.slice(0, 3);
    return showcaseItems.filter((item) => item.category === activeFilter).slice(0, 3);
  }, [activeFilter, showcaseItems]);

  const activeItem =
    filteredItems.find((item) => item.id === selectedId) ||
    filteredItems[0] ||
    (Array.isArray(showcaseItems) ? showcaseItems[0] : null);

  function handleFilterSelect(nextFilter) {
    setActiveFilter(nextFilter);
    if (!Array.isArray(showcaseItems)) return;
    const nextList =
      nextFilter === 'ALL'
        ? showcaseItems.slice(0, 3)
        : showcaseItems.filter((item) => item.category === nextFilter).slice(0, 3);
    if (nextList.length > 0 && !nextList.some((item) => item.id === selectedId)) {
      setSelectedId(nextList[0].id);
    }
  }

  function handleStagePointerMove(event) {
    if (!finePointer || reduceMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    rawRotateY.set(px * 8.5);
    rawRotateX.set(-py * 7.5);
  }

  function handleStagePointerLeave() {
    rawRotateX.set(0);
    rawRotateY.set(0);
  }

  const enable3DTilt = finePointer && !reduceMotion;

  return (
    <div className="landing-page">
      {/* Section 1: Asymmetric Editorial Hero + Unobstructed 3D Campus Widget & 3D Interactive Showcase */}
      <section className="hero-section" aria-labelledby="hero-heading">
        <div className="hero-grid">
          <motion.div
            className="hero-copy"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: EASE_OUT }}
          >
            <span className="hero-eyebrow">
              <ShieldCheckIcon size={15} />
              <span>{t('home.eyebrow')}</span>
            </span>

            <h1 id="hero-heading" className="hero-title">
              {t('home.heroTitlePrefix')}{' '}
              <em className="serif-accent">{t('home.heroTitleAccent')}</em>{' '}
              {t('home.heroTitleSuffix')}
            </h1>

            <p className="hero-subtitle">{t('home.heroSubtitle')}</p>

            <div className="hero-cta-row">
              <Link to="/login" className="btn btn-primary btn-lg">
                <span>{t('home.primaryCta')}</span>
                <ArrowRightIcon size={17} />
              </Link>
              <Link to="/register" className="btn btn-subtle btn-lg">
                {t('home.secondaryCta')}
              </Link>
            </div>

            <p className="hero-trust-strip">{t('home.trustStrip')}</p>
          </motion.div>

          <div
            ref={stageRef}
            className="hero-3d-stage"
            onPointerMove={handleStagePointerMove}
            onPointerLeave={handleStagePointerLeave}
          >
            <motion.div
              className="app-frame hero-3d-frame"
              aria-label={t('home.showcase.addressBar')}
              style={enable3DTilt ? { rotateX, rotateY } : undefined}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.42, delay: 0.06, ease: EASE_OUT }}
            >
              <div className="app-frame-bar">
                <div className="frame-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="frame-address">{t('home.showcase.addressBar')}</span>
                <span className="frame-pill">{t('home.showcase.livePill')}</span>
              </div>

              <div className="app-frame-body">
                <div
                  className="showcase-tabs"
                  role="tablist"
                  aria-label={t('home.showcase.addressBar')}
                >
                  {[
                    { key: 'ALL', label: t('home.showcase.filterAll') },
                    { key: 'LOST_FOUND', label: t('home.showcase.filterLostFound') },
                    { key: 'STUDENT_COOPERATION', label: t('home.showcase.filterCoop') },
                  ].map((tab) => {
                    const isActive = activeFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`showcase-tab ${isActive ? 'is-active' : ''}`}
                        onClick={() => handleFilterSelect(tab.key)}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="showcase-tab-pill"
                            className="showcase-tab-bg"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                          />
                        )}
                        <span className="tab-label-text">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="showcase-list">
                  {filteredItems.map((item) => {
                    const isSelected = activeItem?.id === item.id;
                    const subtypeClass = item.subtype.toLowerCase();
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`showcase-card ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedId(item.id)}
                        aria-pressed={isSelected}
                      >
                        <div className="showcase-card-head">
                          <span className={`pill pill-subtype pill-subtype-${subtypeClass}`}>
                            {t(`subtypes.${item.subtype}`)}
                          </span>
                          <span className="showcase-card-time">{item.time}</span>
                        </div>
                        <div className="showcase-card-title">{item.title}</div>
                        <div className="showcase-card-meta">
                          <span className="showcase-card-loc">
                            <MapPinIcon size={13} />
                            <span>{item.location}</span>
                          </span>
                          <span className="showcase-card-alias">{item.alias}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeItem && (
                  <div className="showcase-chat" aria-live="polite">
                    <div className="showcase-chat-header">
                      <div className="showcase-chat-pair">
                        <span
                          className={`alias-avatar alias-avatar-sm alias-${aliasAccent(activeItem.counterpart)}`}
                          aria-hidden="true"
                        >
                          {aliasInitials(activeItem.counterpart)}
                        </span>
                        <span className="showcase-chat-names">
                          {activeItem.counterpart} → {activeItem.alias}
                        </span>
                      </div>
                      <span className="privacy-pill">
                        <LockIcon size={12} />
                        <span>{t('home.showcase.chatBadge')}</span>
                      </span>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={activeItem.id}
                        className="showcase-chat-messages"
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE_OUT }}
                      >
                        {activeItem.messages.map((msg, idx) => (
                          <div
                            key={`${activeItem.id}-${idx}`}
                            className={`showcase-bubble ${msg.mine ? 'is-mine' : 'is-theirs'}`}
                          >
                            <span className="showcase-bubble-sender">{msg.sender}</span>
                            <p>{msg.text}</p>
                          </div>
                        ))}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                )}
              </div>

              {activeItem && (
                <div className="hero-3d-float-badge" aria-hidden="true">
                  <span
                    className={`alias-avatar alias-avatar-xs alias-${aliasAccent(activeItem.alias)}`}
                  >
                    {aliasInitials(activeItem.alias)}
                  </span>
                  <div className="hero-3d-float-copy">
                    <strong>{activeItem.alias}</strong>
                    <span>{t('home.showcase.floatingPrivacy')}</span>
                  </div>
                  <LockIcon size={14} className="hero-3d-float-lock" />
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 2: 4 Student-Focused Bento Feature Cards */}
      <section className="landing-section" aria-labelledby="features-heading">
        <div className="section-header">
          <span className="section-eyebrow">{t('home.featuresEyebrow')}</span>
          <h2 id="features-heading" className="section-title">
            {t('home.featuresTitle')}
          </h2>
          <p className="section-subtitle">{t('home.featuresSubtitle')}</p>
        </div>

        <div className="bento-grid">
          {Array.isArray(features) &&
            features.map((feature, idx) => {
              const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
              return (
                <InteractiveLandingCard
                  key={feature.index}
                  as="article"
                  className="bento-card"
                  delay={idx * 0.045}
                  finePointer={finePointer}
                  reduceMotion={reduceMotion}
                >
                  <div className="bento-card-top">
                    <span className="bento-index">{feature.index}</span>
                    <span className="bento-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                  </div>
                  <h3 className="bento-title">{feature.title}</h3>
                  <p className="bento-desc">{feature.description}</p>
                </InteractiveLandingCard>
              );
            })}
        </div>
      </section>

      {/* Section 3: 3 Steps + Closing Campus CTA Band */}
      <section className="landing-section" aria-labelledby="steps-heading">
        <div className="section-header">
          <span className="section-eyebrow">{t('home.stepsEyebrow')}</span>
          <h2 id="steps-heading" className="section-title">
            {t('home.stepsTitle')}
          </h2>
        </div>

        <ol className="steps-grid">
          {Array.isArray(steps) &&
            steps.map((item, idx) => (
              <InteractiveLandingCard
                key={item.step}
                as="li"
                className="step-card"
                delay={idx * 0.05}
                finePointer={finePointer}
                reduceMotion={reduceMotion}
              >
                <span className="step-number">{item.step}</span>
                <h3 className="step-title">{item.title}</h3>
                <p className="step-desc">{item.description}</p>
              </InteractiveLandingCard>
            ))}
        </ol>

        <div className="cta-banner">
          <div className="cta-banner-copy">
            <h2 className="cta-banner-title">{t('home.ctaBanner.title')}</h2>
            <p className="cta-banner-subtitle">{t('home.ctaBanner.subtitle')}</p>
          </div>
          <div className="cta-banner-actions">
            <Link to="/register" className="btn btn-cta-solid btn-lg">
              <span>{t('home.ctaBanner.primaryCta')}</span>
              <ArrowRightIcon size={17} />
            </Link>
            <Link to="/login" className="btn btn-cta-outline btn-lg">
              <MessageSquareIcon size={16} />
              <span>{t('home.ctaBanner.secondaryCta')}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
