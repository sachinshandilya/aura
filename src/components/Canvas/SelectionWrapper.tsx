import React, { memo, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { removeComponent } from '@/store/slices/canvasSlice';
import type { Component } from '@/store/types';
import styles from './SelectionWrapper.module.css';

interface SelectionWrapperProps {
  component: Component;
  isSelected: boolean;
  onClick: (event: React.MouseEvent) => void;
  onDoubleClick?: (event: React.MouseEvent) => void;
  children: React.ReactNode;
}

const SelectionWrapper: React.FC<SelectionWrapperProps> = memo(
  ({ component, isSelected, onClick, onDoubleClick, children }) => {
    const dispatch = useDispatch();

    const handleClick = (event: React.MouseEvent) => {
      // Check if this is a text selection attempt inside an active editor
      const target = event.target as HTMLElement;
      const isTextEditor = target.closest('[contenteditable="true"]');
      const isInlineEditor =
        target.closest('[data-floating-toolbar]') ||
        target.closest('.InlineTextEditor');

      // ALWAYS allow text editor events to pass through
      if (isTextEditor || isInlineEditor) {
        // Don't stop propagation for ANY text editor interactions
        onClick(event);
        return;
      }

      event.stopPropagation();
      onClick(event);
    };

    const handleDoubleClick = (event: React.MouseEvent) => {
      const target = event.target as HTMLElement;
      const isTextEditor = target.closest('[contenteditable="true"]');
      const isInlineEditor =
        target.closest('[data-floating-toolbar]') ||
        target.closest('.InlineTextEditor');

      // Allow text selection events to pass through for text editors
      if (isTextEditor || isInlineEditor) {
        console.log(
          'SelectionWrapper: Allowing text editor double-click to pass through'
        );
        if (onDoubleClick) {
          onDoubleClick(event);
        }
        return;
      }

      event.stopPropagation();
      if (onDoubleClick) {
        onDoubleClick(event);
      } else {
        // Fallback for inline editing in the future
        console.log('Double clicked component:', component.id);
      }
    };

    const handleDelete = useCallback(
      (event: React.MouseEvent) => {
        event.stopPropagation();
        event.preventDefault();

        // Confirm before deleting
        const confirmed = window.confirm(
          `Are you sure you want to delete this ${component.type.toLowerCase()} component?`
        );

        if (confirmed) {
          dispatch(removeComponent(component.id));
        }
      },
      [dispatch, component.id, component.type]
    );

    const wrapperClasses = [
      styles.selectionWrapper,
      isSelected ? styles.selected : '',
      `nesting-level-${component.nestingLevel}`,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        className={wrapperClasses}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        data-component-id={component.id}
        data-component-type={component.type}
        data-nesting-level={component.nestingLevel}
        style={
          {
            '--nesting-level': component.nestingLevel,
          } as React.CSSProperties
        }
      >
        {/* Selection indicator */}
        {isSelected && (
          <div className={styles.selectionIndicator}>
            <div className={styles.selectionBorder} />
            <div className={styles.selectionHandles}>
              <div className={styles.handle} data-position='top-left' />
              <div className={styles.handle} data-position='top-right' />
              <div className={styles.handle} data-position='bottom-left' />
              <div className={styles.handle} data-position='bottom-right' />
            </div>
            <div className={styles.componentLabel}>
              <span className={styles.componentType}>{component.type}</span>
              <span className={styles.componentId}>
                #{component.id.slice(-6)}
              </span>
            </div>
            <button
              className={styles.deleteButton}
              onClick={handleDelete}
              title={`Delete ${component.type.toLowerCase()}`}
              aria-label={`Delete ${component.type.toLowerCase()} component`}
            >
              <svg
                width='12'
                height='12'
                viewBox='0 0 24 24'
                fill='none'
                xmlns='http://www.w3.org/2000/svg'
              >
                <path
                  d='M3 6H5H21'
                  stroke='currentColor'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                <path
                  d='M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z'
                  stroke='currentColor'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                <path
                  d='M10 11V17'
                  stroke='currentColor'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                <path
                  d='M14 11V17'
                  stroke='currentColor'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
            </button>
          </div>
        )}

        {/* Component content */}
        <div className={styles.componentContent}>{children}</div>

        {/* Nesting level indicator */}
        {component.nestingLevel > 0 && (
          <div className={styles.nestingIndicator}>
            {Array.from({ length: component.nestingLevel }, (_, i) => (
              <div key={i} className={styles.nestingLine} />
            ))}
          </div>
        )}
      </div>
    );
  }
);

SelectionWrapper.displayName = 'SelectionWrapper';

export default SelectionWrapper;
