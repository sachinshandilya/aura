import React, { memo, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { selectDragState } from '@/store/selectors';
// No nesting validation needed - all components go to root level
import styles from './DropZone.module.css';

interface DropZoneProps {
  parentId: string | null; // Always null for root level
  insertPosition: number;
  isFirst?: boolean;
  isLast?: boolean;
  isEmpty?: boolean;
}

const DropZone: React.FC<DropZoneProps> = memo(
  ({
    parentId,
    insertPosition,
    isFirst = false,
    isLast = false,
    isEmpty = false,
  }) => {
    const dragState = useSelector(selectDragState);

    const dropZoneId = `${parentId || 'root'}-${insertPosition}`;
    const isActive =
      dragState.isDragging && dragState.dropZoneId === dropZoneId;
    const isDragging = dragState.isDragging;

    // Handle click to prevent propagation for non-empty drop zones
    const handleClick = useCallback(
      (event: React.MouseEvent) => {
        // Only stop propagation for non-empty drop zones to prevent clearing selection
        // Empty drop zones should allow clicks to bubble up to clear selection
        if (!isEmpty) {
          event.stopPropagation();
        }
      },
      [isEmpty]
    );

    // The DropZone works through the DragSystemProvider's dropZoneDetector
    // No direct event handlers needed here as detection happens via element queries

    // Always render for drop detection, but make invisible when not dragging
    // Exception: empty drop zones should always be visible for initial drops
    const shouldBeVisible = isDragging || isEmpty;

    // Calculate classes based on state
    const dropZoneClasses = [
      styles.dropZone,
      !shouldBeVisible ? styles.hidden : '',
      isActive ? styles.active : '',
      isFirst ? styles.first : '',
      isLast ? styles.last : '',
      styles.root, // Always root level
      isEmpty ? styles.empty : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        className={dropZoneClasses}
        data-drop-zone-id={dropZoneId}
        data-parent-id={parentId}
        data-insert-position={insertPosition}
        data-nesting-depth={0}
        data-is-valid={true}
        title='Drop zone - Add component here'
        onClick={handleClick}
      >
        <div className={styles.dropIndicator}>
          {isActive && (
            <div className={styles.insertLine}>
              <div className={styles.insertDot} />
              <span className={styles.insertText}>
                Drop here to add {dragState.draggedComponentType}
              </span>
              <div className={styles.insertDot} />
            </div>
          )}

          {isEmpty && isDragging && (
            <div className={styles.emptyContainerIndicator}>
              <div className={styles.emptyIcon}>📦</div>
              <span className={styles.emptyText}>
                Drop here to add your first component
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }
);

DropZone.displayName = 'DropZone';

export default DropZone;
