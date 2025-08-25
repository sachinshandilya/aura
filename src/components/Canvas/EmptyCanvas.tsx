import React from 'react';
import styles from './EmptyCanvas.module.css';

const EmptyCanvas: React.FC = () => {
  return (
    <div className={styles.emptyCanvas}>
      <div className={styles.emptyContent}>
        <div className={styles.emptyIcon}>🎨</div>
        <h2 className={styles.emptyTitle}>Drop components here</h2>
        <p className={styles.emptyDescription}>
          Drag components from the palette to start building your layout
        </p>
        <div className={styles.emptyHints}>
          <div className={styles.hint}>
            <span className={styles.hintIcon}>📱</span>
            <span>Text, TextArea, Image, Button</span>
          </div>
          <div className={styles.hint}>
            <span className={styles.hintIcon}>🔄</span>
            <span>Drag & drop to reorder</span>
          </div>
          <div className={styles.hint}>
            <span className={styles.hintIcon}>⚙️</span>
            <span>Click to select & edit properties</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmptyCanvas;
