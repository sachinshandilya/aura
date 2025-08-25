import React, { memo, useState } from 'react';
import type { ImageComponent } from '@/store/types';
import { usePropertyUpdates } from '@/hooks/usePropertyUpdates';
import RangeSlider from './controls/RangeSlider';
import ContainerProperties from './ContainerProperties';
import styles from './ComponentProperties.module.css';

interface ImagePropertiesProps {
  component: ImageComponent;
}

const OBJECT_FIT_OPTIONS = [
  { value: 'cover', label: 'Cover' },
  { value: 'contain', label: 'Contain' },
  { value: 'fill', label: 'Fill' },
];

const ImageProperties: React.FC<ImagePropertiesProps> = memo(
  ({ component }) => {
    const { updateProperty, getOptimisticProperty } = usePropertyUpdates({
      component,
      debounceMs: 200,
      optimisticUpdates: true,
    });

    const [imageError, setImageError] = useState(false);

    const handleSrcChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      setImageError(false);
      updateProperty('src', event.target.value);
    };

    const handleAltChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      updateProperty('alt', event.target.value);
    };

    const handleObjectFitChange = (
      event: React.ChangeEvent<HTMLSelectElement>
    ) => {
      updateProperty(
        'objectFit',
        event.target.value as 'cover' | 'contain' | 'fill'
      );
    };

    const handleBorderRadiusChange = (value: number) => {
      updateProperty('borderRadius', value);
    };

    const handleWidthChange = (value: number) => {
      updateProperty('width', value);
    };

    const handleHeightChange = (value: number) => {
      updateProperty('height', value);
    };

    const handleImageError = () => {
      setImageError(true);
    };

    const handleImageLoad = () => {
      setImageError(false);
    };

    const currentSrc = getOptimisticProperty('src') || '';
    const currentAlt = getOptimisticProperty('alt') || '';
    const currentObjectFit = getOptimisticProperty('objectFit') || 'cover';
    const currentBorderRadius = getOptimisticProperty('borderRadius') || 0;
    const currentWidth = getOptimisticProperty('width') || 300;
    const currentHeight = getOptimisticProperty('height') || 200;

    const isValidUrl = (url: string) => {
      try {
        new URL(url);
        return true;
      } catch {
        return false;
      }
    };

    const urlValidation = currentSrc ? isValidUrl(currentSrc) : true;

    return (
      <div className={styles.propertiesContainer}>
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Image Source</h3>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor='image-src'>
              Image URL
            </label>
            <input
              id='image-src'
              type='url'
              className={`${styles.input} ${!urlValidation ? styles.error : ''}`}
              value={currentSrc}
              onChange={handleSrcChange}
              placeholder='https://example.com/image.jpg'
              maxLength={2048}
              aria-describedby='image-src-help'
            />
            <div id='image-src-help' className={styles.fieldHelp}>
              {!urlValidation && currentSrc && (
                <span className={styles.urlIndicator}>
                  ⚠️ Invalid URL format
                </span>
              )}
              {urlValidation && currentSrc && (
                <span className={`${styles.urlIndicator} ${styles.valid}`}>
                  ✓ Valid URL
                </span>
              )}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor='image-alt'>
              Alt Text
            </label>
            <input
              id='image-alt'
              type='text'
              className={styles.input}
              value={currentAlt}
              onChange={handleAltChange}
              placeholder='Describe the image for accessibility'
              maxLength={200}
              aria-describedby='image-alt-help'
            />
            <div id='image-alt-help' className={styles.fieldHelp}>
              {currentAlt.length}/200 characters • Required for accessibility
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Display</h3>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor='image-object-fit'>
              Object Fit
            </label>
            <select
              id='image-object-fit'
              className={styles.select}
              value={currentObjectFit}
              onChange={handleObjectFitChange}
            >
              {OBJECT_FIT_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className={styles.fieldHelp}>
              How the image should be resized to fit its container
            </div>
          </div>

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
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Dimensions</h3>

          <div className={styles.controlGrid}>
            <div className={styles.field}>
              <RangeSlider
                label='Width'
                value={currentWidth}
                onChange={handleWidthChange}
                min={50}
                max={1200}
                step={10}
                unit='px'
                showInput={true}
              />
            </div>

            <div className={styles.field}>
              <RangeSlider
                label='Height'
                value={currentHeight}
                onChange={handleHeightChange}
                min={50}
                max={800}
                step={10}
                unit='px'
                showInput={true}
              />
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Preview</h3>
          <div className={styles.preview}>
            {currentSrc && urlValidation ? (
              imageError ? (
                <div className={styles.imagePlaceholder}>
                  ❌ Failed to load image
                </div>
              ) : (
                <img
                  src={currentSrc}
                  alt={currentAlt}
                  className={styles.imagePreview}
                  onError={handleImageError}
                  onLoad={handleImageLoad}
                  style={{
                    objectFit: currentObjectFit,
                    borderRadius: `${currentBorderRadius}px`,
                    maxWidth: '200px',
                    maxHeight: '120px',
                  }}
                />
              )
            ) : (
              <div className={styles.imagePlaceholder}>🖼️ Image Preview</div>
            )}
          </div>
        </div>

        {/* Container Properties */}
        <ContainerProperties component={component} />
      </div>
    );
  }
);

ImageProperties.displayName = 'ImageProperties';

export default ImageProperties;
