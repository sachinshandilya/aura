import type { TextAreaComponent } from '@/store/types';
import {
  escapeHTML,
  generateClassName,
  generateInlineStyles,
  convertSpacingToCSS,
} from './index';

export interface TextAreaExportConfig {
  content: string;
  fontSize: number;
  color: string;
  textAlign: 'left' | 'center' | 'right';
  rows?: number;
  margin?: { top?: number; right?: number; bottom?: number; left?: number };
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
  width?: number;
  height?: number;
}

/**
 * Generate HTML for textarea component
 */
export function generateTextAreaHTML(component: TextAreaComponent): string {
  const { properties } = component;
  const className = generateClassName(component);

  // Prepare styles
  const styles: Record<string, string | number> = {
    fontSize: properties.fontSize,
    color: properties.color,
    textAlign: properties.textAlign,
    fontFamily: 'inherit',
    border: 'none',
    outline: 'none',
    resize: 'none',
    backgroundColor: 'transparent',
    width: '100%',
    lineHeight: 1.5,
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

  // Determine if we should use textarea or div based on content
  const useTextarea =
    properties.content.includes('\n') ||
    (properties.rows && properties.rows > 1);

  if (useTextarea) {
    const rows =
      properties.rows ||
      Math.max(2, Math.ceil(properties.content.split('\n').length));

    return `<textarea class="${className}" style="${inlineStyles}" rows="${rows}" readonly>${escapedContent}</textarea>`;
  } else {
    // Use div for single-line content that should look like textarea
    const divStyles = {
      ...styles,
      whiteSpace: 'pre-wrap' as const,
      wordWrap: 'break-word' as const,
      minHeight: '1.5em',
    };

    const divInlineStyles = generateInlineStyles(divStyles);

    return `<div class="${className}" style="${divInlineStyles}">${escapedContent}</div>`;
  }
}

/**
 * Generate responsive CSS for textarea component
 */
export function generateTextAreaResponsiveCSS(
  component: TextAreaComponent
): string {
  const className = generateClassName(component);
  const { properties } = component;

  const css = `
/* TextArea Component - ${component.id} */
.${className} {
  font-size: ${properties.fontSize}px;
  color: ${properties.color};
  text-align: ${properties.textAlign};
  font-family: inherit;
  line-height: 1.5;
  margin: ${properties.margin ? convertSpacingToCSS(properties.margin) : '0'};
  padding: ${properties.padding ? convertSpacingToCSS(properties.padding) : '0'};
  border: none;
  outline: none;
  resize: none;
  background-color: transparent;
  width: 100%;
  white-space: pre-wrap;
  word-wrap: break-word;
}

/* Tablet responsiveness */
@media (min-width: 768px) and (max-width: 1023px) {
  .${className} {
    font-size: ${Math.round(properties.fontSize * 0.9)}px;
    line-height: 1.6;
  }
}

/* Mobile responsiveness */
@media (max-width: 767px) {
  .${className} {
    font-size: ${Math.round(properties.fontSize * 0.8)}px;
    line-height: 1.75;
    padding: ${
      properties.padding
        ? convertSpacingToCSS({
            top: (properties.padding.top || 0) * 0.8,
            right: (properties.padding.right || 0) * 0.8,
            bottom: (properties.padding.bottom || 0) * 0.8,
            left: (properties.padding.left || 0) * 0.8,
          })
        : '0'
    };
  }
}`;

  return css;
}

/**
 * Validate textarea component properties for export
 */
export function validateTextAreaComponent(component: TextAreaComponent): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const { properties } = component;

  // Check required properties
  if (!properties.content || properties.content.trim() === '') {
    errors.push('TextArea content cannot be empty');
  }

  if (!properties.fontSize || properties.fontSize <= 0) {
    errors.push('Font size must be greater than 0');
  }

  if (!properties.color || !isValidColor(properties.color)) {
    errors.push('Invalid color value');
  }

  if (!['left', 'center', 'right'].includes(properties.textAlign)) {
    errors.push('Invalid text alignment value');
  }

  if (properties.rows && (properties.rows < 1 || properties.rows > 50)) {
    errors.push('Rows must be between 1 and 50');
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
  const element = document.createElement('div');
  element.style.color = color;
  return element.style.color !== '';
}

/**
 * Convert textarea content to preserve formatting
 */
export function preserveTextAreaFormatting(content: string): string {
  return content
    .replace(/\n/g, '<br>')
    .replace(/ {2}/g, '&nbsp;&nbsp;')
    .replace(/\t/g, '&nbsp;&nbsp;&nbsp;&nbsp;');
}
