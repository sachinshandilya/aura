/**
 * State Validation Utilities
 *
 * This module provides validation functions to ensure state integrity
 * before and after undo/redo operations, preventing state corruption
 * and maintaining data consistency.
 */

import type { CanvasState, Component, ComponentType } from '@/store/types';
import { MAX_COMPONENTS, MAX_NESTING_DEPTH } from '@/store/types';

export interface ValidationError {
  type: 'error' | 'warning';
  code: string;
  message: string;
  componentId?: string;
  details?: any;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  canRecover: boolean;
  recoveryActions?: string[];
}

/**
 * Validate the entire canvas state
 */
export const validateCanvasState = (state: CanvasState): ValidationResult => {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  try {
    // Basic structure validation
    validateBasicStructure(state, errors);

    // Component validation
    validateComponents(state, errors, warnings);

    // Relationship validation
    validateRelationships(state, errors, warnings);

    // Business rule validation
    validateBusinessRules(state, errors, warnings);

    // Performance validation
    validatePerformance(state, warnings);
  } catch (error) {
    errors.push({
      type: 'error',
      code: 'VALIDATION_CRASH',
      message: `State validation crashed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    });
  }

  const isValid = errors.length === 0;
  const canRecover = errors.every(error => isRecoverableError(error.code));

  return {
    isValid,
    errors,
    warnings,
    canRecover,
    recoveryActions: canRecover
      ? generateRecoveryActions(errors, warnings)
      : undefined,
  };
};

/**
 * Validate basic state structure
 */
const validateBasicStructure = (
  state: CanvasState,
  errors: ValidationError[]
): void => {
  if (!state) {
    errors.push({
      type: 'error',
      code: 'NULL_STATE',
      message: 'Canvas state is null or undefined',
    });
    return;
  }

  if (typeof state !== 'object') {
    errors.push({
      type: 'error',
      code: 'INVALID_STATE_TYPE',
      message: 'Canvas state must be an object',
    });
    return;
  }

  // Check required properties
  const requiredProps = [
    'components',
    'rootComponents',
    'selectedComponent',
    'dragState',
    'componentCount',
  ];
  for (const prop of requiredProps) {
    if (!(prop in state)) {
      errors.push({
        type: 'error',
        code: 'MISSING_PROPERTY',
        message: `Missing required property: ${prop}`,
        details: { property: prop },
      });
    }
  }

  // Validate property types
  if (state.components && typeof state.components !== 'object') {
    errors.push({
      type: 'error',
      code: 'INVALID_COMPONENTS_TYPE',
      message: 'Components must be an object',
    });
  }

  if (state.rootComponents && !Array.isArray(state.rootComponents)) {
    errors.push({
      type: 'error',
      code: 'INVALID_ROOT_COMPONENTS_TYPE',
      message: 'Root components must be an array',
    });
  }

  if (
    state.selectedComponent !== null &&
    typeof state.selectedComponent !== 'string'
  ) {
    errors.push({
      type: 'error',
      code: 'INVALID_SELECTED_COMPONENT_TYPE',
      message: 'Selected component must be null or string',
    });
  }

  if (typeof state.componentCount !== 'number') {
    errors.push({
      type: 'error',
      code: 'INVALID_COMPONENT_COUNT_TYPE',
      message: 'Component count must be a number',
    });
  }
};

/**
 * Validate individual components
 */
const validateComponents = (
  state: CanvasState,
  errors: ValidationError[],
  warnings: ValidationError[]
): void => {
  if (!state.components) return;

  for (const [id, component] of Object.entries(state.components)) {
    validateComponent(id, component, errors, warnings);
  }
};

/**
 * Validate a single component
 */
const validateComponent = (
  id: string,
  component: Component,
  errors: ValidationError[],
  warnings: ValidationError[]
): void => {
  // Validate component structure
  if (!component || typeof component !== 'object') {
    errors.push({
      type: 'error',
      code: 'INVALID_COMPONENT_STRUCTURE',
      message: `Component ${id} has invalid structure`,
      componentId: id,
    });
    return;
  }

  // Check required properties
  const requiredProps = [
    'id',
    'type',
    'parentId',
    'order',
    'nestingLevel',
    'properties',
    'createdAt',
    'updatedAt',
  ];
  for (const prop of requiredProps) {
    if (!(prop in component)) {
      errors.push({
        type: 'error',
        code: 'MISSING_COMPONENT_PROPERTY',
        message: `Component ${id} missing property: ${prop}`,
        componentId: id,
        details: { property: prop },
      });
    }
  }

  // Validate ID consistency
  if (component.id !== id) {
    errors.push({
      type: 'error',
      code: 'COMPONENT_ID_MISMATCH',
      message: `Component ID mismatch: key=${id}, component.id=${component.id}`,
      componentId: id,
    });
  }

  // Validate component type
  const validTypes: ComponentType[] = ['Text', 'TextArea', 'Image', 'Button'];
  if (!validTypes.includes(component.type)) {
    errors.push({
      type: 'error',
      code: 'INVALID_COMPONENT_TYPE',
      message: `Component ${id} has invalid type: ${component.type}`,
      componentId: id,
    });
  }

  // Validate order
  if (typeof component.order !== 'number' || component.order < 0) {
    errors.push({
      type: 'error',
      code: 'INVALID_COMPONENT_ORDER',
      message: `Component ${id} has invalid order: ${component.order}`,
      componentId: id,
    });
  }

  // Validate nesting level
  if (
    typeof component.nestingLevel !== 'number' ||
    component.nestingLevel < 0 ||
    component.nestingLevel > MAX_NESTING_DEPTH
  ) {
    errors.push({
      type: 'error',
      code: 'INVALID_NESTING_LEVEL',
      message: `Component ${id} has invalid nesting level: ${component.nestingLevel}`,
      componentId: id,
    });
  }

  // Validate timestamps
  if (typeof component.createdAt !== 'number' || component.createdAt <= 0) {
    errors.push({
      type: 'error',
      code: 'INVALID_CREATED_AT',
      message: `Component ${id} has invalid createdAt timestamp`,
      componentId: id,
    });
  }

  if (typeof component.updatedAt !== 'number' || component.updatedAt <= 0) {
    errors.push({
      type: 'error',
      code: 'INVALID_UPDATED_AT',
      message: `Component ${id} has invalid updatedAt timestamp`,
      componentId: id,
    });
  }

  // Validate logical timestamp order
  if (component.updatedAt < component.createdAt) {
    warnings.push({
      type: 'warning',
      code: 'TIMESTAMP_ORDER_WARNING',
      message: `Component ${id} has updatedAt before createdAt`,
      componentId: id,
    });
  }

  // Validate properties based on component type
  validateComponentProperties(component, errors, warnings);
};

/**
 * Validate component properties based on type
 */
const validateComponentProperties = (
  component: Component,
  errors: ValidationError[],
  warnings: ValidationError[]
): void => {
  if (!component.properties || typeof component.properties !== 'object') {
    errors.push({
      type: 'error',
      code: 'INVALID_COMPONENT_PROPERTIES',
      message: `Component ${component.id} has invalid properties`,
      componentId: component.id,
    });
    return;
  }

  // Type-specific validation
  switch (component.type) {
    case 'Text':
      validateTextProperties(component, errors, warnings);
      break;
    case 'TextArea':
      validateTextAreaProperties(component, errors, warnings);
      break;
    case 'Image':
      validateImageProperties(component, errors, warnings);
      break;
    case 'Button':
      validateButtonProperties(component, errors, warnings);
      break;
  }
};

/**
 * Validate relationships between components
 */
const validateRelationships = (
  state: CanvasState,
  errors: ValidationError[],
  warnings: ValidationError[]
): void => {
  // Validate parent-child relationships
  for (const [id, component] of Object.entries(state.components)) {
    if (component.parentId !== null) {
      if (!state.components[component.parentId]) {
        errors.push({
          type: 'error',
          code: 'MISSING_PARENT_COMPONENT',
          message: `Component ${id} references non-existent parent: ${component.parentId}`,
          componentId: id,
        });
      }
    }
  }

  // Validate root components
  for (const rootId of state.rootComponents) {
    if (!state.components[rootId]) {
      errors.push({
        type: 'error',
        code: 'MISSING_ROOT_COMPONENT',
        message: `Root components array references non-existent component: ${rootId}`,
        details: { rootComponentId: rootId },
      });
    } else if (state.components[rootId].parentId !== null) {
      errors.push({
        type: 'error',
        code: 'ROOT_COMPONENT_HAS_PARENT',
        message: `Root component ${rootId} has a parent, but should be null`,
        componentId: rootId,
      });
    }
  }

  // Validate selected component
  if (state.selectedComponent && !state.components[state.selectedComponent]) {
    warnings.push({
      type: 'warning',
      code: 'SELECTED_COMPONENT_NOT_FOUND',
      message: `Selected component ${state.selectedComponent} does not exist`,
      details: { selectedComponentId: state.selectedComponent },
    });
  }

  // Check for circular references
  validateNoCircularReferences(state, errors);

  // Validate component ordering
  validateComponentOrdering(state, warnings);
};

/**
 * Validate business rules
 */
const validateBusinessRules = (
  state: CanvasState,
  errors: ValidationError[],
  _warnings: ValidationError[]
): void => {
  // Validate component count consistency
  const actualCount = Object.keys(state.components).length;
  if (state.componentCount !== actualCount) {
    errors.push({
      type: 'error',
      code: 'COMPONENT_COUNT_MISMATCH',
      message: `Component count mismatch: stored=${state.componentCount}, actual=${actualCount}`,
      details: { stored: state.componentCount, actual: actualCount },
    });
  }

  // Validate component limits
  if (actualCount > MAX_COMPONENTS) {
    errors.push({
      type: 'error',
      code: 'COMPONENT_LIMIT_EXCEEDED',
      message: `Component count exceeds maximum: ${actualCount}/${MAX_COMPONENTS}`,
      details: { count: actualCount, limit: MAX_COMPONENTS },
    });
  }

  // Check for duplicate root components
  const uniqueRoots = new Set(state.rootComponents);
  if (uniqueRoots.size !== state.rootComponents.length) {
    errors.push({
      type: 'error',
      code: 'DUPLICATE_ROOT_COMPONENTS',
      message: 'Root components array contains duplicates',
    });
  }
};

/**
 * Validate performance-related aspects
 */
const validatePerformance = (
  state: CanvasState,
  warnings: ValidationError[]
): void => {
  const componentCount = Object.keys(state.components).length;

  // Warn about performance implications
  if (componentCount > MAX_COMPONENTS * 0.8) {
    warnings.push({
      type: 'warning',
      code: 'HIGH_COMPONENT_COUNT',
      message: `High component count may impact performance: ${componentCount}`,
      details: { count: componentCount },
    });
  }

  // Check for deeply nested structures
  let maxDepth = 0;
  for (const component of Object.values(state.components)) {
    maxDepth = Math.max(maxDepth, component.nestingLevel);
  }

  if (maxDepth >= MAX_NESTING_DEPTH * 0.8) {
    warnings.push({
      type: 'warning',
      code: 'DEEP_NESTING',
      message: `Deep nesting detected: ${maxDepth} levels`,
      details: { depth: maxDepth },
    });
  }
};

/**
 * Check for circular references in component hierarchy
 */
const validateNoCircularReferences = (
  state: CanvasState,
  errors: ValidationError[]
): void => {
  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  const hasCircularReference = (componentId: string): boolean => {
    if (recursionStack.has(componentId)) {
      return true;
    }
    if (visited.has(componentId)) {
      return false;
    }

    visited.add(componentId);
    recursionStack.add(componentId);

    const component = state.components[componentId];
    if (component?.parentId && hasCircularReference(component.parentId)) {
      return true;
    }

    recursionStack.delete(componentId);
    return false;
  };

  for (const componentId of Object.keys(state.components)) {
    if (hasCircularReference(componentId)) {
      errors.push({
        type: 'error',
        code: 'CIRCULAR_REFERENCE',
        message: `Circular reference detected in component hierarchy starting from ${componentId}`,
        componentId,
      });
    }
  }
};

/**
 * Validate component ordering within parents
 */
const validateComponentOrdering = (
  state: CanvasState,
  warnings: ValidationError[]
): void => {
  // Group components by parent
  const componentsByParent = new Map<string | null, Component[]>();

  for (const component of Object.values(state.components)) {
    const parentId = component.parentId;
    if (!componentsByParent.has(parentId)) {
      componentsByParent.set(parentId, []);
    }
    componentsByParent.get(parentId)!.push(component);
  }

  // Check ordering within each parent group
  for (const [parentId, children] of componentsByParent) {
    const sortedChildren = [...children].sort((a, b) => a.order - b.order);

    // Check for gaps in ordering
    for (let i = 0; i < sortedChildren.length; i++) {
      if (sortedChildren[i].order !== i) {
        warnings.push({
          type: 'warning',
          code: 'COMPONENT_ORDER_GAPS',
          message: `Component ordering has gaps in parent ${parentId || 'root'}`,
          details: {
            parentId,
            expectedOrder: i,
            actualOrder: sortedChildren[i].order,
          },
        });
        break;
      }
    }
  }
};

// Type-specific property validators
const validateTextProperties = (
  component: Component,
  errors: ValidationError[],
  _warnings: ValidationError[]
): void => {
  const props = component.properties as any;

  if (typeof props.content !== 'string') {
    errors.push({
      type: 'error',
      code: 'INVALID_TEXT_CONTENT',
      message: `Text component ${component.id} has invalid content type`,
      componentId: component.id,
    });
  }

  if (typeof props.fontSize !== 'number' || props.fontSize <= 0) {
    errors.push({
      type: 'error',
      code: 'INVALID_FONT_SIZE',
      message: `Text component ${component.id} has invalid font size`,
      componentId: component.id,
    });
  }
};

const validateTextAreaProperties = (
  component: Component,
  errors: ValidationError[],
  _warnings: ValidationError[]
): void => {
  const props = component.properties as any;

  if (typeof props.content !== 'string') {
    errors.push({
      type: 'error',
      code: 'INVALID_TEXTAREA_CONTENT',
      message: `TextArea component ${component.id} has invalid content type`,
      componentId: component.id,
    });
  }
};

const validateImageProperties = (
  component: Component,
  errors: ValidationError[],
  _warnings: ValidationError[]
): void => {
  const props = component.properties as any;

  if (typeof props.src !== 'string') {
    errors.push({
      type: 'error',
      code: 'INVALID_IMAGE_SRC',
      message: `Image component ${component.id} has invalid src type`,
      componentId: component.id,
    });
  }

  if (typeof props.alt !== 'string') {
    errors.push({
      type: 'error',
      code: 'INVALID_IMAGE_ALT',
      message: `Image component ${component.id} has invalid alt type`,
      componentId: component.id,
    });
  }
};

const validateButtonProperties = (
  component: Component,
  errors: ValidationError[],
  _warnings: ValidationError[]
): void => {
  const props = component.properties as any;

  if (typeof props.content !== 'string') {
    errors.push({
      type: 'error',
      code: 'INVALID_BUTTON_CONTENT',
      message: `Button component ${component.id} has invalid content type`,
      componentId: component.id,
    });
  }

  if (typeof props.url !== 'string') {
    errors.push({
      type: 'error',
      code: 'INVALID_BUTTON_URL',
      message: `Button component ${component.id} has invalid url type`,
      componentId: component.id,
    });
  }
};

/**
 * Check if an error code represents a recoverable error
 */
const isRecoverableError = (code: string): boolean => {
  const recoverableErrors = [
    'COMPONENT_COUNT_MISMATCH',
    'COMPONENT_ORDER_GAPS',
    'SELECTED_COMPONENT_NOT_FOUND',
    'TIMESTAMP_ORDER_WARNING',
    'DUPLICATE_ROOT_COMPONENTS',
  ];

  return recoverableErrors.includes(code);
};

/**
 * Generate recovery actions for validation errors
 */
const generateRecoveryActions = (
  errors: ValidationError[],
  _warnings: ValidationError[]
): string[] => {
  const actions: string[] = [];

  for (const error of errors) {
    switch (error.code) {
      case 'COMPONENT_COUNT_MISMATCH':
        actions.push('Recalculate component count');
        break;
      case 'SELECTED_COMPONENT_NOT_FOUND':
        actions.push('Clear invalid component selection');
        break;
      case 'DUPLICATE_ROOT_COMPONENTS':
        actions.push('Remove duplicate root component references');
        break;
    }
  }

  return actions;
};

/**
 * Attempt to automatically recover from validation errors
 */
export const recoverFromValidationErrors = (
  state: CanvasState,
  validationResult: ValidationResult
): CanvasState => {
  if (!validationResult.canRecover) {
    throw new Error('State cannot be automatically recovered');
  }

  const recoveredState = JSON.parse(JSON.stringify(state));

  for (const error of validationResult.errors) {
    switch (error.code) {
      case 'COMPONENT_COUNT_MISMATCH':
        recoveredState.componentCount = Object.keys(
          recoveredState.components
        ).length;
        break;

      case 'SELECTED_COMPONENT_NOT_FOUND':
        recoveredState.selectedComponent = null;
        break;

      case 'DUPLICATE_ROOT_COMPONENTS':
        recoveredState.rootComponents = [
          ...new Set(recoveredState.rootComponents),
        ];
        break;
    }
  }

  return recoveredState;
};

export default {
  validateCanvasState,
  recoverFromValidationErrors,
};
