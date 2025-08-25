# Aura Project Structure

## Project Overview

**Aura** is an internal no-code visual content editor built with React 18, TypeScript, and Redux Toolkit. It empowers Marketing and Product teams to create web layouts and promotional materials independently, without engineering support. The project features a sophisticated drag-and-drop interface, real-time property editing, inline text formatting, and HTML export capabilities.

## Technology Stack

- **Frontend Framework**: React 18 with TypeScript
- **State Management**: Redux Toolkit with custom middleware
- **Styling**: CSS Modules with responsive design
- **Build Tool**: Vite for fast development and optimized builds
- **Storage**: IndexedDB (via Dexie.js) for persistent state
- **Code Quality**: ESLint + Prettier with strict TypeScript configuration
- **Drag & Drop**: Native HTML5 implementation (no external libraries)

## Project Architecture

The project follows a modular architecture with clear separation of concerns:

```
aura/
├── 📁 public/               # Static assets
├── 📁 src/                  # Source code
│   ├── 📁 components/       # React components organized by feature
│   ├── 📁 store/           # Redux store with slices and middleware
│   ├── 📁 hooks/           # Custom React hooks
│   ├── 📁 services/        # Business logic and utilities
│   ├── 📁 utils/           # Pure utility functions
│   ├── 📁 styles/          # Global styles and CSS variables
│   └── 📁 contexts/        # React context providers
├── 📁 tasks/               # Implementation task documentation
├── 📄 business-requirements.md
├── 📄 technical-requirements.md
└── 📄 progress.md
```

## Source Code Structure (`src/`)

### 🧩 Components (`src/components/`)

The components are organized by feature domains, each containing their own CSS modules and related components:

#### **Canvas System**
- `Canvas/` - Main editor canvas with drag-drop support
  - `Canvas.tsx` - Main canvas container
  - `ComponentRenderer.tsx` - Renders individual components
  - `DraggableWrapper.tsx` - Makes components draggable
  - `DropZone.tsx` - Handles drop targets
  - `SelectionWrapper.tsx` - Component selection system
  - `EmptyCanvas.tsx` - Placeholder when no components exist
  - `components/` - Canvas-specific component implementations
    - `CanvasText.tsx` - Text component for canvas
    - `CanvasTextArea.tsx` - Multi-line text component
    - `CanvasImage.tsx` - Image component with properties
    - `CanvasButton.tsx` - Interactive button component

#### **Component Palette**
- `ComponentPalette/` - Left sidebar component selection
  - `ComponentPalette.tsx` - Main palette container
  - `PaletteItem.tsx` - Individual draggable palette items
  - `previews/` - Component preview implementations
  - `types.ts` - Type definitions for palette components

#### **Properties Panel**
- `PropertiesPanel/` - Right sidebar property editing
  - `PropertiesPanel.tsx` - Main properties container
  - `PropertyRouter.tsx` - Routes to component-specific properties
  - `*Properties.tsx` - Component-specific property panels
  - `controls/` - Reusable property controls
    - `ColorPicker.tsx` - Color selection control
    - `RangeSlider.tsx` - Numeric range input
    - `ButtonGroup.tsx` - Button group selection

#### **Text Editing System**
- `InlineTextEditor/` - Rich text editing functionality
  - `InlineTextEditor.tsx` - Main inline editor
  - `FloatingToolbar.tsx` - Formatting toolbar
  - `TextEditor.tsx` - Core text editing logic
  - `SelectionManager.ts` - Text selection handling
  - `CommandManager.ts` - Formatting command execution
  - `components/` - Editor-specific components

#### **Preview System**
- `PreviewModes/` - Responsive preview functionality
  - `PreviewContainer.tsx` - Preview mode wrapper
  - `PreviewControls.tsx` - Device mode controls
  - `ZoomControls.tsx` - Zoom functionality
  - `DeviceFrames/` - Device-specific frame components

#### **Export System**
- `Export/` - HTML/CSS export functionality
  - `ExportControls.tsx` - Export interface
  - `ExportPreview.tsx` - Export preview modal

#### **Drag System**
- `DragSystem/` - Native drag-and-drop implementation
  - `DragSystemProvider.tsx` - Drag context provider
- `DragFeedback/` - Visual drag feedback
  - `DragGhost.tsx` - Drag ghost element

#### **UI Components**
- `UI/` - General UI components
  - `HistoryControls.tsx` - Undo/redo controls
  - `HistoryTimeline.tsx` - History visualization

### 🏪 State Management (`src/store/`)

Redux Toolkit-based state management with feature-specific slices:

```
store/
├── index.ts                 # Store configuration
├── 📁 slices/              # Feature-specific state slices
│   ├── canvasSlice.ts      # Canvas state (components, selection)
│   ├── historySlice.ts     # Undo/redo history management
│   └── uiSlice.ts          # UI state (panels, preview mode)
├── 📁 middleware/          # Custom Redux middleware
│   ├── historyMiddleware.ts # Undo/redo functionality
│   └── storageMiddleware.ts # Auto-save to IndexedDB
├── 📁 selectors/           # Reusable state selectors
└── 📁 types/               # TypeScript type definitions
```

### 🎣 Hooks (`src/hooks/`)

Custom React hooks for shared functionality:

- `redux.ts` - Typed Redux hooks (`useAppDispatch`, `useAppSelector`)
- `useDragSystem.ts` - Drag-and-drop system integration
- `useKeyboardShortcuts.ts` - Global keyboard shortcuts
- `usePreviewKeyboardShortcuts.ts` - Preview-specific shortcuts
- `usePropertyUpdates.ts` - Real-time property updates

### 🔧 Services (`src/services/`)

Business logic and utility services:

- `autoSaveService.ts` - Automatic state persistence
- `clipboardService.ts` - Copy/paste functionality
- `cssGenerator.ts` - CSS generation for export
- `htmlExportService.ts` - HTML export functionality
- `database.ts` - IndexedDB database configuration
- `dragManager.ts` - Drag-and-drop coordination
- `exportOptimizer.ts` - Export optimization
- `htmlTemplate.ts` - HTML template generation
- `htmlValidator.ts` - HTML validation
- `stateRestoration.ts` - State restoration from storage
- `storageInitializer.ts` - Storage system initialization
- `storageMonitor.ts` - Storage usage monitoring
- `componentGenerators/` - Component creation utilities

### 🛠️ Utilities (`src/utils/`)

Pure utility functions for common operations:

- `contentSanitizer.ts` - Content sanitization
- `defaultComponents.ts` - Default component configurations
- `dragValidation.ts` - Drag operation validation
- `dropZoneDetection.ts` - Drop zone detection logic
- `historyCompression.ts` - History state compression
- `nestingValidation.ts` - Component nesting validation
- `propertyValidation.ts` - Property value validation
- `responsiveScaling.ts` - Responsive design utilities
- `selectionManager.ts` - Component selection utilities
- `stateValidation.ts` - State integrity validation
- `storageCompression.ts` - Storage data compression
- `textEditingDebounce.ts` - Text editing optimization

### 🎨 Styles (`src/styles/`)

Global styling and CSS variables:

- `globals.css` - Global styles and resets
- `responsive.css` - Responsive design utilities
- `variables.css` - CSS custom properties and design tokens
- `components/` - Shared component styles

### 🌐 Contexts (`src/contexts/`)

React context providers for cross-component state:

- `DragSystemContext.ts` - Drag-and-drop context

## Configuration Files

### Build & Development
- `vite.config.ts` - Vite build configuration with path aliases
- `tsconfig.json` - TypeScript compiler configuration
- `tsconfig.app.json` - App-specific TypeScript settings
- `tsconfig.node.json` - Node.js TypeScript settings

### Code Quality
- `eslint.config.js` - ESLint configuration with TypeScript rules
- `.prettierrc` - Prettier code formatting configuration
- `package.json` - Dependencies and scripts

### Documentation
- `business-requirements.md` - Functional requirements and user stories
- `technical-requirements.md` - Technical specifications and constraints
- `progress.md` - Development progress tracking
- `README.md` - Quick start guide and usage instructions

## Key Features

### 🎯 Core Functionality
- **Visual Drag & Drop**: Native HTML5 implementation with real-time feedback
- **Component Palette**: Text, TextArea, Image, and Button components
- **Properties Panel**: Real-time property editing with instant visual updates
- **Inline Text Editor**: Rich text formatting with floating toolbar
- **Component Nesting**: Support for complex layouts with container components
- **Auto-Save**: Automatic persistence to IndexedDB

### 📱 Preview System
- **Responsive Modes**: Desktop (1024px+), Tablet (768px), Mobile (375px)
- **Real-time Preview**: Instant updates matching final export
- **Device Frames**: Realistic device simulations

### 📤 Export System
- **HTML Export**: Clean, production-ready HTML with embedded CSS
- **Responsive Output**: Mobile-first responsive design
- **Copy to Clipboard**: One-click copying for immediate use

### ⏰ History System
- **50-Step Undo/Redo**: Complete action history with keyboard shortcuts
- **State Snapshots**: Efficient state management with compression
- **Visual Timeline**: History visualization (optional feature)

### 💾 Storage System
- **IndexedDB Integration**: Robust client-side storage with Dexie.js
- **Auto-Save**: Debounced saves every 500ms
- **State Restoration**: Automatic restoration on app startup
- **Storage Monitoring**: Usage tracking with cleanup options

## Development Workflow

### Getting Started
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run linting
npm run lint
```

### Code Organization Principles

1. **Feature-Based Organization**: Components grouped by functionality
2. **CSS Modules**: Component-scoped styling to prevent conflicts
3. **TypeScript Strict Mode**: Full type safety with strict compiler options
4. **Redux Best Practices**: Normalized state with RTK Query patterns
5. **Performance Optimization**: Memoization and efficient re-rendering
6. **Accessibility**: WCAG 2.1 AA compliance throughout

### Design Patterns

- **Provider Pattern**: Context providers for cross-cutting concerns
- **Container/Presenter**: Separation of logic and presentation
- **Hook-Based Logic**: Custom hooks for reusable functionality
- **Middleware Pattern**: Redux middleware for cross-cutting functionality
- **Observer Pattern**: Event-based drag-and-drop system

## Browser Support

- **Chrome 90+** (recommended)
- **Firefox 88+**
- **Safari 14+**
- **Edge 90+**

## Performance Considerations

- **Debounced Updates**: Optimized property changes (100ms debounce)
- **Memoized Components**: React.memo for expensive renders
- **Virtual Scrolling**: Efficient handling of large canvases
- **Compressed Storage**: LZ-string compression for IndexedDB
- **60fps Drag Operations**: Optimized with requestAnimationFrame

## Security & Constraints

- **Content Sanitization**: XSS prevention for user-generated content
- **Native Implementation**: No external drag-and-drop libraries
- **Local Storage Only**: No external APIs or cloud dependencies
- **Type Safety**: Comprehensive TypeScript coverage

## Future Considerations

The architecture is designed to support future enhancements:

- Additional component types
- Advanced layout systems
- Collaboration features
- Plugin system
- Advanced export formats
- Performance monitoring
- Accessibility enhancements

## Contributing

1. Follow existing code patterns and TypeScript conventions
2. Use CSS Modules for component styling
3. Add comprehensive type definitions
4. Test across multiple browsers
5. Ensure WCAG 2.1 AA compliance
6. Update documentation for new features

---

This project structure provides a solid foundation for a professional no-code editor while maintaining flexibility for future enhancements and scalability.
