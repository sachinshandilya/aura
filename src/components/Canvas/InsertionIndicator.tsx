import React, { useEffect, useRef, memo } from 'react';
import styles from './InsertionIndicator.module.css';

interface InsertionIndicatorProps {
  position: { x: number; y: number } | null;
  isVisible: boolean;
  isValidDrop: boolean;
  insertionText?: string;
  orientation?: 'horizontal' | 'vertical';
  nestingLevel?: number;
}

const InsertionIndicator: React.FC<InsertionIndicatorProps> = memo(
  ({
    position,
    isVisible,
    isValidDrop,
    insertionText,
    orientation = 'horizontal',
    nestingLevel = 0,
  }) => {
    const indicatorRef = useRef<HTMLDivElement>(null);
    const lineRef = useRef<HTMLDivElement>(null);

    // Update indicator position
    useEffect(() => {
      if (indicatorRef.current && position && isVisible) {
        const indicator = indicatorRef.current;

        // Position the indicator
        indicator.style.left = `${position.x}px`;
        indicator.style.top = `${position.y}px`;
        indicator.style.opacity = '1';
        indicator.style.visibility = 'visible';
      } else if (indicatorRef.current) {
        indicatorRef.current.style.opacity = '0';
        indicatorRef.current.style.visibility = 'hidden';
      }
    }, [position, isVisible]);

    // Handle line animation
    useEffect(() => {
      if (lineRef.current && isVisible) {
        if (isValidDrop) {
          lineRef.current.classList.add(styles.validDrop);
          lineRef.current.classList.remove(styles.invalidDrop);
        } else {
          lineRef.current.classList.add(styles.invalidDrop);
          lineRef.current.classList.remove(styles.validDrop);
        }
      }
    }, [isVisible, isValidDrop]);

    if (!isVisible || !position) {
      return null;
    }

    const indicatorClasses = [
      styles.insertionIndicator,
      orientation === 'vertical' ? styles.vertical : styles.horizontal,
      isValidDrop ? styles.valid : styles.invalid,
      `nesting-${nestingLevel}`,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        ref={indicatorRef}
        className={indicatorClasses}
        data-testid='insertion-indicator'
        style={
          {
            position: 'fixed',
            pointerEvents: 'none',
            zIndex: 1000,
            visibility: 'hidden',
            opacity: 0,
            transition: 'all 0.2s ease',
            '--nesting-level': nestingLevel,
          } as React.CSSProperties
        }
      >
        {/* Main insertion line */}
        <div
          ref={lineRef}
          className={styles.insertionLine}
          data-orientation={orientation}
        >
          {/* Left/Top dot */}
          <div className={styles.insertionDot} data-position='start' />

          {/* Insertion text */}
          {insertionText && (
            <div className={styles.insertionText}>{insertionText}</div>
          )}

          {/* Right/Bottom dot */}
          <div className={styles.insertionDot} data-position='end' />
        </div>

        {/* Nesting indicator lines */}
        {nestingLevel > 0 && (
          <div className={styles.nestingIndicators}>
            {Array.from({ length: nestingLevel }, (_, index) => (
              <div
                key={index}
                className={styles.nestingLine}
                style={{
                  left: `${-24 * (nestingLevel - index)}px`,
                }}
              />
            ))}
          </div>
        )}

        {/* Validation indicator */}
        <div className={styles.validationIndicator}>
          {isValidDrop ? (
            <span className={styles.validIcon}>✓</span>
          ) : (
            <span className={styles.invalidIcon}>✕</span>
          )}
        </div>
      </div>
    );
  }
);

InsertionIndicator.displayName = 'InsertionIndicator';

export default InsertionIndicator;
