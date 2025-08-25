import React from 'react';
import type { ComponentPreviewProps } from '../types';
import styles from './ComponentPreview.module.css';

const TextAreaPreview: React.FC<ComponentPreviewProps> = ({
  isHovered = false,
  isDragging = false,
  disabled = false,
}) => {
  return (
    <div
      className={`${styles.preview} ${styles.textAreaPreview} ${
        isHovered ? styles.hovered : ''
      } ${isDragging ? styles.dragging : ''} ${
        disabled ? styles.disabled : ''
      }`}
    >
      <div className={styles.previewContent}>
        <div className={styles.textAreaPlaceholder}>
          <span className={styles.previewText}>Enter text here...</span>
          <div className={styles.textAreaLines}>
            <div className={styles.line}></div>
            <div className={styles.line}></div>
            <div className={styles.line}></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TextAreaPreview;
