/**
 * Content sanitization utility for the inline text editor
 * Removes malicious content while preserving formatting
 */

// Allowed HTML tags and their permitted attributes
const ALLOWED_TAGS: Record<string, string[]> = {
  p: ['style'],
  div: ['style'],
  span: ['style'],
  strong: [],
  b: [],
  em: [],
  i: [],
  u: [],
  s: [],
  strike: [],
  br: [],
  a: ['href', 'title', 'target'],
  ul: [],
  ol: ['start'],
  li: [],
  h1: ['style'],
  h2: ['style'],
  h3: ['style'],
  h4: ['style'],
  h5: ['style'],
  h6: ['style'],
};

// Allowed CSS properties for style attributes
const ALLOWED_STYLES = [
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-align',
  'line-height',
  'margin',
  'margin-top',
  'margin-bottom',
  'margin-left',
  'margin-right',
  'padding',
  'padding-top',
  'padding-bottom',
  'padding-left',
  'padding-right',
];

// URL protocols that are considered safe
const SAFE_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:'];

/**
 * Sanitize HTML content to remove potentially dangerous elements
 * while preserving allowed formatting
 */
export function sanitizeContent(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Create a temporary DOM parser
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Sanitize the document body
  const sanitized = sanitizeNode(doc.body);

  return sanitized && sanitized instanceof Element ? sanitized.innerHTML : '';
}

/**
 * Recursively sanitize a DOM node and its children
 */
function sanitizeNode(node: Node): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    // Text nodes are safe, just return them
    return node.cloneNode(false);
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    // Skip other node types
    return null;
  }

  const element = node as Element;
  const tagName = element.tagName.toLowerCase();

  // Check if tag is allowed
  if (!ALLOWED_TAGS.hasOwnProperty(tagName)) {
    // If tag is not allowed, sanitize its children and return them
    const fragment = document.createDocumentFragment();
    Array.from(element.childNodes).forEach(child => {
      const sanitizedChild = sanitizeNode(child);
      if (sanitizedChild) {
        fragment.appendChild(sanitizedChild);
      }
    });
    return fragment.childNodes.length > 0 ? fragment : null;
  }

  // Create new element with the same tag
  const newElement = document.createElement(tagName);

  // Copy allowed attributes
  const allowedAttrs = ALLOWED_TAGS[tagName];
  Array.from(element.attributes).forEach(attr => {
    if (allowedAttrs.includes(attr.name)) {
      const sanitizedValue = sanitizeAttribute(attr.name, attr.value, tagName);
      if (sanitizedValue !== null) {
        newElement.setAttribute(attr.name, sanitizedValue);
      }
    }
  });

  // Recursively sanitize and append children
  Array.from(element.childNodes).forEach(child => {
    const sanitizedChild = sanitizeNode(child);
    if (sanitizedChild) {
      if (sanitizedChild.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
        // Append all fragment children
        Array.from(sanitizedChild.childNodes).forEach(fragmentChild => {
          newElement.appendChild(fragmentChild);
        });
      } else {
        newElement.appendChild(sanitizedChild);
      }
    }
  });

  return newElement;
}

/**
 * Sanitize an attribute value
 */
function sanitizeAttribute(
  name: string,
  value: string,
  _tagName: string
): string | null {
  if (!value) return '';

  switch (name) {
    case 'href':
      return sanitizeUrl(value);

    case 'target':
      // Only allow safe target values
      return ['_blank', '_self'].includes(value) ? value : '_self';

    case 'style':
      return sanitizeStyle(value);

    case 'start':
      // For ordered lists, ensure it's a number
      const num = parseInt(value, 10);
      return isNaN(num) ? null : num.toString();

    case 'title':
      // Remove any HTML tags from title
      return stripHtml(value);

    default:
      // For other attributes, just strip HTML
      return stripHtml(value);
  }
}

/**
 * Sanitize URL to ensure it uses safe protocols
 */
function sanitizeUrl(url: string): string | null {
  try {
    // Handle relative URLs
    if (url.startsWith('/') || url.startsWith('#') || url.startsWith('?')) {
      return url;
    }

    // Handle protocol-relative URLs
    if (url.startsWith('//')) {
      return `https:${url}`;
    }

    // Handle absolute URLs
    if (url.includes('://')) {
      const urlObj = new URL(url);
      if (SAFE_PROTOCOLS.includes(urlObj.protocol)) {
        return urlObj.toString();
      }
      return null; // Unsafe protocol
    }

    // If no protocol, assume https
    if (url.includes('.')) {
      return `https://${url}`;
    }

    // Invalid URL format
    return null;
  } catch {
    // Invalid URL
    return null;
  }
}

/**
 * Sanitize CSS style string
 */
function sanitizeStyle(styleStr: string): string {
  if (!styleStr) return '';

  const styles: string[] = [];
  const declarations = styleStr.split(';');

  declarations.forEach(declaration => {
    const [property, value] = declaration.split(':').map(s => s.trim());

    if (property && value && ALLOWED_STYLES.includes(property)) {
      const sanitizedValue = sanitizeCssValue(property, value);
      if (sanitizedValue) {
        styles.push(`${property}: ${sanitizedValue}`);
      }
    }
  });

  return styles.join('; ');
}

/**
 * Sanitize a CSS property value
 */
function sanitizeCssValue(property: string, value: string): string | null {
  if (!value) return null;

  // Remove any potential CSS injection attempts
  if (
    value.includes('expression') ||
    value.includes('javascript:') ||
    value.includes('data:') ||
    value.includes('url(') ||
    value.includes('@import') ||
    value.includes('/*') ||
    value.includes('*/')
  ) {
    return null;
  }

  switch (property) {
    case 'color':
    case 'background-color':
      return sanitizeColorValue(value);

    case 'font-size':
      return sanitizeSizeValue(value, 8, 72, 'px');

    case 'line-height':
      return sanitizeNumericValue(value, 0.5, 5);

    case 'font-weight':
      return sanitizeFontWeight(value);

    case 'text-align':
      return ['left', 'center', 'right', 'justify'].includes(value)
        ? value
        : null;

    case 'text-decoration':
      const allowedDecorations = [
        'none',
        'underline',
        'line-through',
        'overline',
      ];
      return allowedDecorations.includes(value) ? value : null;

    case 'font-style':
      return ['normal', 'italic', 'oblique'].includes(value) ? value : null;

    default:
      // For margin/padding properties, sanitize as size values
      if (property.startsWith('margin') || property.startsWith('padding')) {
        return sanitizeSizeValue(value, 0, 100, 'px');
      }

      return value;
  }
}

/**
 * Sanitize color values (hex, rgb, rgba, named colors)
 */
function sanitizeColorValue(value: string): string | null {
  // Hex colors
  if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(value)) {
    return value;
  }

  // RGB/RGBA colors
  if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[0-9.]+\s*)?\)$/.test(value)) {
    return value;
  }

  // HSL/HSLA colors
  if (
    /^hsla?\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*(,\s*[0-9.]+\s*)?\)$/.test(value)
  ) {
    return value;
  }

  // Named colors (basic set)
  const namedColors = [
    'transparent',
    'black',
    'white',
    'red',
    'green',
    'blue',
    'yellow',
    'cyan',
    'magenta',
    'gray',
    'grey',
    'orange',
    'purple',
    'brown',
    'pink',
    'lime',
    'indigo',
    'violet',
  ];

  if (namedColors.includes(value.toLowerCase())) {
    return value;
  }

  return null;
}

/**
 * Sanitize size values (px, em, rem, %)
 */
function sanitizeSizeValue(
  value: string,
  min: number,
  max: number,
  defaultUnit: string
): string | null {
  const match = value.match(/^(\d+(?:\.\d+)?)(px|em|rem|%)?$/);
  if (!match) return null;

  const num = parseFloat(match[1]);
  const unit = match[2] || defaultUnit;

  if (num < min || num > max) return null;

  return `${num}${unit}`;
}

/**
 * Sanitize numeric values
 */
function sanitizeNumericValue(
  value: string,
  min: number,
  max: number
): string | null {
  const num = parseFloat(value);
  if (isNaN(num) || num < min || num > max) return null;
  return num.toString();
}

/**
 * Sanitize font weight values
 */
function sanitizeFontWeight(value: string): string | null {
  const numericWeights = [
    '100',
    '200',
    '300',
    '400',
    '500',
    '600',
    '700',
    '800',
    '900',
  ];
  const namedWeights = ['normal', 'bold', 'lighter', 'bolder'];

  if (numericWeights.includes(value) || namedWeights.includes(value)) {
    return value;
  }

  return null;
}

/**
 * Strip HTML tags from a string
 */
function stripHtml(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
}

/**
 * Quick sanitize function for basic text content
 */
export function sanitizeText(text: string): string {
  if (!text) return '';
  return stripHtml(text);
}

/**
 * Validate if content contains only allowed elements
 */
export function isContentSafe(html: string): boolean {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    return isNodeSafe(doc.body);
  } catch {
    return false;
  }
}

/**
 * Recursively check if a node and its children are safe
 */
function isNodeSafe(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) {
    return true;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const element = node as Element;
    const tagName = element.tagName.toLowerCase();

    if (!ALLOWED_TAGS.hasOwnProperty(tagName)) {
      return false;
    }

    // Check attributes
    const allowedAttrs = ALLOWED_TAGS[tagName];
    for (const attr of Array.from(element.attributes)) {
      if (!allowedAttrs.includes(attr.name)) {
        return false;
      }
    }
  }

  // Check children
  for (const child of Array.from(node.childNodes)) {
    if (!isNodeSafe(child)) {
      return false;
    }
  }

  return true;
}
