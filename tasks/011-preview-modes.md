# Task 011: Preview Modes & Responsive Design

## Overview
Implement desktop, tablet, and mobile preview modes with accurate responsive behavior that matches final HTML export rendering.

## Objectives
- Create three preview modes (desktop, tablet, mobile)
- Implement responsive component behavior
- Build preview mode UI controls
- Ensure exact matching with exported HTML
- Add smooth transitions between modes

## Prerequisites
- Task 001 completed (Project setup)
- Task 002 completed (Redux store)
- Task 003 completed (Component palette)
- Task 004 completed (Canvas layout)
- Task 005 completed (Native drag-drop)
- Task 006 completed (Properties panel)
- Task 007 completed (Component nesting)
- Task 008 completed (Inline text editor)
- Task 009 completed (Undo/redo system)
- Task 010 completed (Auto-save IndexedDB)

## Implementation Steps

### 1. Create Preview Mode Container

Create `src/components/PreviewModes/PreviewContainer.tsx`:

#### Container Features:
- Switchable viewport widths (1024px, 768px, 375px)
- Centered preview area with device frame
- Hide editor UI elements in preview mode
- Smooth transitions between mode changes
- Device-specific styling and behaviors

### 2. Build Preview Mode Controls

Create `src/components/PreviewModes/PreviewControls.tsx`:

#### Control Features:
- Desktop/Tablet/Mobile toggle buttons
- Current mode indicator
- Viewport size display
- Exit preview mode button
- Keyboard shortcuts (D, T, M keys)

#### UI Design:
- Floating control bar
- Clear visual mode indicators
- Responsive control layout
- Touch-friendly buttons for tablet mode

### 3. Implement Responsive Component System

Create `src/components/Canvas/ResponsiveWrapper.tsx`:

#### Responsive Features:
- Component size adjustments per breakpoint
- Text scaling for different screen sizes
- Image responsive behavior
- Button touch-friendly sizing
- Layout reflow for smaller screens

#### Breakpoint Specifications:
```typescript
const BREAKPOINTS = {
  desktop: { width: 1024, minWidth: 1024 },
  tablet: { width: 768, minWidth: 768, maxWidth: 1023 },
  mobile: { width: 375, minWidth: 375, maxWidth: 767 }
};
```

### 4. Create Device Frame Components

Create `src/components/PreviewModes/DeviceFrames/`:

#### Device Frame Features:
- Visual device bezels for tablet/mobile
- Screen size indicators
- Orientation handling (portrait/landscape)
- Realistic device appearance
- Optional device selection (iPhone, iPad, etc.)

#### Frame Components:
- `DesktopFrame.tsx`: Clean browser-like frame
- `TabletFrame.tsx`: iPad-style frame with rounded corners
- `MobileFrame.tsx`: iPhone-style frame with notch

### 5. Implement Responsive CSS System

Create `src/styles/responsive.css`:

#### Responsive Styles:
- CSS media queries matching breakpoints
- Component scaling rules
- Typography responsive scaling
- Spacing adjustments per device
- Touch-friendly interaction areas

#### CSS Custom Properties:
```css
:root {
  --font-scale-desktop: 1;
  --font-scale-tablet: 0.9;
  --font-scale-mobile: 0.8;
  --touch-target-size: 44px;
  --spacing-scale: 1;
}
```

### 6. Build Preview Mode Reducer

Create preview mode state management:

#### State Structure:
```typescript
interface PreviewState {
  currentMode: 'desktop' | 'tablet' | 'mobile';
  isPreviewActive: boolean;
  deviceOrientation: 'portrait' | 'landscape';
  showDeviceFrame: boolean;
  zoomLevel: number;
}
```

### 7. Create Responsive Text Scaling

Create `src/utils/responsiveScaling.ts`:

#### Scaling Features:
- Automatic font size adjustments
- Line height responsive scaling
- Reading distance optimization
- Accessibility compliance maintenance
- User preference override options

#### Scaling Logic:
- Desktop: 100% scale (baseline)
- Tablet: 90% scale with touch optimizations
- Mobile: 80% scale with readability focus

### 8. Implement Touch-Friendly Components

Create mobile-optimized component behaviors:

#### Mobile Optimizations:
- Larger tap targets (44px minimum)
- Increased spacing between elements
- Swipe gesture support for navigation
- Touch feedback animations
- Reduced cognitive load layouts

### 9. Build Preview Export Validation

Create `src/utils/previewValidation.ts`:

#### Validation Features:
- Compare preview rendering with export HTML
- CSS consistency checking
- Layout difference detection
- Performance impact analysis
- Cross-browser compatibility testing

### 10. Create Zoom Controls

Create `src/components/PreviewModes/ZoomControls.tsx`:

#### Zoom Features:
- Zoom levels: 50%, 75%, 100%, 125%, 150%
- Fit-to-screen automatic zoom
- Zoom to selection functionality
- Pan and zoom with mouse/touch
- Reset zoom shortcut

### 11. Implement Keyboard Navigation

Create preview mode keyboard shortcuts:

#### Keyboard Shortcuts:
- **D**: Switch to desktop mode
- **T**: Switch to tablet mode
- **M**: Switch to mobile mode
- **Escape**: Exit preview mode
- **+/-**: Zoom in/out
- **0**: Reset zoom to 100%

### 12. Build Performance Monitoring

Create `src/utils/previewPerformance.ts`:

#### Performance Features:
- Rendering time measurement
- Layout shift detection
- Memory usage monitoring
- Frame rate tracking during transitions
- Performance budgets and warnings

## Deliverables
- ✅ Three accurate preview modes (desktop/tablet/mobile)
- ✅ Responsive component behavior matching export
- ✅ Device frame UI with realistic appearance
- ✅ Preview mode controls with keyboard shortcuts
- ✅ Smooth transitions between modes
- ✅ Touch-optimized mobile experience
- ✅ Zoom controls for detailed inspection
- ✅ Performance monitoring and optimization
- ✅ CSS system matching final export exactly
- ✅ Accessibility compliance across all modes

## Acceptance Criteria
1. Desktop preview shows content at 1024px+ width
2. Tablet preview accurately simulates 768px viewport
3. Mobile preview matches 375px mobile experience
4. Component scaling matches exported HTML exactly
5. Device frames provide realistic visual context
6. Preview mode transitions are smooth (≤200ms)
7. Touch targets meet 44px minimum requirement
8. Keyboard shortcuts work for mode switching
9. Zoom controls allow detailed inspection
10. Performance remains smooth across all modes
11. Text remains readable at all sizes
12. Layout reflow works correctly on size changes

## Dependencies
- Task 001: Project Setup
- Task 002: Redux Store Setup
- Task 003: Component Palette
- Task 004: Canvas Layout
- Task 005: Native Drag-Drop
- Task 006: Properties Panel
- Task 007: Component Nesting
- Task 008: Inline Text Editor
- Task 009: Undo/Redo System
- Task 010: Auto-save IndexedDB

## Next Tasks
- 012-html-export
- 013-accessibility-wcag

## Technical Notes
- Use CSS Container Queries for modern responsive behavior
- Implement viewport meta tag simulation for accurate mobile preview
- Use CSS transforms for smooth zoom and pan operations
- Implement proper touch event handling for mobile interactions
- Consider using ResizeObserver for responsive component updates
- Use CSS custom properties for dynamic scaling
- Implement proper focus management for keyboard navigation
- Handle high-DPI displays correctly

## Responsive Specifications
- **Desktop**: 1024px+ width, full feature access
- **Tablet**: 768px width, touch-optimized, 90% text scale
- **Mobile**: 375px width, mobile-first design, 80% text scale
- **Touch Targets**: 44px minimum for mobile/tablet
- **Transitions**: 200ms ease-out for mode changes
- **Zoom Range**: 50% - 150% with 25% increments
- **Performance**: 60fps during transitions and interactions

## Device Frame Specifications
- **Desktop**: Clean browser window simulation
- **Tablet**: iPad-style rounded corners, 768x1024 aspect
- **Mobile**: iPhone-style with notch, 375x812 aspect
- **Colors**: #333 for frames, subtle shadows
- **Border Radius**: 12px for tablet, 24px for mobile
- **Shadow**: 0 4px 20px rgba(0,0,0,0.1)

