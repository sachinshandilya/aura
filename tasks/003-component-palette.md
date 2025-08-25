# Task 003: Component Palette Implementation

## Overview
Create the left sidebar component palette displaying draggable Text, TextArea, Image, and Button components with minimal styling and drag handles.

## Objectives
- Build responsive left sidebar (20% width)
- Create draggable component items
- Implement minimal placeholder styling
- Set up drag initiation system
- Ensure accessibility compliance

## Prerequisites
- Task 001 completed (Project setup)
- Task 002 completed (Redux store)

## Implementation Steps

### 1. Create Palette Container Component

Create `src/components/ComponentPalette/ComponentPalette.tsx`:
- 20% width left sidebar with fixed position
- Scrollable content area
- Professional styling with CSS Modules
- WCAG compliant contrast ratios

### 2. Create Individual Palette Item Component

Create `src/components/ComponentPalette/PaletteItem.tsx`:
- Generic draggable component template
- Minimal placeholder styling per requirement
- Drag handle visual indicator
- Hover and focus states
- Keyboard accessibility support

### 3. Implement Component Previews

Create preview components for each type:

#### Text Component Preview
- Simple text element with placeholder content
- Basic typography styling
- Shows "Text" with minimal border

#### TextArea Component Preview  
- Textarea element with placeholder
- Minimal styling to indicate multi-line capability
- Shows "TextArea" label

#### Image Component Preview
- Placeholder image with icon
- Basic border and dimensions
- Shows "Image" label and placeholder icon

#### Button Component Preview
- Simple button element
- Basic button styling
- Shows "Button" text

### 4. Set Up Drag Initiation

Implement native drag initiation:
- Mouse down event handlers
- Create drag data payload with component type
- Set up drag image/ghost element
- Prevent text selection during drag
- Handle touch events for future mobile support

### 5. Create Drag Data Structure

Define drag payload interface:
```typescript
interface DragData {
  type: 'palette-component';
  componentType: ComponentType;
  id: string; // Generated UUID for new component
  defaultProps: ComponentProperties;
}
```

### 6. Implement CSS Modules Styling

Create `src/components/ComponentPalette/ComponentPalette.module.css`:
- Sidebar layout (20% width)
- Component grid/list layout
- Hover and active states
- Drag cursor indicators
- Responsive design for different screen sizes

### 7. Add Accessibility Features

Implement WCAG 2.1 AA compliance:
- Proper ARIA labels and roles
- Keyboard navigation support
- Focus management
- Screen reader announcements
- High contrast mode support

### 8. Create Palette Header

Add palette section header:
- "Components" title
- Optional search/filter functionality placeholder
- Collapsible sections for component categories

### 9. Implement Drag Visual Feedback

Create drag feedback system:
- Custom drag ghost image
- Cursor change on hover
- Visual feedback during drag initiation
- Smooth transitions and animations

### 10. Connect to Redux Store

Integrate with Redux:
- Dispatch actions when drag starts
- Update UI state for drag operations
- Handle component creation with default props
- Track drag state in store

## Deliverables
- ✅ Responsive component palette sidebar
- ✅ Four draggable component types (Text, TextArea, Image, Button)
- ✅ Minimal placeholder styling for each component
- ✅ Native drag initiation system
- ✅ WCAG 2.1 AA accessibility compliance
- ✅ CSS Modules styling
- ✅ Redux integration for drag state
- ✅ Keyboard navigation support

## Acceptance Criteria
1. Sidebar displays at exactly 20% width
2. All four component types are visible and draggable
3. Drag initiation works with mouse events
4. Minimal styling matches design requirements
5. Accessibility audit passes WCAG 2.1 AA
6. Keyboard navigation works properly
7. Redux store updates on drag initiation
8. Visual feedback is smooth and responsive
9. Components maintain proper focus management
10. Hover states provide clear interaction cues

## Dependencies
- Task 001: Project Setup
- Task 002: Redux Store Setup

## Next Tasks
- 004-canvas-layout
- 005-native-drag-drop

## Technical Notes
- Use CSS Grid or Flexbox for component layout
- Implement proper event delegation for performance
- Use CSS custom properties for consistent theming
- Ensure drag events don't interfere with scrolling
- Optimize for 200+ component performance requirements
- Consider virtual scrolling if palette becomes large
- Use semantic HTML elements for accessibility
- Implement proper error boundaries for component failures

## Design Specifications
- Use 8px grid system for spacing
- Implement consistent color palette
- 200ms transition animations
- Border radius: 4px for components
- Padding: 12px for component items
- Font size: 14px for labels
- Professional, minimal aesthetic

