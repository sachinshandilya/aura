import React from 'react';
import type { DeviceOrientation } from '@/store/types';
import styles from './TabletFrame.module.css';

interface TabletFrameProps {
  children: React.ReactNode;
  orientation?: DeviceOrientation;
  className?: string;
}

const TabletFrame: React.FC<TabletFrameProps> = ({
  children,
  orientation = 'portrait',
  className = '',
}) => {
  const frameClasses = [styles.tabletFrame, styles[orientation], className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={frameClasses}>
      <div className={styles.deviceBezel}>
        {/* Home indicator for iPad-style design */}
        <div className={styles.homeIndicator} />

        {/* Camera (front-facing) */}
        <div className={styles.camera} />

        {/* Viewport content */}
        <div className={styles.viewport}>{children}</div>

        {/* Volume buttons */}
        <div className={styles.volumeButtons}>
          <div className={`${styles.volumeButton} ${styles.volumeUp}`} />
          <div className={`${styles.volumeButton} ${styles.volumeDown}`} />
        </div>

        {/* Power button */}
        <div className={styles.powerButton} />
      </div>
    </div>
  );
};

export default TabletFrame;
