# Task 006: Properties Panel & Real-time Updates

## Overview
Implement the right sidebar properties panel with dynamic component-specific controls and real-time property updates that reflect immediately on the canvas.

## Objectives
- Build responsive right sidebar (20% width)
- Create dynamic property controls for each component type
- Implement real-time updates with debouncing
- Add form validation and error handling
- Ensure accessibility compliance

## Prerequisites
- Task 001 completed (Project setup)
- Task 002 completed (Redux store)
- Task 003 completed (Component palette)
- Task 004 completed (Canvas layout)
- Task 005 completed (Native drag-drop)

## Implementation Steps

### 1. Create Properties Panel Container

Create `src/components/PropertiesPanel/PropertiesPanel.tsx`:
- Right sidebar at 20% width
- Responsive design for different screen sizes
- Scrollable content area
- Professional styling with CSS Modules

### 2. Build Dynamic Property Router

Create `src/components/PropertiesPanel/PropertyRouter.tsx`:
- Route to correct property panel based on selected component
- Handle empty selection state
- Smooth transitions between different property panels
- Error boundaries for property rendering

### 3. Implement Text Component Properties

Create `src/components/PropertiesPanel/TextProperties.tsx`:

#### Controls Required:
- **Content**: Textarea input for text content
- **Font Size**: Range slider (8-72px) with number input
- **Font Weight**: Dropdown (400-Normal, 700-Bold)
- **Color**: Color picker with hex input
- **Text Align**: Button group (Left, Center, Right)

#### Features:
- Real-time updates with 100ms debouncing
- Input validation and constraints
- Keyboard accessibility
- Visual feedback for changes

### 4. Implement TextArea Component Properties

Create `src/components/PropertiesPanel/TextAreaProperties.tsx`:

#### Controls Required:
- **Content**: Large textarea for multi-line content
- **Font Size**: Range slider with number input
- **Color**: Color picker with hex input
- **Text Align**: Button group (Left, Center, Right)
- **Rows**: Number input for textarea height

#### Features:
- Auto-resize textarea based on content
- Character count display
- Real-time preview updates

### 5. Implement Image Component Properties

Create `src/components/PropertiesPanel/ImageProperties.tsx`:

#### Controls Required:
- **Image URL**: Text input with validation
- **Alt Text**: Text input for accessibility
- **Object Fit**: Dropdown (Cover, Contain, Fill)
- **Border Radius**: Range slider (0-50px)
- **Width**: Number input with units
- **Height**: Number input with units

#### Features:
- Image preview thumbnail
- URL validation and error handling
- Aspect ratio preservation options
- Loading state indicators

### 6. Implement Button Component Properties

Create `src/components/PropertiesPanel/ButtonProperties.tsx`:

#### Controls Required:
- **Button Text**: Text input
- **URL**: Text input with validation
- **Font Size**: Range slider with number input
- **Padding**: Number inputs for top/right/bottom/left
- **Background Color**: Color picker
- **Text Color**: Color picker
- **Border Radius**: Range slider

#### Features:
- Link validation and preview
- Color contrast checking
- Button preview within properties

### 7. Create Reusable Property Controls

Create shared components in `src/components/PropertiesPanel/controls/`:

#### ColorPicker.tsx
- Custom color picker with hex input
- Predefined color palette
- Accessibility compliant
- Keyboard navigation support

#### RangeSlider.tsx
- Custom range slider with number input
- Min/max validation
- Step controls
- Visual feedback

#### ButtonGroup.tsx
- Radio button group for options
- Keyboard navigation
- Clear visual states
- ARIA support

### 8. Implement Real-time Updates

Create `src/hooks/usePropertyUpdates.ts`:
- Debounced property updates (100ms)
- Optimistic UI updates
- Error handling and rollback
- Performance optimization

### 9. Add Property Validation

Create `src/utils/propertyValidation.ts`:
- Input validation rules
- Type checking and constraints
- Error message generation
- Sanitization utilities

### 10. Connect to Redux Store

Integrate properties panel with Redux:
- Subscribe to selected component changes
- Dispatch property update actions
- Handle real-time state synchronization
- Manage loading and error states

### 11. Implement Property Panel Header

Create property panel header:
- Selected component type display
- Component name/ID
- Deselect button
- Collapse/expand functionality

### 12. Add Accessibility Features

Implement WCAG 2.1 AA compliance:
- Proper form labels and descriptions
- Keyboard navigation
- Screen reader support
- Focus management
- High contrast mode support

## Deliverables
- ✅ Responsive properties panel (20% width)
- ✅ Dynamic property controls for all 4 component types
- ✅ Real-time updates with 100ms debouncing
- ✅ Comprehensive form validation
- ✅ Reusable control components
- ✅ WCAG 2.1 AA accessibility compliance
- ✅ Redux integration for state management
- ✅ Error handling and user feedback
- ✅ Professional UI design
- ✅ Keyboard navigation support

## Acceptance Criteria
1. Properties panel displays at exactly 20% width
2. Correct property controls show for each component type
3. Property changes reflect on canvas within 100ms
4. All form controls have proper validation
5. Accessibility audit passes WCAG 2.1 AA
6. Keyboard navigation works throughout
7. Color pickers provide consistent color selection
8. Range sliders have proper min/max constraints
9. Real-time updates don't cause performance issues
10. Error states provide clear user feedback
11. Properties persist correctly in Redux store
12. Panel handles component deselection gracefully

## Dependencies
- Task 001: Project Setup
- Task 002: Redux Store Setup
- Task 003: Component Palette
- Task 004: Canvas Layout
- Task 005: Native Drag-Drop

## Next Tasks
- 007-component-nesting
- 008-inline-text-editor

## Technical Notes
- Use controlled components for all form inputs
- Implement proper cleanup for event listeners
- Use CSS custom properties for consistent theming
- Optimize re-renders with React.memo and useMemo
- Handle edge cases for invalid property values
- Implement proper error boundaries
- Use semantic HTML for accessibility
- Consider virtual scrolling for large property lists

## Property Specifications
- Font size range: 8px - 72px
- Border radius range: 0px - 50px
- Padding range: 0px - 100px
- Color format: Hex with alpha support
- Debounce delay: 100ms
- Animation duration: 200ms
- Input validation: Real-time with visual feedback
- Error display: Toast notifications + inline messages

## UI Design Requirements
- Use 8px grid system for spacing
- Consistent form field height: 36px
- Label font size: 12px
- Input font size: 14px
- Section spacing: 24px
- Control spacing: 16px
- Border radius: 4px for inputs
- Focus ring: 2px blue outline

