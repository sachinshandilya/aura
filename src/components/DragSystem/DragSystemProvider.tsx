import React, { useEffect, useState, useCallback, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  dragManager,
  type DragState as DragManagerState,
} from '@/services/dragManager';
import {
  createDropZoneDetector,
  type DropDetectionResult,
} from '@/utils/dropZoneDetection';
import {
  validateDragOperation,
  type DragValidationContext,
} from '@/utils/dragValidation';
import {
  addComponent,
  moveComponent,
  setDragState,
  endDrag as endReduxDrag,
} from '@/store/slices/canvasSlice';
import { selectComponents, selectComponentCount } from '@/store/selectors';
import DragGhost from '@/components/DragFeedback/DragGhost';
import InsertionIndicator from '@/components/Canvas/InsertionIndicator';
import {
  DragSystemContext,
  type DragSystemContextValue,
} from '@/contexts/DragSystemContext';

// Component interfaces

interface DragSystemProviderProps {
  children: React.ReactNode;
}

const DragSystemProvider: React.FC<DragSystemProviderProps> = memo(
  ({ children }) => {
    const dispatch = useDispatch();
    const components = useSelector(selectComponents);
    const componentCount = useSelector(selectComponentCount);

    const [dragState, setDragStateLocal] = useState<DragManagerState>(
      dragManager.getDragState()
    );
    const [dropDetection, setDropDetection] =
      useState<DropDetectionResult | null>(null);
    const [dropZoneDetector] = useState(() =>
      createDropZoneDetector(components)
    );

    // Update drop zone detector when components change
    useEffect(() => {
      dropZoneDetector.updateComponents(components);
    }, [components, dropZoneDetector]);

    // Handle drag start
    const handleDragStart = useCallback(
      (state: DragManagerState) => {
        setDragStateLocal(state);

        // Update Redux state
        dispatch(
          setDragState({
            isDragging: true,
            draggedComponentType: state.componentType,
            draggedComponentId: state.sourceId,
            startPosition: state.startPosition,
            currentPosition: state.currentPosition,
            dropZoneId: null,
            insertPosition: null,
          })
        );
      },
      [dispatch]
    );

    // Handle drag move
    const handleDragMove = useCallback(
      (state: DragManagerState) => {
        setDragStateLocal(state);

        // Perform drop zone detection
        if (state.currentPosition && state.componentType) {
          const detection = dropZoneDetector.detectDropZone(
            state.currentPosition.x,
            state.currentPosition.y,
            state.componentType,
            state.sourceId || undefined
          );

          setDropDetection(detection);

          // Update Redux with drop zone info
          if (detection.dropZone) {
            dispatch(
              setDragState({
                isDragging: true,
                draggedComponentType: state.componentType,
                draggedComponentId: state.sourceId,
                startPosition: state.startPosition,
                currentPosition: state.currentPosition,
                dropZoneId: detection.dropZone.dropZoneId,
                insertPosition: detection.dropZone.insertPosition,
              })
            );
          }

          // Handle auto-scrolling
          dropZoneDetector.handleAutoScroll(
            state.currentPosition.x,
            state.currentPosition.y
          );
        }
      },
      [dispatch, dropZoneDetector]
    );

    // Handle drag end
    const handleDragEnd = useCallback(
      (state: DragManagerState) => {
        if (!dropDetection?.isValidDrop || !dropDetection.dropZone) {
          // Invalid drop - just cleanup
          setDragStateLocal(dragManager.getDragState());
          setDropDetection(null);
          dispatch(endReduxDrag());
          return;
        }

        const { dropZone } = dropDetection;

        try {
          if (state.dragType === 'palette-component' && state.componentType) {
            // Adding new component from palette
            dispatch(
              addComponent({
                type: state.componentType,
                parentId: dropZone.parentId,
                position: dropZone.insertPosition,
              })
            );
          } else if (state.dragType === 'canvas-component' && state.sourceId) {
            // Moving existing component (root level only)
            const validationContext: DragValidationContext = {
              components,
              componentCount,
              draggedComponentId: state.sourceId,
              draggedComponentType: state.componentType!,
              targetParentId: null, // Always root level
              targetPosition: dropZone.insertPosition,
            };

            const validation = validateDragOperation(validationContext);
            if (validation.isValid) {
              dispatch(
                moveComponent({
                  componentId: state.sourceId,
                  newPosition: dropZone.insertPosition,
                })
              );
            } else {
              console.warn('Move validation failed:', validation.reason);
            }
          }
        } catch (error) {
          console.error('Error handling drag end:', error);
        } finally {
          // Cleanup
          setDragStateLocal(dragManager.getDragState());
          setDropDetection(null);
          dispatch(endReduxDrag());
        }
      },
      [dispatch, dropDetection, components, componentCount]
    );

    // Handle drag cancel
    const handleDragCancel = useCallback(
      (_state: DragManagerState) => {
        setDragStateLocal(dragManager.getDragState());
        setDropDetection(null);
        dispatch(endReduxDrag());
      },
      [dispatch]
    );

    // Subscribe to drag manager events
    useEffect(() => {
      const unsubscribers = [
        dragManager.subscribe('dragStart', handleDragStart),
        dragManager.subscribe('dragMove', handleDragMove),
        dragManager.subscribe('dragEnd', handleDragEnd),
        dragManager.subscribe('dragCancel', handleDragCancel),
      ];

      return () => {
        unsubscribers.forEach(unsubscribe => unsubscribe());
      };
    }, [handleDragStart, handleDragMove, handleDragEnd, handleDragCancel]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        if (dragManager.isDragging()) {
          dragManager.cancelDrag();
        }
      };
    }, []);

    const contextValue: DragSystemContextValue = {
      isDragging: dragState.isDragging,
      dragState,
      dropDetection,
      isValidDrop: dropDetection?.isValidDrop || false,
    };

    return (
      <DragSystemContext.Provider value={contextValue}>
        {children}

        {/* Drag ghost */}
        {dragState.isDragging &&
          dragState.componentType &&
          dragState.currentPosition && (
            <DragGhost
              componentType={dragState.componentType}
              component={dragState.draggedComponent}
              position={dragState.currentPosition}
              isVisible={true}
              isDragging={true}
            />
          )}

        {/* Insertion indicator */}
        {dragState.isDragging && dropDetection?.insertionPoint && (
          <InsertionIndicator
            position={dropDetection.insertionPoint}
            isVisible={true}
            isValidDrop={dropDetection.isValidDrop}
            insertionText={
              dropDetection.isValidDrop
                ? `Drop ${dragState.componentType} here`
                : 'Invalid drop location'
            }
            nestingLevel={dropDetection.dropZone?.parentId ? 1 : 0}
          />
        )}
      </DragSystemContext.Provider>
    );
  }
);

DragSystemProvider.displayName = 'DragSystemProvider';

export default DragSystemProvider;
