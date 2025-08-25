export interface ClipboardResult {
  success: boolean;
  error?: string;
  method: 'modern' | 'fallback' | 'failed';
}

/**
 * Copy text to clipboard with fallback support
 */
export async function copyToClipboard(text: string): Promise<ClipboardResult> {
  // Check if modern Clipboard API is available
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return {
        success: true,
        method: 'modern',
      };
    } catch (error) {
      console.warn('Modern clipboard API failed, trying fallback:', error);
      // Fall through to fallback method
    }
  }

  // Fallback to legacy method
  return fallbackCopyToClipboard(text);
}

/**
 * Fallback clipboard method using execCommand
 */
function fallbackCopyToClipboard(text: string): ClipboardResult {
  try {
    // Create a temporary textarea element
    const textArea = document.createElement('textarea');
    textArea.value = text;

    // Style the textarea to be invisible
    textArea.style.position = 'fixed';
    textArea.style.top = '-9999px';
    textArea.style.left = '-9999px';
    textArea.style.width = '1px';
    textArea.style.height = '1px';
    textArea.style.opacity = '0';
    textArea.style.pointerEvents = 'none';
    textArea.setAttribute('readonly', '');
    textArea.setAttribute('tabindex', '-1');

    // Add to DOM, select, copy, and remove
    document.body.appendChild(textArea);
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);

    if (successful) {
      return {
        success: true,
        method: 'fallback',
      };
    } else {
      return {
        success: false,
        error: 'execCommand copy failed',
        method: 'failed',
      };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      method: 'failed',
    };
  }
}

/**
 * Check if clipboard API is available
 */
export function isClipboardSupported(): {
  modern: boolean;
  fallback: boolean;
  any: boolean;
} {
  const modern = !!(navigator.clipboard && window.isSecureContext);
  const fallback = !!document.execCommand;

  return {
    modern,
    fallback,
    any: modern || fallback,
  };
}

/**
 * Copy HTML content to clipboard (if supported)
 */
export async function copyHTMLToClipboard(
  html: string,
  fallbackText?: string
): Promise<ClipboardResult> {
  // Modern clipboard API with HTML support
  if (navigator.clipboard && window.isSecureContext) {
    try {
      const clipboardItem = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([fallbackText || stripHTML(html)], {
          type: 'text/plain',
        }),
      });

      await navigator.clipboard.write([clipboardItem]);
      return {
        success: true,
        method: 'modern',
      };
    } catch (error) {
      console.warn('HTML clipboard copy failed, trying text fallback:', error);
      // Fall back to text-only copy
      return copyToClipboard(fallbackText || stripHTML(html));
    }
  }

  // Fallback to text-only copy
  return copyToClipboard(fallbackText || stripHTML(html));
}

/**
 * Strip HTML tags for fallback text
 */
function stripHTML(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

/**
 * Copy to clipboard with user feedback
 */
export async function copyWithFeedback(
  text: string,
  options: {
    onSuccess?: (result: ClipboardResult) => void;
    onError?: (result: ClipboardResult) => void;
    showFeedback?: boolean;
  } = {}
): Promise<ClipboardResult> {
  const { onSuccess, onError, showFeedback = true } = options;

  try {
    const result = await copyToClipboard(text);

    if (result.success) {
      if (showFeedback) {
        showClipboardFeedback('Copied to clipboard!', 'success');
      }
      onSuccess?.(result);
    } else {
      if (showFeedback) {
        showClipboardFeedback('Failed to copy to clipboard', 'error');
      }
      onError?.(result);
    }

    return result;
  } catch (error) {
    const errorResult: ClipboardResult = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      method: 'failed',
    };

    if (showFeedback) {
      showClipboardFeedback('Failed to copy to clipboard', 'error');
    }
    onError?.(errorResult);

    return errorResult;
  }
}

/**
 * Show visual feedback for clipboard operations
 */
function showClipboardFeedback(
  message: string,
  type: 'success' | 'error'
): void {
  // Create a temporary toast notification
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.position = 'fixed';
  toast.style.top = '20px';
  toast.style.right = '20px';
  toast.style.zIndex = '10000';
  toast.style.padding = '12px 16px';
  toast.style.borderRadius = '8px';
  toast.style.fontSize = '14px';
  toast.style.fontWeight = '500';
  toast.style.color = '#ffffff';
  toast.style.backgroundColor = type === 'success' ? '#28a745' : '#dc3545';
  toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(-10px)';
  toast.style.transition = 'all 0.3s ease';
  toast.style.pointerEvents = 'none';

  document.body.appendChild(toast);

  // Animate in
  setTimeout(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  }, 10);

  // Animate out and remove
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    setTimeout(() => {
      if (toast.parentNode) {
        document.body.removeChild(toast);
      }
    }, 300);
  }, 3000);
}

/**
 * Copy multiple formats to clipboard
 */
export async function copyMultipleFormats(formats: {
  text?: string;
  html?: string;
  richText?: string;
}): Promise<ClipboardResult> {
  const { text, html, richText } = formats;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      const clipboardItems: Record<string, Blob> = {};

      if (text) {
        clipboardItems['text/plain'] = new Blob([text], { type: 'text/plain' });
      }

      if (html) {
        clipboardItems['text/html'] = new Blob([html], { type: 'text/html' });
      }

      if (richText) {
        clipboardItems['text/rtf'] = new Blob([richText], { type: 'text/rtf' });
      }

      const clipboardItem = new ClipboardItem(clipboardItems);
      await navigator.clipboard.write([clipboardItem]);

      return {
        success: true,
        method: 'modern',
      };
    } catch (error) {
      console.warn('Multi-format clipboard copy failed:', error);
      // Fall back to text-only
      return copyToClipboard(text || stripHTML(html || ''));
    }
  }

  // Fallback to text-only
  return copyToClipboard(text || stripHTML(html || ''));
}

/**
 * Read from clipboard (if supported and allowed)
 */
export async function readFromClipboard(): Promise<{
  success: boolean;
  text?: string;
  html?: string;
  error?: string;
}> {
  if (!navigator.clipboard || !window.isSecureContext) {
    return {
      success: false,
      error: 'Clipboard read not supported',
    };
  }

  try {
    const clipboardItems = await navigator.clipboard.read();

    if (clipboardItems.length === 0) {
      return {
        success: false,
        error: 'No clipboard items found',
      };
    }

    const item = clipboardItems[0];
    const result: {
      success: boolean;
      text?: string;
      html?: string;
      error?: string;
    } = {
      success: true,
    };

    // Read text
    if (item.types.includes('text/plain')) {
      const blob = await item.getType('text/plain');
      result.text = await blob.text();
    }

    // Read HTML
    if (item.types.includes('text/html')) {
      const blob = await item.getType('text/html');
      result.html = await blob.text();
    }

    return result;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Download text as file (alternative to clipboard)
 */
export function downloadAsFile(
  content: string,
  filename: string,
  mimeType: string = 'text/plain'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up the object URL
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

/**
 * Share content using Web Share API (if supported)
 */
export async function shareContent(content: {
  title?: string;
  text?: string;
  url?: string;
  files?: File[];
}): Promise<{ success: boolean; error?: string }> {
  if (!navigator.share) {
    return {
      success: false,
      error: 'Web Share API not supported',
    };
  }

  try {
    await navigator.share(content);
    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        success: false,
        error: 'Share cancelled by user',
      };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
