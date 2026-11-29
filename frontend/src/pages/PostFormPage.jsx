import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createPost, getPostDetail, updatePost } from '../api/unihelpApi.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ImageIcon,
  TrashIcon,
} from '../components/Icons.jsx';

const SUBTYPES_BY_CATEGORY = {
  LOST_FOUND: ['LOST', 'FOUND'],
  STUDENT_COOPERATION: ['BOOK', 'ROOMMATE', 'OTHER'],
};

const MAX_IMAGE_BYTES = 5_000_000;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];

export default function PostFormPage({ initialValues = null, onSaved }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, translateApiError } = useLanguage();
  const fileInputRef = useRef(null);

  const editPostId = id || initialValues?.id || null;
  const isEditMode = Boolean(editPostId);

  const [category, setCategory] = useState(initialValues?.category || 'LOST_FOUND');
  const [subtype, setSubtype] = useState(initialValues?.subtype || 'LOST');
  const [title, setTitle] = useState(initialValues?.title || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [locationText, setLocationText] = useState(initialValues?.locationText || '');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(initialValues?.imageUrl || null);

  const [loadingPost, setLoadingPost] = useState(Boolean(id && !initialValues));
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!id || initialValues) return undefined;
    let active = true;

    async function loadPostForEdit() {
      setLoadingPost(true);
      setErrorMessage('');
      try {
        const detail = await getPostDetail(id);
        if (!active || !detail) return;
        const nextCategory = detail.category || 'LOST_FOUND';
        setCategory(nextCategory);
        setSubtype(detail.subtype || SUBTYPES_BY_CATEGORY[nextCategory][0]);
        setTitle(detail.title || '');
        setDescription(detail.description || '');
        setLocationText(detail.locationText || '');
        setPreviewUrl(detail.imageUrl || null);
      } catch (error) {
        if (!active) return;
        setErrorMessage(translateApiError(error.message));
      } finally {
        if (active) setLoadingPost(false);
      }
    }

    loadPostForEdit();
    return () => {
      active = false;
    };
  }, [id, initialValues, translateApiError]);

  useEffect(() => {
    if (!imageFile) return undefined;
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return undefined;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [imageFile]);

  function handleCategoryChange(nextCategory) {
    setCategory(nextCategory);
    setSubtype(SUBTYPES_BY_CATEGORY[nextCategory][0]);
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setImageFile(null);
      return;
    }
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setErrorMessage(t('postForm.imageTypeError'));
      event.target.value = '';
      setImageFile(null);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMessage(t('postForm.imageSizeError'));
      event.target.value = '';
      setImageFile(null);
      return;
    }
    setErrorMessage('');
    setImageFile(file);
  }

  function handleClearImage() {
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);

    const payload = {
      category,
      subtype,
      title: title.trim(),
      description: description.trim(),
      locationText: locationText.trim() || null,
    };

    try {
      const saved = isEditMode
        ? await updatePost(editPostId, payload, imageFile)
        : await createPost(payload, imageFile);
      setSuccessMessage(t('postForm.savedFeedback', { id: saved.id }));
      if (onSaved) {
        onSaved(saved);
      } else {
        navigate(`/posts/${saved.id}`);
      }
    } catch (error) {
      setErrorMessage(translateApiError(error.message));
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingPost) {
    return (
      <section className="panel empty-state" role="status">
        <p className="empty-state-title">{t('postForm.loadingPost')}</p>
      </section>
    );
  }

  return (
    <div className="form-page-wrap">
      <section className="panel form-panel" aria-labelledby="post-form-heading">
        <div className="form-panel-head">
          <h1 id="post-form-heading" className="page-title">
            {isEditMode ? t('postForm.editTitle') : t('postForm.createTitle')}
          </h1>
          <p className="page-subtitle">
            {isEditMode ? t('postForm.editSubtitle') : t('postForm.createSubtitle')}
          </p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="two-col-fields">
            <div className="field-group">
              <label htmlFor="post-category">{t('postForm.categoryLabel')}</label>
              <select
                id="post-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                <option value="LOST_FOUND">{t('categories.LOST_FOUND')}</option>
                <option value="STUDENT_COOPERATION">{t('categories.STUDENT_COOPERATION')}</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="post-subtype">{t('postForm.subtypeLabel')}</label>
              <select
                id="post-subtype"
                value={subtype}
                onChange={(e) => setSubtype(e.target.value)}
              >
                {SUBTYPES_BY_CATEGORY[category].map((value) => (
                  <option key={value} value={value}>
                    {t(`subtypes.${value}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="post-title">{t('postForm.titleLabel')}</label>
              <span className="char-counter">
                {t('postForm.charCount', { current: title.length, max: 100 })}
              </span>
            </div>
            <input
              id="post-title"
              type="text"
              minLength={5}
              maxLength={100}
              placeholder={t('postForm.titlePlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="post-description">{t('postForm.descriptionLabel')}</label>
              <span className="char-counter">
                {t('postForm.charCount', { current: description.length, max: 2000 })}
              </span>
            </div>
            <textarea
              id="post-description"
              rows={6}
              maxLength={2000}
              placeholder={t('postForm.descriptionPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="post-location">{t('postForm.locationLabel')}</label>
            <input
              id="post-location"
              type="text"
              maxLength={120}
              placeholder={t('postForm.locationPlaceholder')}
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="post-image">{t('postForm.imageLabel')}</label>
            <div className="upload-box">
              <div className="upload-box-controls">
                <ImageIcon size={18} />
                <input
                  ref={fileInputRef}
                  id="post-image"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleImageChange}
                />
              </div>

              {previewUrl && (
                <div className="image-preview-wrap">
                  <img
                    src={previewUrl}
                    alt={t('postForm.imagePreviewAlt')}
                    className="image-preview"
                  />
                  <button
                    type="button"
                    className="btn btn-subtle btn-sm"
                    onClick={handleClearImage}
                  >
                    <TrashIcon size={14} />
                    <span>{t('postForm.imageRemove')}</span>
                  </button>
                </div>
              )}
            </div>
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

          <div className="row-actions">
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting
                ? t('postForm.saving')
                : isEditMode
                  ? t('postForm.saveChanges')
                  : t('postForm.publishPost')}
            </button>
            <Link to="/feed" className="btn btn-subtle btn-lg">
              {t('postForm.cancel')}
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
