import React, { memo, useState, useCallback, useRef, useEffect } from 'react';
import type { ButtonComponent } from '@/store/types';
import { usePropertyUpdates } from '@/hooks/usePropertyUpdates';
import styles from './CanvasButton.module.css';

interface CanvasButtonProps {
  component: ButtonComponent;
  isSelected: boolean;
}

const CanvasButton: React.FC<CanvasButtonProps> = memo(
  ({ component, isSelected }) => {
    const { properties } = component;
    const [isEditing, setIsEditing] = useState(false);
    const [localContent, setLocalContent] = useState(properties.content || '');
    const editableRef = useRef<HTMLInputElement>(null);
    const { updateProperty } = usePropertyUpdates({
      component,
      debounceMs: 500,
      optimisticUpdates: false,
    });

    // Sync local content with properties when not editing
    useEffect(() => {
      if (!isEditing) {
        setLocalContent(properties.content || '');
      }
    }, [properties.content, isEditing]);

    const buttonStyles: React.CSSProperties = {
      fontSize: `${properties.fontSize}px`,
      paddingTop: properties.padding?.top || 12,
      paddingRight: properties.padding?.right || 12,
      paddingBottom: properties.padding?.bottom || 12,
      paddingLeft: properties.padding?.left || 12,
      backgroundColor: properties.backgroundColor,
      color: properties.textColor,
      borderRadius: `${properties.borderRadius}px`,
      marginTop: properties.margin?.top || 0,
      marginRight: properties.margin?.right || 0,
      marginBottom: properties.margin?.bottom || 16,
      marginLeft: properties.margin?.left || 0,
      width:
        properties.width && properties.width > 0
          ? `${properties.width}px`
          : 'fit-content',
      minWidth: '80px', // Ensure minimum readable width
      height:
        properties.height && properties.height > 0
          ? `${properties.height}px`
          : 'auto',
    };

    const buttonClasses = [
      styles.canvasButton,
      isSelected ? styles.selected : '',
      properties.url ? styles.hasUrl : styles.noUrl,
    ]
      .filter(Boolean)
      .join(' ');

    // Handle content change in input
    const handleContentChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const newContent = event.target.value;
        setLocalContent(newContent);
        updateProperty('content', newContent);
      },
      [updateProperty]
    );

    // Handle entering edit mode
    const handleStartEditing = useCallback(() => {
      setIsEditing(true);
      setTimeout(() => {
        if (editableRef.current) {
          editableRef.current.focus();
          // Place cursor at the end instead of selecting all text
          const length = editableRef.current.value.length;
          editableRef.current.setSelectionRange(length, length);
        }
      }, 0);
    }, []);

    // Handle exiting edit mode
    const handleStopEditing = useCallback(() => {
      setIsEditing(false);
      if (editableRef.current) {
        editableRef.current.blur();
      }
    }, []);

    // Handle key events
    const handleKeyDown = useCallback(
      (event: React.KeyboardEvent) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          handleStopEditing();
        } else if (event.key === 'Escape') {
          event.preventDefault();
          handleStopEditing();
        }
      },
      [handleStopEditing]
    );

    // Show editor if selected to enable direct editing
    const shouldShowEditor = isSelected;

    const handleButtonAction = (event: React.MouseEvent) => {
      event.stopPropagation();

      // In canvas mode, we don't actually navigate
      // This would be handled differently in preview mode
      if (properties.url) {
        console.log('Button would navigate to:', properties.url);
      }
    };

    return (
      <div
        className={buttonClasses}
        style={buttonStyles}
        data-component-id={component.id}
        data-component-type={component.type}
        data-url={properties.url}
      >
        {shouldShowEditor ? (
          <input
            ref={editableRef}
            type='text'
            value={localContent}
            onChange={handleContentChange}
            onBlur={handleStopEditing}
            onKeyDown={handleKeyDown}
            placeholder='Button text'
            style={{
              border: '1px dashed #3b82f6',
              padding: '4px',
              borderRadius: '2px',
              fontSize: 'inherit',
              fontFamily: 'inherit',
              color: 'inherit',
              backgroundColor: 'transparent',
              outline: 'none',
              width: '100%',
              textAlign: 'center',
            }}
          />
        ) : (
          <button
            className={styles.buttonInner}
            onClick={isSelected ? handleStartEditing : handleButtonAction}
            onDoubleClick={handleStartEditing}
            type='button'
          >
            <span className={styles.buttonContent}>
              {localContent || 'Button'}
            </span>
            {properties.url && <span className={styles.urlIndicator}>🔗</span>}
          </button>
        )}
      </div>
    );
  }
);

CanvasButton.displayName = 'CanvasButton';

export default CanvasButton;
