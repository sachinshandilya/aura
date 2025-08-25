export interface OptimizationOptions {
  minifyHTML?: boolean;
  minifyCSS?: boolean;
  removeComments?: boolean;
  removeEmptyElements?: boolean;
  optimizeImages?: boolean;
  removeRedundantAttributes?: boolean;
  combineSelectors?: boolean;
}

export interface OptimizationResult {
  originalSize: number;
  optimizedSize: number;
  compressionRatio: number;
  optimizations: string[];
}

/**
 * Optimize exported HTML for production
 */
export function optimizeExport(
  html: string,
  options: OptimizationOptions = {}
): string {
  const {
    minifyHTML = true,
    minifyCSS = true,
    removeComments = true,
    removeEmptyElements = true,
    optimizeImages = true,
    removeRedundantAttributes = true,
    combineSelectors = true,
  } = options;

  let optimized = html;

  // Parse HTML for processing
  const parser = new DOMParser();
  const doc = parser.parseFromString(optimized, 'text/html');

  // Optimize CSS within style tags
  if (minifyCSS) {
    const styleElements = doc.querySelectorAll('style');
    styleElements.forEach(style => {
      if (style.textContent) {
        style.textContent = optimizeCSS(style.textContent, {
          minify: true,
          combineSelectors,
          removeComments,
        });
      }
    });
  }

  // Remove comments
  if (removeComments) {
    removeHTMLComments(doc);
  }

  // Remove empty elements
  if (removeEmptyElements) {
    removeEmptyHTMLElements(doc);
  }

  // Optimize images
  if (optimizeImages) {
    optimizeImageElements(doc);
  }

  // Remove redundant attributes
  if (removeRedundantAttributes) {
    removeRedundantHTMLAttributes(doc);
  }

  // Serialize back to string
  optimized = doc.documentElement.outerHTML;

  // Add DOCTYPE back (it gets lost in parsing)
  optimized = '<!DOCTYPE html>\n' + optimized;

  // Minify HTML
  if (minifyHTML) {
    optimized = minifyHTMLString(optimized);
  }

  return optimized;
}

/**
 * Optimize CSS content
 */
function optimizeCSS(
  css: string,
  options: {
    minify: boolean;
    combineSelectors: boolean;
    removeComments: boolean;
  }
): string {
  let optimized = css;

  // Remove comments
  if (options.removeComments) {
    optimized = optimized.replace(/\/\*[\s\S]*?\*\//g, '');
  }

  // Remove unnecessary whitespace
  if (options.minify) {
    optimized = optimized
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,>+~])\s*/g, '$1')
      .replace(/;}/g, '}')
      .replace(/^\s+|\s+$/g, '');
  }

  // Combine duplicate selectors
  if (options.combineSelectors) {
    optimized = combineDuplicateSelectors(optimized);
  }

  // Remove duplicate properties
  optimized = removeDuplicateProperties(optimized);

  // Optimize color values
  optimized = optimizeColorValues(optimized);

  // Optimize units
  optimized = optimizeUnits(optimized);

  return optimized;
}

/**
 * Combine duplicate CSS selectors
 */
function combineDuplicateSelectors(css: string): string {
  const rules = new Map<string, string[]>();

  // Parse CSS rules (simplified parser)
  const ruleMatches = css.match(/([^{}]+)\{([^{}]*)\}/g);

  if (!ruleMatches) return css;

  ruleMatches.forEach(rule => {
    const match = rule.match(/([^{}]+)\{([^{}]*)\}/);
    if (match) {
      const selector = match[1].trim();
      const properties = match[2].trim();

      if (!rules.has(selector)) {
        rules.set(selector, []);
      }

      if (properties) {
        rules.get(selector)!.push(properties);
      }
    }
  });

  // Rebuild CSS with combined rules
  const combined: string[] = [];
  rules.forEach((propertiesArray, selector) => {
    if (propertiesArray.length > 0) {
      const allProperties = propertiesArray
        .join(';')
        .split(';')
        .filter(Boolean);
      const uniqueProperties = Array.from(new Set(allProperties));
      combined.push(`${selector}{${uniqueProperties.join(';')}}`);
    }
  });

  return combined.join('');
}

/**
 * Remove duplicate CSS properties within rules
 */
function removeDuplicateProperties(css: string): string {
  return css.replace(/\{([^}]*)\}/g, (_, properties) => {
    const props = properties.split(';').filter((prop: string) => prop.trim());
    const uniqueProps = new Map<string, string>();

    props.forEach((prop: string) => {
      const [key, ...valueParts] = prop.split(':');
      if (key && valueParts.length > 0) {
        uniqueProps.set(key.trim(), valueParts.join(':').trim());
      }
    });

    const result = Array.from(uniqueProps.entries())
      .map(([key, value]) => `${key}:${value}`)
      .join(';');

    return `{${result}}`;
  });
}

/**
 * Optimize color values in CSS
 */
function optimizeColorValues(css: string): string {
  return (
    css
      // Convert 6-digit hex to 3-digit where possible
      .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3/gi, '#$1$2$3')
      // Convert rgb to hex where appropriate
      .replace(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g, (_, r, g, b) => {
        const red = parseInt(r).toString(16).padStart(2, '0');
        const green = parseInt(g).toString(16).padStart(2, '0');
        const blue = parseInt(b).toString(16).padStart(2, '0');
        return `#${red}${green}${blue}`;
      })
  );
}

/**
 * Optimize CSS units
 */
function optimizeUnits(css: string): string {
  return (
    css
      // Remove unnecessary zeros
      .replace(/(\s|:)0+([1-9])/g, '$1$2')
      .replace(/(\s|:)0\.(\d+)/g, '$1.$2')
      // Convert 0px to 0
      .replace(/\b0px\b/g, '0')
      // Convert 0em to 0
      .replace(/\b0em\b/g, '0')
      // Convert 0rem to 0
      .replace(/\b0rem\b/g, '0')
  );
}

/**
 * Remove HTML comments
 */
function removeHTMLComments(doc: Document): void {
  const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);

  const comments: Comment[] = [];
  let node;
  while ((node = walker.nextNode())) {
    comments.push(node as Comment);
  }

  comments.forEach(comment => {
    comment.remove();
  });
}

/**
 * Remove empty HTML elements
 */
function removeEmptyHTMLElements(doc: Document): void {
  // Elements that should be removed if empty
  const emptyElements = doc.querySelectorAll('p, div, span, strong, em, b, i');

  emptyElements.forEach(element => {
    if (
      !element.textContent?.trim() &&
      !element.querySelector('img, input, button, br')
    ) {
      element.remove();
    }
  });
}

/**
 * Optimize image elements
 */
function optimizeImageElements(doc: Document): void {
  const images = doc.querySelectorAll('img');

  images.forEach(img => {
    // Add loading="lazy" if not present
    if (!img.hasAttribute('loading')) {
      img.setAttribute('loading', 'lazy');
    }

    // Add decoding="async" if not present
    if (!img.hasAttribute('decoding')) {
      img.setAttribute('decoding', 'async');
    }

    // Ensure alt attribute exists (even if empty)
    if (!img.hasAttribute('alt')) {
      img.setAttribute('alt', '');
    }
  });
}

/**
 * Remove redundant HTML attributes
 */
function removeRedundantHTMLAttributes(doc: Document): void {
  // Remove type="text/javascript" from script tags (HTML5 default)
  const scripts = doc.querySelectorAll('script[type="text/javascript"]');
  scripts.forEach(script => {
    script.removeAttribute('type');
  });

  // Remove type="text/css" from style tags (HTML5 default)
  const styles = doc.querySelectorAll('style[type="text/css"]');
  styles.forEach(style => {
    style.removeAttribute('type');
  });

  // Remove method="get" from forms (default)
  const forms = doc.querySelectorAll('form[method="get"]');
  forms.forEach(form => {
    form.removeAttribute('method');
  });
}

/**
 * Minify HTML
 */
function minifyHTMLString(html: string): string {
  return (
    html
      // Remove comments (if any remaining)
      .replace(/<!--[\s\S]*?-->/g, '')
      // Remove extra whitespace between tags
      .replace(/>\s+</g, '><')
      // Remove extra whitespace within text content (preserve single spaces)
      .replace(/\s+/g, ' ')
      // Remove leading/trailing whitespace from lines
      .replace(/^\s+|\s+$/gm, '')
      // Remove empty lines
      .replace(/\n\s*\n/g, '\n')
      .trim()
  );
}

/**
 * Calculate optimization statistics
 */
export function calculateOptimizationStats(
  original: string,
  optimized: string
): OptimizationResult {
  const originalSize = new Blob([original]).size;
  const optimizedSize = new Blob([optimized]).size;
  const compressionRatio =
    ((originalSize - optimizedSize) / originalSize) * 100;

  const optimizations: string[] = [];

  // Analyze what optimizations were applied
  if (original.includes('<!--') && !optimized.includes('<!--')) {
    optimizations.push('Removed HTML comments');
  }

  if (original.match(/\s+/g)?.length !== optimized.match(/\s+/g)?.length) {
    optimizations.push('Minified whitespace');
  }

  if (
    original.includes('type="text/css"') &&
    !optimized.includes('type="text/css"')
  ) {
    optimizations.push('Removed redundant attributes');
  }

  return {
    originalSize,
    optimizedSize,
    compressionRatio,
    optimizations,
  };
}

/**
 * Optimize for specific target (email, AMP, etc.)
 */
export function optimizeForTarget(
  html: string,
  target: 'email' | 'amp' | 'print' | 'web'
): string {
  switch (target) {
    case 'email':
      return optimizeForEmail(html);
    case 'amp':
      return optimizeForAMP(html);
    case 'print':
      return optimizeForPrint(html);
    case 'web':
    default:
      return optimizeExport(html);
  }
}

/**
 * Optimize HTML for email clients
 */
function optimizeForEmail(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Remove unsupported CSS properties
  const styles = doc.querySelectorAll('style');
  styles.forEach(style => {
    if (style.textContent) {
      style.textContent = style.textContent
        .replace(/transform[^;]*;/g, '')
        .replace(/transition[^;]*;/g, '')
        .replace(/animation[^;]*;/g, '')
        .replace(/box-shadow[^;]*;/g, '')
        .replace(/border-radius[^;]*;/g, '');
    }
  });

  // Convert CSS to inline styles where possible
  // (This would require a more sophisticated CSS parser in production)

  return doc.documentElement.outerHTML;
}

/**
 * Optimize HTML for AMP
 */
function optimizeForAMP(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Remove !important declarations
  const styles = doc.querySelectorAll('style');
  styles.forEach(style => {
    if (style.textContent) {
      style.textContent = style.textContent.replace(/\s*!important/g, '');
    }
  });

  // Limit CSS size to 75KB (AMP requirement)
  styles.forEach(style => {
    if (style.textContent && style.textContent.length > 75000) {
      style.textContent = style.textContent.substring(0, 75000);
    }
  });

  return doc.documentElement.outerHTML;
}

/**
 * Optimize HTML for print
 */
function optimizeForPrint(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Add print-specific styles
  const printCSS = `
    @media print {
      body { font-size: 12pt; line-height: 1.4; color: #000; background: #fff; }
      .no-print { display: none !important; }
      a[href]:after { content: " (" attr(href) ")"; }
      img { max-width: 100%; page-break-inside: avoid; }
      h1, h2, h3, h4, h5, h6 { page-break-after: avoid; }
      p, li { orphans: 3; widows: 3; }
    }
  `;

  const style = doc.createElement('style');
  style.textContent = printCSS;
  doc.head.appendChild(style);

  return doc.documentElement.outerHTML;
}
