import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  CanvasState,
  Component,
  ComponentType,
  Position,
} from '@/store/types';
import { MAX_COMPONENTS, MAX_NESTING_DEPTH } from '@/store/types';
import {
  generateComponentId,
  getDefaultPropertiesForComponent,
  calculateNestingLevel,
  isNestingAllowed,
  getNextOrderValue,
} from '@/utils/defaultComponents';

// Initial state
const initialState: CanvasState = {
  components: {},
  rootComponents: [],
  selectedComponent: null,
  dragState: {
    isDragging: false,
    draggedComponentType: null,
    draggedComponentId: null,
    startPosition: null,
    currentPosition: null,
    dropZoneId: null,
    insertPosition: null,
  },
  componentCount: 0,
};

// Payload interfaces
interface AddComponentPayload {
  type: ComponentType;
  parentId?: string | null;
  position?: number;
  properties?: Partial<Component['properties']>;
}

interface UpdateComponentPayload {
  id: string;
  properties: Partial<Component['properties']>;
}

interface MoveComponentPayload {
  componentId: string;
  newPosition: number;
}

interface SetDragStatePayload {
  isDragging: boolean;
  draggedComponentType?: ComponentType | null;
  draggedComponentId?: string | null;
  startPosition?: Position | null;
  currentPosition?: Position | null;
  dropZoneId?: string | null;
  insertPosition?: number | null;
}

const canvasSlice = createSlice({
  name: 'canvas',
  initialState,
  reducers: {
    // Component CRUD Operations
    addComponent: (state, action: PayloadAction<AddComponentPayload>) => {
      const {
        type,
        parentId = null,
        position,
        properties = {},
      } = action.payload;

      // Check component count limit
      if (state.componentCount >= MAX_COMPONENTS) {
        console.warn(
          `Cannot add component: Maximum limit of ${MAX_COMPONENTS} reached`
        );
        return;
      }

      // Check nesting depth
      if (!isNestingAllowed(parentId, state.components)) {
        console.warn(
          `Cannot add component: Maximum nesting depth of ${MAX_NESTING_DEPTH} exceeded`
        );
        return;
      }

      // Generate component
      const componentId = generateComponentId();
      const defaultProperties = getDefaultPropertiesForComponent(type);
      const nestingLevel = calculateNestingLevel(parentId, state.components);
      const order = position ?? getNextOrderValue(parentId, state.components);
      const timestamp = Date.now();

      const newComponent: Component = {
        id: componentId,
        type,
        parentId,
        order,
        nestingLevel,
        properties: { ...defaultProperties, ...properties },
        createdAt: timestamp,
        updatedAt: timestamp,
      } as Component;

      // Add component to state
      state.components[componentId] = newComponent;
      state.componentCount += 1;

      // Update root components or reorder siblings
      if (parentId === null) {
        if (position !== undefined) {
          state.rootComponents.splice(position, 0, componentId);
        } else {
          state.rootComponents.push(componentId);
        }
      } else {
        // Reorder siblings if position specified
        if (position !== undefined) {
          const siblings = Object.values(state.components)
            .filter(
              comp => comp.parentId === parentId && comp.id !== componentId
            )
            .sort((a, b) => a.order - b.order);

          siblings.forEach((sibling, index) => {
            const newOrder = index >= position ? index + 1 : index;
            if (state.components[sibling.id]) {
              state.components[sibling.id].order = newOrder;
            }
          });
        }
      }

      // Select the new component
      state.selectedComponent = componentId;
    },

    removeComponent: (state, action: PayloadAction<string>) => {
      const componentId = action.payload;
      const component = state.components[componentId];

      if (!component) return;

      // Recursively collect all child components
      const toRemove = new Set<string>();
      const collectChildren = (id: string) => {
        toRemove.add(id);
        Object.values(state.components).forEach(comp => {
          if (comp.parentId === id) {
            collectChildren(comp.id);
          }
        });
      };

      collectChildren(componentId);

      // Remove all collected components
      toRemove.forEach(id => {
        delete state.components[id];
        state.componentCount -= 1;
      });

      // Update root components array
      state.rootComponents = state.rootComponents.filter(
        id => !toRemove.has(id)
      );

      // Clear selection if selected component was removed
      if (state.selectedComponent && toRemove.has(state.selectedComponent)) {
        state.selectedComponent = null;
      }

      // Reorder remaining siblings
      const parentId = component.parentId;
      const remainingSiblings = Object.values(state.components)
        .filter(comp => comp.parentId === parentId)
        .sort((a, b) => a.order - b.order);

      remainingSiblings.forEach((sibling, index) => {
        if (state.components[sibling.id]) {
          state.components[sibling.id].order = index;
        }
      });
    },

    updateComponent: (state, action: PayloadAction<UpdateComponentPayload>) => {
      const { id, properties } = action.payload;
      const component = state.components[id];

      if (!component) return;

      // Update properties and timestamp
      const updatedComponent = {
        ...component,
        properties: {
          ...component.properties,
          ...properties,
        } as Component['properties'],
        updatedAt: Date.now(),
      } as Component;
      state.components[id] = updatedComponent;
    },

    duplicateComponent: (state, action: PayloadAction<string>) => {
      const componentId = action.payload;
      const component = state.components[componentId];

      if (!component || state.componentCount >= MAX_COMPONENTS) return;

      // Create duplicate with new ID
      const newId = generateComponentId();
      const newOrder = getNextOrderValue(component.parentId, state.components);
      const timestamp = Date.now();

      const duplicatedComponent: Component = {
        ...component,
        id: newId,
        order: newOrder,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      state.components[newId] = duplicatedComponent;
      state.componentCount += 1;

      // Add to root components if necessary
      if (component.parentId === null) {
        state.rootComponents.push(newId);
      }

      // Select the duplicated component
      state.selectedComponent = newId;
    },

    moveComponent: (state, action: PayloadAction<MoveComponentPayload>) => {
      const { componentId, newPosition } = action.payload;
      const component = state.components[componentId];

      if (!component) return;

      // Since we only support root level, all moves are within root components
      // Remove from current position
      state.rootComponents = state.rootComponents.filter(
        id => id !== componentId
      );

      // Insert at new position
      state.rootComponents.splice(newPosition, 0, componentId);

      // Update component order and timestamp
      state.components[componentId] = {
        ...component,
        order: newPosition,
        updatedAt: Date.now(),
      };

      // Reorder all root components to maintain consistent order values
      state.rootComponents.forEach((id, index) => {
        if (state.components[id]) {
          state.components[id].order = index;
        }
      });
    },

    // Selection Management
    selectComponent: (state, action: PayloadAction<string | null>) => {
      state.selectedComponent = action.payload;
    },

    // Drag State Management
    setDragState: (state, action: PayloadAction<SetDragStatePayload>) => {
      state.dragState = { ...state.dragState, ...action.payload };
    },

    startDrag: (
      state,
      action: PayloadAction<{
        componentType: ComponentType;
        startPosition: Position;
      }>
    ) => {
      const { componentType, startPosition } = action.payload;
      state.dragState = {
        isDragging: true,
        draggedComponentType: componentType,
        draggedComponentId: null,
        startPosition,
        currentPosition: startPosition,
        dropZoneId: null,
        insertPosition: null,
      };
    },

    updateDragPosition: (state, action: PayloadAction<Position>) => {
      if (state.dragState.isDragging) {
        state.dragState.currentPosition = action.payload;
      }
    },

    setDropZone: (
      state,
      action: PayloadAction<{
        dropZoneId: string | null;
        insertPosition: number | null;
      }>
    ) => {
      const { dropZoneId, insertPosition } = action.payload;
      state.dragState.dropZoneId = dropZoneId;
      state.dragState.insertPosition = insertPosition;
    },

    endDrag: state => {
      state.dragState = {
        isDragging: false,
        draggedComponentType: null,
        draggedComponentId: null,
        startPosition: null,
        currentPosition: null,
        dropZoneId: null,
        insertPosition: null,
      };
    },

    // Bulk Operations
    clearCanvas: state => {
      state.components = {};
      state.rootComponents = [];
      state.selectedComponent = null;
      state.componentCount = 0;
      state.dragState = initialState.dragState;
    },

    loadCanvas: (
      state,
      action: PayloadAction<Omit<CanvasState, 'dragState'>>
    ) => {
      const { components, rootComponents, selectedComponent, componentCount } =
        action.payload;
      state.components = components;
      state.rootComponents = rootComponents;
      state.selectedComponent = selectedComponent;
      state.componentCount = componentCount;
      state.dragState = initialState.dragState;
    },
  },
});

export const {
  addComponent,
  removeComponent,
  updateComponent,
  duplicateComponent,
  moveComponent,
  selectComponent,
  setDragState,
  startDrag,
  updateDragPosition,
  setDropZone,
  endDrag,
  clearCanvas,
  loadCanvas,
} = canvasSlice.actions;

export default canvasSlice.reducer;
