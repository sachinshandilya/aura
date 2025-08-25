// Main exports for the Inline Text Editor
export { default as InlineTextEditor } from './InlineTextEditor';
export { default as TextEditor } from './TextEditor';
export { default as FloatingToolbar } from './FloatingToolbar';

// Component exports
export { ToolbarButton } from './components/ToolbarButton';
export { ColorPicker } from './components/ColorPicker';
export { LinkCreator } from './components/LinkCreator';

// Utility exports
export { SelectionManager } from './SelectionManager';
export { CommandManager } from './CommandManager';
export {
  KeyboardShortcutsManager,
  DEFAULT_SHORTCUTS,
} from './KeyboardShortcuts';

// Content sanitization
export {
  sanitizeContent,
  sanitizeText,
  isContentSafe,
} from '../../utils/contentSanitizer';

// Types
export type {
  SelectionState,
  FormatState,
  TextCommand,
  EditorState,
  ToolbarPosition,
  LinkData,
  ColorPalette,
  CommandType,
  EditorChangeEvent,
  SelectionChangeEvent,
  EditorConfig,
} from './types';

export type { ShortcutConfig } from './KeyboardShortcuts';
