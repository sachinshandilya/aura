import React, { useMemo, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  selectAllRootComponents,
  selectCanvasState,
  selectComponents,
  selectSelectedComponentId,
} from '@/store/selectors';
import { selectComponent } from '@/store/slices/canvasSlice';
import { selectIsPreviewActive } from '@/store/slices/uiSlice';
import { KeyboardNavigationHandler } from '@/utils/selectionManager';
import ComponentRenderer from './ComponentRenderer';
import DropZone from './DropZone';
import EmptyCanvas from './EmptyCanvas';
import styles from './Canvas.module.css';

const Canvas: React.FC = () => {
  const dispatch = useDispatch();
  const canvasState = useSelector(selectCanvasState);
  const rootComponents = useSelector(selectAllRootComponents);
  const components = useSelector(selectComponents);
  const selectedComponentId = useSelector(selectSelectedComponentId);
  const isPreviewActive = useSelector(selectIsPreviewActive);
  const { isDragging } = canvasState.dragState;

  const hasComponents = useMemo(() => {
    return rootComponents.length > 0;
  }, [rootComponents]);

  const canvasClasses = useMemo(() => {
    return `${styles.canvas} ${isDragging ? styles.dragOver : ''}`;
  }, [isDragging]);

  // Keyboard navigation handler
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const keyboardHandler = new KeyboardNavigationHandler(
        components,
        componentId => dispatch(selectComponent(componentId))
      );

      keyboardHandler.handleKeyDown(event, selectedComponentId);
    },
    [components, selectedComponentId, dispatch]
  );

  // Handle clicking on empty canvas area to clear selection
  const handleCanvasClick = useCallback(
    (event: React.MouseEvent) => {
      // Only clear selection if clicking directly on canvas content area
      // (not on components or drop zones)
      const target = event.target as HTMLElement;
      const isCanvasContent =
        target.hasAttribute('data-canvas-content') ||
        target.hasAttribute('data-canvas-container');

      if (isCanvasContent && selectedComponentId) {
        event.stopPropagation();
        dispatch(selectComponent(null));
      }
    },
    [dispatch, selectedComponentId]
  );

  // Set up keyboard event listeners
  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div className={canvasClasses}>
      {/* Main Canvas Content */}
      <div
        className={styles.canvasContent}
        data-canvas-container
        data-canvas-content
        tabIndex={0}
        onClick={handleCanvasClick}
      >
        {!hasComponents ? (
          // When empty, show EmptyCanvas in edit mode and always show a drop zone
          <>
            {!isPreviewActive && <EmptyCanvas />}
            {!isPreviewActive && (
              <DropZone
                parentId={null}
                insertPosition={0}
                isFirst={true}
                isEmpty={true}
              />
            )}
          </>
        ) : (
          <div className={styles.componentsContainer} data-canvas-container>
            {/* Render root-level components with drop zones between them */}
            {/* Don't show drop zones in preview mode */}
            {!isPreviewActive && (
              <DropZone parentId={null} insertPosition={0} isFirst={true} />
            )}
            {rootComponents.map((component, index) => (
              <React.Fragment key={component.id}>
                <ComponentRenderer
                  component={component}
                  isSelected={canvasState.selectedComponent === component.id}
                />
                {/* Don't show drop zones in preview mode */}
                {!isPreviewActive && (
                  <DropZone
                    parentId={null}
                    insertPosition={index + 1}
                    isLast={index === rootComponents.length - 1}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Canvas;
