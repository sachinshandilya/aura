import type { PreviewMode } from '@/store/types';

// Breakpoint definitions matching CSS
export const BREAKPOINTS = {
  desktop: { width: 1024, minWidth: 1024 },
  tablet: { width: 768, minWidth: 768, maxWidth: 1023 },
  mobile: { width: 375, minWidth: 375, maxWidth: 767 },
} as const;

// Scaling factors for different preview modes
export const SCALING_FACTORS = {
  desktop: {
    font: 1,
    spacing: 1,
    touchTarget: 1,
  },
  tablet: {
    font: 0.9,
    spacing: 0.9,
    touchTarget: 1.2,
  },
  mobile: {
    font: 0.8,
    spacing: 0.8,
    touchTarget: 1.5,
  },
} as const;

// Touch target minimum size (44px for accessibility)
export const TOUCH_TARGET_MIN_SIZE = 44;
export const TOUCH_SPACING = 8;

/**
 * Get viewport dimensions for a given preview mode
 */
export function getViewportDimensions(mode: PreviewMode) {
  switch (mode) {
    case 'desktop':
      return { width: 1024, height: 768 };
    case 'tablet':
      return { width: 768, height: 1024 };
    case 'mobile':
      return { width: 375, height: 812 };
    default:
      return { width: 1024, height: 768 };
  }
}

/**
 * Calculate scaled font size for a given preview mode
 */
export function getScaledFontSize(
  baseFontSize: number,
  mode: PreviewMode
): number {
  const scalingFactor = SCALING_FACTORS[mode].font;
  return Math.round(baseFontSize * scalingFactor);
}

/**
 * Calculate scaled spacing for a given preview mode
 */
export function getScaledSpacing(
  baseSpacing: number,
  mode: PreviewMode
): number {
  const scalingFactor = SCALING_FACTORS[mode].spacing;
  return Math.round(baseSpacing * scalingFactor);
}

/**
 * Calculate touch-friendly size for interactive elements
 */
export function getTouchFriendlySize(
  baseSize: number,
  mode: PreviewMode
): number {
  if (mode === 'desktop') return baseSize;

  const scalingFactor = SCALING_FACTORS[mode].touchTarget;
  const scaledSize = baseSize * scalingFactor;

  // Ensure minimum touch target size for tablet and mobile
  return Math.max(scaledSize, TOUCH_TARGET_MIN_SIZE);
}

/**
 * Get CSS class names for responsive styling
 */
export function getResponsiveClassNames(mode: PreviewMode): string[] {
  const classes = [`preview-mode-${mode}`, 'responsive-component'];

  if (mode === 'tablet' || mode === 'mobile') {
    classes.push('touch-enabled');
  }

  return classes;
}

/**
 * Calculate optimal line height for reading
 */
export function getOptimalLineHeight(
  _fontSize: number,
  mode: PreviewMode
): number {
  const baseLineHeight = 1.5;

  // Increase line height for smaller screens for better readability
  switch (mode) {
    case 'mobile':
      return Math.max(baseLineHeight * 1.2, 1.75);
    case 'tablet':
      return Math.max(baseLineHeight * 1.1, 1.6);
    case 'desktop':
    default:
      return baseLineHeight;
  }
}

/**
 * Check if a size meets accessibility requirements
 */
export function meetsAccessibilityRequirements(
  size: number,
  mode: PreviewMode,
  isInteractive: boolean = false
): boolean {
  if (!isInteractive) return true;

  // Interactive elements must meet minimum touch target size on mobile/tablet
  if (mode === 'tablet' || mode === 'mobile') {
    return size >= TOUCH_TARGET_MIN_SIZE;
  }

  return true;
}

/**
 * Get spacing between interactive elements for touch devices
 */
export function getInteractiveSpacing(mode: PreviewMode): number {
  switch (mode) {
    case 'mobile':
      return TOUCH_SPACING * 1.5;
    case 'tablet':
      return TOUCH_SPACING;
    case 'desktop':
    default:
      return 4; // Smaller spacing for mouse/keyboard interaction
  }
}

/**
 * Scale component properties based on preview mode
 */
export function scaleComponentProperties(
  properties: Record<string, any>,
  mode: PreviewMode
): Record<string, any> {
  // Deep clone to avoid readonly property issues
  const scaled = JSON.parse(JSON.stringify(properties));

  // Scale font sizes
  if (scaled.fontSize) {
    scaled.fontSize = getScaledFontSize(scaled.fontSize, mode);
  }

  // Scale padding and margins
  if (scaled.padding) {
    if (typeof scaled.padding === 'object') {
      // Create a new object to avoid readonly issues
      const newPadding = { ...scaled.padding };
      Object.keys(newPadding).forEach(key => {
        newPadding[key] = getScaledSpacing(newPadding[key], mode);
      });
      scaled.padding = newPadding;
    } else {
      scaled.padding = getScaledSpacing(scaled.padding, mode);
    }
  }

  if (scaled.margin) {
    if (typeof scaled.margin === 'object') {
      // Create a new object to avoid readonly issues
      const newMargin = { ...scaled.margin };
      Object.keys(newMargin).forEach(key => {
        newMargin[key] = getScaledSpacing(newMargin[key], mode);
      });
      scaled.margin = newMargin;
    } else {
      scaled.margin = getScaledSpacing(scaled.margin, mode);
    }
  }

  // Ensure touch-friendly sizes for interactive elements
  if (
    scaled.width &&
    (properties.type === 'Button' || properties.interactive)
  ) {
    scaled.width = getTouchFriendlySize(scaled.width, mode);
  }

  if (
    scaled.height &&
    (properties.type === 'Button' || properties.interactive)
  ) {
    scaled.height = getTouchFriendlySize(scaled.height, mode);
  }

  // Calculate optimal line height
  if (
    scaled.fontSize &&
    (properties.type === 'Text' || properties.type === 'TextArea')
  ) {
    scaled.lineHeight = getOptimalLineHeight(scaled.fontSize, mode);
  }

  return scaled;
}

/**
 * Get zoom transform CSS value
 */
export function getZoomTransform(zoomLevel: number): string {
  const scale = zoomLevel / 100;
  return `scale(${scale})`;
}

/**
 * Calculate zoom level constraints
 */
export function constrainZoomLevel(zoomLevel: number): number {
  return Math.max(25, Math.min(200, zoomLevel));
}

/**
 * Get next zoom level in sequence
 */
export function getNextZoomLevel(
  currentZoom: number,
  direction: 'in' | 'out'
): number {
  const zoomLevels = [25, 50, 75, 100, 125, 150, 175, 200];
  const currentIndex = zoomLevels.findIndex(level => level >= currentZoom);

  if (direction === 'in') {
    return zoomLevels[Math.min(currentIndex + 1, zoomLevels.length - 1)] || 200;
  } else {
    return zoomLevels[Math.max(currentIndex - 1, 0)] || 25;
  }
}

/**
 * Check if current mode supports orientation change
 */
export function supportsOrientationChange(mode: PreviewMode): boolean {
  return mode === 'tablet' || mode === 'mobile';
}

/**
 * Get device frame styles
 */
export function getDeviceFrameStyles(mode: PreviewMode) {
  const baseStyles = {
    borderRadius: '8px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
  };

  switch (mode) {
    case 'tablet':
      return {
        ...baseStyles,
        border: '20px solid #333333',
        borderRadius: '12px',
      };
    case 'mobile':
      return {
        ...baseStyles,
        border: '20px solid #333333',
        borderRadius: '24px',
        position: 'relative' as const,
      };
    case 'desktop':
    default:
      return baseStyles;
  }
}

/**
 * Performance monitoring utilities
 */
export const performanceMonitor = {
  measureTransition: (callback: () => void): Promise<number> => {
    const start = performance.now();

    return new Promise(resolve => {
      callback();

      // Use requestAnimationFrame to measure after paint
      requestAnimationFrame(() => {
        const end = performance.now();
        resolve(end - start);
      });
    });
  },

  logPerformanceWarning: (
    duration: number,
    threshold: number = 16.67
  ): void => {
    if (duration > threshold) {
      console.warn(
        `Preview transition took ${duration.toFixed(2)}ms (target: ${threshold}ms)`
      );
    }
  },
};
