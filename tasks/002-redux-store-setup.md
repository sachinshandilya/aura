# Task 002: Redux Store Setup & State Management

## Overview
Implement Redux Toolkit store with complete state management architecture for canvas components, history tracking, and UI state.

## Objectives
- Configure Redux Toolkit store
- Create component state slice with flattened structure
- Implement undo/redo history slice (50 steps)
- Set up UI state management
- Create TypeScript interfaces for all state

## Prerequisites
- Task 001 completed (Project setup)
- Redux Toolkit and React-Redux installed

## Implementation Steps

### 1. Define Core TypeScript Interfaces

Create `src/store/types/index.ts`:
```typescript
// Component Types
export type ComponentType = 'Text' | 'TextArea' | 'Image' | 'Button';

// Component Properties Interfaces
export interface BaseComponent {
  id: string;
  type: ComponentType;
  parentId: string | null;
  order: number;
  nestingLevel: number;
  properties: ComponentProperties;
}

export interface ComponentProperties {
  // Common properties
  width?: number;
  height?: number;
  margin?: Spacing;
  padding?: Spacing;
  
  // Text & TextArea
  content?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  
  // Image specific
  src?: string;
  alt?: string;
  objectFit?: 'cover' | 'contain' | 'fill';
  borderRadius?: number;
  
  // Button specific
  url?: string;
  backgroundColor?: string;
  textColor?: string;
}

// State Interfaces
export interface CanvasState {
  components: Record<string, BaseComponent>;
  rootComponents: string[];
  selectedComponent: string | null;
  dragState: DragState | null;
}

export interface UIState {
  previewMode: 'desktop' | 'tablet' | 'mobile';
  isInlineEditing: boolean;
  showProperties: boolean;
}
```

### 2. Create Canvas Slice

Create `src/store/slices/canvasSlice.ts`:
- Implement component CRUD operations
- Handle component selection
- Manage drag state
- Implement nesting logic with depth validation
- Handle component ordering and parent-child relationships

### 3. Create History Slice

Create `src/store/slices/historySlice.ts`:
- Implement undo/redo with 50-step limit
- Create history middleware for tracking actions
- Handle state snapshots efficiently
- Provide undo/redo action creators

### 4. Create UI Slice

Create `src/store/slices/uiSlice.ts`:
- Manage preview mode state
- Handle inline editing state
- Control panel visibility
- Manage loading states

### 5. Configure Store

Create `src/store/index.ts`:
- Combine all slices
- Configure middleware (including history tracking)
- Set up Redux DevTools
- Export typed hooks (useAppDispatch, useAppSelector)

### 6. Create Selectors

Create `src/store/selectors/index.ts`:
- Component selection helpers
- Nesting depth calculators
- Drag validation helpers
- Performance-optimized selectors using reselect

### 7. Create Action Creators

Create comprehensive action creators for:
- Adding/removing components
- Updating component properties
- Managing selection
- Handling drag operations
- Undo/redo operations

### 8. Implement Default Component Values

Create `src/utils/defaultComponents.ts`:
```typescript
export const DEFAULT_COMPONENT_PROPS = {
  Text: {
    content: 'Sample Text',
    fontSize: 16,
    fontWeight: 400,
    color: '#000000'
  },
  TextArea: {
    content: 'Enter text here...',
    fontSize: 14,
    color: '#000000',
    textAlign: 'left' as const
  },
  Image: {
    src: '',
    alt: 'Image',
    objectFit: 'cover' as const,
    width: 300,
    height: 200,
    borderRadius: 0
  },
  Button: {
    content: 'Click me',
    url: '',
    fontSize: 14,
    padding: 12,
    backgroundColor: '#007bff',
    textColor: '#ffffff',
    borderRadius: 4
  }
};
```

### 9. Set Up Store Provider

Update `src/main.tsx`:
- Wrap App with Redux Provider
- Configure store for the application

### 10. Create Custom Hooks

Create `src/hooks/redux.ts`:
- Typed useSelector and useDispatch hooks
- Component-specific selection hooks
- Performance-optimized hooks for common operations

## Deliverables
- ✅ Complete Redux store configuration
- ✅ All TypeScript interfaces defined
- ✅ Canvas state management with component CRUD
- ✅ 50-step undo/redo system
- ✅ UI state management
- ✅ Typed hooks and selectors
- ✅ Default component values
- ✅ Store provider integration

## Acceptance Criteria
1. Redux DevTools shows proper state structure
2. All TypeScript interfaces compile without errors
3. Component addition/removal works through Redux
4. Undo/redo maintains 50-step history
5. Component selection updates state correctly
6. Nesting depth validation works
7. Default component values are properly set
8. All selectors return expected data types

## Dependencies
- Task 001: Project Setup

## Next Tasks
- 003-component-palette
- 004-canvas-layout

## Technical Notes
- Use Immer for immutable state updates (built into Redux Toolkit)
- Implement memoized selectors for performance
- Keep component data flattened for efficient lookups
- Use discriminated unions for component types
- Implement proper error boundaries for state mutations

