import React from 'react';
import type { DeviceOrientation } from '@/store/types';
import styles from './MobileFrame.module.css';

interface MobileFrameProps {
  children: React.ReactNode;
  orientation?: DeviceOrientation;
  className?: string;
}

const MobileFrame: React.FC<MobileFrameProps> = ({
  children,
  orientation = 'portrait',
  className = '',
}) => {
  const frameClasses = [styles.mobileFrame, styles[orientation], className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={frameClasses}>
      <div className={styles.deviceBezel}>
        {/* Notch area */}
        <div className={styles.notch}>
          <div className={styles.speaker} />
          <div className={styles.camera} />
        </div>

        {/* Status bar simulation */}
        <div className={styles.statusBar}>
          <div className={styles.statusLeft}>
            <span className={styles.time}>9:41</span>
          </div>
          <div className={styles.statusRight}>
            <div className={styles.signal} />
            <div className={styles.wifi} />
            <div className={styles.battery} />
          </div>
        </div>

        {/* Viewport content */}
        <div className={styles.viewport}>{children}</div>

        {/* Home indicator */}
        <div className={styles.homeIndicator} />

        {/* Side buttons */}
        <div className={styles.sideButtons}>
          <div className={styles.muteSwitch} />
          <div className={`${styles.volumeButton} ${styles.volumeUp}`} />
          <div className={`${styles.volumeButton} ${styles.volumeDown}`} />
        </div>

        {/* Power button */}
        <div className={styles.powerButton} />
      </div>
    </div>
  );
};

export default MobileFrame;
