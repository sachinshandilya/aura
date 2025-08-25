import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { handleKeyboardShortcut } from '@/store/slices/uiSlice';

/**
 * Custom hook to handle preview mode keyboard shortcuts
 */
export const usePreviewKeyboardShortcuts = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't handle shortcuts when user is typing in inputs
      const isInputFocused =
        event.target instanceof HTMLElement &&
        (event.target.tagName === 'INPUT' ||
          event.target.tagName === 'TEXTAREA' ||
          event.target.contentEditable === 'true' ||
          event.target.closest('[contenteditable="true"]'));

      if (isInputFocused) {
        return;
      }

      // Dispatch keyboard shortcut to Redux store
      dispatch(
        handleKeyboardShortcut({
          key: event.key,
          ctrlKey: event.ctrlKey || event.metaKey, // Handle both Ctrl and Cmd
          shiftKey: event.shiftKey,
        })
      );

      // Prevent default for specific keys to avoid browser behavior
      const shortcutKeys = ['d', 't', 'm', 'p', '+', '=', '-', '0', 'Escape'];
      const isShortcutKey = shortcutKeys.includes(event.key.toLowerCase());
      const isCtrlShortcut =
        (event.ctrlKey || event.metaKey) &&
        ['1', '2', '3', 'h', 'j', 'k', 'p'].includes(event.key.toLowerCase());

      if (isShortcutKey || isCtrlShortcut) {
        event.preventDefault();
      }
    };

    const handleKeyUp = (_event: KeyboardEvent) => {
      // Handle any key up events if needed
      // Currently not used but kept for potential future use
    };

    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [dispatch]);
};

export default usePreviewKeyboardShortcuts;
