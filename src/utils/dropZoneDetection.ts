import type { Component, ComponentType } from '@/store/types';

export interface DropZoneInfo {
  dropZoneId: string;
  parentId: string | null;
  insertPosition: number;
  isValid: boolean;
  reason?: string;
}

export interface DropDetectionResult {
  dropZone: DropZoneInfo | null;
  insertionPoint: { x: number; y: number } | null;
  isValidDrop: boolean;
}

// Configuration for drop detection
const DROP_DETECTION_CONFIG = {
  INSERTION_THRESHOLD: 20, // Minimum distance for insertion detection
  NESTING_DEPTH_LIMIT: 3,
  SCROLL_EDGE_THRESHOLD: 50, // Distance from edge to trigger scrolling
  SCROLL_SPEED: 8,
};

// Drop zone detection utility class
export class DropZoneDetector {
  private components: Record<string, Component>;
  private canvasElement: HTMLElement | null = null;

  constructor(components: Record<string, Component>) {
    this.components = components;
    this.canvasElement = document.querySelector('[data-canvas-container]');
  }

  // Update components reference
  public updateComponents(components: Record<string, Component>): void {
    this.components = components;
  }

  // Detect drop zone at given coordinates
  public detectDropZone(
    x: number,
    y: number,
    draggedComponentType: ComponentType,
    draggedComponentId?: string
  ): DropDetectionResult {
    // Get element under cursor
    const elementUnder = this.getElementUnderPoint(x, y);

    if (!elementUnder) {
      return { dropZone: null, insertionPoint: null, isValidDrop: false };
    }

    // Find the nearest drop zone
    const dropZoneElement = elementUnder.closest('[data-drop-zone-id]');

    if (dropZoneElement) {
      return this.analyzeDropZone(
        dropZoneElement as HTMLElement,
        x,
        y,
        draggedComponentType,
        draggedComponentId
      );
    }

    // Check if dropping on a component (for reordering)
    const componentElement = elementUnder.closest('[data-component-id]');
    if (componentElement) {
      return this.analyzeComponentDrop(
        componentElement as HTMLElement,
        x,
        y,
        draggedComponentType,
        draggedComponentId
      );
    }

    // Check canvas area for root-level drops
    const canvasContent = elementUnder.closest('[data-canvas-content]');
    if (canvasContent) {
      return this.analyzeCanvasDrop(
        canvasContent as HTMLElement,
        x,
        y,
        draggedComponentType,
        draggedComponentId
      );
    }

    return { dropZone: null, insertionPoint: null, isValidDrop: false };
  }

  // Analyze drop zone element
  private analyzeDropZone(
    dropZoneElement: HTMLElement,
    _x: number,
    _y: number,
    draggedComponentType: ComponentType,
    draggedComponentId?: string
  ): DropDetectionResult {
    const dropZoneId = dropZoneElement.getAttribute('data-drop-zone-id');
    const parentId = dropZoneElement.getAttribute('data-parent-id');
    const insertPosition = dropZoneElement.getAttribute('data-insert-position');

    if (!dropZoneId || insertPosition === null) {
      return { dropZone: null, insertionPoint: null, isValidDrop: false };
    }

    const dropZoneInfo: DropZoneInfo = {
      dropZoneId,
      parentId: parentId === 'null' ? null : parentId,
      insertPosition: parseInt(insertPosition, 10),
      isValid: false,
    };

    // Validate the drop
    const validation = this.validateDrop(
      dropZoneInfo,
      draggedComponentType,
      draggedComponentId
    );

    dropZoneInfo.isValid = validation.isValid;
    dropZoneInfo.reason = validation.reason;

    // Calculate insertion point
    const rect = dropZoneElement.getBoundingClientRect();
    const insertionPoint = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };

    return {
      dropZone: dropZoneInfo,
      insertionPoint,
      isValidDrop: validation.isValid,
    };
  }

  // Analyze drop on existing component
  private analyzeComponentDrop(
    componentElement: HTMLElement,
    _x: number,
    y: number,
    draggedComponentType: ComponentType,
    draggedComponentId?: string
  ): DropDetectionResult {
    const componentId = componentElement.getAttribute('data-component-id');
    if (!componentId || componentId === draggedComponentId) {
      return { dropZone: null, insertionPoint: null, isValidDrop: false };
    }

    const component = this.components[componentId];
    if (!component) {
      return { dropZone: null, insertionPoint: null, isValidDrop: false };
    }

    const rect = componentElement.getBoundingClientRect();
    const relativeY = y - rect.top;
    const isUpperHalf = relativeY < rect.height / 2;

    // Determine insertion position relative to this component
    const insertPosition = isUpperHalf ? component.order : component.order + 1;

    const dropZoneInfo: DropZoneInfo = {
      dropZoneId: `${component.parentId || 'root'}-${insertPosition}`,
      parentId: component.parentId,
      insertPosition,
      isValid: false,
    };

    // Validate the drop
    const validation = this.validateDrop(
      dropZoneInfo,
      draggedComponentType,
      draggedComponentId
    );

    dropZoneInfo.isValid = validation.isValid;
    dropZoneInfo.reason = validation.reason;

    // Calculate insertion point
    const insertionPoint = {
      x: rect.left,
      y: isUpperHalf ? rect.top : rect.bottom,
    };

    return {
      dropZone: dropZoneInfo,
      insertionPoint,
      isValidDrop: validation.isValid,
    };
  }

  // Analyze drop on canvas area
  private analyzeCanvasDrop(
    canvasElement: HTMLElement,
    _x: number,
    y: number,
    _draggedComponentType: ComponentType,
    _draggedComponentId?: string
  ): DropDetectionResult {
    // Find root components
    const rootComponents = Object.values(this.components)
      .filter(comp => comp.parentId === null)
      .sort((a, b) => a.order - b.order);

    if (rootComponents.length === 0) {
      // Empty canvas - drop at root level
      const dropZoneInfo: DropZoneInfo = {
        dropZoneId: 'root-0',
        parentId: null,
        insertPosition: 0,
        isValid: true,
      };

      const rect = canvasElement.getBoundingClientRect();
      const insertionPoint = {
        x: rect.left + 50,
        y: rect.top + 50,
      };

      return {
        dropZone: dropZoneInfo,
        insertionPoint,
        isValidDrop: true,
      };
    }

    // Find the best insertion position between root components
    let bestPosition = rootComponents.length; // Default to end
    let bestDistance = Infinity;

    rootComponents.forEach((component, index) => {
      const componentElement = document.querySelector(
        `[data-component-id="${component.id}"]`
      );
      if (!componentElement) return;

      const rect = componentElement.getBoundingClientRect();
      const distance = Math.abs(y - (rect.top + rect.height / 2));

      if (distance < bestDistance) {
        bestDistance = distance;
        bestPosition = y < rect.top + rect.height / 2 ? index : index + 1;
      }
    });

    const dropZoneInfo: DropZoneInfo = {
      dropZoneId: `root-${bestPosition}`,
      parentId: null,
      insertPosition: bestPosition,
      isValid: true,
    };

    // Calculate insertion point
    let insertionY = y;
    if (bestPosition < rootComponents.length) {
      const nextComponent = rootComponents[bestPosition];
      const nextElement = document.querySelector(
        `[data-component-id="${nextComponent.id}"]`
      );
      if (nextElement) {
        insertionY = nextElement.getBoundingClientRect().top;
      }
    }

    const insertionPoint = {
      x: canvasElement.getBoundingClientRect().left + 50,
      y: insertionY,
    };

    return {
      dropZone: dropZoneInfo,
      insertionPoint,
      isValidDrop: true,
    };
  }

  // Validate drop operation
  private validateDrop(
    dropZoneInfo: DropZoneInfo,
    draggedComponentType: ComponentType,
    draggedComponentId?: string
  ): { isValid: boolean; reason?: string } {
    // Check nesting depth
    if (dropZoneInfo.parentId) {
      const nestingDepth = this.calculateNestingDepth(dropZoneInfo.parentId);
      if (nestingDepth >= DROP_DETECTION_CONFIG.NESTING_DEPTH_LIMIT) {
        return {
          isValid: false,
          reason: `Maximum nesting depth (${DROP_DETECTION_CONFIG.NESTING_DEPTH_LIMIT}) exceeded`,
        };
      }
    }

    // Check circular nesting (for canvas component moves)
    if (draggedComponentId && dropZoneInfo.parentId) {
      if (
        this.wouldCreateCircularNesting(
          draggedComponentId,
          dropZoneInfo.parentId
        )
      ) {
        return {
          isValid: false,
          reason: 'Cannot nest component inside itself or its children',
        };
      }
    }

    // Check component compatibility (future extensibility)
    const compatibilityCheck = this.checkComponentCompatibility(
      draggedComponentType,
      dropZoneInfo.parentId
    );
    if (!compatibilityCheck.isValid) {
      return compatibilityCheck;
    }

    return { isValid: true };
  }

  // Calculate nesting depth for a component
  private calculateNestingDepth(componentId: string): number {
    let depth = 0;
    let currentId: string | null = componentId;

    while (currentId) {
      const component: Component | undefined = this.components[currentId];
      if (!component) break;
      depth++;
      currentId = component.parentId;
    }

    return depth;
  }

  // Check for circular nesting
  private wouldCreateCircularNesting(
    draggedComponentId: string,
    targetParentId: string
  ): boolean {
    let currentId: string | null = targetParentId;

    while (currentId) {
      if (currentId === draggedComponentId) {
        return true; // Circular nesting detected
      }
      const component: Component | undefined = this.components[currentId];
      if (!component) break;
      currentId = component.parentId;
    }

    return false;
  }

  // Check component compatibility
  private checkComponentCompatibility(
    _componentType: ComponentType,
    _parentId: string | null
  ): { isValid: boolean; reason?: string } {
    // For now, all components are compatible with all parents
    // This can be extended for specific rules in the future
    return { isValid: true };
  }

  // Get element under point, handling ghost element
  private getElementUnderPoint(x: number, y: number): Element | null {
    // Temporarily hide any ghost elements
    const ghostElements = document.querySelectorAll('.drag-ghost');
    const originalPointerEvents: string[] = [];

    ghostElements.forEach((ghost, index) => {
      const element = ghost as HTMLElement;
      originalPointerEvents[index] = element.style.pointerEvents;
      element.style.pointerEvents = 'none';
    });

    const elementUnder = document.elementFromPoint(x, y);

    // Restore ghost elements
    ghostElements.forEach((ghost, index) => {
      const element = ghost as HTMLElement;
      element.style.pointerEvents = originalPointerEvents[index] || '';
    });

    return elementUnder;
  }

  // Handle auto-scrolling when dragging near edges
  public handleAutoScroll(_x: number, y: number): void {
    if (!this.canvasElement) return;

    const rect = this.canvasElement.getBoundingClientRect();
    const { SCROLL_EDGE_THRESHOLD, SCROLL_SPEED } = DROP_DETECTION_CONFIG;

    let scrollDeltaY = 0;

    // Check top edge
    if (y < rect.top + SCROLL_EDGE_THRESHOLD) {
      scrollDeltaY = -SCROLL_SPEED;
    }
    // Check bottom edge
    else if (y > rect.bottom - SCROLL_EDGE_THRESHOLD) {
      scrollDeltaY = SCROLL_SPEED;
    }

    if (scrollDeltaY !== 0) {
      this.canvasElement.scrollBy(0, scrollDeltaY);
    }
  }
}

// Utility functions for drop zone detection
export function createDropZoneDetector(
  components: Record<string, Component>
): DropZoneDetector {
  return new DropZoneDetector(components);
}

export function isValidDropPosition(
  components: Record<string, Component>,
  parentId: string | null,
  insertPosition: number,
  draggedComponentId?: string
): boolean {
  const detector = new DropZoneDetector(components);

  const dropZoneInfo: DropZoneInfo = {
    dropZoneId: `${parentId || 'root'}-${insertPosition}`,
    parentId,
    insertPosition,
    isValid: false,
  };

  const result = (detector as any).validateDrop(
    dropZoneInfo,
    'Text', // Placeholder type
    draggedComponentId
  );

  return result.isValid;
}
