import React, { useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectPreviewMode,
  selectIsPreviewActive,
  selectDeviceOrientation,
  selectShowDeviceFrame,
  setPreviewMode,
  togglePreviewActive,
  toggleDeviceOrientation,
  toggleDeviceFrame,
} from '@/store/slices/uiSlice';
import { supportsOrientationChange } from '@/utils/responsiveScaling';
import type { PreviewMode } from '@/store/types';
import styles from './PreviewControls.module.css';

interface PreviewControlsProps {
  className?: string;
}

const PreviewControls: React.FC<PreviewControlsProps> = ({
  className = '',
}) => {
  const dispatch = useDispatch();
  const previewMode = useSelector(selectPreviewMode);
  const isPreviewActive = useSelector(selectIsPreviewActive);
  const deviceOrientation = useSelector(selectDeviceOrientation);
  const showDeviceFrame = useSelector(selectShowDeviceFrame);
  const previewControlsRef = useRef<HTMLDivElement>(null);

  const handleModeChange = (mode: PreviewMode) => {
    dispatch(setPreviewMode(mode));
  };

  const handlePreviewToggle = () => {
    dispatch(togglePreviewActive());
  };

  const handleOrientationToggle = () => {
    dispatch(toggleDeviceOrientation());
  };

  const handleFrameToggle = () => {
    dispatch(toggleDeviceFrame());
  };

  const controlsClasses = [
    styles.previewControls,
    isPreviewActive ? styles.previewActive : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={previewControlsRef} className={controlsClasses}>
      {/* Main preview toggle */}
      <button
        className={`${styles.controlButton} ${styles.previewButton} ${
          isPreviewActive ? styles.active : ''
        }`}
        onClick={handlePreviewToggle}
        title={`${isPreviewActive ? 'Exit' : 'Enter'} Preview Mode (Ctrl+P)`}
      >
        <svg
          width='18'
          height='18'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
        >
          <path d='M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z' />
          <circle cx='12' cy='12' r='3' />
        </svg>
        {isPreviewActive ? 'Exit Preview' : 'Preview'}
      </button>

      {/* Device mode buttons - only show in preview mode */}
      {isPreviewActive && (
        <div className={styles.modeButtons}>
          <button
            className={`${styles.modeButton} ${previewMode === 'desktop' ? styles.active : ''}`}
            onClick={() => handleModeChange('desktop')}
            title='Desktop View'
          >
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
            >
              <rect x='2' y='4' width='20' height='12' rx='2' />
              <path d='M2 16h20' />
              <path d='M8 20h8' />
            </svg>
            <span className={styles.modeLabel}>Desktop</span>
          </button>
          <button
            className={`${styles.modeButton} ${previewMode === 'tablet' ? styles.active : ''}`}
            onClick={() => handleModeChange('tablet')}
            title='Tablet View'
          >
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
            >
              <rect x='5' y='2' width='14' height='20' rx='2' />
              <path d='M12 18h.01' />
            </svg>
            <span className={styles.modeLabel}>Tablet</span>
          </button>
          <button
            className={`${styles.modeButton} ${previewMode === 'mobile' ? styles.active : ''}`}
            onClick={() => handleModeChange('mobile')}
            title='Mobile View'
          >
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
            >
              <rect x='7' y='2' width='10' height='20' rx='2' />
              <path d='M12 18h.01' />
            </svg>
            <span className={styles.modeLabel}>Mobile</span>
          </button>
        </div>
      )}

      {/* Quick actions - only show in preview mode */}
      {isPreviewActive && supportsOrientationChange(previewMode) && (
        <button
          className={`${styles.controlButton} ${styles.quickActionButton} ${
            deviceOrientation === 'landscape' ? styles.active : ''
          }`}
          onClick={handleOrientationToggle}
          title={`Switch to ${deviceOrientation === 'portrait' ? 'Landscape' : 'Portrait'}`}
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
          >
            {deviceOrientation === 'portrait' ? (
              <rect x='6' y='2' width='12' height='16' rx='2' />
            ) : (
              <rect x='2' y='6' width='16' height='12' rx='2' />
            )}
          </svg>
        </button>
      )}

      {isPreviewActive && (
        <button
          className={`${styles.controlButton} ${styles.quickActionButton} ${
            showDeviceFrame ? styles.active : ''
          }`}
          onClick={handleFrameToggle}
          title={`${showDeviceFrame ? 'Hide' : 'Show'} Device Frame`}
        >
          <svg
            width='16'
            height='16'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
          >
            <rect x='2' y='2' width='20' height='20' rx='2' />
            <rect x='4' y='4' width='16' height='16' rx='1' />
          </svg>
        </button>
      )}
    </div>
  );
};

export default PreviewControls;
