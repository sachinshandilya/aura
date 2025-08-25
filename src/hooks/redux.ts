import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from 'react-redux';
import { useCallback, useMemo, useEffect, useState } from 'react';
import type { RootState, AppDispatch } from '@/store';
import {
  addComponent,
  removeComponent,
  updateComponent,
  selectComponent,
  startDrag,
  updateDragPosition,
  setDropZone,
  endDrag,
} from '@/store/slices/canvasSlice';
import { undo, redo } from '@/store/slices/historySlice';
import {
  setPreviewMode as setPreviewModeAction,
  togglePreviewMode as togglePreviewModeAction,
  startInlineEditing as startInlineEditingAction,
  stopInlineEditing as stopInlineEditingAction,
  togglePropertiesPanel as togglePropertiesPanelAction,
  toggleComponentPalette as toggleComponentPaletteAction,
  setError as setErrorAction,
  clearError as clearErrorAction,
} from '@/store/slices/uiSlice';
import {
  selectComponentById,
  selectChildComponents,
  selectSelectedComponent,
  selectCanUndo,
  selectCanRedo,
  selectPreviewMode,
  selectIsInlineEditing,
  selectPanelVisibility,
  selectComponentStats,
  selectCanAddComponent,
  selectCanMoveComponent,
} from '@/store/selectors';

// Typed versions of useDispatch and useSelector
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// Component-specific hooks
export const useSelectedComponent = () => {
  return useAppSelector(selectSelectedComponent);
};

export const useComponent = (componentId: string) => {
  return useAppSelector(state => selectComponentById(state, componentId));
};

export const useChildComponents = (parentId: string) => {
  return useAppSelector(state => selectChildComponents(state, parentId));
};

// Canvas state hooks
export const useCanvasState = () => {
  return useAppSelector(state => ({
    components: state.canvas.components,
    rootComponents: state.canvas.rootComponents,
    selectedComponent: state.canvas.selectedComponent,
    componentCount: state.canvas.componentCount,
  }));
};

export const useDragState = () => {
  return useAppSelector(state => state.canvas.dragState);
};

// History hooks
export const useHistoryActions = () => {
  const canUndo = useAppSelector(selectCanUndo);
  const canRedo = useAppSelector(selectCanRedo);

  return useMemo(
    () => ({
      canUndo,
      canRedo,
    }),
    [canUndo, canRedo]
  );
};

// UI state hooks
export const usePreviewMode = () => {
  return useAppSelector(selectPreviewMode);
};

export const useInlineEditing = () => {
  const isInlineEditing = useAppSelector(selectIsInlineEditing);
  const componentId = useAppSelector(
    state => state.ui.inlineEditingComponentId
  );

  return useMemo(
    () => ({
      isInlineEditing,
      componentId,
    }),
    [isInlineEditing, componentId]
  );
};

export const usePanelVisibility = () => {
  return useAppSelector(selectPanelVisibility);
};

export const useUIStatus = () => {
  return useAppSelector(state => ({
    isLoading: state.ui.isLoading,
    error: state.ui.error,
    hasError: state.ui.error !== null,
  }));
};

// Validation hooks
export const useCanAddComponent = (parentId: string | null = null) => {
  return useAppSelector(state => selectCanAddComponent(state, parentId));
};

export const useCanMoveComponent = (
  componentId: string,
  newParentId: string | null = null
) => {
  return useAppSelector(state =>
    selectCanMoveComponent(state, componentId, newParentId)
  );
};

// Performance hooks with memoization
export const useComponentStats = () => {
  return useAppSelector(selectComponentStats);
};

export const useOptimizedComponent = (componentId: string) => {
  const component = useAppSelector(state =>
    selectComponentById(state, componentId)
  );
  const isSelected = useAppSelector(
    state => state.canvas.selectedComponent === componentId
  );
  const isInlineEditing = useAppSelector(
    state =>
      state.ui.isInlineEditing &&
      state.ui.inlineEditingComponentId === componentId
  );

  return useMemo(
    () => ({
      component,
      isSelected,
      isInlineEditing,
    }),
    [component, isSelected, isInlineEditing]
  );
};

// Custom hook for component operations
export const useComponentOperations = () => {
  const dispatch = useAppDispatch();

  const addComponentHandler = useCallback(
    (payload: Parameters<typeof addComponent>[0]) => {
      dispatch(addComponent(payload));
    },
    [dispatch]
  );

  const updateComponentHandler = useCallback(
    (payload: Parameters<typeof updateComponent>[0]) => {
      dispatch(updateComponent(payload));
    },
    [dispatch]
  );

  const removeComponentHandler = useCallback(
    (componentId: string) => {
      dispatch(removeComponent(componentId));
    },
    [dispatch]
  );

  const selectComponentHandler = useCallback(
    (componentId: string | null) => {
      dispatch(selectComponent(componentId));
    },
    [dispatch]
  );

  return useMemo(
    () => ({
      addComponent: addComponentHandler,
      updateComponent: updateComponentHandler,
      removeComponent: removeComponentHandler,
      selectComponent: selectComponentHandler,
    }),
    [
      addComponentHandler,
      updateComponentHandler,
      removeComponentHandler,
      selectComponentHandler,
    ]
  );
};

// Custom hook for history operations
export const useHistoryOperations = () => {
  const dispatch = useAppDispatch();
  const { canUndo, canRedo } = useHistoryActions();

  const undoHandler = useCallback(() => {
    if (canUndo) {
      dispatch(undo(undefined));
    }
  }, [dispatch, canUndo]);

  const redoHandler = useCallback(() => {
    if (canRedo) {
      dispatch(redo(undefined));
    }
  }, [dispatch, canRedo]);

  return useMemo(
    () => ({
      canUndo,
      canRedo,
      undo: undoHandler,
      redo: redoHandler,
    }),
    [canUndo, canRedo, undoHandler, redoHandler]
  );
};

// Custom hook for UI operations
export const useUIOperations = () => {
  const dispatch = useAppDispatch();

  const setPreviewModeHandler = useCallback(
    (mode: 'desktop' | 'tablet' | 'mobile') => {
      dispatch(setPreviewModeAction(mode));
    },
    [dispatch]
  );

  const togglePreviewModeHandler = useCallback(() => {
    dispatch(togglePreviewModeAction());
  }, [dispatch]);

  const startInlineEditingHandler = useCallback(
    (componentId: string) => {
      dispatch(startInlineEditingAction(componentId));
    },
    [dispatch]
  );

  const stopInlineEditingHandler = useCallback(() => {
    dispatch(stopInlineEditingAction());
  }, [dispatch]);

  const togglePropertiesPanelHandler = useCallback(() => {
    dispatch(togglePropertiesPanelAction());
  }, [dispatch]);

  const toggleComponentPaletteHandler = useCallback(() => {
    dispatch(toggleComponentPaletteAction());
  }, [dispatch]);

  const setErrorHandler = useCallback(
    (error: string | null) => {
      dispatch(setErrorAction({ error }));
    },
    [dispatch]
  );

  const clearErrorHandler = useCallback(() => {
    dispatch(clearErrorAction());
  }, [dispatch]);

  return useMemo(
    () => ({
      setPreviewMode: setPreviewModeHandler,
      togglePreviewMode: togglePreviewModeHandler,
      startInlineEditing: startInlineEditingHandler,
      stopInlineEditing: stopInlineEditingHandler,
      togglePropertiesPanel: togglePropertiesPanelHandler,
      toggleComponentPalette: toggleComponentPaletteHandler,
      setError: setErrorHandler,
      clearError: clearErrorHandler,
    }),
    [
      setPreviewModeHandler,
      togglePreviewModeHandler,
      startInlineEditingHandler,
      stopInlineEditingHandler,
      togglePropertiesPanelHandler,
      toggleComponentPaletteHandler,
      setErrorHandler,
      clearErrorHandler,
    ]
  );
};

// Custom hook for drag operations
export const useDragOperations = () => {
  const dispatch = useAppDispatch();
  const dragState = useDragState();

  const startDragHandler = useCallback(
    (payload: Parameters<typeof startDrag>[0]) => {
      dispatch(startDrag(payload));
    },
    [dispatch]
  );

  const updateDragPositionHandler = useCallback(
    (position: { x: number; y: number }) => {
      dispatch(updateDragPosition(position));
    },
    [dispatch]
  );

  const setDropZoneHandler = useCallback(
    (payload: Parameters<typeof setDropZone>[0]) => {
      dispatch(setDropZone(payload));
    },
    [dispatch]
  );

  const endDragHandler = useCallback(() => {
    dispatch(endDrag());
  }, [dispatch]);

  return useMemo(
    () => ({
      dragState,
      startDrag: startDragHandler,
      updateDragPosition: updateDragPositionHandler,
      setDropZone: setDropZoneHandler,
      endDrag: endDragHandler,
    }),
    [
      dragState,
      startDragHandler,
      updateDragPositionHandler,
      setDropZoneHandler,
      endDragHandler,
    ]
  );
};

// Performance optimization hook for component lists
export const useComponentList = (componentIds: string[]) => {
  return useAppSelector(state =>
    componentIds.map(id => state.canvas.components[id]).filter(Boolean)
  );
};

// Debounced selector hook for frequent updates
export const useDebouncedSelector = <T>(
  selector: (state: RootState) => T,
  delay: number = 100
) => {
  const value = useAppSelector(selector);
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};
