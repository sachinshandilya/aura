import React, { useState, useCallback, useRef } from 'react';
import { useDragOperations } from '@/hooks/redux';
import { dragManager } from '@/services/dragManager';
import type { PaletteItemProps } from './types';
import styles from './PaletteItem.module.css';

// Component preview imports
import TextPreview from './previews/TextPreview';
import TextAreaPreview from './previews/TextAreaPreview';
import ImagePreview from './previews/ImagePreview';
import ButtonPreview from './previews/ButtonPreview';

const PaletteItem: React.FC<PaletteItemProps> = ({
  componentType,
  title,
  description,
  onDragStart,
  onDragEnd,
  disabled = false,
  className = '',
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartPosition, setDragStartPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const itemRef = useRef<HTMLDivElement>(null);
  const { startDrag, endDrag } = useDragOperations();

  // Render the appropriate preview component
  const renderPreview = useCallback(() => {
    const props = {
      componentType,
      isHovered,
      isDragging,
      disabled,
    };

    switch (componentType) {
      case 'Text':
        return <TextPreview {...props} />;
      case 'TextArea':
        return <TextAreaPreview {...props} />;
      case 'Image':
        return <ImagePreview {...props} />;
      case 'Button':
        return <ButtonPreview {...props} />;
      default:
        return null;
    }
  }, [componentType, isHovered, isDragging, disabled]);

  // Handle mouse down for drag initiation
  const handleMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (disabled || event.button !== 0) {
        return; // Only left mouse button
      }

      event.preventDefault(); // Prevent text selection
      const startPosition = { x: event.clientX, y: event.clientY };
      setDragStartPosition(startPosition);

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const deltaX = Math.abs(moveEvent.clientX - startPosition.x);
        const deltaY = Math.abs(moveEvent.clientY - startPosition.y);
        const threshold = 3; // Reduced threshold to start drag earlier

        if (deltaX > threshold || deltaY > threshold) {
          // Remove move and up listeners
          document.removeEventListener('mousemove', handleMouseMove);
          document.removeEventListener('mouseup', handleMouseUp);

          // Start drag operation
          initiateActualDrag(moveEvent);
        }
      };

      const handleMouseUp = () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        setDragStartPosition(null);
      };

      document.addEventListener('mousemove', handleMouseMove, {
        passive: false,
      });
      document.addEventListener('mouseup', handleMouseUp);
    },
    [disabled, dragStartPosition, componentType]
  );

  // Initiate the actual drag operation
  const initiateActualDrag = useCallback(
    (event: MouseEvent) => {
      if (!itemRef.current) {
        return;
      }

      setIsDragging(true);

      const startPosition = { x: event.clientX, y: event.clientY };

      try {
        // Use the drag manager for better coordination
        dragManager.startPaletteDrag(
          componentType,
          itemRef.current,
          startPosition
        );

        // Dispatch Redux action for backwards compatibility
        startDrag({
          componentType,
          startPosition,
        });

        // Call optional callback
        onDragStart?.(componentType);
      } catch (error) {
        console.error(`Error starting drag for ${componentType}:`, error);
      }

      // Subscribe to drag manager events
      const unsubscribeEnd = dragManager.subscribe('dragEnd', () => {
        setIsDragging(false);
        setDragStartPosition(null);
        endDrag();
        onDragEnd?.();
        unsubscribeEnd();
        unsubscribeCancel();
      });

      const unsubscribeCancel = dragManager.subscribe('dragCancel', () => {
        setIsDragging(false);
        setDragStartPosition(null);
        endDrag();
        onDragEnd?.();
        unsubscribeEnd();
        unsubscribeCancel();
      });
    },
    [componentType, startDrag, endDrag, onDragStart, onDragEnd]
  );

  // Handle keyboard interactions
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (disabled) return;

      // Allow Enter or Space to initiate drag (for accessibility)
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        // For keyboard users, we might want to show a different interaction
        // or provide alternative functionality
        console.log(`Component ${componentType} selected via keyboard`);
      }
    },
    [disabled, componentType]
  );

  return (
    <div
      ref={itemRef}
      className={`${styles.paletteItem} ${
        disabled ? styles.disabled : ''
      } ${isDragging ? styles.dragging : ''} ${className}`}
      onMouseDown={handleMouseDown}
      onMouseEnter={() => !disabled && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onKeyDown={handleKeyDown}
      tabIndex={disabled ? -1 : 0}
      role='button'
      aria-label={`Drag to add ${title} component`}
      aria-description={description}
      aria-disabled={disabled}
      data-component-type={componentType}
    >
      <div className={styles.dragHandle}>
        <svg
          width='8'
          height='14'
          viewBox='0 0 8 14'
          fill='none'
          xmlns='http://www.w3.org/2000/svg'
          aria-hidden='true'
        >
          <circle cx='2' cy='2' r='1' fill='currentColor' />
          <circle cx='6' cy='2' r='1' fill='currentColor' />
          <circle cx='2' cy='7' r='1' fill='currentColor' />
          <circle cx='6' cy='7' r='1' fill='currentColor' />
          <circle cx='2' cy='12' r='1' fill='currentColor' />
          <circle cx='6' cy='12' r='1' fill='currentColor' />
        </svg>
      </div>

      <div className={styles.previewContainer}>{renderPreview()}</div>

      <div className={styles.itemInfo}>
        <h3 className={styles.itemTitle}>{title}</h3>
        <p className={styles.itemDescription}>{description}</p>
      </div>
    </div>
  );
};

export default PaletteItem;
