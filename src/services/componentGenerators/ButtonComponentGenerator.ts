import type { ButtonComponent } from '@/store/types';
import {
  escapeHTML,
  generateClassName,
  generateInlineStyles,
  convertSpacingToCSS,
} from './index';

export interface ButtonExportConfig {
  content: string;
  url: string;
  fontSize: number;
  padding: { top?: number; right?: number; bottom?: number; left?: number };
  backgroundColor: string;
  textColor: string;
  borderRadius: number;
  margin?: { top?: number; right?: number; bottom?: number; left?: number };
  width?: number;
  height?: number;
}

/**
 * Generate HTML for button component
 */
export function generateButtonHTML(component: ButtonComponent): string {
  const { properties } = component;
  const className = generateClassName(component);

  // Prepare styles
  const styles: Record<string, string | number> = {
    fontSize: properties.fontSize,
    backgroundColor: properties.backgroundColor,
    color: properties.textColor,
    borderRadius: properties.borderRadius,
    border: 'none',
    cursor: 'pointer',
    textDecoration: 'none',
    display: 'inline-block',
    textAlign: 'center',
    lineHeight: 1.5,
    fontFamily: 'inherit',
    fontWeight: '500',
    transition: 'all 0.2s ease',
    minHeight: '44px', // Ensure touch-friendly size
    minWidth: '44px',
  };

  // Add padding
  if (properties.padding) {
    styles.padding = convertSpacingToCSS(properties.padding);
  } else {
    styles.padding = '12px 24px'; // Default padding
  }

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

  // Generate inline styles
  const inlineStyles = generateInlineStyles(styles);

  // Escape content and URL for safety
  const escapedContent = escapeHTML(properties.content);
  const escapedUrl = escapeHTML(properties.url);

  // Generate additional attributes
  const additionalAttributes = generateButtonAttributes(properties);

  // Determine if it should be a button or link
  const isLink = properties.url && properties.url.trim() !== '';

  if (isLink) {
    // Generate as link for navigation
    const target = isExternalURL(properties.url) ? '_blank' : '_self';
    const rel = isExternalURL(properties.url) ? 'noopener noreferrer' : '';

    return `<a class="${className}" href="${escapedUrl}" target="${target}"${rel ? ` rel="${rel}"` : ''} style="${inlineStyles}"${additionalAttributes}>${escapedContent}</a>`;
  } else {
    // Generate as button for actions
    return `<button class="${className}" type="button" style="${inlineStyles}"${additionalAttributes}>${escapedContent}</button>`;
  }
}

/**
 * Generate additional button attributes for accessibility and functionality
 */
function generateButtonAttributes(
  properties: ButtonComponent['properties']
): string {
  const attributes: string[] = [];

  // Add ARIA attributes
  attributes.push('role="button"');
  attributes.push('tabindex="0"');

  // Add aria-label if content is not descriptive
  if (
    properties.content.length < 3 ||
    /^[^a-zA-Z]*$/.test(properties.content)
  ) {
    attributes.push(`aria-label="Button: ${escapeHTML(properties.content)}"`);
  }

  return attributes.length > 0 ? ' ' + attributes.join(' ') : '';
}

/**
 * Generate responsive CSS for button component
 */
export function generateButtonResponsiveCSS(
  component: ButtonComponent
): string {
  const className = generateClassName(component);
  const { properties } = component;

  // Calculate hover and active colors
  const hoverBg = adjustColor(properties.backgroundColor, -10);
  const activeBg = adjustColor(properties.backgroundColor, -20);

  const css = `
/* Button Component - ${component.id} */
.${className} {
  font-size: ${properties.fontSize}px;
  background-color: ${properties.backgroundColor};
  color: ${properties.textColor};
  border-radius: ${properties.borderRadius}px;
  border: none;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  line-height: 1.5;
  font-family: inherit;
  font-weight: 500;
  transition: all 0.2s ease;
  min-height: 44px;
  min-width: 44px;
  padding: ${properties.padding ? convertSpacingToCSS(properties.padding) : '12px 24px'};
  margin: ${properties.margin ? convertSpacingToCSS(properties.margin) : '0'};
}

.${className}:hover {
  background-color: ${hoverBg};
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.${className}:active {
  background-color: ${activeBg};
  transform: translateY(0);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.${className}:focus {
  outline: 2px solid ${properties.backgroundColor};
  outline-offset: 2px;
}

/* Tablet responsiveness */
@media (min-width: 768px) and (max-width: 1023px) {
  .${className} {
    font-size: ${Math.round(properties.fontSize * 0.9)}px;
    min-height: 48px;
    min-width: 48px;
    padding: ${
      properties.padding
        ? convertSpacingToCSS({
            top: Math.round((properties.padding.top || 12) * 1.1),
            right: Math.round((properties.padding.right || 24) * 1.1),
            bottom: Math.round((properties.padding.bottom || 12) * 1.1),
            left: Math.round((properties.padding.left || 24) * 1.1),
          })
        : '14px 28px'
    };
  }
}

/* Mobile responsiveness */
@media (max-width: 767px) {
  .${className} {
    font-size: ${Math.round(properties.fontSize * 0.8)}px;
    min-height: 52px;
    min-width: 52px;
    padding: ${
      properties.padding
        ? convertSpacingToCSS({
            top: Math.round((properties.padding.top || 12) * 1.2),
            right: Math.round((properties.padding.right || 24) * 1.2),
            bottom: Math.round((properties.padding.bottom || 12) * 1.2),
            left: Math.round((properties.padding.left || 24) * 1.2),
          })
        : '16px 32px'
    };
    margin: ${
      properties.margin
        ? convertSpacingToCSS({
            top: (properties.margin.top || 0) + 8,
            right: properties.margin.right || 0,
            bottom: (properties.margin.bottom || 0) + 8,
            left: properties.margin.left || 0,
          })
        : '8px 0'
    };
  }
}`;

  return css;
}

/**
 * Validate button component properties for export
 */
export function validateButtonComponent(component: ButtonComponent): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const { properties } = component;

  // Check required properties
  if (!properties.content || properties.content.trim() === '') {
    errors.push('Button content cannot be empty');
  }

  if (!properties.fontSize || properties.fontSize <= 0) {
    errors.push('Font size must be greater than 0');
  }

  if (
    !properties.backgroundColor ||
    !isValidColor(properties.backgroundColor)
  ) {
    errors.push('Invalid background color value');
  }

  if (!properties.textColor || !isValidColor(properties.textColor)) {
    errors.push('Invalid text color value');
  }

  if (properties.borderRadius < 0) {
    errors.push('Border radius cannot be negative');
  }

  // Validate URL if provided
  if (
    properties.url &&
    properties.url.trim() !== '' &&
    !isValidURL(properties.url)
  ) {
    errors.push('Invalid URL format');
  }

  // Check color contrast for accessibility
  const contrastRatio = calculateContrastRatio(
    properties.textColor,
    properties.backgroundColor
  );
  if (contrastRatio < 4.5) {
    errors.push(
      'Text color and background color do not have sufficient contrast for accessibility (minimum 4.5:1)'
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Check if a URL is valid
 */
function isValidURL(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return (
      url.startsWith('/') ||
      url.startsWith('./') ||
      url.startsWith('../') ||
      url.startsWith('#')
    );
  }
}

/**
 * Check if URL is external
 */
function isExternalURL(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.origin !== window.location.origin;
  } catch {
    return false;
  }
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
 * Adjust color brightness for hover/active states
 */
function adjustColor(color: string, amount: number): string {
  // Simple color adjustment - in a production app, you'd want a more robust color manipulation library
  if (color.startsWith('#')) {
    const num = parseInt(color.slice(1), 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amount));
    const b = Math.max(0, Math.min(255, (num & 0x0000ff) + amount));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }

  // For non-hex colors, return original with opacity adjustment
  if (amount < 0) {
    return color + 'CC'; // Add some transparency for darker effect
  }

  return color;
}

/**
 * Calculate color contrast ratio for accessibility
 */
function calculateContrastRatio(color1: string, color2: string): number {
  // Simplified contrast calculation - in production, use a proper color library
  // This is a basic implementation for demonstration
  const luminance1 = getRelativeLuminance(color1);
  const luminance2 = getRelativeLuminance(color2);

  const lighter = Math.max(luminance1, luminance2);
  const darker = Math.min(luminance1, luminance2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Get relative luminance of a color
 */
function getRelativeLuminance(_color: string): number {
  // Simplified luminance calculation
  // In production, use a proper color manipulation library

  // Default to medium luminance for unknown colors
  return 0.5;
}
