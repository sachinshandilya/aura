import type { Component, ComponentType } from '@/store/types';
import { MAX_NESTING_DEPTH } from '@/store/types';

export interface NestingValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface NestingValidationContext {
  draggedComponentType?: ComponentType;
  draggedComponentId?: string;
  targetParentId: string | null;
  targetPosition?: number;
  components: Record<string, Component>;
}

/**
 * Comprehensive nesting validation utility
 */
export class NestingValidator {
  private components: Record<string, Component>;

  constructor(components: Record<string, Component>) {
    this.components = components;
  }

  /**
   * Validate if a component can be placed as a child of another component
   */
  validateNesting(context: NestingValidationContext): NestingValidationResult {
    const result: NestingValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    // Update components if provided
    if (context.components) {
      this.components = context.components;
    }

    // Validate depth limits
    const depthValidation = this.validateDepthLimits(
      context.targetParentId,
      context.draggedComponentId
    );
    if (!depthValidation.isValid) {
      result.isValid = false;
      result.errors.push(...depthValidation.errors);
      result.warnings.push(...depthValidation.warnings);
    }

    // Validate circular relationships
    if (context.draggedComponentId) {
      const circularValidation = this.validateCircularRelationship(
        context.draggedComponentId,
        context.targetParentId
      );
      if (!circularValidation.isValid) {
        result.isValid = false;
        result.errors.push(...circularValidation.errors);
      }
    }

    // Validate component type compatibility
    const compatibilityValidation = this.validateComponentCompatibility(
      context.draggedComponentType ||
        this.getComponentType(context.draggedComponentId),
      context.targetParentId
    );
    if (!compatibilityValidation.isValid) {
      result.warnings.push(...compatibilityValidation.warnings);
      // Don't mark as invalid for compatibility warnings
    }

    // Validate size constraints
    const sizeValidation = this.validateSizeConstraints(
      context.draggedComponentId,
      context.targetParentId
    );
    if (!sizeValidation.isValid) {
      result.warnings.push(...sizeValidation.warnings);
    }

    return result;
  }

  /**
   * Validate nesting depth limits
   */
  private validateDepthLimits(
    targetParentId: string | null,
    draggedComponentId?: string
  ): NestingValidationResult {
    const result: NestingValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    // Calculate target depth
    const targetDepth = this.calculateNestingLevel(targetParentId);

    // Check if target depth exceeds maximum
    if (targetDepth >= MAX_NESTING_DEPTH) {
      result.isValid = false;
      result.errors.push(
        `Cannot nest deeper than ${MAX_NESTING_DEPTH} levels. Target depth would be ${targetDepth + 1}.`
      );
      return result;
    }

    // If moving an existing component with children, check if any descendants would exceed limit
    if (draggedComponentId) {
      const deepestChild = this.findDeepestDescendant(draggedComponentId);
      if (deepestChild) {
        const currentDepth = deepestChild.nestingLevel;
        const draggedComponentDepth =
          this.components[draggedComponentId]?.nestingLevel || 0;
        const relativeDepth = currentDepth - draggedComponentDepth;
        const newDeepestDepth = targetDepth + 1 + relativeDepth;

        if (newDeepestDepth >= MAX_NESTING_DEPTH) {
          result.isValid = false;
          result.errors.push(
            `Moving this component would cause its children to exceed the maximum nesting depth of ${MAX_NESTING_DEPTH}.`
          );
          return result;
        }
      }
    }

    // Warning for deep nesting (at level 2)
    if (targetDepth === MAX_NESTING_DEPTH - 1) {
      result.warnings.push(
        'This will create the maximum allowed nesting depth. Further nesting will not be possible.'
      );
    }

    return result;
  }

  /**
   * Validate circular relationships
   */
  private validateCircularRelationship(
    componentId: string,
    targetParentId: string | null
  ): NestingValidationResult {
    const result: NestingValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    if (!targetParentId) {
      return result; // Moving to root is always safe
    }

    // Check if target parent is the component itself
    if (targetParentId === componentId) {
      result.isValid = false;
      result.errors.push('A component cannot be its own parent.');
      return result;
    }

    // Check if target parent is a descendant of the component
    if (this.isDescendant(targetParentId, componentId)) {
      result.isValid = false;
      result.errors.push(
        'Cannot move a component into one of its own children. This would create a circular relationship.'
      );
      return result;
    }

    return result;
  }

  /**
   * Validate component type compatibility
   */
  private validateComponentCompatibility(
    componentType: ComponentType | undefined,
    targetParentId: string | null
  ): NestingValidationResult {
    const result: NestingValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    if (!componentType || !targetParentId) {
      return result;
    }

    const targetParent = this.components[targetParentId];
    if (!targetParent) {
      return result;
    }

    // All component types can contain any other component types
    // But we can add specific warnings for potentially unusual combinations

    const unusualCombinations: Record<ComponentType, ComponentType[]> = {
      Text: [], // Text components rarely contain other components
      TextArea: [], // TextArea components rarely contain other components
      Image: ['Text', 'TextArea'], // Images rarely contain text elements
      Button: ['Image'], // Buttons rarely contain images
    };

    const parentType = targetParent.type;
    const unusualChildren = unusualCombinations[parentType] || [];

    if (unusualChildren.includes(componentType)) {
      result.warnings.push(
        `Placing a ${componentType} inside a ${parentType} is unusual but allowed.`
      );
    }

    return result;
  }

  /**
   * Validate size constraints
   */
  private validateSizeConstraints(
    componentId?: string,
    targetParentId?: string | null
  ): NestingValidationResult {
    const result: NestingValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    // In a real implementation, this would check:
    // - Component dimensions vs parent container size
    // - Overflow behavior
    // - Responsive breakpoints
    // For now, we just provide basic warnings

    if (componentId && targetParentId) {
      const component = this.components[componentId];
      const targetParent = this.components[targetParentId];

      if (component && targetParent) {
        // Check if component has explicit dimensions
        const hasExplicitDimensions =
          (component.properties as any).width ||
          (component.properties as any).height;

        if (hasExplicitDimensions) {
          result.warnings.push(
            'Component has explicit dimensions. Ensure it fits within the parent container.'
          );
        }
      }
    }

    return result;
  }

  /**
   * Calculate nesting level for a target parent
   */
  private calculateNestingLevel(parentId: string | null): number {
    if (!parentId) return 0;

    const parent = this.components[parentId];
    if (!parent) return 0;

    return parent.nestingLevel + 1;
  }

  /**
   * Find the deepest descendant of a component
   */
  private findDeepestDescendant(componentId: string): Component | null {
    const children = this.getDirectChildren(componentId);
    if (children.length === 0) {
      return this.components[componentId] || null;
    }

    let deepest: Component | null = null;
    let maxDepth = -1;

    for (const child of children) {
      const deepestInSubtree = this.findDeepestDescendant(child.id);
      if (deepestInSubtree && deepestInSubtree.nestingLevel > maxDepth) {
        deepest = deepestInSubtree;
        maxDepth = deepestInSubtree.nestingLevel;
      }
    }

    return deepest;
  }

  /**
   * Check if a component is a descendant of another
   */
  private isDescendant(
    potentialDescendantId: string,
    ancestorId: string
  ): boolean {
    let currentId: string | null = potentialDescendantId;

    while (currentId) {
      const component: any = this.components[currentId];
      if (!component) break;

      if (component.parentId === ancestorId) {
        return true;
      }

      currentId = component.parentId;
    }

    return false;
  }

  /**
   * Get direct children of a component
   */
  private getDirectChildren(componentId: string): Component[] {
    return Object.values(this.components).filter(
      component => component.parentId === componentId
    );
  }

  /**
   * Get component type by ID
   */
  private getComponentType(componentId?: string): ComponentType | undefined {
    if (!componentId) return undefined;
    return this.components[componentId]?.type;
  }

  /**
   * Update the components record
   */
  updateComponents(components: Record<string, Component>): void {
    this.components = components;
  }
}

/**
 * Quick validation function for simple use cases
 */
export function validateNesting(
  components: Record<string, Component>,
  draggedComponentId: string | undefined,
  draggedComponentType: ComponentType | undefined,
  targetParentId: string | null
): NestingValidationResult {
  const validator = new NestingValidator(components);
  return validator.validateNesting({
    draggedComponentId,
    draggedComponentType,
    targetParentId,
    components,
  });
}

/**
 * Check if a drop is valid during drag operations
 */
export function isValidDrop(
  components: Record<string, Component>,
  draggedComponentId: string | undefined,
  draggedComponentType: ComponentType | undefined,
  targetParentId: string | null
): boolean {
  const result = validateNesting(
    components,
    draggedComponentId,
    draggedComponentType,
    targetParentId
  );
  return result.isValid;
}

/**
 * Get nesting depth for a parent
 */
export function getNestingDepth(
  components: Record<string, Component>,
  parentId: string | null
): number {
  if (!parentId) return 0;
  const parent = components[parentId];
  return parent ? parent.nestingLevel + 1 : 0;
}

/**
 * Check if a component can accept children
 */
export function canAcceptChildren(
  components: Record<string, Component>,
  componentId: string
): boolean {
  const component = components[componentId];
  if (!component) return false;

  return component.nestingLevel < MAX_NESTING_DEPTH - 1;
}

/**
 * Get all descendants of a component
 */
export function getAllDescendants(
  components: Record<string, Component>,
  componentId: string
): Component[] {
  const descendants: Component[] = [];
  const children = Object.values(components).filter(
    comp => comp.parentId === componentId
  );

  for (const child of children) {
    descendants.push(child);
    descendants.push(...getAllDescendants(components, child.id));
  }

  return descendants;
}
