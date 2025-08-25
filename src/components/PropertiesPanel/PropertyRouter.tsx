import React, { memo, Suspense } from 'react';
import { useSelector } from 'react-redux';
import { selectSelectedComponent } from '@/store/selectors';
import type { Component } from '@/store/types';
import TextProperties from './TextProperties';
import styles from './PropertyRouter.module.css';

// Lazy load other property components for better performance
const TextAreaProperties = React.lazy(() => import('./TextAreaProperties'));
const ImageProperties = React.lazy(() => import('./ImageProperties'));
const ButtonProperties = React.lazy(() => import('./ButtonProperties'));

// Loading component for lazy loaded properties
const PropertyLoader: React.FC = () => (
  <div className={styles.loader}>
    <div className={styles.loaderSpinner} />
    <span>Loading properties...</span>
  </div>
);

// Error boundary for property components
class PropertyErrorBoundary extends React.Component<
  { children: React.ReactNode; componentType: string },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode; componentType: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(
      `Error in ${this.props.componentType} properties:`,
      error,
      errorInfo
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className={styles.errorContainer}>
          <div className={styles.errorIcon}>⚠️</div>
          <h3 className={styles.errorTitle}>Property Panel Error</h3>
          <p className={styles.errorMessage}>
            Unable to load properties for {this.props.componentType} component.
          </p>
          <button
            className={styles.errorRetry}
            onClick={() => this.setState({ hasError: false, error: undefined })}
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Component type selector
const renderPropertiesComponent = (component: Component) => {
  switch (component.type) {
    case 'Text':
      return <TextProperties component={component} />;

    case 'TextArea':
      return (
        <Suspense fallback={<PropertyLoader />}>
          <TextAreaProperties component={component} />
        </Suspense>
      );

    case 'Image':
      return (
        <Suspense fallback={<PropertyLoader />}>
          <ImageProperties component={component} />
        </Suspense>
      );

    case 'Button':
      return (
        <Suspense fallback={<PropertyLoader />}>
          <ButtonProperties component={component} />
        </Suspense>
      );

    default:
      return (
        <div className={styles.unknownComponent}>
          <div className={styles.unknownIcon}>❓</div>
          <h3>Unknown Component</h3>
          <p>Properties for {(component as any).type} are not yet supported.</p>
        </div>
      );
  }
};

const PropertyRouter: React.FC = memo(() => {
  const selectedComponent = useSelector(selectSelectedComponent);

  if (!selectedComponent) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>🎯</div>
        <h3 className={styles.emptyTitle}>No Component Selected</h3>
        <p className={styles.emptyMessage}>
          Select a component on the canvas to edit its properties
        </p>
        <div className={styles.emptyHints}>
          <div className={styles.hint}>
            <span className={styles.hintIcon}>👆</span>
            <span>Click any component to select it</span>
          </div>
          <div className={styles.hint}>
            <span className={styles.hintIcon}>🎨</span>
            <span>Drag components from the palette to get started</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.propertyRouter}>
      <PropertyErrorBoundary componentType={selectedComponent.type}>
        {renderPropertiesComponent(selectedComponent)}
      </PropertyErrorBoundary>
    </div>
  );
});

PropertyRouter.displayName = 'PropertyRouter';

export default PropertyRouter;
