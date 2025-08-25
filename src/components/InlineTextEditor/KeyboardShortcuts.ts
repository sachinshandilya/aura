import type { CommandType } from './types';

/**
 * Keyboard shortcuts configuration and handling
 */
export interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
  command: CommandType;
  description: string;
}

/**
 * Default keyboard shortcuts
 */
export const DEFAULT_SHORTCUTS: ShortcutConfig[] = [
  // Basic formatting
  {
    key: 'b',
    ctrl: true,
    meta: true,
    command: 'bold',
    description: 'Bold',
  },
  {
    key: 'i',
    ctrl: true,
    meta: true,
    command: 'italic',
    description: 'Italic',
  },
  {
    key: 'u',
    ctrl: true,
    meta: true,
    command: 'underline',
    description: 'Underline',
  },

  // Link creation
  {
    key: 'k',
    ctrl: true,
    meta: true,
    command: 'link',
    description: 'Insert Link',
  },

  // List management
  {
    key: 'Tab',
    command: 'indent',
    description: 'Indent List Item',
  },
  {
    key: 'Tab',
    shift: true,
    command: 'outdent',
    description: 'Outdent List Item',
  },

  // Alignment (with modifier keys to avoid conflicts)
  {
    key: 'l',
    ctrl: true,
    meta: true,
    shift: true,
    command: 'alignLeft',
    description: 'Align Left',
  },
  {
    key: 'e',
    ctrl: true,
    meta: true,
    shift: true,
    command: 'alignCenter',
    description: 'Align Center',
  },
  {
    key: 'r',
    ctrl: true,
    meta: true,
    shift: true,
    command: 'alignRight',
    description: 'Align Right',
  },

  // Remove formatting
  {
    key: '\\',
    ctrl: true,
    meta: true,
    command: 'removeFormat',
    description: 'Remove Formatting',
  },
];

/**
 * Keyboard shortcuts manager
 */
export class KeyboardShortcutsManager {
  private shortcuts: Map<string, ShortcutConfig>;
  private onCommand: (command: CommandType, value?: string) => void;
  private onSpecialKey: (key: string, event: KeyboardEvent) => void;

  constructor(
    onCommand: (command: CommandType, value?: string) => void,
    onSpecialKey: (key: string, event: KeyboardEvent) => void,
    customShortcuts: ShortcutConfig[] = []
  ) {
    this.onCommand = onCommand;
    this.onSpecialKey = onSpecialKey;
    this.shortcuts = new Map();

    this.registerShortcuts([...DEFAULT_SHORTCUTS, ...customShortcuts]);
  }

  /**
   * Handle keyboard events
   */
  handleKeyDown(event: KeyboardEvent): boolean {
    const { key, ctrlKey, metaKey, shiftKey, altKey } = event;

    // Handle special keys first
    if (this.handleSpecialKeys(key, event)) {
      return true;
    }

    // Generate shortcut key
    const shortcutKey = this.generateShortcutKey(
      key,
      ctrlKey,
      metaKey,
      shiftKey,
      altKey
    );
    const shortcut = this.shortcuts.get(shortcutKey);

    if (shortcut) {
      event.preventDefault();
      this.onCommand(shortcut.command);
      return true;
    }

    return false;
  }

  /**
   * Handle special keys that don't map to commands
   */
  private handleSpecialKeys(key: string, event: KeyboardEvent): boolean {
    switch (key) {
      case 'Escape':
        this.onSpecialKey('escape', event);
        return true;

      case 'Enter':
        return this.handleEnterKey(event);

      case 'Backspace':
      case 'Delete':
        return this.handleDeleteKey(key, event);

      default:
        return false;
    }
  }

  /**
   * Handle Enter key for smart list continuation
   */
  private handleEnterKey(event: KeyboardEvent): boolean {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return false;

    const range = selection.getRangeAt(0);
    const element = this.getParentElement(range.startContainer);
    const listItem = element?.closest('li');

    if (listItem) {
      // Check if the list item is empty
      const text = listItem.textContent?.trim();

      if (!text) {
        // Empty list item - exit the list
        event.preventDefault();
        this.onCommand('outdent');
        return true;
      } else {
        // Non-empty list item - let browser handle normal list continuation
        return false;
      }
    }

    return false;
  }

  /**
   * Handle delete keys for smart list management
   */
  private handleDeleteKey(key: string, event: KeyboardEvent): boolean {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return false;

    const range = selection.getRangeAt(0);
    const element = this.getParentElement(range.startContainer);
    const listItem = element?.closest('li');

    if (listItem && range.startOffset === 0) {
      // At the beginning of a list item
      if (key === 'Backspace') {
        const text = listItem.textContent?.trim();

        if (!text) {
          // Empty list item - remove it
          event.preventDefault();
          this.onCommand('outdent');
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Register shortcuts
   */
  private registerShortcuts(shortcuts: ShortcutConfig[]): void {
    shortcuts.forEach(shortcut => {
      const key = this.generateShortcutKey(
        shortcut.key,
        shortcut.ctrl || false,
        shortcut.meta || false,
        shortcut.shift || false,
        shortcut.alt || false
      );
      this.shortcuts.set(key, shortcut);
    });
  }

  /**
   * Generate a unique key for the shortcut
   */
  private generateShortcutKey(
    key: string,
    ctrl: boolean,
    meta: boolean,
    shift: boolean,
    alt: boolean
  ): string {
    const modifiers: string[] = [];

    if (ctrl) modifiers.push('ctrl');
    if (meta) modifiers.push('meta');
    if (shift) modifiers.push('shift');
    if (alt) modifiers.push('alt');

    return `${modifiers.join('+')}_${key.toLowerCase()}`;
  }

  /**
   * Get parent element from node
   */
  private getParentElement(node: Node): Element | null {
    return node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;
  }

  /**
   * Get formatted shortcut display string
   */
  static getShortcutDisplay(shortcut: ShortcutConfig): string {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const modifiers: string[] = [];

    if (shortcut.ctrl && !isMac) modifiers.push('Ctrl');
    if (shortcut.meta && isMac) modifiers.push('⌘');
    if (shortcut.ctrl && isMac) modifiers.push('⌃');
    if (shortcut.alt) modifiers.push(isMac ? '⌥' : 'Alt');
    if (shortcut.shift) modifiers.push(isMac ? '⇧' : 'Shift');

    const key = shortcut.key === ' ' ? 'Space' : shortcut.key;
    modifiers.push(key);

    return modifiers.join(isMac ? '' : '+');
  }

  /**
   * Get all registered shortcuts
   */
  getShortcuts(): ShortcutConfig[] {
    return Array.from(this.shortcuts.values());
  }

  /**
   * Get shortcut for a specific command
   */
  getShortcutForCommand(command: CommandType): ShortcutConfig | undefined {
    return Array.from(this.shortcuts.values()).find(
      shortcut => shortcut.command === command
    );
  }

  /**
   * Add or update a shortcut
   */
  addShortcut(shortcut: ShortcutConfig): void {
    const key = this.generateShortcutKey(
      shortcut.key,
      shortcut.ctrl || false,
      shortcut.meta || false,
      shortcut.shift || false,
      shortcut.alt || false
    );
    this.shortcuts.set(key, shortcut);
  }

  /**
   * Remove a shortcut
   */
  removeShortcut(
    key: string,
    modifiers: Partial<
      Pick<ShortcutConfig, 'ctrl' | 'meta' | 'shift' | 'alt'>
    > = {}
  ): void {
    const shortcutKey = this.generateShortcutKey(
      key,
      modifiers.ctrl || false,
      modifiers.meta || false,
      modifiers.shift || false,
      modifiers.alt || false
    );
    this.shortcuts.delete(shortcutKey);
  }

  /**
   * Clear all shortcuts
   */
  clearShortcuts(): void {
    this.shortcuts.clear();
  }

  /**
   * Reset to default shortcuts
   */
  resetToDefaults(): void {
    this.clearShortcuts();
    this.registerShortcuts(DEFAULT_SHORTCUTS);
  }
}
