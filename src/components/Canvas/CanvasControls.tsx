import React, { memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearCanvas } from '@/store/slices/canvasSlice';
import { selectComponentStats } from '@/store/selectors';
import styles from './CanvasControls.module.css';

const CanvasControls: React.FC = memo(() => {
  const dispatch = useDispatch();
  const componentStats = useSelector(selectComponentStats);

  const handleClearCanvas = () => {
    if (componentStats.total === 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to clear all ${componentStats.total} components? This action cannot be undone.`
    );

    if (confirmed) {
      dispatch(clearCanvas());
    }
  };

  return (
    <div className={styles.canvasControls}>
      <div className={styles.statsSection}>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Components:</span>
          <span className={styles.statValue}>{componentStats.total}</span>
        </div>
        <div className={styles.typeStats}>
          {Object.entries(componentStats.byType).map(([type, count]) => (
            <div key={type} className={styles.typeStat}>
              <span className={styles.typeLabel}>{type}:</span>
              <span className={styles.typeValue}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.actionsSection}>
        <button
          className={styles.clearButton}
          onClick={handleClearCanvas}
          disabled={componentStats.total === 0}
          title={
            componentStats.total === 0
              ? 'No components to clear'
              : 'Clear all components'
          }
        >
          🗑️ Clear All
        </button>

        {/* Placeholder for future controls */}
        <div className={styles.futureControls}>
          <button className={styles.controlButton} disabled title='Coming soon'>
            🔍 Zoom
          </button>
          <button className={styles.controlButton} disabled title='Coming soon'>
            📐 Grid
          </button>
          <button className={styles.controlButton} disabled title='Coming soon'>
            📏 Rulers
          </button>
        </div>
      </div>

      <div className={styles.boundariesIndicator}>
        <div className={styles.boundaryLabel}>Canvas Boundaries</div>
        <div className={styles.boundaryInfo}>
          <span>Width: 60% of viewport</span>
          <span>Min Height: 600px</span>
        </div>
      </div>
    </div>
  );
});

CanvasControls.displayName = 'CanvasControls';

export default CanvasControls;
