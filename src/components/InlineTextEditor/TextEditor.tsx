import React, {
  useRef,
  useEffect,
  useCallback,
  useState,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { useDispatch } from 'react-redux';
import { updateComponent } from '@/store/slices/canvasSlice';
import { SelectionManager } from './SelectionManager';
import type {
  EditorChangeEvent,
  SelectionChangeEvent,
  EditorConfig,
  SelectionState,
  FormatState,
} from './types';
import { sanitizeContent } from '../../utils/contentSanitizer';
import styles from './TextEditor.module.css';

interface TextEditorProps {
  content: string;
  componentId: string;
  placeholder?: string;
  config?: Partial<EditorConfig>;
  onContentChange?: (event: EditorChangeEvent) => void;
  onSelectionChange?: (event: SelectionChangeEvent) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  className?: string;
  disabled?: boolean;
}

export interface TextEditorRef {
  focus: () => void;
  blur: () => void;
  getContent: () => string;
  setContent: (content: string) => void;
  getSelection: () => SelectionState | null;
  insertText: (text: string) => void;
  formatSelection: (command: string, value?: string) => void;
  selectAll: () => void;
  forceSave: () => void;
}

const DEFAULT_CONFIG: EditorConfig = {
  placeholder: 'Start typing...',
  maxLength: 10000,
  allowedFormats: [
    'bold',
    'italic',
    'underline',
    'strikethrough',
    'textColor',
    'backgroundColor',
    'fontSize',
    'lineHeight',
    'alignLeft',
    'alignCenter',
    'alignRight',
    'alignJustify',
    'bulletList',
    'numberList',
    'link',
  ],
  linkTarget: '_blank',
  sanitize: true,
  autoSave: true,
  autoSaveDelay: 100,
  shortcuts: true,
  accessibility: true,
};

const TextEditor = forwardRef<TextEditorRef, TextEditorProps>(
  (
    {
      content,
      componentId,
      placeholder,
      config = {},
      onContentChange,
      onSelectionChange,
      onFocus,
      onBlur,
      className = '',
      disabled = false,
    },
    ref
  ) => {
    const dispatch = useDispatch();
    const editorRef = useRef<HTMLDivElement>(null);
    const [isEditing, setIsEditing] = useState(!disabled);
    const [currentContent, setCurrentContent] = useState(content);
    const [selection, setSelection] = useState<SelectionState | null>(null);
    const [formatState, setFormatState] = useState<FormatState | null>(null);

    const selectionManager = useMemo(() => SelectionManager.getInstance(), []);
    const finalConfig = useMemo(
      () => ({ ...DEFAULT_CONFIG, ...config }),
      [config]
    );

    // Auto-save timer
    const saveTimeoutRef = useRef<NodeJS.Timeout>();

    // Force save content function
    const forceSaveContent = useCallback(() => {
      if (editorRef.current) {
        const currentContent = editorRef.current.innerHTML;
        console.log(
          'TextEditor: Force saving content:',
          currentContent.substring(0, 100)
        );

        // Clear any pending timeouts
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }

        // Save immediately
        const sanitizedContent = finalConfig.sanitize
          ? sanitizeContent(currentContent)
          : currentContent;

        dispatch(
          updateComponent({
            id: componentId,
            properties: {
              content: sanitizedContent,
            } as any,
          })
        );

        // Update local state
        setCurrentContent(sanitizedContent);
      }
    }, [finalConfig.sanitize, componentId, dispatch]);

    // Sync isEditing state with disabled prop
    useEffect(() => {
      const shouldBeEditing = !disabled;
      console.log(
        'TextEditor: Syncing editing state, disabled:',
        disabled,
        'shouldBeEditing:',
        shouldBeEditing
      );

      // If we're about to disable (stop editing), force save the current content
      if (isEditing && disabled) {
        forceSaveContent();
      }

      if (isEditing !== shouldBeEditing) {
        setIsEditing(shouldBeEditing);
      }
    }, [disabled, isEditing, forceSaveContent]);

    // Update content when prop changes
    useEffect(() => {
      if (content !== currentContent && !isEditing) {
        console.log(
          'TextEditor: Syncing content from props:',
          content.substring(0, 100)
        );
        setCurrentContent(content);
        if (editorRef.current) {
          editorRef.current.innerHTML = content;
        }
      }
    }, [content, currentContent, isEditing]);

    // Handle content changes with debouncing
    const handleContentChange = useCallback(
      (newContent: string) => {
        setCurrentContent(newContent);

        // Clear previous timeout
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }

        // Set new timeout for auto-save
        if (finalConfig.autoSave) {
          saveTimeoutRef.current = setTimeout(() => {
            const sanitizedContent = finalConfig.sanitize
              ? sanitizeContent(newContent)
              : newContent;

            // Update Redux store
            dispatch(
              updateComponent({
                id: componentId,
                properties: {
                  content: sanitizedContent,
                } as any,
              })
            );

            // Call parent handler
            if (onContentChange) {
              onContentChange({
                content: sanitizedContent,
                selection,
                formatState: formatState || getDefaultFormatState(),
              });
            }
          }, finalConfig.autoSaveDelay);
        }
      },
      [
        componentId,
        dispatch,
        finalConfig.autoSave,
        finalConfig.autoSaveDelay,
        finalConfig.sanitize,
        onContentChange,
        selection,
        formatState,
      ]
    );

    // Handle selection changes
    const handleSelectionChange = useCallback(() => {
      console.log(
        'TextEditor: handleSelectionChange called, isEditing:',
        isEditing
      );

      if (!isEditing) {
        console.log('TextEditor: Not editing, skipping selection change');
        return;
      }

      const newSelection = selectionManager.getCurrentSelection(
        editorRef.current || undefined
      );

      console.log('TextEditor: New selection:', newSelection);

      const newFormatState = selectionManager.getFormatState(newSelection);

      setSelection(newSelection);
      setFormatState(newFormatState);

      if (onSelectionChange) {
        onSelectionChange({
          selection: newSelection,
          formatState: newFormatState,
        });
      }
    }, [isEditing, selectionManager, onSelectionChange]);

    // Expose methods to parent component
    useImperativeHandle(
      ref,
      () => ({
        focus: () => {
          editorRef.current?.focus();
        },
        blur: () => {
          editorRef.current?.blur();
        },
        getContent: () => currentContent,
        setContent: (newContent: string) => {
          setCurrentContent(newContent);
          if (editorRef.current) {
            editorRef.current.innerHTML = newContent;
          }
        },
        getSelection: () => selection,
        insertText: (text: string) => {
          insertTextAtCursor(text);
        },
        formatSelection: (command: string, value?: string) => {
          executeCommand(command, value);
        },
        selectAll: () => {
          if (!editorRef.current) return;

          const range = document.createRange();
          range.selectNodeContents(editorRef.current);

          const selection = window.getSelection();
          if (selection) {
            selection.removeAllRanges();
            selection.addRange(range);

            // Trigger selection change to update UI
            handleSelectionChange();
          }
        },
        forceSave: () => {
          forceSaveContent();
        },
      }),
      [currentContent, selection, handleSelectionChange, forceSaveContent]
    );

    // Insert text at current cursor position
    const insertTextAtCursor = useCallback(
      (text: string) => {
        if (!editorRef.current) return;

        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(document.createTextNode(text));
        range.collapse(false);

        // Update content
        handleContentChange(editorRef.current.innerHTML);
        handleSelectionChange();
      },
      [handleContentChange, handleSelectionChange]
    );

    // Execute formatting command
    const executeCommand = useCallback(
      (command: string, value?: string) => {
        if (
          !editorRef.current ||
          !finalConfig.allowedFormats?.includes(command as any)
        ) {
          return;
        }

        editorRef.current.focus();

        try {
          // Use document.execCommand for basic formatting (legacy support)
          const legacyCommands = ['bold', 'italic', 'underline'];
          if (legacyCommands.includes(command)) {
            document.execCommand(command, false, value);
          } else {
            // Custom implementation for other commands
            handleCustomCommand(command, value);
          }

          handleContentChange(editorRef.current.innerHTML);
          handleSelectionChange();
        } catch (error) {
          console.warn('Failed to execute command:', command, error);
        }
      },
      [finalConfig.allowedFormats, handleContentChange, handleSelectionChange]
    );

    // Handle custom formatting commands
    const handleCustomCommand = useCallback(
      (command: string, value?: string) => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);

        switch (command) {
          case 'strikethrough':
            applyStyleToRange(range, 'text-decoration', 'line-through');
            break;
          case 'textColor':
            if (value) applyStyleToRange(range, 'color', value);
            break;
          case 'backgroundColor':
            if (value) applyStyleToRange(range, 'background-color', value);
            break;
          case 'fontSize':
            if (value) applyStyleToRange(range, 'font-size', `${value}px`);
            break;
          case 'lineHeight':
            if (value) applyStyleToRange(range, 'line-height', value);
            break;
          // Alignment commands would need block-level handling
          case 'alignLeft':
          case 'alignCenter':
          case 'alignRight':
          case 'alignJustify':
            applyBlockAlignment(command.replace('align', '').toLowerCase());
            break;
        }
      },
      []
    );

    // Apply style to selected range
    const applyStyleToRange = useCallback(
      (range: Range, property: string, value: string) => {
        if (range.collapsed) return;

        const span = document.createElement('span');
        span.style.setProperty(property, value);

        try {
          span.appendChild(range.extractContents());
          range.insertNode(span);
          range.selectNodeContents(span);
        } catch (error) {
          console.warn('Failed to apply style to range:', error);
        }
      },
      []
    );

    // Apply block-level alignment
    const applyBlockAlignment = useCallback((alignment: string) => {
      if (!editorRef.current) return;

      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;

      const range = selection.getRangeAt(0);
      const blockElement =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as Element)
          : range.startContainer.parentElement;

      if (blockElement) {
        (blockElement as HTMLElement).style.textAlign = alignment;
      }
    }, []);

    // Event handlers
    const handleInput = useCallback(
      (event: React.FormEvent<HTMLDivElement>) => {
        const target = event.currentTarget;
        handleContentChange(target.innerHTML);
      },
      [handleContentChange]
    );

    const handleKeyDown = useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (!finalConfig.shortcuts) return;

        const { key, ctrlKey, metaKey, shiftKey } = event;
        const isModKey = ctrlKey || metaKey;

        // Handle keyboard shortcuts
        if (isModKey) {
          switch (key.toLowerCase()) {
            case 'b':
              event.preventDefault();
              executeCommand('bold');
              break;
            case 'i':
              event.preventDefault();
              executeCommand('italic');
              break;
            case 'u':
              event.preventDefault();
              executeCommand('underline');
              break;
            case 'k':
              event.preventDefault();
              // Link creation would be handled by parent component
              break;
            case 'z':
              event.preventDefault();
              if (shiftKey) {
                // Redo - would be handled by undo/redo system
              } else {
                // Undo - would be handled by undo/redo system
              }
              break;
          }
        }

        // Handle special keys
        if (key === 'Escape') {
          handleBlur();
        }
      },
      [finalConfig.shortcuts, executeCommand]
    );

    const handleFocus = useCallback(() => {
      console.log('TextEditor: Focus gained, disabled:', disabled);

      // Only set editing if not disabled
      if (!disabled) {
        setIsEditing(true);
        selectionManager.saveSelection(editorRef.current || undefined);

        // Check for existing selection after a short delay
        setTimeout(() => {
          console.log('TextEditor: Checking selection after focus');
          handleSelectionChange();
        }, 50);
      }

      if (onFocus) onFocus();
    }, [disabled, selectionManager, onFocus, handleSelectionChange]);

    const handleBlur = useCallback(() => {
      console.log('TextEditor: Blur event, disabled:', disabled);

      // Only clear editing state if we're not supposed to stay active
      if (disabled) {
        setIsEditing(false);
        selectionManager.clearSavedSelection();
      }

      if (onBlur) onBlur();
    }, [disabled, selectionManager, onBlur]);

    // Set up mutation observer for content changes
    useEffect(() => {
      if (!editorRef.current) return;

      const observer = new MutationObserver(() => {
        if (editorRef.current) {
          handleContentChange(editorRef.current.innerHTML);
        }
      });

      observer.observe(editorRef.current, {
        childList: true,
        subtree: true,
        characterData: true,
      });

      return () => observer.disconnect();
    }, [handleContentChange]);

    // Simple global selection change listener
    useEffect(() => {
      const handleDocumentSelectionChange = () => {
        if (isEditing && editorRef.current) {
          // Small delay to ensure selection is stable
          setTimeout(() => {
            const sel = window.getSelection();
            if (sel && sel.rangeCount > 0) {
              const range = sel.getRangeAt(0);
              const isWithinEditor = editorRef.current?.contains(
                range.commonAncestorContainer
              );
              if (isWithinEditor && !sel.isCollapsed) {
                console.log('✅ Manual selection detected:', sel.toString());
                handleSelectionChange();
              }
            }
          }, 10);
        }
      };

      document.addEventListener(
        'selectionchange',
        handleDocumentSelectionChange
      );
      return () => {
        document.removeEventListener(
          'selectionchange',
          handleDocumentSelectionChange
        );
      };
    }, [isEditing, handleSelectionChange]);

    // Additional mouse and keyboard event listeners for better selection detection
    useEffect(() => {
      if (!editorRef.current || !isEditing) return;

      const element = editorRef.current;

      const handleMouseDown = () => {
        console.log('TextEditor: Mouse down on editor');
      };

      const handleKeyUp = () => {
        console.log('TextEditor: Key up on editor, checking selection');
        setTimeout(() => handleSelectionChange(), 10);
      };

      const handleSelectStart = (e: Event) => {
        console.log('TextEditor: Selection start event detected', e);
      };

      const handleSelectEnd = () => {
        console.log('TextEditor: Selection end event detected');
        setTimeout(() => {
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
            console.log(
              'TextEditor: Valid selection found on selectend:',
              sel.toString()
            );
            handleSelectionChange();
          }
        }, 0);
      };

      element.addEventListener('mousedown', handleMouseDown);
      element.addEventListener('keyup', handleKeyUp);
      element.addEventListener('selectstart', handleSelectStart);

      // Add selectend listener for when selection completes
      if ('onselectend' in element) {
        element.addEventListener('selectend', handleSelectEnd);
      }

      return () => {
        element.removeEventListener('mousedown', handleMouseDown);
        element.removeEventListener('keyup', handleKeyUp);
        element.removeEventListener('selectstart', handleSelectStart);
        if ('onselectend' in element) {
          element.removeEventListener('selectend', handleSelectEnd);
        }
      };
    }, [isEditing, handleSelectionChange]);

    // Cleanup timeouts
    useEffect(() => {
      return () => {
        if (saveTimeoutRef.current) {
          clearTimeout(saveTimeoutRef.current);
        }
      };
    }, []);

    const editorClasses = [
      styles.textEditor,
      className,
      isEditing ? styles.editing : '',
      disabled ? styles.disabled : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div style={{ position: 'relative' }}>
        <div
          ref={editorRef}
          className={editorClasses}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          role='textbox'
          aria-label='Rich text editor'
          aria-multiline='true'
          aria-placeholder={placeholder || finalConfig.placeholder}
          data-testid='text-editor'
          style={{
            userSelect: 'text',
            WebkitUserSelect: 'text',
            MozUserSelect: 'text',
            msUserSelect: 'text',
            cursor: 'text',
            outline: 'none',
            fontSize: '18px',
            lineHeight: '1.6',
            padding: '12px',
            minHeight: '50px',
            border: isEditing ? '2px solid #007bff' : '2px solid transparent',
            borderRadius: '8px',
            background: isEditing ? '#f8f9fa' : 'transparent',
            transition: 'all 0.2s ease',
          }}
          dangerouslySetInnerHTML={{ __html: currentContent }}
        />
      </div>
    );
  }
);

TextEditor.displayName = 'TextEditor';

// Helper function for default format state
function getDefaultFormatState(): FormatState {
  return {
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    textColor: null,
    backgroundColor: null,
    fontSize: null,
    lineHeight: null,
    alignment: 'left',
    listType: 'none',
    listLevel: 0,
    hasLink: false,
  };
}

export default TextEditor;
