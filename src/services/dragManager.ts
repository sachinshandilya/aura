import type { ComponentType, Position } from '@/store/types';

// Enhanced drag state interface
export interface DragState {
  isDragging: boolean;
  dragType: 'palette-component' | 'canvas-component' | null;
  sourceId: string | null;
  componentType: ComponentType | null;
  draggedComponent: any | null;
  ghostElement: HTMLElement | null;
  dropTarget: string | null;
  insertionIndex: number | null;
  startPosition: Position | null;
  currentPosition: Position | null;
  isValidDrop: boolean;
  dragStartTime: number | null;
}

// Drag manager class for centralized drag operations
export class DragManager {
  private static instance: DragManager;
  private dragState: DragState;
  private rafId: number | null = null;
  private listeners: Map<string, Set<(state: DragState) => void>> = new Map();
  private cleanupFunctions: (() => void)[] = [];

  private constructor() {
    this.dragState = this.getInitialState();
    this.setupGlobalEventListeners();
  }

  public static getInstance(): DragManager {
    if (!DragManager.instance) {
      DragManager.instance = new DragManager();
    }
    return DragManager.instance;
  }

  private getInitialState(): DragState {
    return {
      isDragging: false,
      dragType: null,
      sourceId: null,
      componentType: null,
      draggedComponent: null,
      ghostElement: null,
      dropTarget: null,
      insertionIndex: null,
      startPosition: null,
      currentPosition: null,
      isValidDrop: false,
      dragStartTime: null,
    };
  }

  private setupGlobalEventListeners(): void {
    // Global mouse move handler with RAF throttling
    const handleMouseMove = (event: MouseEvent) => {
      if (!this.dragState.isDragging) {
        return;
      }

      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
      }

      this.rafId = requestAnimationFrame(() => {
        this.updateDragPosition({ x: event.clientX, y: event.clientY });
        this.updateGhostPosition(event.clientX, event.clientY);
        this.detectDropTarget(event);
        this.handleAutoScroll(event.clientX, event.clientY);
      });
    };

    // Global mouse up handler
    const handleMouseUp = (event: MouseEvent) => {
      if (this.dragState.isDragging) {
        this.endDrag(event);
      }
    };

    // Global key down handler for cancellation
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.dragState.isDragging) {
        this.cancelDrag();
      }
    };

    // Window blur handler for cleanup
    const handleWindowBlur = () => {
      if (this.dragState.isDragging) {
        this.cancelDrag();
      }
    };

    // Add event listeners
    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', handleWindowBlur);

    // Store cleanup functions
    this.cleanupFunctions.push(
      () => document.removeEventListener('mousemove', handleMouseMove),
      () => document.removeEventListener('mouseup', handleMouseUp),
      () => document.removeEventListener('keydown', handleKeyDown),
      () => window.removeEventListener('blur', handleWindowBlur)
    );
  }

  // Subscribe to drag state changes
  public subscribe(
    event: string,
    callback: (state: DragState) => void
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      const listeners = this.listeners.get(event);
      if (listeners) {
        listeners.delete(callback);
      }
    };
  }

  // Emit events to subscribers
  private emit(event: string, state: DragState): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(state));
    }
  }

  // Start drag operation from palette
  public startPaletteDrag(
    componentType: ComponentType,
    sourceElement: HTMLElement,
    startPosition: Position
  ): void {
    this.dragState = {
      ...this.getInitialState(),
      isDragging: true,
      dragType: 'palette-component',
      sourceId: `palette-${componentType}`,
      componentType,
      startPosition,
      currentPosition: startPosition,
      dragStartTime: Date.now(),
    };

    this.createGhostElement(componentType, sourceElement);
    this.emit('dragStart', this.dragState);
  }

  // Start drag operation for existing canvas component
  public startCanvasDrag(
    component: any,
    sourceElement: HTMLElement,
    startPosition: Position
  ): void {
    this.dragState = {
      ...this.getInitialState(),
      isDragging: true,
      dragType: 'canvas-component',
      sourceId: component.id,
      componentType: component.type,
      draggedComponent: component,
      startPosition,
      currentPosition: startPosition,
      dragStartTime: Date.now(),
    };

    this.createGhostElement(component.type, sourceElement, component);
    this.emit('dragStart', this.dragState);
  }

  // Update drag position
  private updateDragPosition(position: Position): void {
    this.dragState.currentPosition = position;
    this.emit('dragMove', this.dragState);
  }

  // Create ghost element for visual feedback
  private createGhostElement(
    componentType: ComponentType,
    sourceElement: HTMLElement,
    component?: any
  ): void {
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.style.cssText = `
      position: fixed;
      pointer-events: none;
      z-index: 9999;
      opacity: 0.7;
      transform: translateZ(0);
      will-change: transform;
      transition: none;
      border-radius: 8px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
      background: white;
      border: 2px solid #3b82f6;
    `;

    // Clone content from source element or create preview
    const content = this.createGhostContent(componentType, component);
    ghost.appendChild(content);

    document.body.appendChild(ghost);
    this.dragState.ghostElement = ghost;

    // Position initially
    const rect = sourceElement.getBoundingClientRect();
    this.updateGhostPosition(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2
    );
  }

  // Create content for ghost element
  private createGhostContent(
    componentType: ComponentType,
    component?: any
  ): HTMLElement {
    const container = document.createElement('div');
    container.style.padding = '12px';
    container.style.minWidth = '120px';
    container.style.maxWidth = '200px';

    const title = document.createElement('div');
    title.style.fontWeight = '600';
    title.style.fontSize = '14px';
    title.style.color = '#1e293b';
    title.style.marginBottom = '4px';
    title.textContent = componentType;

    const preview = document.createElement('div');
    preview.style.fontSize = '12px';
    preview.style.color = '#64748b';
    preview.style.backgroundColor = '#f8fafc';
    preview.style.padding = '8px';
    preview.style.borderRadius = '4px';
    preview.style.border = '1px solid #e2e8f0';

    switch (componentType) {
      case 'Text':
        preview.textContent = component?.properties?.content || 'Sample Text';
        break;
      case 'TextArea':
        preview.textContent =
          component?.properties?.content || 'Text area content...';
        preview.style.minHeight = '40px';
        break;
      case 'Image':
        preview.textContent = '🖼️ Image';
        preview.style.textAlign = 'center';
        break;
      case 'Button':
        preview.textContent = component?.properties?.content || 'Button';
        preview.style.backgroundColor = '#3b82f6';
        preview.style.color = 'white';
        preview.style.textAlign = 'center';
        preview.style.border = 'none';
        break;
    }

    container.appendChild(title);
    container.appendChild(preview);
    return container;
  }

  // Update ghost position
  private updateGhostPosition(x: number, y: number): void {
    if (this.dragState.ghostElement) {
      // Offset to center the ghost on cursor
      const offsetX = -60; // Half of typical ghost width
      const offsetY = -20; // Offset above cursor

      this.dragState.ghostElement.style.transform = `translate3d(${x + offsetX}px, ${y + offsetY}px, 0)`;
    }
  }

  // Handle auto-scrolling when dragging near viewport edges
  private handleAutoScroll(x: number, y: number): void {
    const scrollThreshold = 50; // Distance from edge to trigger scroll
    const scrollSpeed = 10; // Pixels to scroll per frame

    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
      scrollTop: window.pageYOffset,
      scrollLeft: window.pageXOffset,
    };

    let scrollX = 0;
    let scrollY = 0;

    // Check horizontal scrolling
    if (x < scrollThreshold) {
      scrollX = -scrollSpeed;
    } else if (x > viewport.width - scrollThreshold) {
      scrollX = scrollSpeed;
    }

    // Check vertical scrolling
    if (y < scrollThreshold) {
      scrollY = -scrollSpeed;
    } else if (y > viewport.height - scrollThreshold) {
      scrollY = scrollSpeed;
    }

    // Apply scrolling if needed
    if (scrollX !== 0 || scrollY !== 0) {
      window.scrollBy(scrollX, scrollY);
    }
  }

  // Detect drop target under cursor
  private detectDropTarget(event: MouseEvent): void {
    if (!this.dragState.ghostElement) return;

    // Temporarily hide ghost to get element under cursor
    this.dragState.ghostElement.style.pointerEvents = 'none';
    const elementUnder = document.elementFromPoint(
      event.clientX,
      event.clientY
    );
    this.dragState.ghostElement.style.pointerEvents = 'none';

    if (!elementUnder) return;

    // Find the nearest drop zone or component
    const dropZone = elementUnder.closest('[data-drop-zone-id]');
    const canvasComponent = elementUnder.closest('[data-component-id]');

    let newDropTarget: string | null = null;
    let newInsertionIndex: number | null = null;
    let isValid = false;

    if (dropZone) {
      newDropTarget = dropZone.getAttribute('data-drop-zone-id');
      const insertPos = dropZone.getAttribute('data-insert-position');
      newInsertionIndex = insertPos ? parseInt(insertPos, 10) : null;
      isValid = this.validateDrop(newDropTarget, newInsertionIndex);
    } else if (canvasComponent) {
      // Handle drop on existing component (for reordering)
      const componentId = canvasComponent.getAttribute('data-component-id');
      if (componentId && componentId !== this.dragState.sourceId) {
        newDropTarget = componentId;
        isValid = this.validateDrop(newDropTarget, 0);
      }
    }

    // Update state if changed
    if (
      newDropTarget !== this.dragState.dropTarget ||
      newInsertionIndex !== this.dragState.insertionIndex ||
      isValid !== this.dragState.isValidDrop
    ) {
      this.dragState.dropTarget = newDropTarget;
      this.dragState.insertionIndex = newInsertionIndex;
      this.dragState.isValidDrop = isValid;

      this.emit('dropTargetChange', this.dragState);
    }
  }

  // Validate drop operation
  private validateDrop(
    dropTarget: string | null,
    _insertionIndex: number | null
  ): boolean {
    if (!dropTarget) return false;

    // Additional validation logic would go here
    // For now, basic validation
    return true;
  }

  // End drag operation
  private endDrag(_event: MouseEvent): void {
    if (!this.dragState.isDragging) return;

    const finalState = { ...this.dragState };

    // Cleanup
    this.cleanup();

    // Emit end event with final state
    this.emit('dragEnd', finalState);

    // Reset state
    this.dragState = this.getInitialState();
  }

  // Cancel drag operation
  public cancelDrag(): void {
    if (!this.dragState.isDragging) return;

    const cancelledState = { ...this.dragState };
    this.cleanup();

    this.emit('dragCancel', cancelledState);
    this.dragState = this.getInitialState();
  }

  // Cleanup resources
  private cleanup(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    if (this.dragState.ghostElement) {
      document.body.removeChild(this.dragState.ghostElement);
    }
  }

  // Get current drag state
  public getDragState(): Readonly<DragState> {
    return { ...this.dragState };
  }

  // Check if currently dragging
  public isDragging(): boolean {
    return this.dragState.isDragging;
  }

  // Destroy manager and cleanup
  public destroy(): void {
    this.cancelDrag();
    this.cleanupFunctions.forEach(cleanup => cleanup());
    this.listeners.clear();
    this.cleanupFunctions = [];
  }
}

// Export singleton instance
export const dragManager = DragManager.getInstance();
