# Task 008: Custom Inline Text Editor

## Overview
Build a comprehensive custom rich text editor using native contentEditable and Selection API, with floating toolbar and extensive formatting capabilities.

## Objectives
- Create custom inline text editor without external libraries
- Implement floating toolbar with 12+ formatting options
- Support partial text selection and range formatting
- Build inline link creation system
- Ensure cross-browser compatibility and accessibility

## Prerequisites
- Task 001 completed (Project setup)
- Task 002 completed (Redux store)
- Task 003 completed (Component palette)
- Task 004 completed (Canvas layout)
- Task 005 completed (Native drag-drop)
- Task 006 completed (Properties panel)
- Task 007 completed (Component nesting)

## Implementation Steps

### 1. Create Text Editor Core

Create `src/components/InlineTextEditor/TextEditor.tsx`:

#### Core Features:
- ContentEditable wrapper component
- Selection state management
- Cursor position tracking
- Text change detection and debouncing
- Undo/redo integration with main history

#### Browser Compatibility:
- Cross-browser Selection API handling
- Firefox, Chrome, Safari, Edge support
- Mobile webkit compatibility
- Fallback for unsupported features

### 2. Build Selection Management System

Create `src/components/InlineTextEditor/SelectionManager.ts`:

#### Selection Features:
- Range preservation across operations
- Character-level selection precision
- Word-level selection expansion
- Selection boundary detection
- Multi-range selection handling

#### Selection Utilities:
```typescript
interface SelectionState {
  startOffset: number;
  endOffset: number;
  selectedText: string;
  isCollapsed: boolean;
  containerElement: Node;
}
```

### 3. Create Floating Toolbar

Create `src/components/InlineTextEditor/FloatingToolbar.tsx`:

#### Positioning System:
- Dynamic positioning relative to selection
- Viewport boundary detection
- Collision avoidance with editor panels
- Smooth show/hide animations
- Responsive positioning for mobile

#### Toolbar Features:
- 12+ formatting buttons
- Toggle states for active formats
- Keyboard shortcuts display
- Accessibility compliance
- Touch-friendly button sizing

### 4. Implement Formatting Commands

Create `src/components/InlineTextEditor/commands/`:

#### Text Style Commands:
- **Bold** (Ctrl+B): `execCommand('bold')`
- **Italic** (Ctrl+I): `execCommand('italic')`
- **Underline** (Ctrl+U): `execCommand('underline')`
- **Strikethrough**: Custom implementation
- **Text Color**: Custom color application
- **Background Color**: Custom highlight application

#### Typography Commands:
- **Font Size**: Custom size application
- **Line Height**: Custom line spacing
- **Text Alignment**: Left, Center, Right, Justify

#### List Commands:
- **Bulleted Lists**: `execCommand('insertUnorderedList')`
- **Numbered Lists**: `execCommand('insertOrderedList')`
- **List indentation**: Custom implementation

#### Link Commands:
- **Insert Link**: Inline URL input with validation
- **Remove Link**: `execCommand('unlink')`
- **Edit Link**: Inline URL editing

### 5. Build Custom Command System

Create `src/components/InlineTextEditor/CommandManager.ts`:

#### Command Interface:
```typescript
interface TextCommand {
  execute(selection: SelectionState, value?: string): void;
  isActive(selection: SelectionState): boolean;
  canExecute(selection: SelectionState): boolean;
}
```

#### Command Implementation:
- Custom command execution
- State management for toggleable commands
- Undo/redo integration
- Cross-browser compatibility handling

### 6. Implement Link Creation System

Create `src/components/InlineTextEditor/LinkCreator.tsx`:

#### Inline Link Features:
- Popup input field for URL entry
- Real-time link validation
- Auto-protocol detection (http/https)
- Link preview tooltip
- Link editing and removal

#### Link Workflow:
1. Select text or position cursor
2. Click link button or use Ctrl+K
3. Inline input appears near selection
4. Enter URL and press Enter
5. Link is created without modal dialogs

### 7. Create Color Picker Integration

Create `src/components/InlineTextEditor/ColorPicker.tsx`:

#### Color Selection:
- Inline color picker for text color
- Background color/highlight picker
- Predefined color palette
- Custom color input (hex)
- Color removal option

#### Color Application:
- Apply to selected text ranges
- Real-time color preview
- Color persistence in exported HTML
- Accessibility contrast checking

### 8. Build List Management System

Create `src/components/InlineTextEditor/ListManager.ts`:

#### List Features:
- Nested list support (up to 3 levels)
- List type conversion (bullet ↔ number)
- Smart indentation and outdentation
- List merging and splitting
- Keyboard navigation (Tab/Shift+Tab)

### 9. Implement Keyboard Shortcuts

Create `src/components/InlineTextEditor/KeyboardShortcuts.ts`:

#### Supported Shortcuts:
- **Ctrl+B**: Bold
- **Ctrl+I**: Italic
- **Ctrl+U**: Underline
- **Ctrl+K**: Insert Link
- **Ctrl+Z**: Undo
- **Ctrl+Y**: Redo
- **Tab**: Increase list indentation
- **Shift+Tab**: Decrease list indentation
- **Enter**: Smart list continuation
- **Escape**: Exit editor

### 10. Add Content Sanitization

Create `src/utils/contentSanitizer.ts`:

#### Sanitization Features:
- HTML sanitization for security
- Style preservation for formatting
- Malicious script removal
- Whitelist-based tag filtering
- Attribute sanitization

### 11. Implement Accessibility Features

Create comprehensive accessibility support:

#### A11y Features:
- ARIA labels for all toolbar buttons
- Keyboard navigation through toolbar
- Screen reader announcements for formatting changes
- Focus management between editor and toolbar
- High contrast mode support
- Voice control compatibility

### 12. Connect to Redux Store

Integrate editor with Redux:

#### State Integration:
- Real-time content updates to Redux
- Debounced save operations (100ms)
- Undo/redo integration with main history
- Content persistence across component selections
- Error handling and recovery

## Deliverables
- ✅ Custom contentEditable-based text editor
- ✅ Floating toolbar with 12+ formatting options
- ✅ Partial text selection and range formatting
- ✅ Inline link creation without modals
- ✅ Cross-browser Selection API implementation
- ✅ Comprehensive keyboard shortcuts
- ✅ List management with nesting
- ✅ Color picker integration
- ✅ Content sanitization for security
- ✅ Full accessibility compliance
- ✅ Redux integration with real-time updates

## Acceptance Criteria
1. Text editor activates when text components are selected
2. Floating toolbar appears positioned near text selection
3. All 12+ formatting options work correctly
4. Partial text selection applies formatting to ranges only
5. Link creation works inline without opening modals
6. Keyboard shortcuts function across all browsers
7. Lists support proper nesting and indentation
8. Color picking works for text and background
9. Content is properly sanitized for security
10. Accessibility audit passes WCAG 2.1 AA
11. Real-time updates sync with Redux store
12. Editor works on text and textarea components

## Dependencies
- Task 001: Project Setup
- Task 002: Redux Store Setup
- Task 003: Component Palette
- Task 004: Canvas Layout
- Task 005: Native Drag-Drop
- Task 006: Properties Panel
- Task 007: Component Nesting

## Next Tasks
- 009-undo-redo-system
- 010-auto-save-indexeddb

## Technical Notes
- Use Selection API for all text manipulation
- Implement proper Range handling for cross-browser support
- Use MutationObserver for content change detection
- Avoid execCommand where possible due to deprecation
- Implement custom solutions for better control
- Handle contentEditable quirks across browsers
- Use CSS containment for performance
- Implement proper cleanup for event listeners

## Formatting Specifications
- **Bold**: `font-weight: 700`
- **Italic**: `font-style: italic`
- **Underline**: `text-decoration: underline`
- **Strikethrough**: `text-decoration: line-through`
- **Font sizes**: 8px - 72px range
- **Line height**: 1.0 - 3.0 range
- **Colors**: Hex format with alpha support
- **Lists**: Standard HTML ul/ol with proper nesting
- **Links**: Standard anchor tags with href validation

## Browser Support Requirements
- Chrome 90+: Full feature support
- Firefox 88+: Full feature support with polyfills
- Safari 14+: WebKit-specific handling
- Edge 90+: Chromium-based full support
- Graceful degradation for older browsers
- Mobile webkit compatibility for preview mode

