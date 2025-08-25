import React, {
  useRef,
  useCallback,
  useState,
  useEffect,
  useMemo,
} from 'react';

import TextEditor, { type TextEditorRef } from './TextEditor';

import { CommandManager } from './CommandManager';
import { KeyboardShortcutsManager } from './KeyboardShortcuts';
import type {
  SelectionState,
  FormatState,
  EditorConfig,
  CommandType,
  EditorChangeEvent,
  SelectionChangeEvent,
} from './types';
import styles from './InlineTextEditor.module.css';

interface InlineTextEditorProps {
  content: string;
  componentId: string;
  componentType: 'Text' | 'TextArea';
  isActive: boolean;
  onActivate?: () => void;
  onDeactivate?: () => void;
  config?: Partial<EditorConfig>;
  className?: string;
}

export const InlineTextEditor: React.FC<InlineTextEditorProps> = ({
  content,
  componentId,
  componentType,
  isActive,
  onActivate,
  onDeactivate,
  config,
  className = '',
}) => {
  const editorRef = useRef<TextEditorRef>(null);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [formatState, setFormatState] = useState<FormatState>({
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
  });
  const [showFloatingToolbar, setShowFloatingToolbar] = useState(false);
  const [fullTextSelected, setFullTextSelected] = useState(false);

  // Initialize managers
  const commandManager = useMemo(() => new CommandManager(), []);

  const keyboardManager = useMemo(
    () =>
      new KeyboardShortcutsManager(
        (command, value) => handleCommand(command, value),
        (key, event) => handleSpecialKey(key, event)
      ),
    []
  );

  // Handle command execution
  const handleCommand = useCallback(
    (command: CommandType, value?: string) => {
      if (!isActive) return;

      // Special handling for link command
      if (command === 'link') {
        // This will be handled by the FloatingToolbar's LinkCreator
        return;
      }

      const success = commandManager.executeCommand(command, value);
      if (success) {
        // Update selection and format state after command execution
        setTimeout(() => {
          if (editorRef.current) {
            if (fullTextSelected) {
              // If we had full text selected, reselect all text after formatting
              editorRef.current.selectAll();
              const newSelection = editorRef.current.getSelection();
              setSelection(newSelection);

              if (newSelection) {
                const newFormatState =
                  commandManager.selectionManager.getFormatState(newSelection);
                setFormatState(newFormatState);
              }
            } else {
              // Normal behavior for partial text selection
              const newSelection = editorRef.current.getSelection();
              setSelection(newSelection);

              if (newSelection) {
                const newFormatState =
                  commandManager.selectionManager.getFormatState(newSelection);
                setFormatState(newFormatState);
              }
            }
          }
        }, 0);
      }
    },
    [isActive, commandManager, fullTextSelected]
  );

  // Handle special keys
  const handleSpecialKey = useCallback(
    (key: string, _event: KeyboardEvent) => {
      switch (key) {
        case 'escape':
          if (onDeactivate) {
            onDeactivate();
          }
          break;
      }
    },
    [onDeactivate]
  );

  // Handle content changes
  const handleContentChange = useCallback((_event: EditorChangeEvent) => {
    // Content is already updated via the TextEditor's auto-save
    // We just need to handle any additional logic here
  }, []);

  // Handle selection changes
  const handleSelectionChange = useCallback((event: SelectionChangeEvent) => {
    setSelection(event.selection);
    setFormatState(event.formatState);

    // Reset fullTextSelected if user manually changes selection
    if (event.selection && !event.selection.isCollapsed) {
      // Check if the selection covers the full text
      const editorElement = editorRef.current;
      if (editorElement) {
        const fullContent = editorElement.getContent();
        const isFullSelection =
          event.selection.selectedText.length ===
          fullContent.replace(/<[^>]*>/g, '').length;
        setFullTextSelected(isFullSelection);
      }
    } else {
      setFullTextSelected(false);
    }
  }, []);

  // Handle editor focus
  const handleEditorFocus = useCallback(() => {
    if (onActivate) {
      onActivate();
    }
  }, [onActivate]);

  // Handle editor blur
  const handleEditorBlur = useCallback(() => {
    // Don't immediately deactivate - user might be interacting with toolbar
    setTimeout(() => {
      const activeElement = document.activeElement;
      const isToolbarElement = activeElement?.closest(
        '[data-floating-toolbar]'
      );

      if (!isToolbarElement && onDeactivate) {
        // Force save content before deactivating
        if (editorRef.current) {
          editorRef.current.forceSave();
        }
        onDeactivate();
      }
    }, 100);
  }, [onDeactivate]);

  // Force save when component becomes inactive
  useEffect(() => {
    return () => {
      // Cleanup: force save when component unmounts or becomes inactive
      if (editorRef.current) {
        editorRef.current.forceSave();
      }
    };
  }, [isActive]);

  // Set up keyboard event handlers
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      keyboardManager.handleKeyDown(event);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isActive, keyboardManager]);

  // Set up accessibility announcements
  useEffect(() => {
    if (!isActive || !selection) return;

    // Announce formatting changes to screen readers
    const announceFormatChange = () => {
      const activeFormats: string[] = [];

      if (formatState.bold) activeFormats.push('bold');
      if (formatState.italic) activeFormats.push('italic');
      if (formatState.underline) activeFormats.push('underline');
      if (formatState.strikethrough) activeFormats.push('strikethrough');
      if (formatState.hasLink) activeFormats.push('linked');
      if (formatState.listType !== 'none') {
        activeFormats.push(
          formatState.listType === 'bullet' ? 'bulleted list' : 'numbered list'
        );
      }

      if (activeFormats.length > 0) {
        const announcement = `Text formatting: ${activeFormats.join(', ')}`;

        // Create a temporary element for screen reader announcement
        const announcer = document.createElement('div');
        announcer.setAttribute('aria-live', 'polite');
        announcer.setAttribute('aria-atomic', 'true');
        announcer.style.position = 'absolute';
        announcer.style.left = '-10000px';
        announcer.style.width = '1px';
        announcer.style.height = '1px';
        announcer.style.overflow = 'hidden';

        document.body.appendChild(announcer);
        announcer.textContent = announcement;

        setTimeout(() => {
          document.body.removeChild(announcer);
        }, 1000);
      }
    };

    // Debounce announcements
    const timeoutId = setTimeout(announceFormatChange, 500);
    return () => clearTimeout(timeoutId);
  }, [isActive, selection, formatState]);

  const editorClasses = [
    styles.inlineTextEditor,
    className,
    isActive ? styles.active : '',
    componentType === 'TextArea' ? styles.textArea : styles.text,
  ]
    .filter(Boolean)
    .join(' ');

  const showToolbar = isActive && selection && !selection.isCollapsed;

  console.log('InlineTextEditor render:', {
    componentId,
    isActive,
    disabled: !isActive,
    content: content.substring(0, 50),
    selection: selection
      ? `collapsed: ${selection.isCollapsed}, text: "${selection.selectedText}"`
      : 'null',
    showToolbar,
    showToolbarDetails: {
      isActive,
      hasSelection: !!selection,
      isCollapsed: selection?.isCollapsed,
    },
  });

  return (
    <div
      className={editorClasses}
      role='application'
      aria-label='Rich text editor'
      data-testid='inline-text-editor'
      style={{ border: isActive ? '2px solid blue' : '1px solid gray' }}
    >
      <TextEditor
        ref={editorRef}
        content={content}
        componentId={componentId}
        config={config}
        onContentChange={handleContentChange}
        onSelectionChange={handleSelectionChange}
        onFocus={handleEditorFocus}
        onBlur={handleEditorBlur}
        disabled={!isActive}
        className={styles.editor}
      />

      {/* Debug info */}
      {isActive && (
        <button
          style={{
            position: 'absolute',
            top: '-35px',
            right: '0',
            padding: '4px 8px',
            background: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '11px',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            zIndex: 1000,
          }}
          onClick={() => {
            // Select all text when format button is clicked
            if (editorRef.current) {
              editorRef.current.selectAll();
              setFullTextSelected(true);
            }
            const newToolbarState = !showFloatingToolbar;
            setShowFloatingToolbar(newToolbarState);

            // Reset fullTextSelected when toolbar is closed
            if (!newToolbarState) {
              setFullTextSelected(false);
            }
          }}
        >
          {showFloatingToolbar ? '🔧 Hide Toolbar' : '🔧 Format'}
        </button>
      )}

      {/* Conditional floating toolbar */}
      {isActive && showFloatingToolbar && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            background: 'white',
            border: '2px solid #007bff',
            padding: '12px',
            borderRadius: '8px',
            zIndex: 10000,
            fontSize: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            maxWidth: '300px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <div style={{ fontWeight: 'bold', color: '#007bff' }}>
              📝 Rich Text Toolbar
            </div>
            <button
              style={{
                background: 'none',
                border: 'none',
                fontSize: '16px',
                cursor: 'pointer',
                padding: '0',
                color: '#666',
              }}
              onClick={() => {
                setShowFloatingToolbar(false);
                setFullTextSelected(false);
              }}
            >
              ✕
            </button>
          </div>
          {selection && (
            <div
              style={{ marginBottom: '8px', fontSize: '11px', color: '#666' }}
            >
              Selected: "{selection.selectedText}"
            </div>
          )}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '4px',
            }}
          >
            <button
              style={{
                padding: '6px 8px',
                background: selection ? '#007bff' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: selection ? 'pointer' : 'not-allowed',
              }}
              onMouseDown={e => {
                e.preventDefault();
                if (selection) handleCommand('bold');
              }}
              disabled={!selection}
            >
              <strong>B</strong> Bold
            </button>
            <button
              style={{
                padding: '6px 8px',
                background: selection ? '#28a745' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: selection ? 'pointer' : 'not-allowed',
              }}
              onMouseDown={e => {
                e.preventDefault();
                if (selection) handleCommand('italic');
              }}
              disabled={!selection}
            >
              <em>I</em> Italic
            </button>
            <button
              style={{
                padding: '6px 8px',
                background: selection ? '#ffc107' : '#ccc',
                color: selection ? 'black' : 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: selection ? 'pointer' : 'not-allowed',
              }}
              onMouseDown={e => {
                e.preventDefault();
                if (selection) handleCommand('underline');
              }}
              disabled={!selection}
            >
              <u>U</u> Under
            </button>
            <button
              style={{
                padding: '6px 8px',
                background: selection ? '#dc3545' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: selection ? 'pointer' : 'not-allowed',
              }}
              onMouseDown={e => {
                e.preventDefault();
                if (selection) handleCommand('strikethrough');
              }}
              disabled={!selection}
            >
              <s>S</s> Strike
            </button>
            <button
              style={{
                padding: '6px 8px',
                background: selection ? '#6f42c1' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: selection ? 'pointer' : 'not-allowed',
              }}
              onMouseDown={e => {
                e.preventDefault();
                if (selection) handleCommand('strikethrough');
              }}
              disabled={!selection}
            >
              &lt;/&gt; Code
            </button>
            <button
              style={{
                padding: '6px 8px',
                background: selection ? '#17a2b8' : '#ccc',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: selection ? 'pointer' : 'not-allowed',
              }}
              onMouseDown={e => {
                e.preventDefault();
                if (selection) handleCommand('bold');
              }}
              disabled={!selection}
            >
              🖍️ Mark
            </button>
          </div>
        </div>
      )}

      {/* Screen reader instructions */}
      <div className={styles.srInstructions}>
        <div aria-live='polite' id={`editor-instructions-${componentId}`}>
          {isActive && (
            <span>
              Rich text editor active. Use keyboard shortcuts for formatting.
              Press Escape to exit editor.
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default InlineTextEditor;
