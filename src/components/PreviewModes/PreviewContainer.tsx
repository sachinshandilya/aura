import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  selectPreviewMode,
  selectIsPreviewActive,
  selectDeviceOrientation,
  selectShowDeviceFrame,
  selectZoomLevel,
} from '@/store/slices/uiSlice';
import { DesktopFrame, TabletFrame, MobileFrame } from './DeviceFrames';
import {
  getViewportDimensions,
  getZoomTransform,
} from '@/utils/responsiveScaling';
import styles from './PreviewContainer.module.css';

interface PreviewContainerProps {
  children: React.ReactNode;
  className?: string;
}

const PreviewContainer: React.FC<PreviewContainerProps> = ({
  children,
  className = '',
}) => {
  const previewMode = useSelector(selectPreviewMode);
  const isPreviewActive = useSelector(selectIsPreviewActive);
  const deviceOrientation = useSelector(selectDeviceOrientation);
  const showDeviceFrame = useSelector(selectShowDeviceFrame);
  const zoomLevel = useSelector(selectZoomLevel);

  // Get viewport dimensions for current mode
  const viewportDimensions = useMemo(() => {
    return getViewportDimensions(previewMode);
  }, [previewMode]);

  // Calculate container classes
  const containerClasses = useMemo(() => {
    return [
      styles.previewContainer,
      styles[`mode-${previewMode}`],
      deviceOrientation === 'landscape' ? styles.landscape : styles.portrait,
      showDeviceFrame ? styles.withFrame : styles.withoutFrame,
      isPreviewActive ? styles.previewActive : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');
  }, [
    previewMode,
    deviceOrientation,
    showDeviceFrame,
    isPreviewActive,
    className,
  ]);

  // Calculate viewport styles
  const viewportStyles = useMemo(() => {
    const baseStyles: React.CSSProperties = {
      width: `${viewportDimensions.width}px`,
      height: `${viewportDimensions.height}px`,
      transform: getZoomTransform(zoomLevel),
      transformOrigin: 'center center',
    };

    // Handle landscape orientation
    if (deviceOrientation === 'landscape' && previewMode !== 'desktop') {
      baseStyles.width = `${viewportDimensions.height}px`;
      baseStyles.height = `${viewportDimensions.width}px`;
    }

    return baseStyles;
  }, [viewportDimensions, zoomLevel, deviceOrientation, previewMode]);

  // Render device frame or plain viewport
  const renderViewport = () => {
    const content = (
      <div className={styles.viewportContent} style={viewportStyles}>
        {children}
      </div>
    );

    if (!showDeviceFrame) {
      return (
        <div className={styles.plainViewport} style={viewportStyles}>
          {children}
        </div>
      );
    }

    switch (previewMode) {
      case 'desktop':
        return (
          <DesktopFrame className={styles.deviceFrame}>{children}</DesktopFrame>
        );

      case 'tablet':
        return (
          <TabletFrame
            orientation={deviceOrientation}
            className={styles.deviceFrame}
          >
            {children}
          </TabletFrame>
        );

      case 'mobile':
        return (
          <MobileFrame
            orientation={deviceOrientation}
            className={styles.deviceFrame}
          >
            {children}
          </MobileFrame>
        );

      default:
        return content;
    }
  };

  return (
    <div className={containerClasses}>
      <div className={styles.previewArea}>{renderViewport()}</div>

      {/* Preview mode indicator */}
      <div className={styles.modeIndicator}>
        <span className={styles.modeName}>
          {previewMode.charAt(0).toUpperCase() + previewMode.slice(1)}
        </span>
        <span className={styles.dimensions}>
          {deviceOrientation === 'landscape' && previewMode !== 'desktop'
            ? `${viewportDimensions.height} × ${viewportDimensions.width}`
            : `${viewportDimensions.width} × ${viewportDimensions.height}`}
        </span>
        <span className={styles.zoomLevel}>{zoomLevel}%</span>
      </div>
    </div>
  );
};

export default PreviewContainer;
