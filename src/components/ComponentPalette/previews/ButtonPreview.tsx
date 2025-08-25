import React from 'react';
import type { ComponentPreviewProps } from '../types';
import styles from './ComponentPreview.module.css';

const ButtonPreview: React.FC<ComponentPreviewProps> = ({
  isHovered = false,
  isDragging = false,
  disabled = false,
}) => {
  return (
    <div
      className={`${styles.preview} ${styles.buttonPreview} ${
        isHovered ? styles.hovered : ''
      } ${isDragging ? styles.dragging : ''} ${
        disabled ? styles.disabled : ''
      }`}
    >
      <div className={styles.previewContent}>
        <div className={styles.buttonPlaceholder}>
          <span className={styles.previewText}>Click me</span>
        </div>
      </div>
    </div>
  );
};

export default ButtonPreview;
