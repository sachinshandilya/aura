import type {
  ComponentType,
  TextProperties,
  TextAreaProperties,
  ImageProperties,
  ButtonProperties,
} from '@/store/types';

// Default properties for each component type
export const DEFAULT_COMPONENT_PROPS: Record<ComponentType, any> = {
  Text: {
    content: 'Sample Text',
    fontSize: 16,
    fontWeight: 400,
    color: '#1e293b',
    textAlign: 'left',
    lineHeight: 1.5,
    margin: { top: 0, right: 0, bottom: 8, left: 0 },
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
  } as TextProperties,

  TextArea: {
    content: 'Enter your text here...',
    fontSize: 14,
    color: '#1e293b',
    textAlign: 'left',
    rows: 4,
    margin: { top: 0, right: 0, bottom: 16, left: 0 },
    padding: { top: 12, right: 12, bottom: 12, left: 12 },
    width: 300,
    height: 120,
  } as TextAreaProperties,

  Image: {
    src: '', // Empty src to show upload area
    alt: 'Upload an image',
    objectFit: 'cover',
    width: 300,
    height: 200,
    borderRadius: 8,
    margin: { top: 0, right: 0, bottom: 16, left: 0 },
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
  } as ImageProperties,

  Button: {
    content: 'Click me',
    url: '',
    fontSize: 14,
    padding: { top: 12, right: 12, bottom: 12, left: 12 },
    backgroundColor: '#2563eb',
    textColor: '#ffffff',
    borderRadius: 6,
    margin: { top: 0, right: 0, bottom: 16, left: 0 },
    width: 0, // 0 means auto-size based on content
    height: 0, // 0 means auto-size based on content
  } as ButtonProperties,
};

// Component type display names
export const COMPONENT_DISPLAY_NAMES: Record<ComponentType, string> = {
  Text: 'Text',
  TextArea: 'Text Area',
  Image: 'Image',
  Button: 'Button',
};

// Component type descriptions
export const COMPONENT_DESCRIPTIONS: Record<ComponentType, string> = {
  Text: 'Add text content with customizable formatting',
  TextArea: 'Add multi-line text input with alignment options',
  Image: 'Add images with size and display options',
  Button: 'Add clickable buttons with links and styling',
};

// Validation rules for each component type
export const COMPONENT_VALIDATION_RULES = {
  Text: {
    content: { required: true, maxLength: 1000 },
    fontSize: { min: 8, max: 72 },
    fontWeight: { values: [400, 700] },
    color: { pattern: /^#[0-9A-Fa-f]{6}$/ },
  },
  TextArea: {
    content: { required: true, maxLength: 5000 },
    fontSize: { min: 8, max: 72 },
    color: { pattern: /^#[0-9A-Fa-f]{6}$/ },
    rows: { min: 1, max: 20 },
    textAlign: { values: ['left', 'center', 'right'] },
  },
  Image: {
    src: { required: true, maxLength: 2048 },
    alt: { required: true, maxLength: 200 },
    width: { min: 50, max: 1200 },
    height: { min: 50, max: 800 },
    borderRadius: { min: 0, max: 50 },
    objectFit: { values: ['cover', 'contain', 'fill'] },
  },
  Button: {
    content: { required: true, maxLength: 100 },
    url: { maxLength: 2048 },
    fontSize: { min: 8, max: 32 },
    borderRadius: { min: 0, max: 50 },
    backgroundColor: { pattern: /^#[0-9A-Fa-f]{6}$/ },
    textColor: { pattern: /^#[0-9A-Fa-f]{6}$/ },
  },
};

// Helper function to get default properties for a component type
export function getDefaultPropertiesForComponent(type: ComponentType) {
  return { ...DEFAULT_COMPONENT_PROPS[type] };
}

// Helper function to create a new component ID
export function generateComponentId(): string {
  return `component_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Helper function to calculate nesting level
export function calculateNestingLevel(
  parentId: string | null,
  components: Record<string, any>
): number {
  if (!parentId) return 0;

  const parent = components[parentId];
  if (!parent) return 0;

  return parent.nestingLevel + 1;
}

// Helper function to check if nesting is allowed
export function isNestingAllowed(
  parentId: string | null,
  components: Record<string, any>
): boolean {
  const nestingLevel = calculateNestingLevel(parentId, components);
  return nestingLevel < 3; // MAX_NESTING_DEPTH is 3
}

// Helper function to get next order value for siblings
export function getNextOrderValue(
  parentId: string | null,
  components: Record<string, any>
): number {
  const siblings = Object.values(components).filter(
    (component: any) => component.parentId === parentId
  );

  if (siblings.length === 0) return 0;

  const maxOrder = Math.max(
    ...siblings.map((component: any) => component.order)
  );
  return maxOrder + 1;
}
