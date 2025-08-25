import React from 'react';
import styles from './DesktopFrame.module.css';

interface DesktopFrameProps {
  children: React.ReactNode;
  className?: string;
}

const DesktopFrame: React.FC<DesktopFrameProps> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`${styles.desktopFrame} ${className}`}>
      <div className={styles.browserChrome}>
        <div className={styles.windowControls}>
          <div className={`${styles.windowControl} ${styles.close}`} />
          <div className={`${styles.windowControl} ${styles.minimize}`} />
          <div className={`${styles.windowControl} ${styles.maximize}`} />
        </div>
        <div className={styles.addressBar}>
          <div className={styles.urlInput}>
            <span className={styles.urlText}>localhost:3000</span>
          </div>
        </div>
        <div className={styles.browserButtons}>
          <div className={styles.refreshButton}>
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
            >
              <path d='M23 4v6h-6' />
              <path d='M20.49 15a9 9 0 1 1-2.12-9.36L23 10' />
            </svg>
          </div>
        </div>
      </div>
      <div className={styles.viewport}>{children}</div>
    </div>
  );
};

export default DesktopFrame;
