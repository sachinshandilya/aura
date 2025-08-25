import React, { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectZoomLevel,
  setZoomLevel,
  resetZoom,
} from '@/store/slices/uiSlice';
import { getNextZoomLevel } from '@/utils/responsiveScaling';
import styles from './ZoomControls.module.css';

interface ZoomControlsProps {
  className?: string;
}

const ZoomControls: React.FC<ZoomControlsProps> = ({ className = '' }) => {
  const dispatch = useDispatch();
  const zoomLevel = useSelector(selectZoomLevel);

  const handleZoomIn = useCallback(() => {
    const nextLevel = getNextZoomLevel(zoomLevel, 'in');
    dispatch(setZoomLevel(nextLevel));
  }, [dispatch, zoomLevel]);

  const handleZoomOut = useCallback(() => {
    const nextLevel = getNextZoomLevel(zoomLevel, 'out');
    dispatch(setZoomLevel(nextLevel));
  }, [dispatch, zoomLevel]);

  const handleReset = useCallback(() => {
    dispatch(resetZoom());
  }, [dispatch]);

  const handleSliderChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const newZoom = parseInt(event.target.value, 10);
      dispatch(setZoomLevel(newZoom));
    },
    [dispatch]
  );

  const handleFitToScreen = useCallback(() => {
    // This would ideally calculate based on container size
    // For now, we'll use a reasonable default
    dispatch(setZoomLevel(75));
  }, [dispatch]);

  // Predefined zoom levels
  const zoomLevels = [25, 50, 75, 100, 125, 150, 175, 200];

  const handlePresetZoom = useCallback(
    (level: number) => {
      dispatch(setZoomLevel(level));
    },
    [dispatch]
  );

  const controlsClasses = [styles.zoomControls, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={controlsClasses}>
      <div className={styles.zoomGroup}>
        {/* Zoom out button */}
        <button
          className={`${styles.zoomButton} ${zoomLevel <= 25 ? styles.disabled : ''}`}
          onClick={handleZoomOut}
          disabled={zoomLevel <= 25}
          title='Zoom Out (-)'
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
          >
            <circle cx='11' cy='11' r='8' />
            <path d='M8 11h6' />
          </svg>
        </button>

        {/* Zoom level display */}
        <div className={styles.zoomDisplay}>
          <span className={styles.zoomValue}>{zoomLevel}%</span>
        </div>

        {/* Zoom in button */}
        <button
          className={`${styles.zoomButton} ${zoomLevel >= 200 ? styles.disabled : ''}`}
          onClick={handleZoomIn}
          disabled={zoomLevel >= 200}
          title='Zoom In (+)'
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
          >
            <circle cx='11' cy='11' r='8' />
            <path d='M11 8v6' />
            <path d='M8 11h6' />
          </svg>
        </button>
      </div>

      {/* Zoom slider */}
      <div className={styles.sliderGroup}>
        <input
          type='range'
          min='25'
          max='200'
          step='25'
          value={zoomLevel}
          onChange={handleSliderChange}
          className={styles.zoomSlider}
          title={`Zoom: ${zoomLevel}%`}
        />
      </div>

      {/* Quick action buttons */}
      <div className={styles.actionGroup}>
        {/* Reset to 100% */}
        <button
          className={`${styles.actionButton} ${zoomLevel === 100 ? styles.active : ''}`}
          onClick={handleReset}
          title='Reset Zoom (0)'
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
          >
            <path d='M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' />
            <path d='M3 3v5h5' />
          </svg>
          100%
        </button>

        {/* Fit to screen */}
        <button
          className={styles.actionButton}
          onClick={handleFitToScreen}
          title='Fit to Screen'
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
          >
            <path d='M8 3H5a2 2 0 0 0-2 2v3' />
            <path d='M21 8V5a2 2 0 0 0-2-2h-3' />
            <path d='M3 16v3a2 2 0 0 0 2 2h3' />
            <path d='M16 21h3a2 2 0 0 0 2-2v-3' />
          </svg>
          Fit
        </button>
      </div>

      {/* Preset zoom levels dropdown */}
      <div className={styles.presetsGroup}>
        <select
          value={zoomLevel}
          onChange={e => handlePresetZoom(parseInt(e.target.value, 10))}
          className={styles.presetSelect}
          title='Zoom Presets'
        >
          {zoomLevels.map(level => (
            <option key={level} value={level}>
              {level}%
            </option>
          ))}
        </select>
      </div>

      {/* Keyboard shortcuts hint */}
      <div className={styles.shortcutsHint}>
        <div className={styles.shortcut}>
          <kbd>+</kbd> Zoom In
        </div>
        <div className={styles.shortcut}>
          <kbd>-</kbd> Zoom Out
        </div>
        <div className={styles.shortcut}>
          <kbd>0</kbd> Reset
        </div>
      </div>
    </div>
  );
};

export default ZoomControls;
