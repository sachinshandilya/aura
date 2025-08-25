# Task 005: Native Drag-and-Drop System

## Overview
Implement complete native drag-and-drop functionality using browser events, enabling component movement from palette to canvas and within canvas, with visual feedback and validation.

## Objectives
- Build native drag-and-drop using mouse events only
- Implement drag from palette to canvas
- Enable component reordering within canvas
- Add visual feedback during drag operations
- Validate drop targets and nesting rules

## Prerequisites
- Task 001 completed (Project setup)
- Task 002 completed (Redux store)
- Task 003 completed (Component palette)
- Task 004 completed (Canvas layout)

## Implementation Steps

### 1. Create Drag Manager Service

Create `src/services/dragManager.ts`:
- Central drag state management
- Drag operation lifecycle handling
- Event coordination between components
- Performance optimization with RAF

### 2. Implement Core Drag Events

Create drag event handlers:

#### Mouse Events System
- `mousedown`: Initiate drag operation
- `mousemove`: Track drag position and update visuals
- `mouseup`: Complete drag operation
- Global event listeners for smooth dragging

#### Drag State Management
```typescript
interface DragState {
  isDragging: boolean;
  dragType: 'palette-component' | 'canvas-component';
  sourceId: string;
  componentType?: ComponentType;
  ghostElement?: HTMLElement;
  dropTarget?: string;
  insertionIndex?: number;
}
```

### 3. Create Drag Visual Feedback

Create `src/components/DragFeedback/DragGhost.tsx`:
- Custom ghost element following cursor
- Semi-transparent component preview
- Size and positioning calculations
- Smooth movement with transform3d

### 4. Implement Drop Zone Detection

Create `src/utils/dropZoneDetection.ts`:
- Real-time drop target detection
- Insertion position calculation
- Nesting depth validation
- Invalid drop prevention

### 5. Build Insertion Indicators

Create `src/components/Canvas/InsertionIndicator.tsx`:
- Visual line between components during drag
- Dynamic positioning based on mouse location
- Smooth animations for show/hide
- Clear visual feedback for valid/invalid drops

### 6. Implement Palette Drag

Enhance `src/components/ComponentPalette/PaletteItem.tsx`:
- Mouse event handlers for drag initiation
- Create new component instance on drag start
- Generate unique IDs for new components
- Handle drag cancellation

### 7. Implement Canvas Component Drag

Create `src/components/Canvas/DraggableWrapper.tsx`:
- Wrap canvas components for drag functionality
- Handle existing component movement
- Preserve component state during drag
- Update parent-child relationships

### 8. Create Drop Target System

Create `src/components/Canvas/DropTarget.tsx`:
- Identify valid drop locations
- Handle nested component drops
- Validate nesting depth (3 levels max)
- Provide visual feedback for valid/invalid targets

### 9. Implement Drag Validation

Create `src/utils/dragValidation.ts`:
- Check nesting depth limits
- Validate parent-child relationships
- Prevent circular nesting
- Check component compatibility

### 10. Connect to Redux Store

Integrate drag system with Redux:
- Dispatch drag start/end actions
- Update component positions
- Handle component creation/movement
- Maintain drag state in store

### 11. Add Performance Optimizations

Implement performance enhancements:
- Throttle mousemove events with RAF
- Debounce drop zone calculations
- Optimize DOM queries
- Use transform instead of position for smooth movement

### 12. Handle Edge Cases

Address edge cases:
- Drag outside canvas boundaries
- Multiple rapid drag operations
- Component deletion during drag
- Browser window focus loss

## Deliverables
- ✅ Complete native drag-and-drop system
- ✅ Drag from palette to canvas functionality
- ✅ Component reordering within canvas
- ✅ Visual feedback with ghost element
- ✅ Insertion indicators between components
- ✅ Drop zone validation and highlighting
- ✅ Nesting depth validation (3 levels max)
- ✅ Performance optimization with RAF
- ✅ Redux integration for state management
- ✅ Edge case handling and error prevention

## Acceptance Criteria
1. Smooth 60fps drag operations
2. Components can be dragged from palette to canvas
3. Existing components can be reordered on canvas
4. Visual feedback appears during all drag operations
5. Insertion indicators show correct drop positions
6. Nesting depth validation prevents over-nesting
7. Invalid drop targets are clearly indicated
8. Drag operations can be cancelled (ESC key)
9. Performance remains smooth with 50+ components
10. All drag operations update Redux state correctly
11. Ghost element follows cursor smoothly
12. Drop zones highlight appropriately

## Dependencies
- Task 001: Project Setup
- Task 002: Redux Store Setup
- Task 003: Component Palette
- Task 004: Canvas Layout

## Next Tasks
- 006-properties-panel
- 007-component-nesting

## Technical Notes
- Use `requestAnimationFrame` for smooth animations
- Implement proper event cleanup to prevent memory leaks
- Use CSS `transform3d` for GPU-accelerated movement
- Avoid using HTML5 drag-and-drop API as per constraints
- Implement proper touch event handling for future mobile support
- Use document-level event listeners for global drag tracking
- Optimize DOM queries with caching
- Handle browser-specific quirks for consistent behavior

## Performance Requirements
- Maintain 60fps during drag operations
- Throttle events to max 60 calls per second
- Use efficient algorithms for drop zone detection
- Minimize DOM manipulations during drag
- Implement lazy loading for large component lists
- Cache frequently accessed DOM elements
- Use Web Workers for heavy calculations if needed

## Visual Specifications
- Ghost element opacity: 0.7
- Insertion line width: 2px
- Insertion line color: #ffc107 (orange)
- Valid drop zone: 2px dashed #28a745 (green)
- Invalid drop zone: 2px dashed #dc3545 (red)
- Drag cursor: `grabbing`
- Hover cursor: `grab`
- Animation duration: 200ms ease-out

