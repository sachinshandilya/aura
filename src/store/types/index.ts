// Core Component Types
export type ComponentType = 'Text' | 'TextArea' | 'Image' | 'Button';

// Utility Types
export interface Spacing {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Position {
  x: number;
  y: number;
}

// Component Properties Interfaces
export interface BaseComponentProperties {
  // Common layout properties
  width?: number;
  height?: number;
  margin?: Partial<Spacing>;
  padding?: Partial<Spacing>;
}

export interface TextProperties extends BaseComponentProperties {
  content: string;
  fontSize: number;
  fontWeight: 400 | 700;
  color: string;
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
}

export interface TextAreaProperties extends BaseComponentProperties {
  content: string;
  fontSize: number;
  color: string;
  textAlign: 'left' | 'center' | 'right';
  rows?: number;
}

export interface ImageProperties extends BaseComponentProperties {
  src: string;
  alt: string;
  objectFit: 'cover' | 'contain' | 'fill';
  borderRadius: number;
  width: number;
  height: number;
}

export interface ButtonProperties extends BaseComponentProperties {
  content: string;
  url: string;
  fontSize: number;
  padding: Partial<Spacing>;
  backgroundColor: string;
  textColor: string;
  borderRadius: number;
}

// Discriminated Union for Component Properties
export type ComponentProperties =
  | { type: 'Text'; properties: TextProperties }
  | { type: 'TextArea'; properties: TextAreaProperties }
  | { type: 'Image'; properties: ImageProperties }
  | { type: 'Button'; properties: ButtonProperties };

// Base Component Interface
export interface BaseComponent {
  id: string;
  type: ComponentType;
  parentId: string | null;
  order: number;
  nestingLevel: number;
  properties: ComponentProperties['properties'];
  createdAt: number;
  updatedAt: number;
}

// Component type-specific interfaces
export interface TextComponent
  extends Omit<BaseComponent, 'type' | 'properties'> {
  type: 'Text';
  properties: TextProperties;
}

export interface TextAreaComponent
  extends Omit<BaseComponent, 'type' | 'properties'> {
  type: 'TextArea';
  properties: TextAreaProperties;
}

export interface ImageComponent
  extends Omit<BaseComponent, 'type' | 'properties'> {
  type: 'Image';
  properties: ImageProperties;
}

export interface ButtonComponent
  extends Omit<BaseComponent, 'type' | 'properties'> {
  type: 'Button';
  properties: ButtonProperties;
}

// Union type for all components
export type Component =
  | TextComponent
  | TextAreaComponent
  | ImageComponent
  | ButtonComponent;

// Drag State
export interface DragState {
  isDragging: boolean;
  draggedComponentType: ComponentType | null;
  draggedComponentId: string | null;
  startPosition: Position | null;
  currentPosition: Position | null;
  dropZoneId: string | null;
  insertPosition: number | null;
}

// Canvas State
export interface CanvasState {
  components: Record<string, Component>;
  rootComponents: string[]; // Array of component IDs at root level
  selectedComponent: string | null;
  dragState: DragState;
  componentCount: number;
}

// History State for Undo/Redo
export interface HistoryEntry {
  canvasState: CanvasState;
  timestamp: number;
  actionType: string;
}

export interface HistoryState {
  past: HistoryEntry[];
  present: HistoryEntry;
  future: HistoryEntry[];
  maxHistorySize: number;
}

// UI State
export type PreviewMode = 'desktop' | 'tablet' | 'mobile';
export type DeviceOrientation = 'portrait' | 'landscape';

export interface PreviewState {
  currentMode: PreviewMode;
  isPreviewActive: boolean;
  deviceOrientation: DeviceOrientation;
  showDeviceFrame: boolean;
  zoomLevel: number;
}

export interface UIState {
  previewMode: PreviewMode;
  isInlineEditing: boolean;
  inlineEditingComponentId: string | null;
  showProperties: boolean;
  showComponentPalette: boolean;
  isLoading: boolean;
  error: string | null;
  preview: PreviewState;
}

// Root State
export interface RootState {
  canvas: CanvasState;
  history: HistoryState;
  ui: UIState;
}

// Action Types for History Tracking
export const TRACKABLE_ACTIONS = [
  'canvas/addComponent',
  'canvas/removeComponent',
  'canvas/updateComponent',
  'canvas/moveComponent',
  'canvas/duplicateComponent',
] as const;

export type TrackableAction = (typeof TRACKABLE_ACTIONS)[number];

// Error Types
export interface ValidationError {
  field: string;
  message: string;
}

export interface ComponentValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// Constants
export const MAX_NESTING_DEPTH = 3;
export const MAX_COMPONENTS = 200;
export const MAX_HISTORY_SIZE = 50;
