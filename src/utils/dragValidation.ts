import type { Component, ComponentType } from '@/store/types';
import { MAX_NESTING_DEPTH, MAX_COMPONENTS } from '@/store/types';

export interface ValidationResult {
  isValid: boolean;
  reason?: string;
  code?: string;
}

export interface DragValidationContext {
  components: Record<string, Component>;
  componentCount: number;
  draggedComponentId?: string;
  draggedComponentType: ComponentType;
  targetParentId: string | null;
  targetPosition: number;
}

// Validation error codes for consistent handling
export const VALIDATION_ERRORS = {
  MAX_COMPONENTS_EXCEEDED: 'MAX_COMPONENTS_EXCEEDED',
  MAX_NESTING_DEPTH_EXCEEDED: 'MAX_NESTING_DEPTH_EXCEEDED',
  CIRCULAR_NESTING: 'CIRCULAR_NESTING',
  INVALID_PARENT: 'INVALID_PARENT',
  COMPONENT_NOT_FOUND: 'COMPONENT_NOT_FOUND',
  SAME_POSITION: 'SAME_POSITION',
  INVALID_POSITION: 'INVALID_POSITION',
} as const;

// Main validation function (simplified for no nesting)
export function validateDragOperation(
  context: DragValidationContext
): ValidationResult {
  // Since we don't support nesting, all components go to root level
  // Only validate basic constraints
  const validators = [validateComponentLimit, validateSamePosition];

  for (const validator of validators) {
    const result = validator(context);
    if (!result.isValid) {
      return result;
    }
  }

  return { isValid: true };
}

// Validate component count limit
function validateComponentLimit(
  context: DragValidationContext
): ValidationResult {
  // Only check for new components (from palette)
  if (!context.draggedComponentId && context.componentCount >= MAX_COMPONENTS) {
    return {
      isValid: false,
      reason: `Maximum component limit of ${MAX_COMPONENTS} reached`,
      code: VALIDATION_ERRORS.MAX_COMPONENTS_EXCEEDED,
    };
  }
  return { isValid: true };
}

// Note: Additional validation functions like nesting depth, circular nesting,
// parent existence, and position validation would be implemented here when needed

// Validate not dropping in same position
function validateSamePosition(
  context: DragValidationContext
): ValidationResult {
  // Only relevant for existing components being moved
  if (!context.draggedComponentId) {
    return { isValid: true };
  }

  const draggedComponent = context.components[context.draggedComponentId];
  if (!draggedComponent) {
    return {
      isValid: false,
      reason: 'Dragged component not found',
      code: VALIDATION_ERRORS.COMPONENT_NOT_FOUND,
    };
  }

  // Check if dropping in the same position
  if (
    draggedComponent.parentId === context.targetParentId &&
    (draggedComponent.order === context.targetPosition ||
      draggedComponent.order === context.targetPosition - 1)
  ) {
    return {
      isValid: false,
      reason: 'Cannot drop component in the same position',
      code: VALIDATION_ERRORS.SAME_POSITION,
    };
  }

  return { isValid: true };
}

// Helper function to calculate nesting depth
export function calculateNestingDepth(
  componentId: string,
  components: Record<string, Component>
): number {
  let depth = 0;
  let currentId: string | null = componentId;

  while (currentId) {
    const component: Component | undefined = components[currentId];
    if (!component) break;
    depth++;
    currentId = component.parentId;

    // Safety check to prevent infinite loops
    if (depth > MAX_NESTING_DEPTH + 5) {
      console.warn(
        'Potential circular reference detected in component hierarchy'
      );
      break;
    }
  }

  return depth;
}

// Helper function to check for circular nesting
export function wouldCreateCircularNesting(
  draggedComponentId: string,
  targetParentId: string,
  components: Record<string, Component>
): boolean {
  // Check if target parent is the dragged component itself
  if (targetParentId === draggedComponentId) {
    return true;
  }

  // Traverse up the parent chain to see if we find the dragged component
  let currentId: string | null = targetParentId;
  const visited = new Set<string>(); // Prevent infinite loops

  while (currentId) {
    if (visited.has(currentId)) {
      console.warn('Circular reference detected in component hierarchy');
      return true;
    }
    visited.add(currentId);

    if (currentId === draggedComponentId) {
      return true; // Circular nesting detected
    }

    const component: Component | undefined = components[currentId];
    if (!component) break;
    currentId = component.parentId;
  }

  return false;
}

// Helper function to check if component can be nested
export function canNestComponent(
  _componentType: ComponentType,
  _parentComponentType?: ComponentType
): ValidationResult {
  // For now, all components can be nested in any parent
  // This can be extended for specific component type rules

  // Example rules that could be implemented:
  // - Buttons cannot contain other interactive elements
  // - Images cannot contain other components
  // - Text components might have restrictions

  return { isValid: true };
}

// Helper function to get component siblings
export function getComponentSiblings(
  componentId: string,
  components: Record<string, Component>
): Component[] {
  const component: Component | undefined = components[componentId];
  if (!component) return [];

  return Object.values(components)
    .filter(
      comp => comp.parentId === component.parentId && comp.id !== componentId
    )
    .sort((a, b) => a.order - b.order);
}

// Helper function to get component children
export function getComponentChildren(
  componentId: string,
  components: Record<string, Component>
): Component[] {
  return Object.values(components)
    .filter(comp => comp.parentId === componentId)
    .sort((a, b) => a.order - b.order);
}

// Helper function to validate entire component tree
export function validateComponentTree(
  components: Record<string, Component>
): ValidationResult[] {
  const results: ValidationResult[] = [];

  Object.values(components).forEach(component => {
    // Check nesting depth
    const depth = calculateNestingDepth(component.id, components);
    if (depth > MAX_NESTING_DEPTH) {
      results.push({
        isValid: false,
        reason: `Component ${component.id} exceeds maximum nesting depth`,
        code: VALIDATION_ERRORS.MAX_NESTING_DEPTH_EXCEEDED,
      });
    }

    // Check parent exists
    if (component.parentId) {
      const parent = components[component.parentId];
      if (!parent) {
        results.push({
          isValid: false,
          reason: `Component ${component.id} has invalid parent ${component.parentId}`,
          code: VALIDATION_ERRORS.INVALID_PARENT,
        });
      }
    }

    // Check for orphaned components
    const siblings = getComponentSiblings(component.id, components);
    const expectedOrders = siblings.map((_, index) => index);
    const actualOrders = siblings.map(comp => comp.order).sort((a, b) => a - b);

    // Validate order sequence
    if (JSON.stringify(expectedOrders) !== JSON.stringify(actualOrders)) {
      results.push({
        isValid: false,
        reason: `Component ordering is inconsistent for parent ${component.parentId}`,
        code: VALIDATION_ERRORS.INVALID_POSITION,
      });
    }
  });

  return results;
}

// Quick validation functions for common use cases
export const quickValidators = {
  // Check if can add new component
  canAddComponent: (
    components: Record<string, Component>,
    componentCount: number,
    parentId: string | null = null
  ): ValidationResult => {
    return validateDragOperation({
      components,
      componentCount,
      draggedComponentType: 'Text', // Placeholder
      targetParentId: parentId,
      targetPosition: 0,
    });
  },

  // Check if can move component
  canMoveComponent: (
    components: Record<string, Component>,
    componentId: string,
    targetParentId: string | null,
    targetPosition: number
  ): ValidationResult => {
    const component: Component | undefined = components[componentId];
    if (!component) {
      return {
        isValid: false,
        reason: 'Component not found',
        code: VALIDATION_ERRORS.COMPONENT_NOT_FOUND,
      };
    }

    return validateDragOperation({
      components,
      componentCount: Object.keys(components).length,
      draggedComponentId: componentId,
      draggedComponentType: component.type,
      targetParentId,
      targetPosition,
    });
  },

  // Check if position is valid for insertion
  isValidInsertPosition: (
    components: Record<string, Component>,
    parentId: string | null,
    position: number
  ): boolean => {
    const siblings = Object.values(components).filter(
      comp => comp.parentId === parentId
    );
    return position >= 0 && position <= siblings.length;
  },
};
