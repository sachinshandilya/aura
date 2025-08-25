# Task 004: Canvas Layout Engine

## Overview
Implement the central canvas area with flow-based layout engine, component rendering, and visual feedback systems for drag-and-drop operations.

## Objectives
- Build responsive canvas container (60% width)
- Implement flow-based layout engine using Flexbox
- Create component rendering system
- Set up drop zones and visual indicators
- Handle component positioning and reordering

## Prerequisites
- Task 001 completed (Project setup)
- Task 002 completed (Redux store)
- Task 003 completed (Component palette)

## Implementation Steps

### 1. Create Canvas Container Component

Create `src/components/Canvas/Canvas.tsx`:
- Central area taking 60% width
- Scrollable content with defined boundaries
- Background styling for clear working area
- Overflow handling for large layouts

### 2. Implement Flow-Based Layout Engine

Create `src/components/Canvas/LayoutEngine.tsx`:
- Flexbox-based vertical flow layout
- Automatic component positioning
- Gap management between components
- Responsive behavior for different screen sizes

### 3. Create Component Renderer

Create `src/components/Canvas/ComponentRenderer.tsx`:
- Dynamic component rendering based on type
- Props mapping from Redux state to component
- Wrapper for selection and interaction handling
- Error boundary for component failures

### 4. Build Individual Canvas Components

Create canvas versions of each component type:

#### CanvasText Component
`src/components/Canvas/components/CanvasText.tsx`:
- Renders text with properties from Redux state
- Selection highlighting
- Click handling for property editing
- Contenteditable integration preparation

#### CanvasTextArea Component
`src/components/Canvas/components/CanvasTextArea.tsx`:
- Multi-line text rendering
- Textarea element with controlled value
- Resize handling and constraints
- Text alignment application

#### CanvasImage Component
`src/components/Canvas/components/CanvasImage.tsx`:
- Image rendering with object-fit support
- Error handling for broken images
- Placeholder for missing images
- Responsive sizing constraints

#### CanvasButton Component
`src/components/Canvas/components/CanvasButton.tsx`:
- Button element with custom styling
- Click event handling
- URL validation and display
- Hover and active states

### 5. Implement Drop Zone System

Create `src/components/Canvas/DropZone.tsx`:
- Visual indicators for valid drop areas
- Between-component insertion zones
- Hover highlighting during drag operations
- Container drop zones for nesting

### 6. Create Selection System

Create `src/components/Canvas/SelectionWrapper.tsx`:
- Component selection highlighting
- Single-click selection for parent components
- Double-click selection for nested components
- Visual selection indicators (border, handles)

### 7. Implement Visual Feedback

Create visual feedback systems:
- Drop zone highlighting during drag
- Insertion line indicators
- Invalid drop zone indicators
- Smooth transitions for all interactions

### 8. Build Canvas Controls

Create `src/components/Canvas/CanvasControls.tsx`:
- Canvas-level actions (clear all, etc.)
- Zoom controls (for future enhancement)
- Grid toggle (optional)
- Canvas boundaries indicator

### 9. Implement Component Positioning

Create positioning logic:
- Order-based component arrangement
- Automatic gap and spacing
- Parent-child relationship visualization
- Nesting depth indicators

### 10. Connect to Redux Store

Integrate canvas with Redux:
- Subscribe to component state changes
- Dispatch selection actions
- Handle component property updates
- Manage canvas UI state

## Deliverables
- ✅ Responsive canvas container (60% width)
- ✅ Flow-based layout engine with Flexbox
- ✅ Dynamic component rendering system
- ✅ Four canvas component types rendering correctly
- ✅ Drop zone system with visual feedback
- ✅ Component selection with visual indicators
- ✅ Insertion line indicators for positioning
- ✅ Redux integration for state management
- ✅ Error boundaries for component failures
- ✅ Canvas controls and boundaries

## Acceptance Criteria
1. Canvas takes exactly 60% of screen width
2. Components render in proper flow-based order
3. All four component types display correctly
4. Selection highlighting works for single components
5. Drop zones provide clear visual feedback
6. Insertion indicators show between components
7. Nested components display with proper indentation
8. Canvas scrolls properly when content overflows
9. Component properties update in real-time
10. Performance remains smooth with 50+ components

## Dependencies
- Task 001: Project Setup
- Task 002: Redux Store Setup
- Task 003: Component Palette

## Next Tasks
- 005-native-drag-drop
- 006-properties-panel

## Technical Notes
- Use CSS Flexbox for main layout flow
- Implement component memoization for performance
- Use IntersectionObserver for large canvas optimization
- Ensure proper event delegation for click handling
- Implement proper cleanup for event listeners
- Use CSS custom properties for consistent spacing
- Optimize re-renders with React.memo and useMemo
- Handle edge cases for empty canvas state

## Layout Specifications
- Canvas width: 60% of viewport
- Component spacing: 16px between elements
- Selection border: 2px solid blue (#007bff)
- Drop zone highlight: 2px dashed green (#28a745)
- Insertion line: 2px solid orange (#ffc107)
- Canvas padding: 24px
- Minimum canvas height: 600px
- Maximum component width: 100% of canvas
- Nesting indentation: 24px per level

