import type { TextComponent } from '@/store/types';
import {
  escapeHTML,
  generateClassName,
  generateInlineStyles,
  convertSpacingToCSS,
} from './index';

export interface TextExportConfig {
  content: string;
  fontSize: number;
  fontWeight: 400 | 700;
  color: string;
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
  margin?: { top?: number; right?: number; bottom?: number; left?: number };
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
  width?: number;
  height?: number;
}

/**
 * Generate HTML for text component
 */
export function generateTextHTML(component: TextComponent): string {
  const { properties } = component;
  const className = generateClassName(component);

  // Prepare styles
  const styles: Record<string, string | number> = {
    fontSize: properties.fontSize,
    fontWeight: properties.fontWeight,
    color: properties.color,
    textAlign: properties.textAlign || 'left',
    lineHeight: properties.lineHeight || 1.5,
  };

  // Add dimensions if specified
  if (properties.width) {
    styles.width = properties.width;
  }

  if (properties.height) {
    styles.height = properties.height;
  }

  // Add spacing
  if (properties.margin) {
    styles.margin = convertSpacingToCSS(properties.margin);
  }

  if (properties.padding) {
    styles.padding = convertSpacingToCSS(properties.padding);
  }

  // Generate inline styles
  const inlineStyles = generateInlineStyles(styles);

  // Escape content for safety
  const escapedContent = escapeHTML(properties.content);

  // Determine appropriate semantic tag
  const tag = determineSemanticTag(properties.content, properties.fontSize);

  return `<${tag} class="${className}" style="${inlineStyles}">${escapedContent}</${tag}>`;
}

/**
 * Determine the most appropriate semantic HTML tag for text content
 */
function determineSemanticTag(content: string, fontSize: number): string {
  // Check if content looks like a heading
  if (content.length < 100 && fontSize >= 24) {
    return 'h1';
  } else if (content.length < 100 && fontSize >= 20) {
    return 'h2';
  } else if (content.length < 100 && fontSize >= 18) {
    return 'h3';
  } else if (content.length < 80 && fontSize >= 16) {
    return 'h4';
  }

  // Check if content looks like a paragraph
  if (
    content.length > 50 ||
    content.includes('.') ||
    content.includes('!') ||
    content.includes('?')
  ) {
    return 'p';
  }

  // Default to span for short text or inline content
  return 'span';
}

/**
 * Generate responsive CSS for text component
 */
export function generateTextResponsiveCSS(component: TextComponent): string {
  const className = generateClassName(component);
  const { properties } = component;

  const css = `
/* Text Component - ${component.id} */
.${className} {
  font-size: ${properties.fontSize}px;
  font-weight: ${properties.fontWeight};
  color: ${properties.color};
  text-align: ${properties.textAlign || 'left'};
  line-height: ${properties.lineHeight || 1.5};
  margin: ${properties.margin ? convertSpacingToCSS(properties.margin) : '0'};
  padding: ${properties.padding ? convertSpacingToCSS(properties.padding) : '0'};
}

/* Tablet responsiveness */
@media (min-width: 768px) and (max-width: 1023px) {
  .${className} {
    font-size: ${Math.round(properties.fontSize * 0.9)}px;
    line-height: ${(properties.lineHeight || 1.5) * 1.1};
  }
}

/* Mobile responsiveness */
@media (max-width: 767px) {
  .${className} {
    font-size: ${Math.round(properties.fontSize * 0.8)}px;
    line-height: ${(properties.lineHeight || 1.5) * 1.2};
  }
}`;

  return css;
}

/**
 * Validate text component properties for export
 */
export function validateTextComponent(component: TextComponent): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const { properties } = component;

  // Check required properties
  if (!properties.content || properties.content.trim() === '') {
    errors.push('Text content cannot be empty');
  }

  if (!properties.fontSize || properties.fontSize <= 0) {
    errors.push('Font size must be greater than 0');
  }

  if (!properties.color || !isValidColor(properties.color)) {
    errors.push('Invalid color value');
  }

  if (
    properties.textAlign &&
    !['left', 'center', 'right'].includes(properties.textAlign)
  ) {
    errors.push('Invalid text alignment value');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Check if a color value is valid
 */
function isValidColor(color: string): boolean {
  // Create a temporary element to test color validity
  const element = document.createElement('div');
  element.style.color = color;
  return element.style.color !== '';
}
