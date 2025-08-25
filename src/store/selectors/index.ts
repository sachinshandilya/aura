import { createSelector } from '@reduxjs/toolkit';
import type { RootState, Component, ComponentType } from '@/store/types';

// Base selectors
export const selectCanvas = (state: RootState) => state.canvas;
export const selectHistory = (state: RootState) => state.history;
export const selectUI = (state: RootState) => state.ui;

// Canvas state selector
export const selectCanvasState = createSelector(
  [selectCanvas],
  canvas => canvas
);

// Canvas selectors
export const selectComponents = createSelector(
  [selectCanvas],
  canvas => canvas.components
);

export const selectRootComponents = createSelector(
  [selectCanvas],
  canvas => canvas.rootComponents
);

// All root components with full component data
export const selectAllRootComponents = createSelector(
  [selectComponents, selectRootComponents],
  (components, rootComponentIds) =>
    rootComponentIds
      .map(id => components[id])
      .filter(Boolean)
      .sort((a, b) => a.order - b.order)
);

export const selectSelectedComponentId = createSelector(
  [selectCanvas],
  canvas => canvas.selectedComponent
);

export const selectSelectedComponent = createSelector(
  [selectComponents, selectSelectedComponentId],
  (components, selectedId) =>
    selectedId ? components[selectedId] || null : null
);

export const selectComponentCount = createSelector(
  [selectCanvas],
  canvas => canvas.componentCount
);

export const selectDragState = createSelector(
  [selectCanvas],
  canvas => canvas.dragState
);

// Component hierarchy selectors
export const selectComponentById = createSelector(
  [selectComponents, (_state: RootState, componentId: string) => componentId],
  (components, componentId) => components[componentId] || null
);

export const selectComponentsByType = createSelector(
  [
    selectComponents,
    (_state: RootState, componentType: ComponentType) => componentType,
  ],
  (components, componentType) =>
    Object.values(components).filter(
      component => component.type === componentType
    )
);

export const selectChildComponents = createSelector(
  [selectComponents, (_state: RootState, parentId: string) => parentId],
  (components, parentId) =>
    Object.values(components)
      .filter(component => component.parentId === parentId)
      .sort((a, b) => a.order - b.order)
);

export const selectSiblingComponents = createSelector(
  [selectComponents, (_state: RootState, componentId: string) => componentId],
  (components, componentId) => {
    const component = components[componentId];
    if (!component) return [];

    return Object.values(components)
      .filter(
        comp => comp.parentId === component.parentId && comp.id !== componentId
      )
      .sort((a, b) => a.order - b.order);
  }
);

export const selectParentComponent = createSelector(
  [selectComponents, (_state: RootState, componentId: string) => componentId],
  (components, componentId) => {
    const component = components[componentId];
    if (!component || !component.parentId) return null;
    return components[component.parentId] || null;
  }
);

// Tree structure selectors
export const selectComponentTree = createSelector(
  [selectComponents, selectRootComponents],
  (components, rootComponentIds) => {
    const buildTree = (componentIds: string[]): Component[] => {
      return componentIds
        .map(id => components[id])
        .filter(Boolean)
        .sort((a, b) => a.order - b.order)
        .map(component => ({
          ...component,
          children: buildTree(
            Object.values(components)
              .filter(comp => comp.parentId === component.id)
              .map(comp => comp.id)
          ),
        }));
    };

    return buildTree(rootComponentIds);
  }
);

export const selectComponentPath = createSelector(
  [selectComponents, (_state: RootState, componentId: string) => componentId],
  (components, componentId) => {
    const path: Component[] = [];
    let currentId: string | null = componentId;

    while (currentId) {
      const component: Component | undefined = components[currentId];
      if (!component) break;

      path.unshift(component);
      currentId = component.parentId;
    }

    return path;
  }
);

export const selectComponentDepth = createSelector(
  [selectComponents, (_state: RootState, componentId: string) => componentId],
  (components, componentId) => {
    const component = components[componentId];
    return component ? component.nestingLevel : 0;
  }
);

// Validation selectors
export const selectCanAddComponent = createSelector(
  [
    selectComponentCount,
    (_state: RootState, parentId: string | null) => parentId,
    selectComponents,
  ],
  (componentCount, parentId, components) => {
    // Check component count limit
    if (componentCount >= 200) return false;

    // Check nesting depth
    if (parentId) {
      const parent = components[parentId];
      if (!parent || parent.nestingLevel >= 2) return false; // Max depth is 3 (0, 1, 2)
    }

    return true;
  }
);

export const selectCanMoveComponent = createSelector(
  [
    selectComponents,
    (_state: RootState, componentId: string) => componentId,
    (_state: RootState, _componentId: string, newParentId: string | null) =>
      newParentId,
  ],
  (components, componentId, newParentId) => {
    const component = components[componentId];
    if (!component) return false;

    // Can't move to itself or its children
    if (newParentId === componentId) return false;

    // Check if newParent is a child of component (would create cycle)
    let currentId = newParentId;
    while (currentId) {
      if (currentId === componentId) return false;
      const current = components[currentId];
      if (!current) break;
      currentId = current.parentId;
    }

    // Check nesting depth
    if (newParentId) {
      const newParent = components[newParentId];
      if (!newParent || newParent.nestingLevel >= 2) return false;
    }

    return true;
  }
);

export const selectIsValidDropZone = createSelector(
  [
    selectDragState,
    selectComponents,
    (_state: RootState, dropZoneId: string | null) => dropZoneId,
  ],
  (dragState, components, dropZoneId) => {
    if (!dragState.isDragging) return false;

    // If dragging from palette, check nesting depth
    if (dragState.draggedComponentType && !dragState.draggedComponentId) {
      if (dropZoneId) {
        const dropZone = components[dropZoneId];
        if (!dropZone || dropZone.nestingLevel >= 2) return false;
      }
      return true;
    }

    // If moving existing component, use move validation
    if (dragState.draggedComponentId) {
      const component = components[dragState.draggedComponentId];
      if (!component) return false;

      return selectCanMoveComponent.resultFunc(
        components,
        dragState.draggedComponentId,
        dropZoneId
      );
    }

    return false;
  }
);

// History selectors
export const selectCanUndo = createSelector(
  [selectHistory],
  history => history.past.length > 0
);

export const selectCanRedo = createSelector(
  [selectHistory],
  history => history.future.length > 0
);

export const selectHistoryStats = createSelector([selectHistory], history => ({
  pastCount: history.past.length,
  futureCount: history.future.length,
  canUndo: history.past.length > 0,
  canRedo: history.future.length > 0,
  currentActionType: history.present.actionType,
  maxHistorySize: history.maxHistorySize,
}));

// UI selectors
export const selectPreviewMode = createSelector(
  [selectUI],
  ui => ui.previewMode
);

export const selectIsInlineEditing = createSelector(
  [selectUI],
  ui => ui.isInlineEditing
);

export const selectInlineEditingComponentId = createSelector(
  [selectUI],
  ui => ui.inlineEditingComponentId
);

export const selectPanelVisibility = createSelector([selectUI], ui => ({
  showProperties: ui.showProperties,
  showComponentPalette: ui.showComponentPalette,
  isFocusMode: !ui.showProperties && !ui.showComponentPalette,
}));

export const selectUIStatus = createSelector([selectUI], ui => ({
  isLoading: ui.isLoading,
  error: ui.error,
  hasError: ui.error !== null,
}));

// Complex selectors for optimization
export const selectComponentsByParent = createSelector(
  [selectComponents],
  components => {
    const componentsByParent: Record<string, Component[]> = { root: [] };

    Object.values(components).forEach(component => {
      const parentKey = component.parentId || 'root';
      if (!componentsByParent[parentKey]) {
        componentsByParent[parentKey] = [];
      }
      componentsByParent[parentKey].push(component);
    });

    // Sort each group by order
    Object.values(componentsByParent).forEach(group => {
      group.sort((a, b) => a.order - b.order);
    });

    return componentsByParent;
  }
);

export const selectComponentStats = createSelector(
  [selectComponents],
  components => {
    const stats = {
      total: 0,
      byType: { Text: 0, TextArea: 0, Image: 0, Button: 0 } as Record<
        ComponentType,
        number
      >,
      byNestingLevel: { 0: 0, 1: 0, 2: 0 } as Record<number, number>,
    };

    Object.values(components).forEach(component => {
      stats.total++;
      stats.byType[component.type]++;
      stats.byNestingLevel[component.nestingLevel] =
        (stats.byNestingLevel[component.nestingLevel] || 0) + 1;
    });

    return stats;
  }
);

// Performance selector for canvas rendering
export const selectVisibleComponents = createSelector(
  [selectComponents, selectRootComponents, selectPreviewMode],
  (components, rootComponentIds, previewMode) => {
    // This can be enhanced later with virtualization
    // For now, return all components
    return {
      components,
      rootComponentIds,
      previewMode,
    };
  }
);
