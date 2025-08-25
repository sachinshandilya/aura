import type { ComponentType } from '@/store/types';

// Drag data structure for palette components
export interface DragData {
  type: 'palette-component';
  componentType: ComponentType;
  id: string; // Generated UUID for new component
  sourceType: 'palette';
}

// Palette item component props
export interface PaletteItemProps {
  componentType: ComponentType;
  title: string;
  description: string;
  icon?: string;
  onDragStart?: (componentType: ComponentType) => void;
  onDragEnd?: () => void;
  disabled?: boolean;
  className?: string;
}

// Component preview props for each type
export interface ComponentPreviewProps {
  componentType: ComponentType;
  isHovered?: boolean;
  isDragging?: boolean;
  disabled?: boolean;
}
