import type { SelectionState, FormatState } from './types';

/**
 * Cross-browser selection management utility
 * Handles range preservation, character-level precision, and format detection
 */
export class SelectionManager {
  private static instance: SelectionManager | null = null;
  private savedSelection: SelectionState | null = null;

  static getInstance(): SelectionManager {
    if (!SelectionManager.instance) {
      SelectionManager.instance = new SelectionManager();
    }
    return SelectionManager.instance;
  }

  /**
   * Get current selection state from the DOM
   */
  getCurrentSelection(container?: HTMLElement): SelectionState | null {
    console.log(
      'SelectionManager: Getting current selection, container:',
      container
    );

    const selection = window.getSelection();
    console.log('SelectionManager: Window selection:', {
      selection,
      type: selection?.type,
      rangeCount: selection?.rangeCount,
      isCollapsed: selection?.isCollapsed,
      anchorNode: selection?.anchorNode,
      focusNode: selection?.focusNode,
      toString: selection?.toString(),
    });

    if (!selection || selection.rangeCount === 0) {
      console.log('SelectionManager: No selection or no ranges', {
        hasSelection: !!selection,
        rangeCount: selection?.rangeCount,
        type: selection?.type,
        baseNode: (selection as any)?.baseNode,
        extentNode: (selection as any)?.extentNode,
      });
      return null;
    }

    const range = selection.getRangeAt(0);
    console.log(
      'SelectionManager: Range:',
      range,
      'collapsed:',
      range.collapsed,
      'text:',
      range.toString()
    );

    // Ensure selection is within the specified container
    if (container && !this.isSelectionWithinContainer(range, container)) {
      console.log('SelectionManager: Selection not within container');
      return null;
    }

    const containerElement = container || range.commonAncestorContainer;
    const selectedText = range.toString();

    const result = {
      startOffset: range.startOffset,
      endOffset: range.endOffset,
      selectedText,
      isCollapsed: range.collapsed,
      containerElement,
      range: range.cloneRange(),
    };

    console.log('SelectionManager: Returning selection state:', result);
    return result;
  }

  /**
   * Save current selection for later restoration
   */
  saveSelection(container?: HTMLElement): void {
    this.savedSelection = this.getCurrentSelection(container);
  }

  /**
   * Restore previously saved selection
   */
  restoreSelection(): boolean {
    if (!this.savedSelection || !this.savedSelection.range) {
      return false;
    }

    try {
      const selection = window.getSelection();
      if (!selection) return false;

      selection.removeAllRanges();
      selection.addRange(this.savedSelection.range);
      return true;
    } catch (error) {
      console.warn('Failed to restore selection:', error);
      return false;
    }
  }

  /**
   * Clear saved selection
   */
  clearSavedSelection(): void {
    this.savedSelection = null;
  }

  /**
   * Set selection to a specific range within container
   */
  setSelection(
    container: HTMLElement,
    startOffset: number,
    endOffset?: number
  ): boolean {
    try {
      const range = document.createRange();
      const textNode = this.getTextNodeAtOffset(container, startOffset);

      if (!textNode) return false;

      const actualStartOffset =
        startOffset - this.getOffsetBeforeNode(container, textNode);
      const actualEndOffset =
        endOffset !== undefined
          ? endOffset - this.getOffsetBeforeNode(container, textNode)
          : actualStartOffset;

      range.setStart(textNode, Math.max(0, actualStartOffset));
      range.setEnd(
        textNode,
        Math.min(textNode.textContent?.length || 0, actualEndOffset)
      );

      const selection = window.getSelection();
      if (!selection) return false;

      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch (error) {
      console.warn('Failed to set selection:', error);
      return false;
    }
  }

  /**
   * Expand selection to word boundaries
   */
  expandSelectionToWords(selection: SelectionState): SelectionState | null {
    if (!selection.range) return null;

    try {
      const range = selection.range.cloneRange();
      const text = selection.containerElement?.textContent || '';

      // Find word boundaries
      let startOffset = selection.startOffset;
      let endOffset = selection.endOffset;

      // Expand backwards to word start
      while (startOffset > 0 && /\w/.test(text[startOffset - 1])) {
        startOffset--;
      }

      // Expand forwards to word end
      while (endOffset < text.length && /\w/.test(text[endOffset])) {
        endOffset++;
      }

      range.setStart(range.startContainer, startOffset);
      range.setEnd(range.endContainer, endOffset);

      return {
        ...selection,
        startOffset,
        endOffset,
        selectedText: range.toString(),
        range,
      };
    } catch (error) {
      console.warn('Failed to expand selection to words:', error);
      return null;
    }
  }

  /**
   * Get format state for current selection
   */
  getFormatState(selection: SelectionState | null): FormatState {
    if (!selection || !selection.range) {
      return this.getDefaultFormatState();
    }

    const range = selection.range;
    const container = range.commonAncestorContainer;

    return {
      bold:
        this.hasFormat(range, 'bold') ||
        this.hasFormat(range, 'font-weight', '700'),
      italic:
        this.hasFormat(range, 'italic') ||
        this.hasFormat(range, 'font-style', 'italic'),
      underline:
        this.hasFormat(range, 'underline') ||
        this.hasStyleProperty(range, 'text-decoration', 'underline'),
      strikethrough: this.hasStyleProperty(
        range,
        'text-decoration',
        'line-through'
      ),
      textColor: this.getStyleProperty(range, 'color'),
      backgroundColor: this.getStyleProperty(range, 'background-color'),
      fontSize: this.getFontSize(range),
      lineHeight: this.getLineHeight(range),
      alignment: this.getAlignment(container),
      listType: this.getListType(container),
      listLevel: this.getListLevel(container),
      hasLink: this.hasLink(range),
    };
  }

  /**
   * Check if selection is within specified container
   */
  private isSelectionWithinContainer(
    range: Range,
    container: HTMLElement
  ): boolean {
    return (
      container.contains(range.startContainer) &&
      container.contains(range.endContainer)
    );
  }

  /**
   * Get text node at specific offset within container
   */
  private getTextNodeAtOffset(
    container: HTMLElement,
    offset: number
  ): Text | null {
    const walker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      null
    );

    let currentOffset = 0;
    let node = walker.nextNode() as Text;

    while (node) {
      const nodeLength = node.textContent?.length || 0;
      if (currentOffset + nodeLength >= offset) {
        return node;
      }
      currentOffset += nodeLength;
      node = walker.nextNode() as Text;
    }

    return null;
  }

  /**
   * Get total character offset before a specific node
   */
  private getOffsetBeforeNode(
    container: HTMLElement,
    targetNode: Node
  ): number {
    const walker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      null
    );

    let offset = 0;
    let node = walker.nextNode();

    while (node && node !== targetNode) {
      offset += node.textContent?.length || 0;
      node = walker.nextNode();
    }

    return offset;
  }

  /**
   * Check if range has specific format
   */
  private hasFormat(_range: Range, command: string, value?: string): boolean {
    try {
      if (value) {
        return document.queryCommandValue(command) === value;
      }
      return document.queryCommandState(command);
    } catch {
      return false;
    }
  }

  /**
   * Check if range has specific style property
   */
  private hasStyleProperty(
    range: Range,
    property: string,
    value: string
  ): boolean {
    const element = this.getParentElement(range.startContainer);
    if (!element) return false;

    const styles = window.getComputedStyle(element);
    const currentValue = styles.getPropertyValue(property);
    return currentValue.includes(value);
  }

  /**
   * Get style property value from range
   */
  private getStyleProperty(range: Range, property: string): string | null {
    const element = this.getParentElement(range.startContainer);
    if (!element) return null;

    const styles = window.getComputedStyle(element);
    const value = styles.getPropertyValue(property);
    return value || null;
  }

  /**
   * Get font size from range
   */
  private getFontSize(range: Range): number | null {
    const fontSize = this.getStyleProperty(range, 'font-size');
    if (!fontSize) return null;

    const match = fontSize.match(/(\d+(?:\.\d+)?)px/);
    return match ? parseFloat(match[1]) : null;
  }

  /**
   * Get line height from range
   */
  private getLineHeight(range: Range): number | null {
    const lineHeight = this.getStyleProperty(range, 'line-height');
    if (!lineHeight || lineHeight === 'normal') return null;

    const match = lineHeight.match(/(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : null;
  }

  /**
   * Get text alignment from container
   */
  private getAlignment(
    container: Node
  ): 'left' | 'center' | 'right' | 'justify' {
    const element = this.getParentElement(container);
    if (!element) return 'left';

    const styles = window.getComputedStyle(element);
    const textAlign = styles.textAlign as
      | 'left'
      | 'center'
      | 'right'
      | 'justify';
    return ['left', 'center', 'right', 'justify'].includes(textAlign)
      ? textAlign
      : 'left';
  }

  /**
   * Get list type from container
   */
  private getListType(container: Node): 'none' | 'bullet' | 'number' {
    const element = this.getParentElement(container);
    if (!element) return 'none';

    const listItem = element.closest('li');
    if (!listItem) return 'none';

    const list = listItem.parentElement;
    if (list?.tagName.toLowerCase() === 'ul') return 'bullet';
    if (list?.tagName.toLowerCase() === 'ol') return 'number';
    return 'none';
  }

  /**
   * Get list nesting level
   */
  private getListLevel(container: Node): number {
    const element = this.getParentElement(container);
    if (!element) return 0;

    let level = 0;
    let current = element.closest('li');

    while (current) {
      level++;
      const parent = current.parentElement?.parentElement;
      current = parent?.closest('li') || null;
    }

    return level;
  }

  /**
   * Check if range contains a link
   */
  private hasLink(range: Range): boolean {
    const element = this.getParentElement(range.startContainer);
    return !!element?.closest('a');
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
   * Get default format state
   */
  private getDefaultFormatState(): FormatState {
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
}
