// Core types for the inline text editor

export interface SelectionState {
  startOffset: number;
  endOffset: number;
  selectedText: string;
  isCollapsed: boolean;
  containerElement: Node | null;
  range: Range | null;
}

export interface TextCommand {
  execute(selection: SelectionState, value?: string): void;
  isActive(selection: SelectionState): boolean;
  canExecute(selection: SelectionState): boolean;
  shortcut?: string;
  icon?: React.ReactNode;
  label: string;
}

export interface EditorState {
  content: string;
  isEditing: boolean;
  selection: SelectionState | null;
  lastSaved: number;
}

export interface FormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  textColor: string | null;
  backgroundColor: string | null;
  fontSize: number | null;
  lineHeight: number | null;
  alignment: 'left' | 'center' | 'right' | 'justify';
  listType: 'none' | 'bullet' | 'number';
  listLevel: number;
  hasLink: boolean;
}

export interface ToolbarPosition {
  top: number;
  left: number;
  visible: boolean;
}

export interface LinkData {
  url: string;
  text: string;
  title?: string;
  target?: '_blank' | '_self';
}

export interface ColorPalette {
  textColors: string[];
  backgroundColors: string[];
  customColor?: string;
}

// Command types
export type CommandType =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'textColor'
  | 'backgroundColor'
  | 'fontSize'
  | 'lineHeight'
  | 'alignLeft'
  | 'alignCenter'
  | 'alignRight'
  | 'alignJustify'
  | 'bulletList'
  | 'numberList'
  | 'indent'
  | 'outdent'
  | 'link'
  | 'removeLink'
  | 'removeFormat';

// Events
export interface EditorChangeEvent {
  content: string;
  selection: SelectionState | null;
  formatState: FormatState;
}

export interface SelectionChangeEvent {
  selection: SelectionState | null;
  formatState: FormatState;
}

// Configuration
export interface EditorConfig {
  placeholder?: string;
  maxLength?: number;
  allowedFormats?: CommandType[];
  linkTarget?: '_blank' | '_self';
  sanitize?: boolean;
  autoSave?: boolean;
  autoSaveDelay?: number;
  shortcuts?: boolean;
  accessibility?: boolean;
}
