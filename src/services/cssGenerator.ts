import type { Component } from '@/store/types';
import {
  generateTextResponsiveCSS,
  generateTextAreaResponsiveCSS,
  generateImageResponsiveCSS,
  generateButtonResponsiveCSS,
} from './componentGenerators';

export interface CSSGenerationOptions {
  includeResponsiveCSS: boolean;
  minifyCSS: boolean;
  includeComments: boolean;
  includeReset?: boolean;
  includeUtilities?: boolean;
}

/**
 * Generate complete CSS for all components
 */
export function generateCSS(
  components: Record<string, Component>,
  options: CSSGenerationOptions
): string {
  const {
    includeResponsiveCSS,
    minifyCSS,
    includeComments,
    includeReset = true,
    includeUtilities = true,
  } = options;

  const cssBlocks: string[] = [];

  // Add CSS reset
  if (includeReset) {
    cssBlocks.push(generateCSSReset(includeComments));
  }

  // Add base styles
  cssBlocks.push(generateBaseStyles(includeComments));

  // Add utility classes
  if (includeUtilities) {
    cssBlocks.push(generateUtilityClasses(includeComments));
  }

  // Generate component-specific CSS
  const componentCSS = generateComponentCSS(
    components,
    includeResponsiveCSS,
    includeComments
  );
  if (componentCSS) {
    cssBlocks.push(componentCSS);
  }

  // Add responsive utilities
  if (includeResponsiveCSS) {
    cssBlocks.push(generateResponsiveUtilities(includeComments));
  }

  // Combine all CSS
  let css = cssBlocks.filter(Boolean).join('\n\n');

  // Minify if requested
  if (minifyCSS) {
    css = minifyCSSString(css);
  }

  return css;
}

/**
 * Generate CSS reset for cross-browser consistency
 */
function generateCSSReset(includeComments: boolean): string {
  const comment = includeComments
    ? '/* CSS Reset for cross-browser consistency */\n'
    : '';

  return `${comment}*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  -webkit-text-size-adjust: 100%;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Open Sans', 'Helvetica Neue', sans-serif;
  line-height: 1.5;
  color: #333;
  background-color: #fff;
  min-height: 100vh;
  width: 100%;
  overflow-x: auto;
}

img {
  max-width: 100%;
  height: auto;
  border: 0;
}

button {
  font: inherit;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
}

a {
  color: inherit;
  text-decoration: none;
}

a:focus,
button:focus {
  outline: 2px solid #007bff;
  outline-offset: 2px;
}`;
}

/**
 * Generate base styles
 */
function generateBaseStyles(includeComments: boolean): string {
  const comment = includeComments ? '/* Base styles */\n' : '';

  return `${comment}.aura-container {
  width: 100%;
  min-height: 100vh;
  margin: 0 auto;
  padding: 20px;
  box-sizing: border-box;
}

.aura-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-height: 100%;
}

.component-container {
  position: relative;
  width: 100%;
}`;
}

/**
 * Generate utility classes
 */
function generateUtilityClasses(includeComments: boolean): string {
  const comment = includeComments ? '/* Utility classes */\n' : '';

  return `${comment}.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.text-center {
  text-align: center;
}

.text-left {
  text-align: left;
}

.text-right {
  text-align: right;
}

.hidden {
  display: none;
}

.block {
  display: block;
}

.inline-block {
  display: inline-block;
}

.flex {
  display: flex;
}

.relative {
  position: relative;
}

.absolute {
  position: absolute;
}`;
}

/**
 * Generate CSS for all components
 */
function generateComponentCSS(
  components: Record<string, Component>,
  _includeResponsive: boolean,
  includeComments: boolean
): string {
  const cssBlocks: string[] = [];

  if (includeComments) {
    cssBlocks.push('/* Component Styles */');
  }

  Object.values(components).forEach(component => {
    let componentCSS = '';

    try {
      switch (component.type) {
        case 'Text':
          componentCSS = generateTextResponsiveCSS(component);
          break;
        case 'TextArea':
          componentCSS = generateTextAreaResponsiveCSS(component);
          break;
        case 'Image':
          componentCSS = generateImageResponsiveCSS(component);
          break;
        case 'Button':
          componentCSS = generateButtonResponsiveCSS(component);
          break;
        default:
          console.warn(
            `Unknown component type for CSS generation: ${(component as any).type}`
          );
      }

      if (componentCSS) {
        cssBlocks.push(componentCSS);
      }
    } catch (error) {
      console.error(
        `Error generating CSS for component ${component.id}:`,
        error
      );
      if (includeComments) {
        cssBlocks.push(
          `/* Error generating CSS for component ${component.id} */`
        );
      }
    }
  });

  return cssBlocks.join('\n\n');
}

/**
 * Generate responsive utility classes
 */
function generateResponsiveUtilities(includeComments: boolean): string {
  const comment = includeComments ? '/* Responsive Utilities */\n' : '';

  return `${comment}/* Mobile First Responsive Utilities */
@media (min-width: 768px) {
  .md\\:hidden {
    display: none;
  }
  
  .md\\:block {
    display: block;
  }
  
  .md\\:text-left {
    text-align: left;
  }
  
  .md\\:text-center {
    text-align: center;
  }
  
  .md\\:text-right {
    text-align: right;
  }
}

@media (min-width: 1024px) {
  .lg\\:hidden {
    display: none;
  }
  
  .lg\\:block {
    display: block;
  }
  
  .lg\\:text-left {
    text-align: left;
  }
  
  .lg\\:text-center {
    text-align: center;
  }
  
  .lg\\:text-right {
    text-align: right;
  }
}

/* Print styles */
@media print {
  .print\\:hidden {
    display: none;
  }
  
  .print\\:block {
    display: block;
  }
  
  body {
    font-size: 12pt;
    line-height: 1.4;
    color: #000;
    background: #fff;
  }
  
  a[href]:after {
    content: " (" attr(href) ")";
    font-size: 0.8em;
    color: #666;
  }
}`;
}

/**
 * Minify CSS by removing unnecessary whitespace and comments
 */
function minifyCSSString(css: string): string {
  return (
    css
      // Remove comments
      .replace(/\/\*[\s\S]*?\*\//g, '')
      // Remove unnecessary whitespace
      .replace(/\s+/g, ' ')
      // Remove whitespace around special characters
      .replace(/\s*([{}:;,>+~])\s*/g, '$1')
      // Remove trailing semicolons
      .replace(/;}/g, '}')
      // Remove leading/trailing whitespace
      .trim()
  );
}

/**
 * Generate CSS custom properties for theming
 */
export function generateCSSCustomProperties(
  includeComments: boolean = false
): string {
  const comment = includeComments ? '/* CSS Custom Properties */\n' : '';

  return `${comment}:root {
  /* Colors */
  --color-primary: #007bff;
  --color-secondary: #6c757d;
  --color-success: #28a745;
  --color-danger: #dc3545;
  --color-warning: #ffc107;
  --color-info: #17a2b8;
  --color-light: #f8f9fa;
  --color-dark: #343a40;
  
  /* Typography */
  --font-family-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  --font-family-mono: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --font-size-xs: 0.75rem;
  --font-size-sm: 0.875rem;
  --font-size-base: 1rem;
  --font-size-lg: 1.125rem;
  --font-size-xl: 1.25rem;
  --font-size-2xl: 1.5rem;
  --font-size-3xl: 1.875rem;
  --font-size-4xl: 2.25rem;
  
  /* Spacing */
  --spacing-1: 0.25rem;
  --spacing-2: 0.5rem;
  --spacing-3: 0.75rem;
  --spacing-4: 1rem;
  --spacing-5: 1.25rem;
  --spacing-6: 1.5rem;
  --spacing-8: 2rem;
  --spacing-10: 2.5rem;
  --spacing-12: 3rem;
  --spacing-16: 4rem;
  
  /* Border radius */
  --border-radius-sm: 0.125rem;
  --border-radius: 0.25rem;
  --border-radius-md: 0.375rem;
  --border-radius-lg: 0.5rem;
  --border-radius-xl: 0.75rem;
  --border-radius-2xl: 1rem;
  --border-radius-full: 9999px;
  
  /* Shadows */
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  
  /* Transitions */
  --transition-fast: 150ms ease-in-out;
  --transition-base: 250ms ease-in-out;
  --transition-slow: 350ms ease-in-out;
  
  /* Breakpoints (for reference in CSS) */
  --breakpoint-sm: 640px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
  --breakpoint-2xl: 1536px;
}`;
}

/**
 * Optimize CSS for production
 */
export function optimizeCSS(css: string): string {
  // Remove duplicate rules
  const rules = css.split('}').filter(rule => rule.trim());
  const uniqueRules = Array.from(new Set(rules));

  // Combine similar selectors
  const optimized = uniqueRules.join('}');

  // Minify
  return minifyCSSString(optimized);
}

/**
 * Calculate CSS file size
 */
export function calculateCSSSize(css: string): {
  original: number;
  minified: number;
  gzipped: number;
} {
  const original = new Blob([css]).size;
  const minified = new Blob([minifyCSSString(css)]).size;

  // Estimate gzipped size (rough approximation)
  const gzipped = Math.round(minified * 0.3);

  return {
    original,
    minified,
    gzipped,
  };
}
