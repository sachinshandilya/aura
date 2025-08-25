import React from 'react';
import type { ComponentPreviewProps } from '../types';
import styles from './ComponentPreview.module.css';

const ImagePreview: React.FC<ComponentPreviewProps> = ({
  isHovered = false,
  isDragging = false,
  disabled = false,
}) => {
  return (
    <div
      className={`${styles.preview} ${styles.imagePreview} ${
        isHovered ? styles.hovered : ''
      } ${isDragging ? styles.dragging : ''} ${
        disabled ? styles.disabled : ''
      }`}
    >
      <div className={styles.previewContent}>
        <div className={styles.imagePlaceholder}>
          <div className={styles.imageIcon}>
            <svg
              width='24'
              height='24'
              viewBox='0 0 24 24'
              fill='none'
              xmlns='http://www.w3.org/2000/svg'
            >
              <rect
                x='3'
                y='3'
                width='18'
                height='18'
                rx='2'
                stroke='currentColor'
                strokeWidth='2'
              />
              <circle cx='8.5' cy='8.5' r='1.5' fill='currentColor' />
              <path
                d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            </svg>
          </div>
          <span className={styles.previewText}>Image</span>
        </div>
      </div>
    </div>
  );
};

export default ImagePreview;
