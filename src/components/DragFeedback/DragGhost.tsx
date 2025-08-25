import React, { useEffect, useRef, memo } from 'react';
import type { ComponentType, Component } from '@/store/types';
import styles from './DragGhost.module.css';

interface DragGhostProps {
  componentType: ComponentType;
  component?: Component;
  position: { x: number; y: number };
  isVisible: boolean;
  isDragging: boolean;
}

const DragGhost: React.FC<DragGhostProps> = memo(
  ({ componentType, component, position, isVisible, isDragging }) => {
    const ghostRef = useRef<HTMLDivElement>(null);

    // Update ghost position with smooth animation
    useEffect(() => {
      if (ghostRef.current && isVisible) {
        const ghost = ghostRef.current;
        const offsetX = -60; // Half of typical ghost width
        const offsetY = -20; // Offset above cursor

        // Use transform3d for hardware acceleration
        ghost.style.transform = `translate3d(${position.x + offsetX}px, ${position.y + offsetY}px, 0)`;
        ghost.style.visibility = 'visible';
        ghost.style.opacity = '0.8';
      } else if (ghostRef.current) {
        ghostRef.current.style.visibility = 'hidden';
        ghostRef.current.style.opacity = '0';
      }
    }, [position, isVisible]);

    // Handle ghost fade in/out
    useEffect(() => {
      if (ghostRef.current) {
        if (isDragging && isVisible) {
          ghostRef.current.classList.add(styles.dragging);
        } else {
          ghostRef.current.classList.remove(styles.dragging);
        }
      }
    }, [isDragging, isVisible]);

    const renderGhostContent = () => {
      switch (componentType) {
        case 'Text':
          return (
            <div className={styles.ghostContent}>
              <div className={styles.ghostHeader}>
                <span className={styles.ghostIcon}>📝</span>
                <span className={styles.ghostTitle}>Text</span>
              </div>
              <div className={styles.ghostPreview}>
                {(component?.properties as any)?.content || 'Sample Text'}
              </div>
            </div>
          );

        case 'TextArea':
          return (
            <div className={styles.ghostContent}>
              <div className={styles.ghostHeader}>
                <span className={styles.ghostIcon}>📄</span>
                <span className={styles.ghostTitle}>Text Area</span>
              </div>
              <div className={`${styles.ghostPreview} ${styles.textArea}`}>
                {(component?.properties as any)?.content ||
                  'Text area content...'}
              </div>
            </div>
          );

        case 'Image':
          return (
            <div className={styles.ghostContent}>
              <div className={styles.ghostHeader}>
                <span className={styles.ghostIcon}>🖼️</span>
                <span className={styles.ghostTitle}>Image</span>
              </div>
              <div className={`${styles.ghostPreview} ${styles.image}`}>
                {(component?.properties as any)?.src ? (
                  <img
                    src={(component?.properties as any)?.src}
                    alt={(component?.properties as any)?.alt || 'Image'}
                    className={styles.ghostImage}
                  />
                ) : (
                  <div className={styles.imagePlaceholder}>
                    📷 Image Preview
                  </div>
                )}
              </div>
            </div>
          );

        case 'Button':
          return (
            <div className={styles.ghostContent}>
              <div className={styles.ghostHeader}>
                <span className={styles.ghostIcon}>🔘</span>
                <span className={styles.ghostTitle}>Button</span>
              </div>
              <div className={`${styles.ghostPreview} ${styles.button}`}>
                {(component?.properties as any)?.content || 'Button'}
                {(component?.properties as any)?.url && (
                  <span className={styles.urlIndicator}>🔗</span>
                )}
              </div>
            </div>
          );

        default:
          return (
            <div className={styles.ghostContent}>
              <div className={styles.ghostHeader}>
                <span className={styles.ghostIcon}>❓</span>
                <span className={styles.ghostTitle}>Component</span>
              </div>
              <div className={styles.ghostPreview}>Unknown component type</div>
            </div>
          );
      }
    };

    if (!isVisible) {
      return null;
    }

    return (
      <div
        ref={ghostRef}
        className={`${styles.dragGhost} ${isDragging ? styles.dragging : ''}`}
        data-component-type={componentType}
        style={{
          position: 'fixed',
          pointerEvents: 'none',
          zIndex: 9999,
          visibility: 'hidden',
          opacity: 0,
          willChange: 'transform',
          transition: 'opacity 0.2s ease',
        }}
      >
        {renderGhostContent()}
      </div>
    );
  }
);

DragGhost.displayName = 'DragGhost';

export default DragGhost;
