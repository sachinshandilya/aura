# Task 007: Component Nesting & Hierarchy Management

## Overview
Implement 3-level component nesting system with visual indicators, parent-child relationship management, and intuitive selection behaviors.

## Objectives
- Enable components to contain other components
- Implement 3-level nesting depth limit
- Create visual nesting indicators
- Build parent-child selection logic
- Add nesting validation and feedback

## Prerequisites
- Task 001 completed (Project setup)
- Task 002 completed (Redux store)
- Task 003 completed (Component palette)
- Task 004 completed (Canvas layout)
- Task 005 completed (Native drag-drop)
- Task 006 completed (Properties panel)

## Implementation Steps

### 1. Enhance Component Data Model

Update Redux state for nesting:
- Verify parent-child relationships in store
- Add nesting level tracking
- Implement container component identification
- Create hierarchy traversal utilities

### 2. Create Container Component System

Create `src/components/Canvas/ContainerWrapper.tsx`:
- Wrapper for components that can contain children
- Drop zone indicators for child placement
- Visual boundaries for container areas
- Padding and margin management for nested content

### 3. Implement Nesting Visual Indicators

Create `src/components/Canvas/NestingIndicators.tsx`:

#### Visual Elements:
- **Container Borders**: Subtle borders around container components
- **Nesting Lines**: Connecting lines showing parent-child relationships
- **Depth Indicators**: Indentation or color coding for nesting levels
- **Drop Zone Highlights**: Special highlighting for container drop zones

#### Dynamic Behavior:
- Show indicators on hover during drag operations
- Highlight valid container targets
- Display depth warnings for deep nesting
- Animate transitions smoothly

### 4. Build Hierarchical Selection System

Create `src/utils/selectionManager.ts`:

#### Selection Behaviors:
- **Single Click**: Select immediate parent container
- **Double Click**: Select child component within container
- **Breadcrumb Navigation**: Allow navigation up/down hierarchy
- **Keyboard Navigation**: Arrow keys for hierarchy traversal

#### Visual Feedback:
- Different selection styles for parent vs child
- Breadcrumb display showing current selection path
- Clear indication of selectable elements

### 5. Implement Nesting Validation

Create `src/utils/nestingValidation.ts`:

#### Validation Rules:
- Maximum 3 nesting levels (excluding root canvas)
- Prevent circular nesting relationships
- Component type compatibility checking
- Size and constraint validation

#### Error Handling:
- Real-time validation during drag operations
- Visual feedback for invalid drops
- Toast notifications for nesting errors
- Graceful fallback for validation failures

### 6. Create Nesting Drop Zones

Enhance `src/components/Canvas/DropTarget.tsx`:

#### Container Drop Zones:
- Internal drop zones within container components
- Between-children insertion zones
- Before/after container drop zones
- Visual differentiation between zone types

#### Smart Drop Detection:
- Hierarchical drop target detection
- Automatic insertion position calculation
- Parent container selection logic
- Conflict resolution for overlapping zones

### 7. Implement Hierarchy Rendering

Create `src/components/Canvas/HierarchyRenderer.tsx`:

#### Recursive Rendering:
- Recursive component tree rendering
- Proper z-index management for layers
- Performance optimization for deep hierarchies
- Memory management for large trees

#### Layout Management:
- Container content flow layout
- Child component positioning
- Spacing and padding inheritance
- Responsive behavior preservation

### 8. Build Nesting Toolbar

Create `src/components/Canvas/NestingToolbar.tsx`:

#### Toolbar Features:
- Move component up/down in hierarchy
- Promote/demote nesting level
- Clear parent relationship
- Duplicate with nesting structure

#### Keyboard Shortcuts:
- Tab: Move into child
- Shift+Tab: Move to parent
- Arrow keys: Navigate siblings
- Escape: Deselect and move to parent

### 9. Create Hierarchy Breadcrumb

Create `src/components/Canvas/HierarchyBreadcrumb.tsx`:

#### Breadcrumb Display:
- Show current selection path (Root > Container > Child)
- Clickable breadcrumb items for navigation
- Truncation for deep hierarchies
- Clear visual hierarchy representation

### 10. Implement Nesting-Aware Drag Operations

Enhance drag system for nesting:

#### Drag Behaviors:
- Drag child out of parent container
- Drag component into container
- Reorder children within container
- Move entire container with children

#### Visual Feedback:
- Container highlighting during drag
- Insertion indicators within containers
- Depth limit warnings
- Invalid target feedback

### 11. Add Nesting Properties

Enhance properties panel for container management:

#### Container Properties:
- Container padding controls
- Child alignment options
- Container background styling
- Overflow behavior settings

#### Child Properties:
- Position within container
- Margin and spacing controls
- Z-index management
- Container relationship display

### 12. Implement Export with Nesting

Update HTML export to handle nested structure:

#### Export Features:
- Proper nested HTML structure
- Container CSS styling
- Child positioning and layout
- Semantic HTML hierarchy

## Deliverables
- ✅ 3-level component nesting system
- ✅ Visual nesting indicators and feedback
- ✅ Hierarchical selection (single/double click)
- ✅ Nesting depth validation and limits
- ✅ Container drop zones and visual feedback
- ✅ Hierarchy breadcrumb navigation
- ✅ Nesting-aware drag operations
- ✅ Enhanced properties for containers
- ✅ Proper HTML export with nesting
- ✅ Performance optimization for deep trees

## Acceptance Criteria
1. Components can be nested up to 3 levels deep
2. Visual indicators clearly show nesting relationships
3. Single click selects parent, double click selects child
4. Nesting depth validation prevents over-nesting
5. Container drop zones provide clear visual feedback
6. Breadcrumb navigation works for hierarchy traversal
7. Drag operations respect nesting rules
8. Performance remains smooth with complex hierarchies
9. Properties panel shows container-specific controls
10. HTML export maintains proper nested structure
11. Keyboard navigation works through hierarchy
12. Error handling prevents invalid nesting states

## Dependencies
- Task 001: Project Setup
- Task 002: Redux Store Setup
- Task 003: Component Palette
- Task 004: Canvas Layout
- Task 005: Native Drag-Drop
- Task 006: Properties Panel

## Next Tasks
- 008-inline-text-editor
- 009-undo-redo-system

## Technical Notes
- Use recursive algorithms for hierarchy traversal
- Implement proper cleanup for nested event listeners
- Optimize rendering with React.memo for nested components
- Use CSS containment for performance with deep nesting
- Handle edge cases for component deletion in hierarchies
- Implement proper focus management for nested selection
- Consider using React Context for hierarchy state
- Use CSS custom properties for consistent nesting styling

## Nesting Specifications
- Maximum depth: 3 levels (excluding root canvas)
- Container padding: 16px default
- Nesting indicator width: 2px
- Indentation per level: 24px
- Container border: 1px dashed #ccc
- Selection depth indicator: Different colored borders
- Drop zone highlight: 2px solid blue
- Invalid drop feedback: 2px solid red
- Animation duration: 200ms ease-out

## Performance Requirements
- Maintain smooth interactions with 10+ nested components
- Optimize recursive rendering for deep hierarchies
- Use efficient algorithms for hierarchy traversal
- Implement lazy loading for complex nested structures
- Cache hierarchy calculations for performance
- Use CSS transforms for smooth nesting animations

