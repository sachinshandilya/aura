import type { ComponentType, Component } from '@/store/types';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ValidationRule<T = any> {
  required?: boolean;
  type?: 'string' | 'number' | 'boolean' | 'url' | 'color' | 'email';
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: T) => boolean | string;
  options?: T[];
}

export interface PropertyValidationSchema {
  [propertyName: string]: ValidationRule;
}

// Validation schemas for each component type
export const VALIDATION_SCHEMAS: Record<
  ComponentType,
  PropertyValidationSchema
> = {
  Text: {
    content: {
      required: true,
      type: 'string',
      maxLength: 1000,
    },
    fontSize: {
      required: true,
      type: 'number',
      min: 8,
      max: 72,
    },
    fontWeight: {
      required: true,
      type: 'number',
      options: [400, 700],
    },
    color: {
      required: true,
      type: 'color',
    },
    textAlign: {
      type: 'string',
      options: ['left', 'center', 'right'],
    },
    lineHeight: {
      type: 'number',
      min: 0.5,
      max: 3,
    },
  },

  TextArea: {
    content: {
      required: true,
      type: 'string',
      maxLength: 5000,
    },
    fontSize: {
      required: true,
      type: 'number',
      min: 8,
      max: 72,
    },
    color: {
      required: true,
      type: 'color',
    },
    textAlign: {
      required: true,
      type: 'string',
      options: ['left', 'center', 'right'],
    },
    rows: {
      type: 'number',
      min: 1,
      max: 20,
    },
  },

  Image: {
    src: {
      required: true,
      type: 'url',
      maxLength: 2048,
    },
    alt: {
      required: true,
      type: 'string',
      maxLength: 200,
    },
    width: {
      required: true,
      type: 'number',
      min: 50,
      max: 1200,
    },
    height: {
      required: true,
      type: 'number',
      min: 50,
      max: 800,
    },
    borderRadius: {
      type: 'number',
      min: 0,
      max: 50,
    },
    objectFit: {
      required: true,
      type: 'string',
      options: ['cover', 'contain', 'fill'],
    },
  },

  Button: {
    content: {
      required: true,
      type: 'string',
      maxLength: 100,
    },
    url: {
      type: 'url',
      maxLength: 2048,
    },
    fontSize: {
      required: true,
      type: 'number',
      min: 8,
      max: 32,
    },
    borderRadius: {
      type: 'number',
      min: 0,
      max: 50,
    },
    backgroundColor: {
      required: true,
      type: 'color',
    },
    textColor: {
      required: true,
      type: 'color',
    },
  },
};

// Type-specific validators
const validateString = (value: any, rule: ValidationRule): string[] => {
  const errors: string[] = [];

  if (typeof value !== 'string') {
    errors.push('Must be a string');
    return errors;
  }

  if (rule.minLength !== undefined && value.length < rule.minLength) {
    errors.push(`Must be at least ${rule.minLength} characters long`);
  }

  if (rule.maxLength !== undefined && value.length > rule.maxLength) {
    errors.push(`Must be no more than ${rule.maxLength} characters long`);
  }

  if (rule.pattern && !rule.pattern.test(value)) {
    errors.push('Invalid format');
  }

  return errors;
};

const validateNumber = (value: any, rule: ValidationRule): string[] => {
  const errors: string[] = [];
  const numValue = typeof value === 'string' ? parseFloat(value) : value;

  if (typeof numValue !== 'number' || isNaN(numValue)) {
    errors.push('Must be a valid number');
    return errors;
  }

  if (rule.min !== undefined && numValue < rule.min) {
    errors.push(`Must be at least ${rule.min}`);
  }

  if (rule.max !== undefined && numValue > rule.max) {
    errors.push(`Must be no more than ${rule.max}`);
  }

  return errors;
};

const validateUrl = (value: any, rule: ValidationRule): string[] => {
  const errors: string[] = [];

  if (typeof value !== 'string') {
    errors.push('Must be a string');
    return errors;
  }

  // Allow empty URLs for optional fields
  if (!rule.required && value === '') {
    return errors;
  }

  try {
    new URL(value);
  } catch {
    errors.push('Must be a valid URL');
  }

  if (rule.maxLength !== undefined && value.length > rule.maxLength) {
    errors.push(`URL must be no more than ${rule.maxLength} characters long`);
  }

  return errors;
};

const validateColor = (value: any, _rule: ValidationRule): string[] => {
  const errors: string[] = [];

  if (typeof value !== 'string') {
    errors.push('Must be a string');
    return errors;
  }

  // Validate hex color format
  const hexPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  if (!hexPattern.test(value)) {
    errors.push('Must be a valid hex color (e.g., #FF0000 or #F00)');
  }

  return errors;
};

const validateOptions = (value: any, rule: ValidationRule): string[] => {
  const errors: string[] = [];

  if (rule.options && !rule.options.includes(value)) {
    errors.push(`Must be one of: ${rule.options.join(', ')}`);
  }

  return errors;
};

// Main validation function
export const validateProperty = (
  value: any,
  propertyName: string,
  componentType: ComponentType
): ValidationResult => {
  const schema = VALIDATION_SCHEMAS[componentType];
  const rule = schema[propertyName];

  if (!rule) {
    return {
      isValid: true,
      errors: [],
      warnings: [],
    };
  }

  let errors: string[] = [];
  const warnings: string[] = [];

  // Check required
  if (
    rule.required &&
    (value === undefined || value === null || value === '')
  ) {
    errors.push('This field is required');
    return { isValid: false, errors, warnings };
  }

  // Skip other validations if value is empty and not required
  if (
    !rule.required &&
    (value === undefined || value === null || value === '')
  ) {
    return { isValid: true, errors: [], warnings };
  }

  // Type-specific validation
  switch (rule.type) {
    case 'string':
      errors = errors.concat(validateString(value, rule));
      break;
    case 'number':
      errors = errors.concat(validateNumber(value, rule));
      break;
    case 'url':
      errors = errors.concat(validateUrl(value, rule));
      break;
    case 'color':
      errors = errors.concat(validateColor(value, rule));
      break;
  }

  // Options validation
  errors = errors.concat(validateOptions(value, rule));

  // Custom validation
  if (rule.custom) {
    const customResult = rule.custom(value);
    if (typeof customResult === 'string') {
      errors.push(customResult);
    } else if (!customResult) {
      errors.push('Invalid value');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

// Validate all properties of a component
export const validateComponentProperties = (
  component: Component
): ValidationResult => {
  const schema = VALIDATION_SCHEMAS[component.type];
  let allErrors: string[] = [];
  let allWarnings: string[] = [];

  for (const [propertyName, _rule] of Object.entries(schema)) {
    const value = (component.properties as any)[propertyName];
    const result = validateProperty(value, propertyName, component.type);

    if (!result.isValid) {
      allErrors = allErrors.concat(
        result.errors.map(error => `${propertyName}: ${error}`)
      );
    }

    allWarnings = allWarnings.concat(
      result.warnings.map(warning => `${propertyName}: ${warning}`)
    );
  }

  return {
    isValid: allErrors.length === 0,
    errors: allErrors,
    warnings: allWarnings,
  };
};

// Sanitization utilities
export const sanitizeProperty = (
  value: any,
  propertyName: string,
  componentType: ComponentType
): any => {
  const schema = VALIDATION_SCHEMAS[componentType];
  const rule = schema[propertyName];

  if (!rule) return value;

  switch (rule.type) {
    case 'string':
      if (typeof value !== 'string') return '';
      if (rule.maxLength && value.length > rule.maxLength) {
        return value.substring(0, rule.maxLength);
      }
      return value;

    case 'number':
      const numValue = typeof value === 'string' ? parseFloat(value) : value;
      if (isNaN(numValue)) return rule.min || 0;

      let sanitized = numValue;
      if (rule.min !== undefined) sanitized = Math.max(sanitized, rule.min);
      if (rule.max !== undefined) sanitized = Math.min(sanitized, rule.max);

      return sanitized;

    case 'color':
      if (typeof value !== 'string') return '#000000';
      const hexPattern = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      return hexPattern.test(value) ? value : '#000000';

    case 'url':
      if (typeof value !== 'string') return '';
      try {
        new URL(value);
        return value;
      } catch {
        return '';
      }

    default:
      return value;
  }
};

// Utility to get validation constraints for UI
export const getPropertyConstraints = (
  propertyName: string,
  componentType: ComponentType
) => {
  const schema = VALIDATION_SCHEMAS[componentType];
  const rule = schema[propertyName];

  if (!rule) return null;

  return {
    required: rule.required || false,
    type: rule.type,
    min: rule.min,
    max: rule.max,
    minLength: rule.minLength,
    maxLength: rule.maxLength,
    options: rule.options,
    pattern: rule.pattern,
  };
};

// Utility to check if a property value is within valid range
export const isPropertyInRange = (
  value: any,
  propertyName: string,
  componentType: ComponentType
): boolean => {
  const constraints = getPropertyConstraints(propertyName, componentType);
  if (!constraints) return true;

  if (constraints.type === 'number') {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return false;

    if (constraints.min !== undefined && numValue < constraints.min)
      return false;
    if (constraints.max !== undefined && numValue > constraints.max)
      return false;
  }

  if (constraints.type === 'string' && typeof value === 'string') {
    if (
      constraints.minLength !== undefined &&
      value.length < constraints.minLength
    )
      return false;
    if (
      constraints.maxLength !== undefined &&
      value.length > constraints.maxLength
    )
      return false;
  }

  return true;
};
