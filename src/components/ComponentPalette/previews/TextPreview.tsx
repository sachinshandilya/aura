import React from 'react';
import type { ComponentPreviewProps } from '../types';
import styles from './ComponentPreview.module.css';

const TextPreview: React.FC<ComponentPreviewProps> = ({
  isHovered = false,
  isDragging = false,
  disabled = false,
}) => {
  return (
    <div
      className={`${styles.preview} ${styles.textPreview} ${
        isHovered ? styles.hovered : ''
      } ${isDragging ? styles.dragging : ''} ${
        disabled ? styles.disabled : ''
      }`}
    >
      <div className={styles.previewContent}>
        <span className={styles.previewText}>Sample Text</span>
      </div>
    </div>
  );
};

export default TextPreview;
