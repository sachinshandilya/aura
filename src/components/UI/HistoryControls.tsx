import React from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import {
  undo,
  redo,
  selectCanUndo,
  selectCanRedo,
  selectHistoryStats,
} from '@/store/slices/historySlice';
import useKeyboardShortcuts from '@/hooks/useKeyboardShortcuts';
import styles from './HistoryControls.module.css';

interface HistoryControlsProps {
  className?: string;
  showStats?: boolean;
}

export const HistoryControls: React.FC<HistoryControlsProps> = ({
  className = '',
  showStats = false,
}) => {
  const dispatch = useAppDispatch();
  const canUndo = useAppSelector(selectCanUndo);
  const canRedo = useAppSelector(selectCanRedo);
  const historyStats = useAppSelector(selectHistoryStats);

  // Get keyboard shortcuts info
  const { getUndoShortcut, getRedoShortcut } = useKeyboardShortcuts();

  const handleUndo = () => {
    if (canUndo) {
      dispatch(undo());
    }
  };

  const handleRedo = () => {
    if (canRedo) {
      dispatch(redo());
    }
  };

  return (
    <div className={`${styles.historyControls} ${className}`}>
      <div className={styles.controlsGroup}>
        <button
          className={`${styles.controlButton} ${styles.undoButton}`}
          onClick={handleUndo}
          disabled={!canUndo}
          title={`Undo (${getUndoShortcut()})`}
          aria-label={`Undo last action (${getUndoShortcut()})`}
        >
          <svg
            className={styles.icon}
            viewBox='0 0 24 24'
            fill='none'
            xmlns='http://www.w3.org/2000/svg'
          >
            <path
              d='M3 7V3H7'
              stroke='currentColor'
              strokeWidth='2'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
            <path
              d='M21 13A9 9 0 1 0 12 4L3 7'
              stroke='currentColor'
              strokeWidth='2'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
          </svg>
          <span className={styles.buttonText}>Undo</span>
        </button>

        <button
          className={`${styles.controlButton} ${styles.redoButton}`}
          onClick={handleRedo}
          disabled={!canRedo}
          title={`Redo (${getRedoShortcut()})`}
          aria-label={`Redo last undone action (${getRedoShortcut()})`}
        >
          <svg
            className={styles.icon}
            viewBox='0 0 24 24'
            fill='none'
            xmlns='http://www.w3.org/2000/svg'
          >
            <path
              d='M21 7V3H17'
              stroke='currentColor'
              strokeWidth='2'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
            <path
              d='M3 13A9 9 0 0 0 12 4L21 7'
              stroke='currentColor'
              strokeWidth='2'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
          </svg>
          <span className={styles.buttonText}>Redo</span>
        </button>
      </div>

      {showStats && (
        <div className={styles.statsGroup}>
          <div className={styles.statsItem}>
            <span className={styles.statsLabel}>History:</span>
            <span className={styles.statsValue}>
              {historyStats.futureCount}/{50}
            </span>
          </div>
          <div className={styles.statsItem}>
            <span className={styles.statsLabel}>Action:</span>
            <span className={styles.statsValue}>
              {historyStats.currentActionType.replace('canvas/', '')}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryControls;
