import React, { memo, useState, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { updateComponent } from '@/store/slices/canvasSlice';
import type { ImageComponent } from '@/store/types';
import styles from './CanvasImage.module.css';

interface CanvasImageProps {
  component: ImageComponent;
  isSelected: boolean;
}

const CanvasImage: React.FC<CanvasImageProps> = memo(
  ({ component, isSelected }) => {
    const dispatch = useDispatch();
    const { properties } = component;
    const [hasError, setHasError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const containerStyles: React.CSSProperties = {
      marginTop: properties.margin?.top || 0,
      marginRight: properties.margin?.right || 0,
      marginBottom: properties.margin?.bottom || 16,
      marginLeft: properties.margin?.left || 0,
      paddingTop: properties.padding?.top || 0,
      paddingRight: properties.padding?.right || 0,
      paddingBottom: properties.padding?.bottom || 0,
      paddingLeft: properties.padding?.left || 0,
      width: `${properties.width}px`,
      height: `${properties.height}px`,
      maxWidth: '100%',
      boxSizing: 'border-box',
    };

    const imageStyles: React.CSSProperties = {
      width: '100%',
      height: '100%',
      objectFit: properties.objectFit,
      borderRadius: `${properties.borderRadius}px`,
    };

    const containerClasses = [
      styles.canvasImage,
      isSelected ? styles.selected : '',
      hasError ? styles.error : '',
      isLoading ? styles.loading : '',
    ]
      .filter(Boolean)
      .join(' ');

    const handleImageLoad = () => {
      setIsLoading(false);
      setHasError(false);
    };

    const handleImageError = () => {
      setIsLoading(false);
      setHasError(true);
    };

    // Handle file upload
    const handleFileUpload = useCallback(
      (file: File) => {
        if (!file.type.startsWith('image/')) {
          alert('Please select an image file');
          return;
        }

        const reader = new FileReader();
        reader.onload = e => {
          const result = e.target?.result as string;
          if (result) {
            dispatch(
              updateComponent({
                id: component.id,
                properties: {
                  ...properties,
                  src: result,
                  alt: file.name,
                },
              })
            );
          }
        };
        reader.readAsDataURL(file);
      },
      [dispatch, component.id, properties]
    );

    // Handle click on upload area
    const handleUploadClick = useCallback(() => {
      fileInputRef.current?.click();
    }, []);

    // Handle file input change
    const handleFileChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
          handleFileUpload(file);
        }
      },
      [handleFileUpload]
    );

    // Handle drag and drop
    const handleDrop = useCallback(
      (event: React.DragEvent) => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) {
          handleFileUpload(file);
        }
      },
      [handleFileUpload]
    );

    const handleDragOver = useCallback((event: React.DragEvent) => {
      event.preventDefault();
    }, []);

    // Show upload area if no src is provided
    const showUploadArea = !properties.src || properties.src.trim() === '';

    return (
      <div
        className={containerClasses}
        style={containerStyles}
        data-component-id={component.id}
        data-component-type={component.type}
      >
        {showUploadArea ? (
          <>
            <div
              className={styles.uploadArea}
              onClick={handleUploadClick}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
            >
              <div className={styles.uploadIcon}>📁</div>
              <div className={styles.uploadText}>
                <div>Drag & drop image here</div>
                <div className={styles.uploadSubtext}>or click to browse</div>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type='file'
              accept='image/*'
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </>
        ) : hasError ? (
          <div className={styles.placeholder}>
            <div className={styles.placeholderIcon}>🖼️</div>
            <div className={styles.placeholderText}>
              <div>Image failed to load</div>
              <div className={styles.placeholderUrl}>{properties.src}</div>
            </div>
          </div>
        ) : (
          <>
            {isLoading && (
              <div className={styles.loadingIndicator}>
                <div className={styles.loadingSpinner} />
                <div>Loading image...</div>
              </div>
            )}
            <img
              src={properties.src}
              alt={properties.alt}
              style={imageStyles}
              onLoad={handleImageLoad}
              onError={handleImageError}
              className={styles.image}
            />
          </>
        )}
      </div>
    );
  }
);

CanvasImage.displayName = 'CanvasImage';

export default CanvasImage;
