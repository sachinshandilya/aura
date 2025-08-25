import type { ImageComponent } from '@/store/types';
import {
  escapeHTML,
  generateClassName,
  generateInlineStyles,
  convertSpacingToCSS,
} from './index';

export interface ImageExportConfig {
  src: string;
  alt: string;
  objectFit: 'cover' | 'contain' | 'fill';
  borderRadius: number;
  width: number;
  height: number;
  margin?: { top?: number; right?: number; bottom?: number; left?: number };
  padding?: { top?: number; right?: number; bottom?: number; left?: number };
}

/**
 * Generate HTML for image component
 */
export function generateImageHTML(component: ImageComponent): string {
  const { properties } = component;
  const className = generateClassName(component);

  // Prepare styles
  const styles: Record<string, string | number> = {
    width: properties.width,
    height: properties.height,
    objectFit: properties.objectFit,
    borderRadius: properties.borderRadius,
    display: 'block',
    maxWidth: '100%',
  };

  // Add spacing
  if (properties.margin) {
    styles.margin = convertSpacingToCSS(properties.margin);
  }

  if (properties.padding) {
    styles.padding = convertSpacingToCSS(properties.padding);
  }

  // Generate inline styles
  const inlineStyles = generateInlineStyles(styles);

  // Escape attributes for safety
  const escapedSrc = escapeHTML(properties.src);
  const escapedAlt = escapeHTML(properties.alt);

  // Generate additional attributes for optimization and accessibility
  const additionalAttributes = generateImageAttributes(properties);

  return `<img class="${className}" src="${escapedSrc}" alt="${escapedAlt}" style="${inlineStyles}"${additionalAttributes} />`;
}

/**
 * Generate additional image attributes for optimization and accessibility
 */
function generateImageAttributes(
  properties: ImageComponent['properties']
): string {
  const attributes: string[] = [];

  // Add loading optimization
  attributes.push('loading="lazy"');

  // Add decoding optimization
  attributes.push('decoding="async"');

  // Add explicit dimensions for layout stability
  attributes.push(`width="${properties.width}"`);
  attributes.push(`height="${properties.height}"`);

  // Add role for accessibility if alt is empty
  if (!properties.alt || properties.alt.trim() === '') {
    attributes.push('role="presentation"');
    attributes.push('aria-hidden="true"');
  }

  return attributes.length > 0 ? ' ' + attributes.join(' ') : '';
}

/**
 * Generate responsive CSS for image component
 */
export function generateImageResponsiveCSS(component: ImageComponent): string {
  const className = generateClassName(component);
  const { properties } = component;

  const css = `
/* Image Component - ${component.id} */
.${className} {
  width: ${properties.width}px;
  height: ${properties.height}px;
  object-fit: ${properties.objectFit};
  border-radius: ${properties.borderRadius}px;
  display: block;
  max-width: 100%;
  margin: ${properties.margin ? convertSpacingToCSS(properties.margin) : '0'};
  padding: ${properties.padding ? convertSpacingToCSS(properties.padding) : '0'};
}

/* Tablet responsiveness */
@media (min-width: 768px) and (max-width: 1023px) {
  .${className} {
    width: ${Math.round(properties.width * 0.9)}px;
    height: ${Math.round(properties.height * 0.9)}px;
    border-radius: ${Math.round(properties.borderRadius * 0.9)}px;
  }
}

/* Mobile responsiveness */
@media (max-width: 767px) {
  .${className} {
    width: 100%;
    height: auto;
    max-width: ${properties.width}px;
    border-radius: ${Math.round(properties.borderRadius * 1.2)}px;
    object-fit: cover;
  }
}`;

  return css;
}

/**
 * Validate image component properties for export
 */
export function validateImageComponent(component: ImageComponent): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const { properties } = component;

  // Check required properties
  if (!properties.src || properties.src.trim() === '') {
    errors.push('Image source URL is required');
  } else if (!isValidURL(properties.src)) {
    errors.push('Invalid image source URL');
  }

  if (!properties.alt && properties.alt !== '') {
    errors.push(
      'Alt text is required for accessibility (use empty string for decorative images)'
    );
  }

  if (!properties.width || properties.width <= 0) {
    errors.push('Image width must be greater than 0');
  }

  if (!properties.height || properties.height <= 0) {
    errors.push('Image height must be greater than 0');
  }

  if (!['cover', 'contain', 'fill'].includes(properties.objectFit)) {
    errors.push('Invalid object-fit value');
  }

  if (properties.borderRadius < 0) {
    errors.push('Border radius cannot be negative');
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
    // Check for relative URLs or data URLs
    return (
      url.startsWith('/') ||
      url.startsWith('./') ||
      url.startsWith('../') ||
      url.startsWith('data:')
    );
  }
}

/**
 * Generate responsive image sizes attribute
 */
export function generateImageSizes(component: ImageComponent): string {
  const { properties } = component;

  // Generate sizes based on responsive breakpoints
  return `(max-width: 767px) 100vw, (max-width: 1023px) ${Math.round(properties.width * 0.9)}px, ${properties.width}px`;
}

/**
 * Generate srcset for responsive images (if multiple sizes available)
 */
export function generateImageSrcSet(
  _component: ImageComponent,
  sizes?: { width: number; url: string }[]
): string {
  if (!sizes || sizes.length === 0) {
    return '';
  }

  return sizes.map(size => `${size.url} ${size.width}w`).join(', ');
}
