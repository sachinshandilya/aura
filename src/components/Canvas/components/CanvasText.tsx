import React, { memo, useState, useCallback, useEffect } from 'react';
import type { TextComponent } from '@/store/types';
import { InlineTextEditor } from '@/components/InlineTextEditor';
import styles from './CanvasText.module.css';

interface CanvasTextProps {
  component: TextComponent;
  isSelected: boolean;
}

const CanvasText: React.FC<CanvasTextProps> = memo(
  ({ component, isSelected }) => {
    const { properties } = component;
    const [isEditing, setIsEditing] = useState(false);

    const textStyles: React.CSSProperties = {
      fontSize: `${properties.fontSize}px`,
      fontWeight: properties.fontWeight,
      color: properties.color,
      textAlign: properties.textAlign || 'left',
      lineHeight: properties.lineHeight || 1.5,
      marginTop: properties.margin?.top || 0,
      marginRight: properties.margin?.right || 0,
      marginBottom: properties.margin?.bottom || 8,
      marginLeft: properties.margin?.left || 0,
      paddingTop: properties.padding?.top || 0,
      paddingRight: properties.padding?.right || 0,
      paddingBottom: properties.padding?.bottom || 0,
      paddingLeft: properties.padding?.left || 0,
      width: properties.width ? `${properties.width}px` : 'auto',
      height: properties.height ? `${properties.height}px` : 'auto',
      maxWidth: '100%',
      boxSizing: 'border-box',
      wordWrap: 'break-word',
      overflowWrap: 'break-word',
    };

    const handleActivate = useCallback(() => {
      console.log(
        'CanvasText: Activating edit mode for component',
        component.id
      );
      setIsEditing(true);
    }, [component.id]);

    const handleDeactivate = useCallback(() => {
      console.log(
        'CanvasText: Deactivating edit mode for component',
        component.id
      );
      setIsEditing(false);
    }, [component.id]);

    // Clear editing state when component is deselected
    useEffect(() => {
      if (!isSelected && isEditing) {
        console.log(
          'CanvasText: Component deselected, stopping edit mode for component',
          component.id
        );
        setIsEditing(false);
      }
    }, [isSelected, isEditing, component.id]);

    // Listen for double-clicks on the component when selected
    useEffect(() => {
      if (isSelected) {
        const handleGlobalDoubleClick = (event: MouseEvent) => {
          // Check if the double-click is on this component
          const target = event.target as HTMLElement;
          const componentElement = target.closest(
            `[data-component-id="${component.id}"]`
          );

          if (componentElement && !isEditing) {
            console.log(
              'Global double-click detected on text component',
              component.id
            );
            setIsEditing(true);
          }
        };

        document.addEventListener('dblclick', handleGlobalDoubleClick);
        return () => {
          document.removeEventListener('dblclick', handleGlobalDoubleClick);
        };
      }
    }, [isSelected, component.id, isEditing]);

    // Also add a direct click handler for when component is selected
    const handleDirectClick = useCallback(
      (event: React.MouseEvent) => {
        if (isSelected && !isEditing) {
          console.log('Direct click on selected text component', component.id);
          event.stopPropagation();
          setIsEditing(true);
        }
      },
      [isSelected, isEditing, component.id]
    );

    const textClasses = [
      styles.canvasText,
      isSelected ? styles.selected : '',
      isEditing ? styles.editing : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        className={textClasses}
        style={textStyles}
        data-component-id={component.id}
        data-component-type={component.type}
        onClick={handleDirectClick}
      >
        {isEditing ? (
          <InlineTextEditor
            content={properties.content || 'Sample Text'}
            componentId={component.id}
            componentType='Text'
            isActive={isEditing}
            onActivate={handleActivate}
            onDeactivate={handleDeactivate}
            className={styles.inlineEditor}
          />
        ) : (
          <div
            className={styles.textContent}
            dangerouslySetInnerHTML={{
              __html: properties.content || 'Sample Text',
            }}
            onClick={handleDirectClick}
          />
        )}

        {/* Debug info when selected */}
        {isSelected && !isEditing && (
          <div
            style={{
              position: 'absolute',
              top: '-25px',
              left: '0',
              background: 'rgba(0,0,0,0.8)',
              color: 'white',
              padding: '2px 6px',
              fontSize: '10px',
              borderRadius: '3px',
              zIndex: 1000,
              pointerEvents: 'none',
            }}
          >
            Click to edit text (selected: {isSelected ? 'yes' : 'no'}, editing:{' '}
            {isEditing ? 'yes' : 'no'})
          </div>
        )}
      </div>
    );
  }
);

CanvasText.displayName = 'CanvasText';

export default CanvasText;
