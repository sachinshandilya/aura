import React, { memo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { selectComponent } from '@/store/slices/canvasSlice';
import { selectComponents } from '@/store/selectors';
import { SelectionManager } from '@/utils/selectionManager';
import type { Component } from '@/store/types';
import CanvasText from './components/CanvasText';
import CanvasTextArea from './components/CanvasTextArea';
import CanvasImage from './components/CanvasImage';
import CanvasButton from './components/CanvasButton';
import SelectionWrapper from './SelectionWrapper';
import DraggableWrapper from './DraggableWrapper';
import ResponsiveWrapper from './ResponsiveWrapper';
import styles from './ComponentRenderer.module.css';

interface ComponentRendererProps {
  component: Component;
  isSelected: boolean;
}

interface ComponentErrorBoundaryProps {
  children: React.ReactNode;
  componentId: string;
  componentType: Component['type'];
}

class ComponentErrorBoundary extends React.Component<
  ComponentErrorBoundaryProps,
  { hasError: boolean }
> {
  constructor(props: ComponentErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(
      `Error rendering component ${this.props.componentId} of type ${this.props.componentType}:`,
      error,
      errorInfo
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className={styles.errorBoundary}>
          <div className={styles.errorIcon}>⚠️</div>
          <div className={styles.errorMessage}>Component failed to render</div>
          <div className={styles.errorDetails}>
            {this.props.componentType} ({this.props.componentId})
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const ComponentRenderer: React.FC<ComponentRendererProps> = memo(
  ({ component, isSelected }) => {
    const dispatch = useDispatch();
    const components = useSelector(selectComponents);

    const handleSelect = useCallback(
      (componentId: string) => {
        dispatch(selectComponent(componentId));
      },
      [dispatch]
    );

    const handleSingleClick = useCallback(
      (componentId: string) => {
        const selectionManager = new SelectionManager(components);
        const targetId = selectionManager.handleSingleClick(componentId);
        if (targetId) {
          handleSelect(targetId);
        }
      },
      [components, handleSelect]
    );

    const handleDoubleClick = useCallback(
      (componentId: string, clickPosition?: { x: number; y: number }) => {
        const selectionManager = new SelectionManager(components);
        const targetId = selectionManager.handleDoubleClick(
          componentId,
          clickPosition
        );
        if (targetId) {
          handleSelect(targetId);
        }
      },
      [components, handleSelect]
    );

    const renderComponent = () => {
      switch (component.type) {
        case 'Text':
          return <CanvasText component={component} isSelected={isSelected} />;
        case 'TextArea':
          return (
            <CanvasTextArea component={component} isSelected={isSelected} />
          );
        case 'Image':
          return <CanvasImage component={component} isSelected={isSelected} />;
        case 'Button':
          return <CanvasButton component={component} isSelected={isSelected} />;
        default:
          return (
            <div className={styles.unknownComponent}>
              Unknown component type: {(component as any).type}
            </div>
          );
      }
    };

    return (
      <ComponentErrorBoundary
        componentId={component.id}
        componentType={component.type}
      >
        <DraggableWrapper
          component={component}
          isSelected={isSelected}
          onSelect={handleSelect}
        >
          <SelectionWrapper
            component={component}
            isSelected={isSelected}
            onClick={() => handleSingleClick(component.id)}
            onDoubleClick={event => {
              const rect = event.currentTarget.getBoundingClientRect();
              const clickPosition = {
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
              };
              handleDoubleClick(component.id, clickPosition);
            }}
          >
            <ResponsiveWrapper component={component}>
              {renderComponent()}
            </ResponsiveWrapper>
          </SelectionWrapper>
        </DraggableWrapper>
      </ComponentErrorBoundary>
    );
  }
);

ComponentRenderer.displayName = 'ComponentRenderer';

export default ComponentRenderer;
