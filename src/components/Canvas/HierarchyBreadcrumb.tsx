import React, { memo, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { selectComponents, selectSelectedComponentId } from '@/store/selectors';
import { selectComponent } from '@/store/slices/canvasSlice';
import { SelectionManager } from '@/utils/selectionManager';
import styles from './HierarchyBreadcrumb.module.css';

const HierarchyBreadcrumb: React.FC = memo(() => {
  const dispatch = useDispatch();
  const components = useSelector(selectComponents);
  const selectedComponentId = useSelector(selectSelectedComponentId);

  const breadcrumbs = useMemo(() => {
    if (!selectedComponentId || !components[selectedComponentId]) {
      return [];
    }

    const selectionManager = new SelectionManager(components);
    return selectionManager.getBreadcrumbs(selectedComponentId);
  }, [components, selectedComponentId]);

  const handleBreadcrumbClick = (componentId: string) => {
    dispatch(selectComponent(componentId));
  };

  const getDepthColor = (depth: number): string => {
    switch (depth) {
      case 0:
        return '#64748b'; // Slate for root level
      case 1:
        return '#3b82f6'; // Blue for level 1
      case 2:
        return '#a855f7'; // Purple for level 2
      default:
        return '#64748b';
    }
  };

  const getDepthIcon = (depth: number): React.ReactNode => {
    switch (depth) {
      case 0:
        return (
          <svg width='14' height='14' viewBox='0 0 14 14' fill='none'>
            <path
              d='M7 1L12 4V10L7 13L2 10V4L7 1Z'
              stroke='currentColor'
              strokeWidth='1.5'
              fill='none'
            />
          </svg>
        );
      case 1:
        return (
          <svg width='14' height='14' viewBox='0 0 14 14' fill='none'>
            <rect
              x='2'
              y='2'
              width='10'
              height='10'
              rx='2'
              stroke='currentColor'
              strokeWidth='1.5'
              fill='none'
            />
          </svg>
        );
      case 2:
        return (
          <svg width='14' height='14' viewBox='0 0 14 14' fill='none'>
            <circle
              cx='7'
              cy='7'
              r='5'
              stroke='currentColor'
              strokeWidth='1.5'
              fill='none'
            />
          </svg>
        );
      default:
        return null;
    }
  };

  if (breadcrumbs.length === 0) {
    return null;
  }

  return (
    <div className={styles.hierarchyBreadcrumb}>
      <div className={styles.breadcrumbHeader}>
        <svg
          width='16'
          height='16'
          viewBox='0 0 16 16'
          fill='none'
          className={styles.headerIcon}
        >
          <path
            d='M8 1L14 4V12L8 15L2 12V4L8 1Z'
            stroke='currentColor'
            strokeWidth='1.5'
            fill='none'
          />
          <path d='M8 5V11M5 8H11' stroke='currentColor' strokeWidth='1' />
        </svg>
        <span className={styles.headerText}>Hierarchy</span>
      </div>

      <nav className={styles.breadcrumbNav} aria-label='Component hierarchy'>
        <ol className={styles.breadcrumbList}>
          {breadcrumbs.map((breadcrumb, index) => {
            const isLast = index === breadcrumbs.length - 1;
            const isSelected = breadcrumb.id === selectedComponentId;

            return (
              <li key={breadcrumb.id} className={styles.breadcrumbItem}>
                <button
                  type='button'
                  className={`${styles.breadcrumbLink} ${isSelected ? styles.selected : ''}`}
                  onClick={() => handleBreadcrumbClick(breadcrumb.id)}
                  style={{ color: getDepthColor(breadcrumb.depth) }}
                  title={`Navigate to ${breadcrumb.name} (Level ${breadcrumb.depth})`}
                >
                  <span className={styles.breadcrumbIcon}>
                    {getDepthIcon(breadcrumb.depth)}
                  </span>
                  <span className={styles.breadcrumbName}>
                    {breadcrumb.name}
                  </span>
                  <span className={styles.breadcrumbLevel}>
                    L{breadcrumb.depth}
                  </span>
                </button>

                {!isLast && (
                  <span
                    className={styles.breadcrumbSeparator}
                    aria-hidden='true'
                  >
                    <svg width='6' height='10' viewBox='0 0 6 10' fill='none'>
                      <path
                        d='M1 1L5 5L1 9'
                        stroke='currentColor'
                        strokeWidth='1.5'
                        strokeLinecap='round'
                        strokeLinejoin='round'
                      />
                    </svg>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Quick navigation hints */}
      <div className={styles.navigationHints}>
        <div className={styles.hint}>
          <kbd>↑↓</kbd> Siblings
        </div>
        <div className={styles.hint}>
          <kbd>←</kbd> Parent
        </div>
        <div className={styles.hint}>
          <kbd>→</kbd> Child
        </div>
        <div className={styles.hint}>
          <kbd>Tab</kbd> Deeper
        </div>
        <div className={styles.hint}>
          <kbd>⇧Tab</kbd> Up
        </div>
      </div>
    </div>
  );
});

HierarchyBreadcrumb.displayName = 'HierarchyBreadcrumb';

export default HierarchyBreadcrumb;
