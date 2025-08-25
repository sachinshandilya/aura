import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import type { Component } from '@/store/types';
import { selectPreviewMode } from '@/store/slices/uiSlice';
import {
  scaleComponentProperties,
  getResponsiveClassNames,
  meetsAccessibilityRequirements,
} from '@/utils/responsiveScaling';
import styles from './ResponsiveWrapper.module.css';

interface ResponsiveWrapperProps {
  component: Component;
  children: React.ReactNode;
  className?: string;
}

const ResponsiveWrapper: React.FC<ResponsiveWrapperProps> = ({
  component,
  children,
  className = '',
}) => {
  const previewMode = useSelector(selectPreviewMode);

  // Scale component properties based on current preview mode
  const scaledProperties = useMemo(() => {
    return scaleComponentProperties(component.properties, previewMode);
  }, [component.properties, previewMode]);

  // Get responsive CSS classes
  const responsiveClasses = useMemo(() => {
    return getResponsiveClassNames(previewMode);
  }, [previewMode]);

  // Check accessibility compliance
  const isAccessible = useMemo(() => {
    const isInteractive = component.type === 'Button';
    const size = scaledProperties.width || scaledProperties.height || 44;
    return meetsAccessibilityRequirements(size, previewMode, isInteractive);
  }, [scaledProperties, previewMode, component.type]);

  // Generate CSS custom properties for responsive scaling
  const customProperties = useMemo(() => {
    const props: Record<string, string> = {};

    // Font scaling
    if (scaledProperties.fontSize) {
      props['--responsive-font-size'] = `${scaledProperties.fontSize}px`;
    }

    // Line height
    if (scaledProperties.lineHeight) {
      props['--responsive-line-height'] =
        scaledProperties.lineHeight.toString();
    }

    // Spacing
    if (scaledProperties.padding) {
      if (typeof scaledProperties.padding === 'object') {
        Object.entries(scaledProperties.padding).forEach(([key, value]) => {
          props[`--responsive-padding-${key}`] = `${value}px`;
        });
      } else {
        props['--responsive-padding'] = `${scaledProperties.padding}px`;
      }
    }

    if (scaledProperties.margin) {
      if (typeof scaledProperties.margin === 'object') {
        Object.entries(scaledProperties.margin).forEach(([key, value]) => {
          props[`--responsive-margin-${key}`] = `${value}px`;
        });
      } else {
        props['--responsive-margin'] = `${scaledProperties.margin}px`;
      }
    }

    // Dimensions
    if (scaledProperties.width) {
      props['--responsive-width'] = `${scaledProperties.width}px`;
    }

    if (scaledProperties.height) {
      props['--responsive-height'] = `${scaledProperties.height}px`;
    }

    // Border radius scaling
    if (scaledProperties.borderRadius) {
      props['--responsive-border-radius'] =
        `${scaledProperties.borderRadius}px`;
    }

    return props;
  }, [scaledProperties]);

  // Determine wrapper classes
  const wrapperClasses = [
    styles.responsiveWrapper,
    styles[`mode-${previewMode}`],
    styles[`component-${component.type.toLowerCase()}`],
    ...responsiveClasses.map(cls => styles[cls] || cls),
    isAccessible ? '' : styles.accessibilityWarning,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // Generate component-specific responsive styles
  const getComponentSpecificStyles = () => {
    const baseStyles = { ...customProperties };

    switch (component.type) {
      case 'Button':
        return {
          ...baseStyles,
          '--component-min-height': previewMode !== 'desktop' ? '44px' : 'auto',
          '--component-touch-spacing':
            previewMode !== 'desktop' ? '8px' : '4px',
        };

      case 'Text':
      case 'TextArea':
        return {
          ...baseStyles,
          '--component-reading-width':
            previewMode === 'mobile' ? '100%' : 'auto',
          '--component-text-spacing': previewMode === 'mobile' ? '1.75' : '1.5',
        };

      case 'Image':
        return {
          ...baseStyles,
          '--component-object-fit':
            previewMode === 'mobile' ? 'cover' : 'contain',
          '--component-max-width': '100%',
        };

      default:
        return baseStyles;
    }
  };

  const componentStyles = getComponentSpecificStyles();

  return (
    <div
      className={wrapperClasses}
      style={componentStyles}
      data-component-type={component.type}
      data-preview-mode={previewMode}
      data-accessible={isAccessible}
    >
      {children}

      {/* Accessibility warning indicator */}
      {!isAccessible && (
        <div
          className={styles.accessibilityIndicator}
          title='Touch target too small for mobile/tablet'
        >
          ⚠️
        </div>
      )}
    </div>
  );
};

export default ResponsiveWrapper;
