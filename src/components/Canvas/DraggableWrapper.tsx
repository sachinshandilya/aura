import React, { useRef, useCallback, memo } from 'react';
import { useSelector } from 'react-redux';
import { dragManager } from '@/services/dragManager';
import { selectDragState } from '@/store/selectors';
import type { Component } from '@/store/types';
import styles from './DraggableWrapper.module.css';

interface DraggableWrapperProps {
  component: Component;
  children: React.ReactNode;
  isSelected: boolean;
  onSelect?: (componentId: string) => void;
  disabled?: boolean;
}

const DraggableWrapper: React.FC<DraggableWrapperProps> = memo(
  ({ component, children, isSelected, onSelect, disabled = false }) => {
    const dragState = useSelector(selectDragState);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const dragStartTimeRef = useRef<number>(0);
    const isDraggingRef = useRef<boolean>(false);

    const isDraggedComponent =
      dragState.isDragging && dragState.draggedComponentId === component.id;

    const handleMouseDown = useCallback(
      (event: React.MouseEvent) => {
        if (disabled || event.button !== 0) return; // Only left mouse button

        event.preventDefault();
        event.stopPropagation();

        dragStartTimeRef.current = Date.now();
        const startPosition = { x: event.clientX, y: event.clientY };

        // Handle selection on mousedown
        if (onSelect && !isSelected) {
          onSelect(component.id);
        }

        let hasMoved = false;
        const DRAG_THRESHOLD = 5; // Minimum distance to start drag

        const handleMouseMove = (moveEvent: MouseEvent) => {
          const deltaX = Math.abs(moveEvent.clientX - startPosition.x);
          const deltaY = Math.abs(moveEvent.clientY - startPosition.y);

          if (
            !hasMoved &&
            (deltaX > DRAG_THRESHOLD || deltaY > DRAG_THRESHOLD)
          ) {
            hasMoved = true;
            startDragOperation(moveEvent);
          }
        };

        const handleMouseUp = () => {
          document.removeEventListener('mousemove', handleMouseMove);
          document.removeEventListener('mouseup', handleMouseUp);

          // If we haven't moved and it's a quick click, just select the component
          if (!hasMoved && !isDraggingRef.current) {
            const clickDuration = Date.now() - dragStartTimeRef.current;
            if (clickDuration < 300 && onSelect) {
              onSelect(component.id);
            }
          }

          isDraggingRef.current = false;
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
      },
      [disabled, component.id, isSelected, onSelect]
    );

    const startDragOperation = useCallback(
      (event: MouseEvent) => {
        if (!wrapperRef.current || isDraggingRef.current) return;

        isDraggingRef.current = true;
        const startPosition = { x: event.clientX, y: event.clientY };

        // Start drag operation through drag manager
        dragManager.startCanvasDrag(
          component,
          wrapperRef.current,
          startPosition
        );
      },
      [component]
    );

    const handleClick = useCallback(
      (event: React.MouseEvent) => {
        // Check if this is a text selection attempt inside an active editor
        const target = event.target as HTMLElement;
        const isTextEditor = target.closest('[contenteditable="true"]');
        const isInlineEditor =
          target.closest('[data-floating-toolbar]') ||
          target.closest('.InlineTextEditor');

        // ALWAYS allow text editor events to pass through completely
        if (isTextEditor || isInlineEditor) {
          // Don't interfere with text selection AT ALL
          if (onSelect && !isSelected) {
            onSelect(component.id);
          }
          return; // No preventDefault, no stopPropagation
        }

        // Always stop propagation when clicking on a component (non-text-editor)
        event.stopPropagation();

        // Prevent click from bubbling if we're in the middle of a drag
        if (isDraggingRef.current || dragState.isDragging) {
          event.preventDefault();
          return;
        }

        // Handle selection
        if (onSelect && !isSelected) {
          onSelect(component.id);
        }
      },
      [component.id, isSelected, onSelect, dragState.isDragging]
    );

    const handleDoubleClick = useCallback(
      (event: React.MouseEvent) => {
        const target = event.target as HTMLElement;
        const isTextEditor = target.closest('[contenteditable="true"]');
        const isInlineEditor =
          target.closest('[data-floating-toolbar]') ||
          target.closest('.InlineTextEditor');

        // Allow text selection events to pass through for text editors
        if (isTextEditor || isInlineEditor) {
          console.log(
            'DraggableWrapper: Allowing text editor double-click to pass through'
          );
          return;
        }

        event.preventDefault();
        event.stopPropagation();

        // Double click could trigger inline editing in the future
        console.log(
          'Double clicked component for inline editing:',
          component.id
        );
      },
      [component.id]
    );

    const handleKeyDown = useCallback(
      (event: React.KeyboardEvent) => {
        if (disabled) return;

        // Handle keyboard interactions
        switch (event.key) {
          case 'Enter':
          case ' ':
            event.preventDefault();
            if (onSelect) {
              onSelect(component.id);
            }
            break;
          case 'Delete':
          case 'Backspace':
            if (isSelected) {
              event.preventDefault();
              // Could dispatch delete action here
              console.log('Delete component:', component.id);
            }
            break;
          case 'Escape':
            if (dragState.isDragging) {
              event.preventDefault();
              dragManager.cancelDrag();
            }
            break;
        }
      },
      [disabled, component.id, isSelected, onSelect, dragState.isDragging]
    );

    const wrapperClasses = [
      styles.draggableWrapper,
      isSelected ? styles.selected : '',
      isDraggedComponent ? styles.dragging : '',
      disabled ? styles.disabled : '',
      dragState.isDragging && !isDraggedComponent ? styles.otherDragging : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        ref={wrapperRef}
        className={wrapperClasses}
        onMouseDown={handleMouseDown}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onKeyDown={handleKeyDown}
        tabIndex={disabled ? -1 : 0}
        role='button'
        aria-label={`${component.type} component`}
        aria-selected={isSelected}
        aria-disabled={disabled}
        data-component-id={component.id}
        data-component-type={component.type}
        data-nesting-level={component.nestingLevel}
        data-draggable={!disabled}
        style={
          {
            '--nesting-level': component.nestingLevel,
            cursor: disabled
              ? 'default'
              : dragState.isDragging
                ? 'grabbing'
                : 'grab',
          } as React.CSSProperties
        }
      >
        {/* Drag handle indicator */}
        {!disabled && isSelected && (
          <div className={styles.dragHandle} aria-hidden='true'>
            <svg
              width='12'
              height='12'
              viewBox='0 0 12 12'
              fill='none'
              xmlns='http://www.w3.org/2000/svg'
            >
              <circle cx='3' cy='3' r='1' fill='currentColor' />
              <circle cx='9' cy='3' r='1' fill='currentColor' />
              <circle cx='3' cy='9' r='1' fill='currentColor' />
              <circle cx='9' cy='9' r='1' fill='currentColor' />
            </svg>
          </div>
        )}

        {/* Component content */}
        <div className={styles.componentContent}>{children}</div>

        {/* Drag overlay for visual feedback */}
        {isDraggedComponent && (
          <div className={styles.dragOverlay} aria-hidden='true'>
            <div className={styles.dragMessage}>Moving {component.type}...</div>
          </div>
        )}

        {/* Nesting level indicator */}
        {component.nestingLevel > 0 && (
          <div className={styles.nestingIndicator} aria-hidden='true'>
            {Array.from({ length: component.nestingLevel }, (_, index) => (
              <div key={index} className={styles.nestingLine} />
            ))}
          </div>
        )}
      </div>
    );
  }
);

DraggableWrapper.displayName = 'DraggableWrapper';

export default DraggableWrapper;
