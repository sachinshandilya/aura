import React, { memo, useState, useCallback, useRef, useEffect } from 'react';
import type { TextAreaComponent } from '@/store/types';
import { usePropertyUpdates } from '@/hooks/usePropertyUpdates';
import styles from './CanvasTextArea.module.css';

interface CanvasTextAreaProps {
  component: TextAreaComponent;
  isSelected: boolean;
}

const CanvasTextArea: React.FC<CanvasTextAreaProps> = memo(
  ({ component, isSelected }) => {
    const { properties } = component;
    const [isEditing, setIsEditing] = useState(false);
    const [localContent, setLocalContent] = useState(properties.content || '');
    const editableRef = useRef<HTMLTextAreaElement>(null);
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

    // Clear editing state when component is deselected
    useEffect(() => {
      if (!isSelected && isEditing) {
        console.log(
          'CanvasTextArea: Component deselected, stopping edit mode for component',
          component.id
        );
        setIsEditing(false);
      }
    }, [isSelected, isEditing, component.id]);

    const textAreaStyles: React.CSSProperties = {
      fontSize: `${properties.fontSize}px`,
      color: properties.color,
      textAlign: properties.textAlign,
      marginTop: properties.margin?.top || 0,
      marginRight: properties.margin?.right || 0,
      marginBottom: properties.margin?.bottom || 16,
      marginLeft: properties.margin?.left || 0,
      paddingTop: properties.padding?.top || 12,
      paddingRight: properties.padding?.right || 12,
      paddingBottom: properties.padding?.bottom || 12,
      paddingLeft: properties.padding?.left || 12,
      width: properties.width ? `${properties.width}px` : '300px',
      height: properties.height ? `${properties.height}px` : 'auto',
      maxWidth: '100%',
      boxSizing: 'border-box',
    };

    // Handle content change in textarea
    const handleContentChange = useCallback(
      (event: React.ChangeEvent<HTMLTextAreaElement>) => {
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
        // Allow all normal text input including spaces
        if (event.key === 'Escape') {
          event.preventDefault();
          handleStopEditing();
        }
        // Don't prevent default for space or other text input keys
      },
      [handleStopEditing]
    );

    // Show editor when editing is active
    const shouldShowEditor = isEditing;

    const textAreaClasses = [
      styles.canvasTextArea,
      isSelected ? styles.selected : '',
      shouldShowEditor ? styles.editing : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        className={textAreaClasses}
        style={textAreaStyles}
        data-component-id={component.id}
        data-component-type={component.type}
        onClick={isSelected ? handleStartEditing : undefined}
        onDoubleClick={handleStartEditing}
      >
        {shouldShowEditor ? (
          <textarea
            ref={editableRef}
            className={styles.editableTextArea}
            value={localContent}
            onChange={handleContentChange}
            onBlur={handleStopEditing}
            onKeyDown={handleKeyDown}
            placeholder='Enter your text here...'
            rows={properties.rows || 4}
            style={{
              width: '100%',
              resize: 'vertical',
              border: '1px dashed #3b82f6',
              padding: '8px',
              borderRadius: '4px',
              fontSize: 'inherit',
              fontFamily: 'inherit',
              color: 'inherit',
              outline: 'none',
              backgroundColor: 'transparent',
            }}
          />
        ) : (
          <div className={styles.textAreaContent}>
            {localContent || 'Enter your text here...'}
          </div>
        )}
      </div>
    );
  }
);

CanvasTextArea.displayName = 'CanvasTextArea';

export default CanvasTextArea;
