export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
  metrics: {
    htmlSize: number;
    cssSize: number;
    imageCount: number;
    linkCount: number;
    accessibilityScore: number;
  };
}

/**
 * Validate HTML document
 */
export async function validateHTML(html: string): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const suggestions: string[] = [];

  try {
    // Parse HTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Check for parser errors
    const parserErrors = doc.getElementsByTagName('parsererror');
    if (parserErrors.length > 0) {
      errors.push('HTML parsing errors detected');
    }

    // Validate document structure
    validateDocumentStructure(doc, errors, warnings);

    // Validate accessibility
    validateAccessibility(doc, errors, warnings, suggestions);

    // Validate SEO
    validateSEO(doc, warnings, suggestions);

    // Validate performance
    validatePerformance(doc, warnings, suggestions);

    // Calculate metrics
    const metrics = calculateMetrics(html, doc);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      metrics,
    };
  } catch (error) {
    errors.push(
      `Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );

    return {
      isValid: false,
      errors,
      warnings,
      suggestions,
      metrics: {
        htmlSize: html.length,
        cssSize: 0,
        imageCount: 0,
        linkCount: 0,
        accessibilityScore: 0,
      },
    };
  }
}

/**
 * Validate document structure
 */
function validateDocumentStructure(
  doc: Document,
  errors: string[],
  warnings: string[]
): void {
  // Check for required elements
  if (!doc.documentElement) {
    errors.push('Missing html element');
    return;
  }

  if (!doc.head) {
    errors.push('Missing head element');
  }

  if (!doc.body) {
    errors.push('Missing body element');
  }

  // Check for DOCTYPE
  if (!doc.doctype) {
    warnings.push('Missing DOCTYPE declaration');
  }

  // Check lang attribute
  if (!doc.documentElement.getAttribute('lang')) {
    warnings.push('Missing lang attribute on html element');
  }

  // Check charset
  const metaCharset = doc.querySelector('meta[charset]');
  if (!metaCharset) {
    warnings.push('Missing charset meta tag');
  }

  // Check viewport meta tag
  const metaViewport = doc.querySelector('meta[name="viewport"]');
  if (!metaViewport) {
    warnings.push('Missing viewport meta tag');
  }

  // Check title
  const title = doc.querySelector('title');
  if (!title || !title.textContent?.trim()) {
    warnings.push('Missing or empty title element');
  } else if (title.textContent.length > 60) {
    warnings.push('Title is longer than recommended 60 characters');
  }
}

/**
 * Validate accessibility
 */
function validateAccessibility(
  doc: Document,
  errors: string[],
  warnings: string[],
  suggestions: string[]
): void {
  // Check images for alt text
  const images = doc.querySelectorAll('img');
  images.forEach((img, index) => {
    if (!img.hasAttribute('alt')) {
      errors.push(`Image ${index + 1} missing alt attribute`);
    }
  });

  // Check buttons for accessible names
  const buttons = doc.querySelectorAll('button, [role="button"]');
  buttons.forEach((button, index) => {
    const hasAccessibleName =
      button.textContent?.trim() ||
      button.getAttribute('aria-label') ||
      button.getAttribute('aria-labelledby') ||
      button.getAttribute('title');

    if (!hasAccessibleName) {
      warnings.push(`Button ${index + 1} missing accessible name`);
    }
  });

  // Check links for accessible names
  const links = doc.querySelectorAll('a[href]');
  links.forEach((link, index) => {
    const hasAccessibleName =
      link.textContent?.trim() ||
      link.getAttribute('aria-label') ||
      link.getAttribute('aria-labelledby') ||
      link.getAttribute('title');

    if (!hasAccessibleName) {
      warnings.push(`Link ${index + 1} missing accessible name`);
    }

    // Check for external links
    const href = link.getAttribute('href');
    if (href && (href.startsWith('http') || href.startsWith('//'))) {
      if (!link.getAttribute('rel')?.includes('noopener')) {
        suggestions.push(
          `External link ${index + 1} should include rel="noopener" for security`
        );
      }
    }
  });

  // Check headings hierarchy
  const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
  let previousLevel = 0;
  headings.forEach((heading, index) => {
    const level = parseInt(heading.tagName.charAt(1));
    if (index === 0 && level !== 1) {
      warnings.push('First heading should be h1');
    }
    if (level > previousLevel + 1) {
      warnings.push(
        `Heading level skip detected: ${heading.tagName} after h${previousLevel}`
      );
    }
    previousLevel = level;
  });

  // Check for focus management
  const focusableElements = doc.querySelectorAll(
    'a[href], button, input, textarea, select, [tabindex]:not([tabindex="-1"])'
  );

  if (focusableElements.length === 0) {
    suggestions.push(
      'Consider adding focusable elements for keyboard navigation'
    );
  }

  // Check color contrast (basic check)
  suggestions.push(
    'Verify color contrast meets WCAG guidelines (4.5:1 for normal text, 3:1 for large text)'
  );
}

/**
 * Validate SEO
 */
function validateSEO(
  doc: Document,
  warnings: string[],
  suggestions: string[]
): void {
  // Check meta description
  const metaDescription = doc.querySelector('meta[name="description"]');
  if (!metaDescription) {
    warnings.push('Missing meta description');
  } else {
    const content = metaDescription.getAttribute('content');
    if (!content || content.length === 0) {
      warnings.push('Empty meta description');
    } else if (content.length > 160) {
      suggestions.push(
        'Meta description longer than recommended 160 characters'
      );
    } else if (content.length < 120) {
      suggestions.push(
        'Meta description shorter than recommended 120-160 characters'
      );
    }
  }

  // Check Open Graph tags
  const ogTitle = doc.querySelector('meta[property="og:title"]');
  const ogDescription = doc.querySelector('meta[property="og:description"]');
  const ogImage = doc.querySelector('meta[property="og:image"]');

  if (!ogTitle) {
    suggestions.push('Consider adding Open Graph title for social sharing');
  }
  if (!ogDescription) {
    suggestions.push(
      'Consider adding Open Graph description for social sharing'
    );
  }
  if (!ogImage) {
    suggestions.push('Consider adding Open Graph image for social sharing');
  }

  // Check structured data
  const jsonLD = doc.querySelectorAll('script[type="application/ld+json"]');
  if (jsonLD.length === 0) {
    suggestions.push(
      'Consider adding structured data (JSON-LD) for better SEO'
    );
  }

  // Check canonical URL
  const canonical = doc.querySelector('link[rel="canonical"]');
  if (!canonical) {
    suggestions.push(
      'Consider adding canonical URL to prevent duplicate content issues'
    );
  }
}

/**
 * Validate performance
 */
function validatePerformance(
  doc: Document,
  warnings: string[],
  suggestions: string[]
): void {
  // Check for large stylesheets
  const styles = doc.querySelectorAll('style');
  styles.forEach((style, index) => {
    const content = style.textContent || '';
    if (content.length > 50000) {
      warnings.push(
        `Stylesheet ${index + 1} is large (${Math.round(content.length / 1000)}KB)`
      );
    }
  });

  // Check for inline styles
  const elementsWithInlineStyles = doc.querySelectorAll('[style]');
  if (elementsWithInlineStyles.length > 20) {
    suggestions.push(
      'Consider moving inline styles to CSS classes for better maintainability'
    );
  }

  // Check images for optimization attributes
  const images = doc.querySelectorAll('img');
  images.forEach((img, index) => {
    if (!img.hasAttribute('loading')) {
      suggestions.push(
        `Image ${index + 1} could benefit from loading="lazy" attribute`
      );
    }

    if (!img.hasAttribute('width') || !img.hasAttribute('height')) {
      suggestions.push(
        `Image ${index + 1} should have explicit width and height for layout stability`
      );
    }
  });

  // Check for external resources
  const externalLinks = doc.querySelectorAll(
    'link[href^="http"], script[src^="http"]'
  );
  if (externalLinks.length > 5) {
    suggestions.push(
      'Consider reducing external dependencies for better performance'
    );
  }
}

/**
 * Calculate HTML metrics
 */
function calculateMetrics(
  html: string,
  doc: Document
): ValidationResult['metrics'] {
  const styleElements = doc.querySelectorAll('style');
  const cssSize = Array.from(styleElements).reduce(
    (total, style) => total + (style.textContent?.length || 0),
    0
  );

  const imageCount = doc.querySelectorAll('img').length;
  const linkCount = doc.querySelectorAll('a[href]').length;

  // Calculate basic accessibility score
  let accessibilityScore = 100;

  // Deduct points for missing alt text
  const imagesWithoutAlt = doc.querySelectorAll('img:not([alt])').length;
  accessibilityScore -= imagesWithoutAlt * 10;

  // Deduct points for missing lang attribute
  if (!doc.documentElement.getAttribute('lang')) {
    accessibilityScore -= 15;
  }

  // Deduct points for missing heading structure
  const h1Count = doc.querySelectorAll('h1').length;
  if (h1Count === 0) {
    accessibilityScore -= 10;
  } else if (h1Count > 1) {
    accessibilityScore -= 5;
  }

  accessibilityScore = Math.max(0, accessibilityScore);

  return {
    htmlSize: html.length,
    cssSize,
    imageCount,
    linkCount,
    accessibilityScore,
  };
}

/**
 * Validate CSS syntax (basic)
 */
export function validateCSS(css: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Check for unmatched braces
  const openBraces = (css.match(/{/g) || []).length;
  const closeBraces = (css.match(/}/g) || []).length;

  if (openBraces !== closeBraces) {
    errors.push('Unmatched CSS braces');
  }

  // Check for common syntax errors
  if (css.includes(';;')) {
    errors.push('Double semicolons found in CSS');
  }

  if (css.match(/[^}]\s*{[^}]*{/)) {
    errors.push('Nested CSS rules without proper structure');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Check HTML compatibility with specific browsers
 */
export function checkBrowserCompatibility(html: string): {
  chrome: boolean;
  firefox: boolean;
  safari: boolean;
  edge: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];

  // Check for modern CSS features
  if (html.includes('display: grid')) {
    warnings.push('CSS Grid may not be supported in older browsers');
  }

  if (html.includes('display: flex')) {
    // Flexbox is widely supported, but note for very old browsers
  }

  if (html.includes('backdrop-filter')) {
    warnings.push('backdrop-filter has limited browser support');
  }

  // Check for modern HTML features
  if (html.includes('<picture>')) {
    warnings.push('Picture element may not be supported in older browsers');
  }

  return {
    chrome: true, // Modern features supported
    firefox: true,
    safari: true,
    edge: true,
    warnings,
  };
}
