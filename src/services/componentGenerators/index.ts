import type { Component } from '@/store/types';
import { generateTextHTML } from './TextComponentGenerator';
import { generateTextAreaHTML } from './TextAreaComponentGenerator';
import { generateImageHTML } from './ImageComponentGenerator';
import { generateButtonHTML } from './ButtonComponentGenerator';

/**
 * Generate HTML for any component type
 */
export async function generateComponentHTML(
  component: Component
): Promise<string> {
  try {
    switch (component.type) {
      case 'Text':
        return generateTextHTML(component);

      case 'TextArea':
        return generateTextAreaHTML(component);

      case 'Image':
        return generateImageHTML(component);

      case 'Button':
        return generateButtonHTML(component);

      default:
        console.warn(`Unknown component type: ${(component as any).type}`);
        return `<!-- Unknown component type: ${(component as any).type} -->`;
    }
  } catch (error) {
    console.error(
      `Error generating HTML for component ${component.id}:`,
      error
    );
    return `<!-- Error generating component ${component.id}: ${error instanceof Error ? error.message : 'Unknown error'} -->`;
  }
}

/**
 * Escape HTML special characters
 */
export function escapeHTML(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Generate CSS class name for component
 */
export function generateClassName(component: Component): string {
  return `component-${component.id}`;
}

/**
 * Generate inline styles from component properties
 */
export function generateInlineStyles(
  styles: Record<string, string | number>
): string {
  return Object.entries(styles)
    .map(([key, value]) => {
      const cssKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
      const cssValue =
        typeof value === 'number' && !key.includes('weight')
          ? `${value}px`
          : value;
      return `${cssKey}: ${cssValue}`;
    })
    .join('; ');
}

/**
 * Convert spacing object to CSS values
 */
export function convertSpacingToCSS(spacing: {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}): string {
  const { top = 0, right = 0, bottom = 0, left = 0 } = spacing;

  if (top === right && right === bottom && bottom === left) {
    return `${top}px`;
  }

  if (top === bottom && right === left) {
    return `${top}px ${right}px`;
  }

  return `${top}px ${right}px ${bottom}px ${left}px`;
}

/**
 * Generate accessibility attributes
 */
export function generateAccessibilityAttributes(
  component: Component
): Record<string, string> {
  const attrs: Record<string, string> = {};

  // Add role and ARIA attributes based on component type
  switch (component.type) {
    case 'Button':
      attrs.role = 'button';
      attrs.tabindex = '0';
      break;

    case 'Image':
      // Alt text will be handled in the specific generator
      break;

    case 'Text':
    case 'TextArea':
      // Text content doesn't need special roles
      break;
  }

  return attrs;
}

export * from './TextComponentGenerator';
export * from './TextAreaComponentGenerator';
export * from './ImageComponentGenerator';
export * from './ButtonComponentGenerator';
