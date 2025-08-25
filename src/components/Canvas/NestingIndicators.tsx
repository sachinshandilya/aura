import React, { memo, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { selectDragState, selectParentComponent } from '@/store/selectors';
import type { Component, RootState } from '@/store/types';
import styles from './NestingIndicators.module.css';

interface NestingIndicatorsProps {
  component: Component;
  isSelected: boolean;
  hasChildren: boolean;
}

const NestingIndicators: React.FC<NestingIndicatorsProps> = memo(
  ({ component, isSelected, hasChildren }) => {
    const dragState = useSelector(selectDragState);
    const parentComponent = useSelector((state: RootState) =>
      selectParentComponent(state, component.id)
    );

    const showIndicators = useMemo(() => {
      // Show indicators when:
      // 1. Component is selected
      // 2. Component has children
      // 3. During drag operations
      // 4. Component has a parent (is nested)
      return (
        isSelected ||
        hasChildren ||
        dragState.isDragging ||
        parentComponent !== null
      );
    }, [isSelected, hasChildren, dragState.isDragging, parentComponent]);

    const indicatorClasses = useMemo(() => {
      const classes = [styles.nestingIndicators];

      if (isSelected) {
        classes.push(styles.selected);
      }

      if (hasChildren) {
        classes.push(styles.hasChildren);
      }

      if (dragState.isDragging) {
        classes.push(styles.dragging);
      }

      if (component.nestingLevel > 0) {
        classes.push(styles.nested);
      }

      // Add nesting level specific class
      classes.push(styles[`level${component.nestingLevel}`]);

      return classes.join(' ');
    }, [isSelected, hasChildren, dragState.isDragging, component.nestingLevel]);

    const depthWarning = useMemo(() => {
      return component.nestingLevel >= 2; // Show warning at max depth
    }, [component.nestingLevel]);

    if (!showIndicators) {
      return null;
    }

    return (
      <div className={indicatorClasses}>
        {/* Container border indicator */}
        <div className={styles.containerBorder} />

        {/* Nesting level indicator */}
        {component.nestingLevel > 0 && (
          <div className={styles.nestingLevel}>
            <div className={styles.nestingLine} />
            <div className={styles.levelBadge}>{component.nestingLevel}</div>
          </div>
        )}

        {/* Parent connection line */}
        {parentComponent && (
          <div className={styles.parentConnection}>
            <div className={styles.connectionLine} />
          </div>
        )}

        {/* Children indicator */}
        {hasChildren && (
          <div className={styles.childrenIndicator}>
            <div className={styles.childrenIcon}>
              <svg width='12' height='12' viewBox='0 0 12 12' fill='none'>
                <path
                  d='M6 3V9M3 6H9'
                  stroke='currentColor'
                  strokeWidth='1.5'
                  strokeLinecap='round'
                />
              </svg>
            </div>
          </div>
        )}

        {/* Depth warning */}
        {depthWarning && (
          <div
            className={styles.depthWarning}
            title='Maximum nesting depth reached'
          >
            <svg width='12' height='12' viewBox='0 0 12 12' fill='none'>
              <path
                d='M6 1L11 10H1L6 1Z'
                stroke='currentColor'
                strokeWidth='1.5'
                fill='currentColor'
              />
              <path
                d='M6 4V7M6 8.5V9'
                stroke='white'
                strokeWidth='1'
                strokeLinecap='round'
              />
            </svg>
          </div>
        )}

        {/* Drop zone highlights during drag */}
        {dragState.isDragging && component.nestingLevel < 3 && (
          <div className={styles.dropZoneHighlight}>
            <div className={styles.dropZoneIndicator} />
          </div>
        )}
      </div>
    );
  }
);

NestingIndicators.displayName = 'NestingIndicators';

export default NestingIndicators;
