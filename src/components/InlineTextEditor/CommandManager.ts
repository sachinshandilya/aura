import type { TextCommand, SelectionState, CommandType } from './types';
import { SelectionManager } from './SelectionManager';

/**
 * Manages text formatting commands with cross-browser compatibility
 */
export class CommandManager {
  public selectionManager: SelectionManager;
  private commands: Map<CommandType, TextCommand>;

  constructor() {
    this.selectionManager = SelectionManager.getInstance();
    this.commands = new Map();
    this.registerCommands();
  }

  /**
   * Execute a command with optional value
   */
  executeCommand(command: CommandType, value?: string): boolean {
    const cmd = this.commands.get(command);
    if (!cmd) {
      console.warn(`Unknown command: ${command}`);
      return false;
    }

    const selection = this.selectionManager.getCurrentSelection();
    if (!selection || !cmd.canExecute(selection)) {
      return false;
    }

    try {
      cmd.execute(selection, value);
      return true;
    } catch (error) {
      console.error(`Failed to execute command ${command}:`, error);
      return false;
    }
  }

  /**
   * Check if a command is currently active
   */
  isCommandActive(command: CommandType): boolean {
    const cmd = this.commands.get(command);
    if (!cmd) return false;

    const selection = this.selectionManager.getCurrentSelection();
    if (!selection) return false;

    return cmd.isActive(selection);
  }

  /**
   * Check if a command can be executed
   */
  canExecuteCommand(command: CommandType): boolean {
    const cmd = this.commands.get(command);
    if (!cmd) return false;

    const selection = this.selectionManager.getCurrentSelection();
    if (!selection) return false;

    return cmd.canExecute(selection);
  }

  /**
   * Register all available commands
   */
  private registerCommands(): void {
    // Basic formatting commands
    this.commands.set('bold', new BoldCommand());
    this.commands.set('italic', new ItalicCommand());
    this.commands.set('underline', new UnderlineCommand());
    this.commands.set('strikethrough', new StrikethroughCommand());

    // Color commands
    this.commands.set('textColor', new TextColorCommand());
    this.commands.set('backgroundColor', new BackgroundColorCommand());

    // Typography commands
    this.commands.set('fontSize', new FontSizeCommand());
    this.commands.set('lineHeight', new LineHeightCommand());

    // Alignment commands
    this.commands.set('alignLeft', new AlignCommand('left'));
    this.commands.set('alignCenter', new AlignCommand('center'));
    this.commands.set('alignRight', new AlignCommand('right'));
    this.commands.set('alignJustify', new AlignCommand('justify'));

    // List commands
    this.commands.set('bulletList', new ListCommand('ul'));
    this.commands.set('numberList', new ListCommand('ol'));
    this.commands.set('indent', new IndentCommand());
    this.commands.set('outdent', new OutdentCommand());

    // Link commands
    this.commands.set('link', new LinkCommand());
    this.commands.set('removeLink', new RemoveLinkCommand());

    // Utility commands
    this.commands.set('removeFormat', new RemoveFormatCommand());
  }
}

/**
 * Base command class
 */
abstract class BaseCommand implements TextCommand {
  abstract execute(selection: SelectionState, value?: string): void;
  abstract isActive(selection: SelectionState): boolean;
  abstract label: string;

  canExecute(selection: SelectionState): boolean {
    return !selection.isCollapsed || this.allowsEmptySelection();
  }

  protected allowsEmptySelection(): boolean {
    return false;
  }

  protected applyStyle(range: Range, property: string, value: string): void {
    if (range.collapsed) return;

    const span = document.createElement('span');
    span.style.setProperty(property, value);

    try {
      span.appendChild(range.extractContents());
      range.insertNode(span);
      range.selectNodeContents(span);
    } catch (error) {
      console.warn('Failed to apply style:', error);
    }
  }

  protected toggleExecCommand(command: string): void {
    try {
      document.execCommand(command, false);
    } catch (error) {
      console.warn(`execCommand failed for ${command}:`, error);
    }
  }

  protected getParentElement(node: Node): Element | null {
    return node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;
  }

  protected hasStyleProperty(
    range: Range,
    property: string,
    value?: string
  ): boolean {
    const element = this.getParentElement(range.startContainer);
    if (!element) return false;

    const styles = window.getComputedStyle(element);
    const currentValue = styles.getPropertyValue(property);

    return value ? currentValue.includes(value) : !!currentValue;
  }
}

/**
 * Bold command
 */
class BoldCommand extends BaseCommand {
  label = 'Bold';

  execute(_selection: SelectionState): void {
    this.toggleExecCommand('bold');
  }

  isActive(selection: SelectionState): boolean {
    try {
      return (
        document.queryCommandState('bold') ||
        this.hasStyleProperty(selection.range!, 'font-weight', '700')
      );
    } catch {
      return false;
    }
  }
}

/**
 * Italic command
 */
class ItalicCommand extends BaseCommand {
  label = 'Italic';

  execute(_selection: SelectionState): void {
    this.toggleExecCommand('italic');
  }

  isActive(selection: SelectionState): boolean {
    try {
      return (
        document.queryCommandState('italic') ||
        this.hasStyleProperty(selection.range!, 'font-style', 'italic')
      );
    } catch {
      return false;
    }
  }
}

/**
 * Underline command
 */
class UnderlineCommand extends BaseCommand {
  label = 'Underline';

  execute(_selection: SelectionState): void {
    this.toggleExecCommand('underline');
  }

  isActive(selection: SelectionState): boolean {
    try {
      return (
        document.queryCommandState('underline') ||
        this.hasStyleProperty(selection.range!, 'text-decoration', 'underline')
      );
    } catch {
      return false;
    }
  }
}

/**
 * Strikethrough command
 */
class StrikethroughCommand extends BaseCommand {
  label = 'Strikethrough';

  execute(selection: SelectionState): void {
    if (!selection.range) return;
    this.applyStyle(selection.range, 'text-decoration', 'line-through');
  }

  isActive(selection: SelectionState): boolean {
    return this.hasStyleProperty(
      selection.range!,
      'text-decoration',
      'line-through'
    );
  }
}

/**
 * Text color command
 */
class TextColorCommand extends BaseCommand {
  label = 'Text Color';

  execute(selection: SelectionState, value?: string): void {
    if (!selection.range || !value) return;
    this.applyStyle(selection.range, 'color', value);
  }

  isActive(selection: SelectionState): boolean {
    const element = this.getParentElement(selection.range!.startContainer);
    if (!element) return false;

    const styles = window.getComputedStyle(element);
    const color = styles.color;
    return color !== 'rgb(0, 0, 0)' && color !== '#000000' && color !== 'black';
  }
}

/**
 * Background color command
 */
class BackgroundColorCommand extends BaseCommand {
  label = 'Background Color';

  execute(selection: SelectionState, value?: string): void {
    if (!selection.range || !value) return;
    this.applyStyle(selection.range, 'background-color', value);
  }

  isActive(selection: SelectionState): boolean {
    return this.hasStyleProperty(selection.range!, 'background-color');
  }
}

/**
 * Font size command
 */
class FontSizeCommand extends BaseCommand {
  label = 'Font Size';

  execute(selection: SelectionState, value?: string): void {
    if (!selection.range || !value) return;
    this.applyStyle(selection.range, 'font-size', `${value}px`);
  }

  isActive(selection: SelectionState): boolean {
    return this.hasStyleProperty(selection.range!, 'font-size');
  }
}

/**
 * Line height command
 */
class LineHeightCommand extends BaseCommand {
  label = 'Line Height';

  execute(selection: SelectionState, value?: string): void {
    if (!selection.range || !value) return;
    this.applyStyle(selection.range, 'line-height', value);
  }

  isActive(selection: SelectionState): boolean {
    return this.hasStyleProperty(selection.range!, 'line-height');
  }
}

/**
 * Text alignment command
 */
class AlignCommand extends BaseCommand {
  label: string;
  private alignment: string;

  constructor(alignment: 'left' | 'center' | 'right' | 'justify') {
    super();
    this.alignment = alignment;
    this.label = `Align ${alignment.charAt(0).toUpperCase() + alignment.slice(1)}`;
  }

  execute(selection: SelectionState): void {
    const element = this.getBlockElement(selection.range!);
    if (element) {
      (element as HTMLElement).style.textAlign = this.alignment;
    }
  }

  isActive(selection: SelectionState): boolean {
    const element = this.getBlockElement(selection.range!);
    if (!element) return this.alignment === 'left'; // Default alignment

    const styles = window.getComputedStyle(element);
    return styles.textAlign === this.alignment;
  }

  protected allowsEmptySelection(): boolean {
    return true;
  }

  private getBlockElement(range: Range): Element | null {
    let element = this.getParentElement(range.startContainer);

    while (element) {
      const display = window.getComputedStyle(element).display;
      if (display === 'block' || display === 'flex' || display === 'grid') {
        return element;
      }
      element = element.parentElement;
    }

    return null;
  }
}

/**
 * List command
 */
class ListCommand extends BaseCommand {
  label: string;
  private listType: string;

  constructor(listType: 'ul' | 'ol') {
    super();
    this.listType = listType;
    this.label = listType === 'ul' ? 'Bullet List' : 'Numbered List';
  }

  execute(_selection: SelectionState): void {
    const command =
      this.listType === 'ul' ? 'insertUnorderedList' : 'insertOrderedList';
    this.toggleExecCommand(command);
  }

  isActive(selection: SelectionState): boolean {
    const element = this.getParentElement(selection.range!.startContainer);
    const listItem = element?.closest('li');
    if (!listItem) return false;

    const list = listItem.parentElement;
    return list?.tagName.toLowerCase() === this.listType;
  }

  protected allowsEmptySelection(): boolean {
    return true;
  }
}

/**
 * Indent command
 */
class IndentCommand extends BaseCommand {
  label = 'Indent';

  execute(_selection: SelectionState): void {
    this.toggleExecCommand('indent');
  }

  isActive(_selection: SelectionState): boolean {
    return false; // Indent is an action, not a toggle state
  }

  protected allowsEmptySelection(): boolean {
    return true;
  }

  canExecute(selection: SelectionState): boolean {
    const element = this.getParentElement(selection.range!.startContainer);
    return !!element?.closest('li'); // Can only indent list items
  }
}

/**
 * Outdent command
 */
class OutdentCommand extends BaseCommand {
  label = 'Outdent';

  execute(_selection: SelectionState): void {
    this.toggleExecCommand('outdent');
  }

  isActive(_selection: SelectionState): boolean {
    return false; // Outdent is an action, not a toggle state
  }

  protected allowsEmptySelection(): boolean {
    return true;
  }

  canExecute(selection: SelectionState): boolean {
    const element = this.getParentElement(selection.range!.startContainer);
    const listItem = element?.closest('li');
    if (!listItem) return false;

    // Can outdent if the list is nested
    const list = listItem.parentElement;
    const parentListItem = list?.parentElement?.closest('li');
    return !!parentListItem;
  }
}

/**
 * Link command (placeholder - actual implementation handled by LinkCreator)
 */
class LinkCommand extends BaseCommand {
  label = 'Insert Link';

  execute(_selection: SelectionState, _value?: string): void {
    // This is handled by the LinkCreator component
    // The actual link creation is done through the onLinkCreate callback
  }

  isActive(selection: SelectionState): boolean {
    const element = this.getParentElement(selection.range!.startContainer);
    return !!element?.closest('a');
  }

  canExecute(_selection: SelectionState): boolean {
    return true; // Links can be created with or without selection
  }

  protected allowsEmptySelection(): boolean {
    return true;
  }
}

/**
 * Remove link command
 */
class RemoveLinkCommand extends BaseCommand {
  label = 'Remove Link';

  execute(_selection: SelectionState): void {
    this.toggleExecCommand('unlink');
  }

  isActive(_selection: SelectionState): boolean {
    return false; // This is an action, not a toggle state
  }

  canExecute(selection: SelectionState): boolean {
    const element = this.getParentElement(selection.range!.startContainer);
    return !!element?.closest('a');
  }

  protected allowsEmptySelection(): boolean {
    return true;
  }
}

/**
 * Remove format command
 */
class RemoveFormatCommand extends BaseCommand {
  label = 'Remove Formatting';

  execute(selection: SelectionState): void {
    this.toggleExecCommand('removeFormat');

    // Also remove custom styles
    if (selection.range && !selection.range.collapsed) {
      const span = document.createElement('span');
      span.appendChild(selection.range.extractContents());

      // Remove all style attributes from child elements
      const styledElements = span.querySelectorAll('[style]');
      styledElements.forEach(el => el.removeAttribute('style'));

      selection.range.insertNode(span);
      selection.range.selectNodeContents(span);

      // Unwrap the span
      const parent = span.parentNode;
      if (parent) {
        while (span.firstChild) {
          parent.insertBefore(span.firstChild, span);
        }
        parent.removeChild(span);
      }
    }
  }

  isActive(_selection: SelectionState): boolean {
    return false; // This is an action, not a toggle state
  }

  canExecute(selection: SelectionState): boolean {
    return !selection.isCollapsed;
  }
}
