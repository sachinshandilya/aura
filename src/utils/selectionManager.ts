import type { Component } from '@/store/types';

export interface SelectionPath {
  component: Component;
  depth: number;
}

export interface SelectionContext {
  selectedComponent: Component;
  selectionPath: SelectionPath[];
  canNavigateUp: boolean;
  canNavigateDown: boolean;
  siblings: Component[];
  children: Component[];
}

/**
 * Selection behaviors for hierarchical component management
 */
export class SelectionManager {
  private components: Record<string, Component>;

  constructor(components: Record<string, Component>) {
    this.components = components;
  }

  /**
   * Handle single click selection - selects the immediate parent container
   */
  handleSingleClick(componentId: string): string | null {
    const component = this.components[componentId];
    if (!component) return null;

    // If component has children, select it (container behavior)
    const hasChildren = this.hasChildren(componentId);
    if (hasChildren) {
      return componentId;
    }

    // If component has no children, select its parent if it exists
    if (component.parentId) {
      const parent = this.components[component.parentId];
      if (parent) {
        return parent.id;
      }
    }

    // Default to selecting the component itself
    return componentId;
  }

  /**
   * Handle double click selection - selects child component within container
   */
  handleDoubleClick(
    componentId: string,
    clickPosition?: { x: number; y: number }
  ): string | null {
    const component = this.components[componentId];
    if (!component) return null;

    const children = this.getChildren(componentId);

    // If no children, select the component itself
    if (children.length === 0) {
      return componentId;
    }

    // If position provided, find the closest child component
    if (clickPosition) {
      // This would require DOM element positions in a real implementation
      // For now, select the first child
      return children[0].id;
    }

    // Default to first child
    return children[0].id;
  }

  /**
   * Navigate up the hierarchy (to parent)
   */
  navigateUp(componentId: string): string | null {
    const component = this.components[componentId];
    if (!component || !component.parentId) return null;

    return component.parentId;
  }

  /**
   * Navigate down the hierarchy (to first child)
   */
  navigateDown(componentId: string): string | null {
    const children = this.getChildren(componentId);
    return children.length > 0 ? children[0].id : null;
  }

  /**
   * Navigate to next sibling
   */
  navigateToNextSibling(componentId: string): string | null {
    const siblings = this.getSiblings(componentId);
    const currentIndex = siblings.findIndex(
      sibling => sibling.id === componentId
    );

    if (currentIndex === -1 || currentIndex === siblings.length - 1) {
      return null; // No next sibling
    }

    return siblings[currentIndex + 1].id;
  }

  /**
   * Navigate to previous sibling
   */
  navigateToPreviousSibling(componentId: string): string | null {
    const siblings = this.getSiblings(componentId);
    const currentIndex = siblings.findIndex(
      sibling => sibling.id === componentId
    );

    if (currentIndex <= 0) {
      return null; // No previous sibling
    }

    return siblings[currentIndex - 1].id;
  }

  /**
   * Get selection context for a component
   */
  getSelectionContext(componentId: string): SelectionContext | null {
    const component = this.components[componentId];
    if (!component) return null;

    const selectionPath = this.getSelectionPath(componentId);
    const children = this.getChildren(componentId);
    const siblings = this.getSiblings(componentId);

    return {
      selectedComponent: component,
      selectionPath,
      canNavigateUp: component.parentId !== null,
      canNavigateDown: children.length > 0,
      siblings,
      children,
    };
  }

  /**
   * Get the full path from root to the selected component
   */
  getSelectionPath(componentId: string): SelectionPath[] {
    const path: SelectionPath[] = [];
    let currentId: string | null = componentId;

    while (currentId) {
      const component: any = this.components[currentId];
      if (!component) break;

      path.unshift({
        component,
        depth: component.nestingLevel,
      });

      currentId = component.parentId;
    }

    return path;
  }

  /**
   * Get all children of a component
   */
  getChildren(componentId: string): Component[] {
    return Object.values(this.components)
      .filter(component => component.parentId === componentId)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Get all siblings of a component
   */
  getSiblings(componentId: string): Component[] {
    const component = this.components[componentId];
    if (!component) return [];

    return Object.values(this.components)
      .filter(
        comp => comp.parentId === component.parentId && comp.id !== componentId
      )
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Check if a component has children
   */
  hasChildren(componentId: string): boolean {
    return Object.values(this.components).some(
      component => component.parentId === componentId
    );
  }

  /**
   * Find the deepest child at a specific position
   */
  findDeepestChildAtPosition(
    componentId: string,
    position: { x: number; y: number }
  ): string | null {
    const children = this.getChildren(componentId);

    if (children.length === 0) {
      return componentId;
    }

    // In a real implementation, this would check DOM element positions
    // For now, return the first child that might contain more children
    for (const child of children) {
      const hasChildChildren = this.hasChildren(child.id);
      if (hasChildChildren) {
        // Recursively check deeper
        const deepest = this.findDeepestChildAtPosition(child.id, position);
        if (deepest) return deepest;
      }
    }

    return componentId;
  }

  /**
   * Get breadcrumb navigation items
   */
  getBreadcrumbs(
    componentId: string
  ): Array<{ id: string; name: string; depth: number }> {
    const path = this.getSelectionPath(componentId);

    return path.map((pathItem, _index) => ({
      id: pathItem.component.id,
      name: this.getComponentDisplayName(pathItem.component),
      depth: pathItem.depth,
    }));
  }

  /**
   * Get display name for a component (for breadcrumbs)
   */
  private getComponentDisplayName(component: Component): string {
    switch (component.type) {
      case 'Text':
        const textContent = (component.properties as any).content || '';
        return textContent.length > 20
          ? `${textContent.substring(0, 20)}...`
          : textContent || 'Text';
      case 'Button':
        const buttonContent = (component.properties as any).content || '';
        return buttonContent || 'Button';
      case 'Image':
        const alt = (component.properties as any).alt || '';
        return alt || 'Image';
      case 'TextArea':
        return 'Text Area';
      default:
        return (component as any).type;
    }
  }
}

/**
 * Keyboard navigation handler
 */
export class KeyboardNavigationHandler {
  private selectionManager: SelectionManager;
  private onSelectionChange: (componentId: string | null) => void;

  constructor(
    components: Record<string, Component>,
    onSelectionChange: (componentId: string | null) => void
  ) {
    this.selectionManager = new SelectionManager(components);
    this.onSelectionChange = onSelectionChange;
  }

  /**
   * Handle keyboard navigation events
   */
  handleKeyDown(
    event: KeyboardEvent,
    currentSelection: string | null
  ): boolean {
    if (!currentSelection) return false;

    let newSelection: string | null = null;
    let handled = false;

    switch (event.key) {
      case 'Tab':
        if (event.shiftKey) {
          // Shift+Tab: Move to parent
          newSelection = this.selectionManager.navigateUp(currentSelection);
        } else {
          // Tab: Move to first child
          newSelection = this.selectionManager.navigateDown(currentSelection);
        }
        handled = true;
        break;

      case 'ArrowUp':
        // Navigate to previous sibling
        newSelection =
          this.selectionManager.navigateToPreviousSibling(currentSelection);
        handled = true;
        break;

      case 'ArrowDown':
        // Navigate to next sibling
        newSelection =
          this.selectionManager.navigateToNextSibling(currentSelection);
        handled = true;
        break;

      case 'ArrowLeft':
        // Navigate to parent
        newSelection = this.selectionManager.navigateUp(currentSelection);
        handled = true;
        break;

      case 'ArrowRight':
        // Navigate to first child
        newSelection = this.selectionManager.navigateDown(currentSelection);
        handled = true;
        break;

      case 'Escape':
        // Deselect and move to parent
        const parent = this.selectionManager.navigateUp(currentSelection);
        newSelection = parent || null;
        handled = true;
        break;
    }

    if (handled) {
      event.preventDefault();
      if (newSelection !== null) {
        this.onSelectionChange(newSelection);
      } else if (event.key === 'Escape') {
        this.onSelectionChange(null);
      }
    }

    return handled;
  }

  /**
   * Update the selection manager with new components
   */
  updateComponents(components: Record<string, Component>): void {
    this.selectionManager = new SelectionManager(components);
  }
}
