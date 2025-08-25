import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import {
  undo,
  redo,
  selectCanUndo,
  selectCanRedo,
} from '@/store/slices/historySlice';

/**
 * Hook that handles global keyboard shortcuts for undo/redo operations
 * Supports:
 * - Ctrl+Z (Cmd+Z on Mac): Undo
 * - Ctrl+Y (Cmd+Y on Mac): Redo
 * - Ctrl+Shift+Z (Cmd+Shift+Z on Mac): Redo (alternative)
 */
export const useKeyboardShortcuts = () => {
  const dispatch = useAppDispatch();
  const canUndo = useAppSelector(selectCanUndo);
  const canRedo = useAppSelector(selectCanRedo);

  // Check if we're on Mac for using Cmd instead of Ctrl
  const isMac =
    typeof navigator !== 'undefined' &&
    navigator.platform.toUpperCase().indexOf('MAC') >= 0;

  const handleUndo = useCallback(() => {
    if (canUndo) {
      dispatch(undo());
    }
  }, [dispatch, canUndo]);

  const handleRedo = useCallback(() => {
    if (canRedo) {
      dispatch(redo());
    }
  }, [dispatch, canRedo]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Check for the appropriate modifier key (Cmd on Mac, Ctrl elsewhere)
      const isModifierPressed = isMac ? event.metaKey : event.ctrlKey;

      // Ignore if modifier key is not pressed
      if (!isModifierPressed) return;

      // Ignore if other modifier keys are pressed (except shift for Ctrl+Shift+Z)
      if (event.altKey) return;

      // Check for specific key combinations
      switch (event.key.toLowerCase()) {
        case 'z':
          event.preventDefault();
          event.stopPropagation();

          if (event.shiftKey) {
            // Ctrl+Shift+Z / Cmd+Shift+Z for redo (alternative)
            handleRedo();
          } else {
            // Ctrl+Z / Cmd+Z for undo
            handleUndo();
          }
          break;

        case 'y':
          // Ctrl+Y / Cmd+Y for redo (Windows/Linux standard)
          if (!event.shiftKey) {
            event.preventDefault();
            event.stopPropagation();
            handleRedo();
          }
          break;

        default:
          // Do nothing for other keys
          break;
      }
    },
    [handleUndo, handleRedo, isMac]
  );

  useEffect(() => {
    // Only attach listeners if we're in a browser environment
    if (typeof window === 'undefined') return;

    // Attach the event listener to document for global shortcuts
    document.addEventListener('keydown', handleKeyDown, true);

    // Cleanup function
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [handleKeyDown]);

  // Return utility functions and state for components that need them
  return {
    canUndo,
    canRedo,
    handleUndo,
    handleRedo,
    isMac,
    // Utility to get display text for shortcuts
    getUndoShortcut: () => (isMac ? '⌘Z' : 'Ctrl+Z'),
    getRedoShortcut: () => (isMac ? '⌘Y' : 'Ctrl+Y'),
  };
};

export default useKeyboardShortcuts;
