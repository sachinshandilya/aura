# Aura Architecture Documentation

## Executive Summary

Aura is a sophisticated no-code visual content editor built using modern web technologies with a focus on performance, maintainability, and extensibility. This document details the architectural decisions, design patterns, and technical justifications that form the foundation of the system.

## Architectural Pattern: Flux Architecture with Redux Toolkit

### Pattern Selection Rationale

We chose the **Flux architecture** implemented via **Redux Toolkit** for several critical reasons:

1. **Predictable State Management**: Unidirectional data flow ensures debugging and reasoning about state changes
2. **Complex Undo/Redo Requirements**: Time-travel debugging capabilities essential for our 50-step history system
3. **Multi-Component Coordination**: Complex drag-and-drop operations require centralized state coordination
4. **Performance Optimization**: Selective re-rendering through granular state subscriptions
5. **Developer Experience**: Redux DevTools provide comprehensive debugging capabilities

### Alternative Patterns Considered

| Pattern | Pros | Cons | Why Rejected |
|---------|------|------|--------------|
| Context + useReducer | Simpler setup, built-in | Poor performance with frequent updates | Performance concerns with drag operations |
| Zustand | Lightweight, less boilerplate | Limited time-travel debugging | Insufficient undo/redo capabilities |
| Valtio | Proxy-based reactivity | Less mature ecosystem | Complex proxy interactions with drag system |
| MobX | Automatic reactivity | Hidden dependencies, harder debugging | Unpredictable behavior with complex state |

## System Architecture Diagram

```mermaid
graph TB
    subgraph "Presentation Layer"
        UI[React Components]
        Canvas[Canvas System]
        Palette[Component Palette]
        Properties[Properties Panel]
        Preview[Preview System]
    end

    subgraph "State Management Layer"
        Store[Redux Store]
        CanvasSlice[Canvas Slice]
        HistorySlice[History Slice]
        UISlice[UI Slice]
    end

    subgraph "Service Layer"
        DragService[Drag Manager]
        ExportService[HTML Export Service]
        StorageService[IndexedDB Service]
        ValidationService[State Validation]
    end

    subgraph "Utility Layer"
        Validators[Component Validators]
        Generators[Component Generators]
        Utils[Pure Utilities]
    end

    subgraph "Middleware Layer"
        HistoryMW[History Middleware]
        StorageMW[Storage Middleware]
        ValidationMW[Validation Middleware]
    end

    subgraph "Storage Layer"
        IndexedDB[(IndexedDB)]
        LocalStorage[(LocalStorage)]
    end

    %% Data Flow
    UI --> Store
    Store --> CanvasSlice
    Store --> HistorySlice
    Store --> UISlice
    
    CanvasSlice --> HistoryMW
    HistoryMW --> HistorySlice
    HistoryMW --> StorageMW
    StorageMW --> IndexedDB
    
    Canvas --> DragService
    DragService --> Store
    
    Properties --> ValidationService
    ValidationService --> Store
    
    Preview --> ExportService
    ExportService --> Generators
    
    Store --> UI
    IndexedDB --> StorageService
    StorageService --> Store
```

## Technology Justification

### Core Technologies

#### React 18 + TypeScript
**Chosen for:**
- **Type Safety**: Prevents runtime errors and improves developer experience [[memory:6525198]]
- **Component Composition**: Natural fit for our component-based editor
- **Performance**: Concurrent rendering and automatic batching for smooth interactions
- **Ecosystem**: Vast ecosystem for additional features and tooling
- **Developer Experience**: Excellent debugging tools and community support

**Alternatives Considered:**
- **Vue 3**: Good reactivity but smaller TypeScript ecosystem
- **Svelte**: Great performance but limited component library ecosystem
- **Angular**: Over-engineered for our use case, steep learning curve

#### Redux Toolkit (RTK)
**Chosen for:**
- **Immutability**: Immer integration prevents accidental state mutations
- **DevTools**: Time-travel debugging crucial for undo/redo development
- **Middleware System**: Flexible architecture for cross-cutting concerns
- **Type Safety**: Excellent TypeScript integration
- **Performance**: Optimized selectors and minimal re-renders

**Alternatives Considered:**
- **React Query + Context**: Good for server state but inadequate for complex client state
- **Recoil**: Experimental status and Facebook dependency
- **Jotai**: Atomic approach doesn't fit our hierarchical component state

#### Vite
**Chosen for:**
- **Development Speed**: Near-instant hot module replacement
- **ES Modules**: Native browser module support for better performance
- **TypeScript Support**: First-class TypeScript integration
- **Build Performance**: Rollup-based bundling for optimized production builds
- **Plugin Ecosystem**: Rich ecosystem for extending functionality

**Alternatives Considered:**
- **Create React App**: Slower development builds, limited configuration
- **Webpack**: Configuration complexity, slower development server
- **Parcel**: Less control over build process, newer ecosystem

#### CSS Modules
**Chosen for:**
- **Scoped Styling**: Prevents style conflicts between components
- **TypeScript Integration**: Type-safe class name usage
- **Performance**: No runtime CSS-in-JS overhead
- **Maintainability**: Clear component-style coupling [[memory:6525227]]

**Alternatives Considered:**
- **Styled Components**: Runtime overhead, theme complexity
- **Emotion**: Good performance but adds dependency complexity
- **Tailwind CSS**: Utility-first approach doesn't fit our custom design system

#### IndexedDB (via Dexie.js)
**Chosen for:**
- **Storage Capacity**: Much larger storage limits than localStorage
- **Async Operations**: Non-blocking database operations
- **TypeScript Support**: Excellent TypeScript integration via Dexie
- **Structured Queries**: Complex querying capabilities for future features
- **Offline Support**: Works completely offline

**Alternatives Considered:**
- **localStorage**: Limited storage capacity (5-10MB)
- **WebSQL**: Deprecated technology
- **Custom API**: Requires backend infrastructure, defeats "local-only" requirement

## State Management Architecture

### State Structure Justification

Our state architecture follows a **normalized, flat structure** with relational references:

```typescript
interface CanvasState {
  components: Record<string, Component>     // Normalized component storage
  rootComponents: string[]                  // Root-level component ordering
  selectedComponent: string | null          // Single selection model
  dragState: DragState                     // Transient drag operations
  componentCount: number                   // Performance optimization
}
```

#### Design Decisions:

1. **Normalized Components**: O(1) component lookup, prevents data duplication
2. **Flat Hierarchy**: Simplifies state updates, prevents deep nesting issues
3. **Reference-Based Relations**: `parentId` references enable efficient tree operations
4. **Separation of Concerns**: Drag state isolated from persistent component state

### Component Data Model

We use **discriminated unions** for type safety while maintaining flexibility:

```typescript
type Component = TextComponent | TextAreaComponent | ImageComponent | ButtonComponent

interface BaseComponent {
  id: string                    // UUID for uniqueness
  type: ComponentType          // Discriminator for type safety
  parentId: string | null     // Hierarchical relationship
  order: number               // Positioning within parent
  nestingLevel: number        // Depth validation
  properties: ComponentProperties  // Type-specific properties
  createdAt: number          // Audit trail
  updatedAt: number          // Change tracking
}
```

#### Benefits:
- **Type Safety**: TypeScript ensures correct property access
- **Extensibility**: Easy to add new component types
- **Performance**: Efficient serialization and deserialization
- **Validation**: Runtime type checking for data integrity

## Undo/Redo System Architecture

### Implementation Strategy: Command Pattern + State Snapshots

Our undo/redo system combines the **Command Pattern** with **state snapshots** for robust history management:

#### Architecture Components:

1. **History Slice**: Manages past/present/future state snapshots
2. **History Middleware**: Intelligent action tracking and debouncing
3. **State Validation**: Ensures state integrity across history operations
4. **Compression**: Memory optimization for long history chains

#### Key Design Decisions:

**State Snapshots Over Command Replay:**
- **Simplicity**: No need to maintain command inverses
- **Reliability**: Immune to bugs in command implementations
- **Performance**: Direct state restoration without computation
- **Debugging**: Full state inspection at any history point

**Intelligent Action Tracking:**
```typescript
// Only specific actions are tracked
const TRACKABLE_ACTIONS = [
  'canvas/addComponent',
  'canvas/removeComponent', 
  'canvas/updateComponent',
  'canvas/moveComponent',
  'canvas/duplicateComponent'
] as const
```

**Debounced History Updates:**
- **Text Editing**: 500ms debounce to prevent history spam
- **Rapid Actions**: 300ms debounce for quick successive operations
- **Immediate Actions**: No debounce for structural changes

**Memory Management:**
- **50-Step Limit**: Balances functionality with memory usage
- **Compression**: Periodic history compression for long sessions
- **Cleanup**: Automatic cleanup on component unmount

### History Middleware Flow

```mermaid
sequenceDiagram
    participant Action
    participant Middleware
    participant History
    participant Canvas
    participant Storage

    Action->>Middleware: Trackable Action
    Middleware->>Middleware: Should Track?
    alt Text Editing
        Middleware->>Middleware: Debounce 500ms
    else Rapid Action
        Middleware->>Middleware: Debounce 300ms
    else Structural Change
        Middleware->>History: Push Immediately
    end
    
    Middleware->>Canvas: Get Current State
    Canvas->>Middleware: Canvas State
    Middleware->>Middleware: Validate State
    Middleware->>History: Push to History
    History->>Storage: Auto-save
```

## Component Architecture

### Component Organization Strategy

We follow a **feature-based organization** with **domain-driven design** principles:

```
components/
├── Canvas/           # Main editing surface
├── ComponentPalette/ # Component selection
├── PropertiesPanel/  # Property editing
├── InlineTextEditor/ # Rich text editing
├── PreviewModes/     # Responsive preview
├── Export/           # HTML generation
├── DragSystem/       # Drag-and-drop coordination
└── UI/              # Shared UI components
```

#### Design Principles:

1. **Single Responsibility**: Each component has one clear purpose
2. **Composition Over Inheritance**: Favor component composition
3. **Props Down, Events Up**: Unidirectional data flow
4. **Minimal State**: Push state to Redux, minimize local state
5. **Performance**: Memoization for expensive operations

### Native Drag-and-Drop Implementation

We implemented **native HTML5 drag-and-drop** without external libraries for several reasons:

#### Why Native Implementation?

1. **Full Control**: Complete customization of drag behavior
2. **Performance**: No abstraction layer overhead
3. **Reliability**: Direct browser API usage, fewer dependencies
4. **Size**: Smaller bundle size without drag libraries
5. **Learning**: Deep understanding of drag-and-drop mechanics

#### Architecture Components:

```typescript
class DragManager {
  // Centralized drag coordination
  startDrag(componentType: ComponentType, startPosition: Position)
  updateDragPosition(position: Position)
  endDrag()
  cancelDrag()
}

class DropZoneDetector {
  // Intelligent drop zone detection
  detectDropZone(x: number, y: number, componentType: ComponentType)
  validateDrop(context: DragValidationContext)
}
```

#### Event Flow:
1. **Mouse Down**: Initialize drag state
2. **Mouse Move**: Update position, detect drop zones
3. **Drop Zone Detection**: Validate drop targets
4. **Mouse Up**: Execute drop or cancel
5. **State Update**: Update Redux state atomically

## Service Layer Architecture

### Service Pattern Implementation

We use the **Service Pattern** to encapsulate business logic outside of React components:

#### Key Services:

**HTML Export Service (Singleton)**
```typescript
class HTMLExportService {
  async exportToHTML(canvasState: CanvasState): Promise<ExportResult>
  private generateComponentHTML(component: Component): Promise<string>
  private generateCSS(components: Record<string, Component>): Promise<string>
}
```

**Auto-Save Service**
```typescript
class AutoSaveService {
  initialize(store: Store): void
  private debounceAndSave(): void
  private compressData(state: CanvasState): string
}
```

**Validation Service**
```typescript
class ValidationService {
  validateCanvasState(state: CanvasState): ValidationResult
  recoverFromErrors(state: CanvasState, errors: ValidationError[]): CanvasState
}
```

#### Benefits:
- **Testability**: Pure functions easy to unit test
- **Reusability**: Services can be used across components
- **Separation of Concerns**: Business logic separated from UI logic
- **Maintainability**: Clear boundaries between domains

## Performance Architecture

### Optimization Strategies

#### 1. **Minimized Re-renders**
```typescript
// Granular selectors prevent unnecessary re-renders
const selectComponentById = (id: string) => 
  createSelector(
    [selectComponents],
    (components) => components[id]
  )

// Memoized components
const ComponentRenderer = memo(({ component }) => {
  // Renders only when component changes
})
```

#### 2. **Efficient Drag Operations**
- **RequestAnimationFrame**: Smooth 60fps drag animations
- **Debounced Updates**: Prevent Redux store spam
- **Virtual Ghost Elements**: Lightweight drag feedback

#### 3. **Memory Management**
- **History Compression**: Periodic cleanup of old history entries
- **Component Limits**: Maximum 200 components per canvas
- **Lazy Loading**: Import components on demand

#### 4. **Storage Optimization**
- **LZ-String Compression**: Reduce IndexedDB storage size
- **Incremental Saves**: Only save changed data
- **Background Operations**: Non-blocking storage operations

## Security Architecture

### Content Security

#### Input Sanitization
```typescript
// Content sanitization prevents XSS
const sanitizeContent = (content: string): string => {
  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['b', 'i', 'u', 's', 'a'],
    ALLOWED_ATTR: ['href', 'style']
  })
}
```

#### URL Validation
```typescript
// URL validation for links and images
const validateURL = (url: string): boolean => {
  try {
    const parsed = new URL(url)
    return ['http:', 'https:'].includes(parsed.protocol)
  } catch {
    return false
  }
}
```

### Data Validation

#### Runtime Type Checking
- **Zod Schemas**: Runtime validation of all user inputs
- **State Validation**: Comprehensive validation before storage
- **Recovery Mechanisms**: Automatic recovery from corrupted state

## Responsive Design Architecture

### Multi-Device Strategy

#### Breakpoint System
```css
/* Mobile-first responsive design */
.canvas {
  width: 100%;
  max-width: 375px; /* Mobile */
}

@media (min-width: 768px) {
  .canvas { max-width: 768px; } /* Tablet */
}

@media (min-width: 1024px) {
  .canvas { max-width: 1024px; } /* Desktop */
}
```

#### Component Adaptation
- **Flexible Layouts**: Flexbox-based responsive components
- **Scalable Typography**: Relative font sizing with viewport units
- **Adaptive Spacing**: Responsive padding/margin systems

## Export Architecture

### HTML Generation Pipeline

```mermaid
flowchart LR
    Canvas[Canvas State] --> Generator[Component Generators]
    Generator --> HTML[HTML Structure]
    Generator --> CSS[CSS Styles]
    HTML --> Template[HTML Template]
    CSS --> Template
    Template --> Optimizer[Export Optimizer]
    Optimizer --> Validator[HTML Validator]
    Validator --> Output[Final HTML]
```

#### Generation Strategy:
1. **Component Traversal**: Depth-first component tree traversal
2. **HTML Generation**: Type-specific HTML generators
3. **CSS Generation**: Unified CSS generation with responsive rules
4. **Template Assembly**: Complete HTML document creation
5. **Optimization**: Minification and performance optimization
6. **Validation**: HTML/CSS validation and error reporting

## Testing Architecture

### Testing Strategy

#### Unit Testing
- **Pure Functions**: Test utilities and services in isolation
- **Component Testing**: Test React components with React Testing Library
- **Redux Testing**: Test reducers and selectors independently

#### Integration Testing
- **Drag-and-Drop**: Test complete drag workflows
- **Export System**: Test HTML generation pipeline
- **Storage System**: Test persistence and restoration

#### Performance Testing
- **Drag Performance**: Measure drag operation frame rates
- **Memory Usage**: Monitor memory consumption during long sessions
- **Bundle Size**: Track bundle size impact of new features

## Error Handling Architecture

### Error Boundaries and Recovery

#### Component Error Boundaries
```typescript
class ComponentErrorBoundary extends Component {
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }
  
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to monitoring service
    // Attempt graceful recovery
  }
}
```

#### State Recovery Mechanisms
- **Validation on Load**: Validate state integrity on app startup
- **Automatic Recovery**: Attempt to fix common state corruption issues
- **Fallback States**: Provide sensible defaults when recovery fails
- **User Notification**: Inform users of data recovery attempts

## Monitoring and Analytics

### Performance Monitoring

#### Metrics Collection
```typescript
interface PerformanceMetrics {
  dragOperationTime: number
  historyOperationTime: number
  exportTime: number
  memoryUsage: number
  componentCount: number
}
```

#### Health Checks
- **Storage Health**: Monitor IndexedDB operations
- **Memory Usage**: Track JavaScript heap size
- **Operation Performance**: Measure critical path timings

## Future Architecture Considerations

### Scalability Enhancements

#### Potential Improvements:
1. **Web Workers**: Move heavy operations off main thread
2. **Virtual Scrolling**: Handle very large canvases efficiently
3. **Incremental Rendering**: Render only visible components
4. **Module Federation**: Plugin architecture for extensibility
5. **WebAssembly**: High-performance operations for complex calculations

#### Extensibility Points:
- **Component System**: Plugin-based component registration
- **Export Formats**: Pluggable export format system
- **Storage Backends**: Multiple storage provider support
- **Validation Rules**: Customizable validation framework

## Conclusion

The Aura architecture prioritizes **performance**, **maintainability**, and **user experience** through careful technology selection and architectural patterns. The combination of Redux Toolkit for state management, native drag-and-drop implementation, and comprehensive service layer provides a solid foundation for a professional no-code editor.

Key architectural strengths:
- **Predictable state management** with Redux Toolkit
- **Type-safe development** with TypeScript [[memory:6525198]]
- **Native performance** with HTML5 drag-and-drop
- **Robust undo/redo** with state snapshots
- **Extensible component system** with discriminated unions
- **Professional export quality** with comprehensive HTML generation

This architecture supports the current requirements while providing flexibility for future enhancements and scalability needs.
