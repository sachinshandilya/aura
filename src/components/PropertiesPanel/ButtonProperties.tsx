import React, { memo } from 'react';
import type { ButtonComponent } from '@/store/types';
import { usePropertyUpdates } from '@/hooks/usePropertyUpdates';
import ColorPicker from './controls/ColorPicker';
import RangeSlider from './controls/RangeSlider';
import ContainerProperties from './ContainerProperties';
import styles from './ComponentProperties.module.css';

interface ButtonPropertiesProps {
  component: ButtonComponent;
}

const ButtonProperties: React.FC<ButtonPropertiesProps> = memo(
  ({ component }) => {
    const { updateProperty, getOptimisticProperty } = usePropertyUpdates({
      component,
      debounceMs: 100,
      optimisticUpdates: true,
    });

    const handleContentChange = (
      event: React.ChangeEvent<HTMLInputElement>
    ) => {
      updateProperty('content', event.target.value);
    };

    const handleUrlChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      updateProperty('url', event.target.value);
    };

    const handleFontSizeChange = (value: number) => {
      updateProperty('fontSize', value);
    };

    const handleBorderRadiusChange = (value: number) => {
      updateProperty('borderRadius', value);
    };

    const handleBackgroundColorChange = (color: string) => {
      updateProperty('backgroundColor', color);
    };

    const handleTextColorChange = (color: string) => {
      updateProperty('textColor', color);
    };

    const handleWidthChange = (value: number) => {
      updateProperty('width', value === 0 ? undefined : value);
    };

    const handleHeightChange = (value: number) => {
      updateProperty('height', value === 0 ? undefined : value);
    };

    const handlePaddingChange = (
      side: 'top' | 'right' | 'bottom' | 'left',
      value: number
    ) => {
      const currentPadding = getOptimisticProperty('padding') || {};
      updateProperty('padding', {
        ...currentPadding,
        [side]: value,
      });
    };

    const currentContent = getOptimisticProperty('content') || '';
    const currentUrl = getOptimisticProperty('url') || '';
    const currentFontSize = getOptimisticProperty('fontSize') || 14;
    const currentBorderRadius = getOptimisticProperty('borderRadius') || 6;
    const currentBackgroundColor =
      getOptimisticProperty('backgroundColor') || '#2563eb';
    const currentTextColor = getOptimisticProperty('textColor') || '#ffffff';
    const currentWidth = getOptimisticProperty('width') ?? 0;
    const currentHeight = getOptimisticProperty('height') ?? 0;
    const currentPadding = getOptimisticProperty('padding') || {};

    const isValidUrl = (url: string) => {
      if (!url) return true; // URL is optional
      try {
        new URL(url);
        return true;
      } catch {
        return false;
      }
    };

    const urlValidation = isValidUrl(currentUrl);

    // Color contrast check (basic)
    const getContrastRatio = (bg: string, text: string) => {
      // Simple contrast check - in a real app you'd use a proper algorithm
      const bgBrightness = parseInt(bg.slice(1), 16);
      const textBrightness = parseInt(text.slice(1), 16);
      return Math.abs(bgBrightness - textBrightness) > 0x888888;
    };

    const hasGoodContrast = getContrastRatio(
      currentBackgroundColor,
      currentTextColor
    );

    return (
      <div className={styles.propertiesContainer}>
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Content</h3>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor='button-content'>
              Button Text
            </label>
            <input
              id='button-content'
              type='text'
              className={styles.input}
              value={currentContent}
              onChange={handleContentChange}
              placeholder='Click me'
              maxLength={100}
              aria-describedby='button-content-help'
            />
            <div id='button-content-help' className={styles.fieldHelp}>
              {currentContent.length}/100 characters
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor='button-url'>
              Link URL (optional)
            </label>
            <input
              id='button-url'
              type='url'
              className={`${styles.input} ${!urlValidation ? styles.error : ''}`}
              value={currentUrl}
              onChange={handleUrlChange}
              placeholder='https://example.com'
              maxLength={2048}
              aria-describedby='button-url-help'
            />
            <div id='button-url-help' className={styles.fieldHelp}>
              {!urlValidation && currentUrl && (
                <span className={`${styles.urlIndicator} ${styles.invalid}`}>
                  ⚠️ Invalid URL format
                </span>
              )}
              {urlValidation && currentUrl && (
                <span className={`${styles.urlIndicator} ${styles.valid}`}>
                  ✓ Valid URL
                </span>
              )}
              {!currentUrl && (
                <span className={styles.urlIndicator}>
                  Leave empty for no link
                </span>
              )}
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Typography</h3>

          <div className={styles.field}>
            <RangeSlider
              label='Font Size'
              value={currentFontSize}
              onChange={handleFontSizeChange}
              min={8}
              max={32}
              step={1}
              unit='px'
            />
          </div>
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Colors</h3>

          <div className={styles.field}>
            <ColorPicker
              label='Background Color'
              value={currentBackgroundColor}
              onChange={handleBackgroundColorChange}
            />
          </div>

          <div className={styles.field}>
            <ColorPicker
              label='Text Color'
              value={currentTextColor}
              onChange={handleTextColorChange}
            />
          </div>

          {!hasGoodContrast && (
            <div
              className={styles.fieldHelp}
              style={{ color: 'var(--color-warning)' }}
            >
              ⚠️ Consider improving color contrast for better accessibility
            </div>
          )}
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Dimensions</h3>

          <div className={styles.field}>
            <RangeSlider
              label='Width'
              value={currentWidth}
              onChange={handleWidthChange}
              min={0}
              max={400}
              step={5}
              unit='px'
            />
            <div className={styles.fieldHelp}>
              Set to 0 for auto width based on content
            </div>
          </div>

          <div className={styles.field}>
            <RangeSlider
              label='Height'
              value={currentHeight}
              onChange={handleHeightChange}
              min={0}
              max={200}
              step={5}
              unit='px'
            />
            <div className={styles.fieldHelp}>
              Set to 0 for auto height based on content
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Spacing & Style</h3>

          <div className={styles.field}>
            <RangeSlider
              label='Border Radius'
              value={currentBorderRadius}
              onChange={handleBorderRadiusChange}
              min={0}
              max={50}
              step={1}
              unit='px'
            />
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel}>Padding</label>
            <div className={styles.spacingControls}>
              <div className={styles.spacingTop}>
                <input
                  type='number'
                  className={styles.spacingInput}
                  value={currentPadding.top || 12}
                  onChange={e =>
                    handlePaddingChange('top', parseInt(e.target.value) || 0)
                  }
                  min={0}
                  max={100}
                  aria-label='Top padding'
                />
              </div>
              <div className={styles.spacingLeft}>
                <input
                  type='number'
                  className={styles.spacingInput}
                  value={currentPadding.left || 12}
                  onChange={e =>
                    handlePaddingChange('left', parseInt(e.target.value) || 0)
                  }
                  min={0}
                  max={100}
                  aria-label='Left padding'
                />
              </div>
              <div className={styles.spacingRight}>
                <input
                  type='number'
                  className={styles.spacingInput}
                  value={currentPadding.right || 12}
                  onChange={e =>
                    handlePaddingChange('right', parseInt(e.target.value) || 0)
                  }
                  min={0}
                  max={100}
                  aria-label='Right padding'
                />
              </div>
              <div className={styles.spacingBottom}>
                <input
                  type='number'
                  className={styles.spacingInput}
                  value={currentPadding.bottom || 12}
                  onChange={e =>
                    handlePaddingChange('bottom', parseInt(e.target.value) || 0)
                  }
                  min={0}
                  max={100}
                  aria-label='Bottom padding'
                />
              </div>
            </div>
            <div className={styles.fieldHelp}>
              Set padding for each side (top, right, bottom, left)
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Preview</h3>
          <div className={styles.preview}>
            <button
              className={styles.buttonPreview}
              style={{
                fontSize: `${currentFontSize}px`,
                backgroundColor: currentBackgroundColor,
                color: currentTextColor,
                borderRadius: `${currentBorderRadius}px`,
                paddingTop: `${currentPadding.top || 12}px`,
                paddingRight: `${currentPadding.right || 12}px`,
                paddingBottom: `${currentPadding.bottom || 12}px`,
                paddingLeft: `${currentPadding.left || 12}px`,
                width:
                  currentWidth && currentWidth > 0
                    ? `${currentWidth}px`
                    : 'fit-content',
                height:
                  currentHeight && currentHeight > 0
                    ? `${currentHeight}px`
                    : 'auto',
                minWidth: '80px',
              }}
              onClick={e => e.preventDefault()}
            >
              {currentContent || 'Button'}
              {currentUrl && <span style={{ marginLeft: '4px' }}>🔗</span>}
            </button>
          </div>
        </div>

        {/* Container Properties */}
        <ContainerProperties component={component} />
      </div>
    );
  }
);

ButtonProperties.displayName = 'ButtonProperties';

export default ButtonProperties;
