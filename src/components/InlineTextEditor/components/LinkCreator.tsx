import React, { useState, useRef, useEffect } from 'react';
import styles from './LinkCreator.module.css';

interface LinkCreatorProps {
  selectedText: string;
  existingUrl?: string;
  onLinkCreate: (url: string, text?: string) => void;
  onClose: () => void;
}

export const LinkCreator: React.FC<LinkCreatorProps> = ({
  selectedText,
  existingUrl = '',
  onLinkCreate,
  onClose,
}) => {
  const [url, setUrl] = useState(existingUrl);
  const [text, setText] = useState(selectedText);
  const [isValidUrl, setIsValidUrl] = useState(!!existingUrl);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Focus URL input on mount
  useEffect(() => {
    urlInputRef.current?.focus();
  }, []);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Handle URL validation
  useEffect(() => {
    if (!url.trim()) {
      setIsValidUrl(false);
      return;
    }

    const isValid = validateUrl(url.trim());
    setIsValidUrl(isValid);
  }, [url]);

  const validateUrl = (urlString: string): boolean => {
    try {
      // Handle relative URLs
      if (
        urlString.startsWith('/') ||
        urlString.startsWith('#') ||
        urlString.startsWith('?')
      ) {
        return true;
      }

      // Handle protocol-relative URLs
      if (urlString.startsWith('//')) {
        return true;
      }

      // Handle absolute URLs
      if (urlString.includes('://')) {
        const urlObj = new URL(urlString);
        const allowedProtocols = ['http:', 'https:', 'mailto:', 'tel:'];
        return allowedProtocols.includes(urlObj.protocol);
      }

      // Handle domain names without protocol
      if (urlString.includes('.') && !urlString.includes(' ')) {
        return true;
      }

      // Handle email addresses
      if (urlString.includes('@') && !urlString.includes(' ')) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(urlString);
      }

      // Handle phone numbers
      if (urlString.match(/^\+?[\d\s-()]+$/)) {
        return urlString.replace(/\D/g, '').length >= 7;
      }

      return false;
    } catch {
      return false;
    }
  };

  const normalizeUrl = (urlString: string): string => {
    const trimmed = urlString.trim();

    // Return as-is for relative URLs
    if (
      trimmed.startsWith('/') ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('?')
    ) {
      return trimmed;
    }

    // Add https for protocol-relative URLs
    if (trimmed.startsWith('//')) {
      return `https:${trimmed}`;
    }

    // Return as-is if already has protocol
    if (trimmed.includes('://')) {
      return trimmed;
    }

    // Handle email addresses
    if (trimmed.includes('@') && !trimmed.includes(' ')) {
      return `mailto:${trimmed}`;
    }

    // Handle phone numbers
    if (trimmed.match(/^\+?[\d\s-()]+$/)) {
      const phoneNumber = trimmed.replace(/\D/g, '');
      return `tel:${phoneNumber}`;
    }

    // Add https for domain names
    if (trimmed.includes('.') && !trimmed.includes(' ')) {
      return `https://${trimmed}`;
    }

    return trimmed;
  };

  const handleUrlChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUrl(event.target.value);
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setText(event.target.value);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!isValidUrl || !url.trim()) {
      return;
    }

    const normalizedUrl = normalizeUrl(url);
    const linkText = text.trim() || url.trim();

    onLinkCreate(normalizedUrl, linkText);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    } else if (
      event.key === 'Enter' &&
      event.currentTarget.tagName === 'INPUT'
    ) {
      event.preventDefault();
      if (isValidUrl) {
        handleSubmit(event);
      }
    }
  };

  const getUrlPreview = (): string => {
    if (!url.trim()) return '';
    return normalizeUrl(url);
  };

  const getUrlType = (): string => {
    const trimmed = url.trim();

    if (trimmed.includes('@')) return 'Email';
    if (trimmed.match(/^\+?[\d\s-()]+$/)) return 'Phone';
    if (trimmed.startsWith('/') || trimmed.startsWith('#'))
      return 'Internal Link';
    if (trimmed.includes('://') || trimmed.includes('.')) return 'Website';

    return 'URL';
  };

  const urlPreview = getUrlPreview();
  const urlType = getUrlType();

  return (
    <div ref={containerRef} className={styles.linkCreator}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          {existingUrl ? 'Edit Link' : 'Create Link'}
        </h3>
        <button
          type='button'
          className={styles.closeButton}
          onClick={onClose}
          aria-label='Close link creator'
        >
          <svg width='14' height='14' viewBox='0 0 14 14' fill='none'>
            <path
              d='M10.5 3.5L3.5 10.5M3.5 3.5l7 7'
              stroke='currentColor'
              strokeWidth='1.5'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
          </svg>
        </button>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor='link-url' className={styles.label}>
            URL *
          </label>
          <input
            ref={urlInputRef}
            id='link-url'
            type='text'
            value={url}
            onChange={handleUrlChange}
            onKeyDown={handleKeyDown}
            className={`${styles.input} ${!isValidUrl && url ? styles.invalid : ''}`}
            placeholder='https://example.com or email@domain.com'
            autoComplete='url'
            spellCheck={false}
          />
          {url && !isValidUrl && (
            <div className={styles.error}>
              Please enter a valid URL, email address, or phone number
            </div>
          )}
          {url && isValidUrl && urlPreview !== url && (
            <div className={styles.preview}>
              <span className={styles.previewLabel}>{urlType}:</span>
              <span className={styles.previewUrl}>{urlPreview}</span>
            </div>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor='link-text' className={styles.label}>
            Display Text
          </label>
          <input
            id='link-text'
            type='text'
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            className={styles.input}
            placeholder='Link text (optional)'
            autoComplete='off'
          />
          <div className={styles.hint}>
            Leave empty to use the URL as display text
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type='button'
            className={styles.cancelButton}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type='submit'
            className={styles.createButton}
            disabled={!isValidUrl || !url.trim()}
          >
            {existingUrl ? 'Update Link' : 'Create Link'}
          </button>
        </div>
      </form>

      {/* Quick suggestions */}
      {!url && (
        <div className={styles.suggestions}>
          <div className={styles.suggestionsTitle}>Quick Examples:</div>
          <div className={styles.suggestionsList}>
            <button
              type='button'
              className={styles.suggestion}
              onClick={() => setUrl('https://')}
            >
              Website
            </button>
            <button
              type='button'
              className={styles.suggestion}
              onClick={() => setUrl('mailto:')}
            >
              Email
            </button>
            <button
              type='button'
              className={styles.suggestion}
              onClick={() => setUrl('tel:')}
            >
              Phone
            </button>
            <button
              type='button'
              className={styles.suggestion}
              onClick={() => setUrl('/')}
            >
              Internal
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
