/**
 * Storage Middleware for Redux
 *
 * This middleware automatically triggers auto-save operations for canvas
 * state changes, integrates with the history system, and provides
 * intelligent filtering to determine which actions warrant saving.
 */

import type { Middleware, AnyAction } from '@reduxjs/toolkit';
import { TRACKABLE_ACTIONS } from '@/store/types';
import { autoSaveService } from '@/services/autoSaveService';
import { undo, redo } from '@/store/slices/historySlice';

// Configuration (for future use)
const PRIORITY_ACTIONS = ['canvas/clearCanvas', 'canvas/loadCanvas']; // High priority actions that should save immediately

const TEXT_EDITING_ACTIONS = ['canvas/updateComponent']; // Actions that might involve text editing

// Middleware state
interface MiddlewareState {
  lastSaveTime: number;
  saveCount: number;
  skipNextSave: boolean;
  isRestoring: boolean;
}

class StorageMiddleware {
  private state: MiddlewareState = {
    lastSaveTime: 0,
    saveCount: 0,
    skipNextSave: false,
    isRestoring: false,
  };

  private saveTimeout: NodeJS.Timeout | null = null;

  constructor() {
    // Listen to auto-save events for logging and metrics
    autoSaveService.on('save-completed', result => {
      console.log(
        `Auto-save completed: ${result.operationId} (${result.saveTime}ms)`
      );
    });

    autoSaveService.on('save-failed', result => {
      console.error(
        `Auto-save failed: ${result.operationId} - ${result.error}`
      );
    });

    autoSaveService.on('queue-full', data => {
      console.warn(`Auto-save queue is full (${data.queueSize} operations)`);
    });
  }

  /**
   * Create the Redux middleware
   */
  createMiddleware(): Middleware {
    return store => next => (action: unknown) => {
      // Type guard to ensure action is AnyAction
      if (
        typeof action !== 'object' ||
        action === null ||
        !('type' in action)
      ) {
        return next(action);
      }

      const typedAction = action as AnyAction;

      // Handle state restoration actions
      if (this.isRestorationAction(typedAction)) {
        this.state.isRestoring = true;
        this.state.skipNextSave = true;
      }

      // Let the action pass through first
      const result = next(action);

      try {
        // Handle post-action storage logic
        this.handlePostAction(typedAction, store);
      } catch (error) {
        console.error('Storage middleware error:', error);
      }

      return result;
    };
  }

  /**
   * Handle post-action storage logic
   */
  private handlePostAction(action: AnyAction, store: any): void {
    // Skip saving if we're in restoration mode
    if (this.state.isRestoring) {
      this.state.isRestoring = false;
      return;
    }

    // Skip saving if explicitly requested
    if (this.state.skipNextSave) {
      this.state.skipNextSave = false;
      return;
    }

    // Check if this action should trigger a save
    if (!this.shouldTriggerSave(action)) {
      return;
    }

    // Get current canvas state
    const state = store.getState();
    const canvasState = state.canvas;

    // Determine save priority and options
    const isPriority = this.isPriorityAction(action);
    const isTextEdit = this.isTextEditingAction(action);
    const priority = isPriority ? 'high' : isTextEdit ? 'low' : 'normal';

    // Queue the auto-save
    this.queueSave(canvasState, {
      priority,
      immediate: isPriority,
      action: action.type,
    });
  }

  /**
   * Determine if an action should trigger a save
   */
  private shouldTriggerSave(action: AnyAction): boolean {
    // Check if action type is trackable
    if (!TRACKABLE_ACTIONS.includes(action.type as any)) {
      return false;
    }

    // Don't save for undo/redo actions (they're handled separately)
    if (action.type === undo.type || action.type === redo.type) {
      return false;
    }

    // Don't save UI-only actions
    if (this.isUIOnlyAction(action)) {
      return false;
    }

    // Additional filtering for specific actions
    if (this.isTextEditingAction(action)) {
      return this.shouldSaveTextEdit(action);
    }

    return true;
  }

  /**
   * Check if action is UI-only (doesn't modify persisted state)
   */
  private isUIOnlyAction(action: AnyAction): boolean {
    const uiOnlyActions = [
      'canvas/selectComponent',
      'canvas/setDragState',
      'canvas/startDrag',
      'canvas/updateDragPosition',
      'canvas/setDropZone',
      'canvas/endDrag',
    ];

    return uiOnlyActions.includes(action.type);
  }

  /**
   * Check if action is a priority action that should save immediately
   */
  private isPriorityAction(action: AnyAction): boolean {
    return PRIORITY_ACTIONS.includes(action.type);
  }

  /**
   * Check if action involves text editing
   */
  private isTextEditingAction(action: AnyAction): boolean {
    return (
      TEXT_EDITING_ACTIONS.includes(action.type) &&
      action.payload?.properties?.content !== undefined
    );
  }

  /**
   * Check if action is related to state restoration
   */
  private isRestorationAction(action: AnyAction): boolean {
    return (
      action.type === 'canvas/loadCanvas' && action.meta?.isRestoration === true
    );
  }

  /**
   * Determine if text editing should trigger a save
   */
  private shouldSaveTextEdit(action: AnyAction): boolean {
    // For text editing, we want to be more selective to avoid
    // excessive saves during typing

    // Save if it's been a while since last save
    const timeSinceLastSave = Date.now() - this.state.lastSaveTime;
    if (timeSinceLastSave > 5000) {
      // 5 seconds
      return true;
    }

    // Save if the content change is significant
    if (action.payload?.properties?.content) {
      const content = action.payload.properties.content;
      // Save for significant content changes (e.g., more than just single character)
      return (
        content.length === 0 ||
        content.length > 10 ||
        content.includes('\n') ||
        content.includes('  ')
      );
    }

    return false;
  }

  /**
   * Queue a save operation
   */
  private queueSave(
    canvasState: any,
    options: {
      priority: 'high' | 'normal' | 'low';
      immediate: boolean;
      action: string;
    }
  ): void {
    const { priority, immediate, action } = options;

    // Clear existing timeout if we're going to save immediately
    if (immediate && this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }

    // Queue the save
    autoSaveService
      .queueAutoSave(canvasState, {
        priority,
        immediate,
      })
      .then(operationId => {
        this.state.saveCount++;
        this.state.lastSaveTime = Date.now();

        console.log(
          `Queued auto-save ${operationId} for action: ${action} (priority: ${priority})`
        );
      })
      .catch(error => {
        console.error(`Failed to queue auto-save for action ${action}:`, error);
      });
  }

  /**
   * Force immediate save (used by emergency save functions)
   */
  async forceSave(canvasState: any): Promise<void> {
    try {
      await autoSaveService.forceSave(canvasState);
      this.state.saveCount++;
      this.state.lastSaveTime = Date.now();
    } catch (error) {
      console.error('Force save failed:', error);
      throw error;
    }
  }

  /**
   * Skip the next save operation
   */
  skipNextSave(): void {
    this.state.skipNextSave = true;
  }

  /**
   * Enable/disable restoration mode
   */
  setRestorationMode(isRestoring: boolean): void {
    this.state.isRestoring = isRestoring;
  }

  /**
   * Get middleware statistics
   */
  getStatistics() {
    const autoSaveStats = autoSaveService.getStatistics();

    return {
      middleware: {
        totalSavesTrigggered: this.state.saveCount,
        lastSaveTime: this.state.lastSaveTime,
        isRestoring: this.state.isRestoring,
        skipNextSave: this.state.skipNextSave,
      },
      autoSave: autoSaveStats,
      performance: {
        averageResponseTime: `${autoSaveStats.averageSaveTime.toFixed(2)}ms`,
        successRate:
          autoSaveStats.totalSaves > 0
            ? `${((autoSaveStats.successfulSaves / autoSaveStats.totalSaves) * 100).toFixed(1)}%`
            : '0%',
        queueHealth:
          autoSaveStats.queueSize < 5
            ? 'Good'
            : autoSaveStats.queueSize < 8
              ? 'Warning'
              : 'Critical',
      },
    };
  }

  /**
   * Reset middleware statistics
   */
  resetStatistics(): void {
    this.state = {
      lastSaveTime: 0,
      saveCount: 0,
      skipNextSave: false,
      isRestoring: false,
    };

    autoSaveService.resetStatistics();
  }

  /**
   * Get current middleware state
   */
  getState(): MiddlewareState {
    return { ...this.state };
  }

  /**
   * Cleanup middleware resources
   */
  cleanup(): void {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
  }
}

// Create singleton instance
export const storageMiddleware = new StorageMiddleware();

// Export the middleware for Redux store
export const createStorageMiddleware = () =>
  storageMiddleware.createMiddleware();

// Convenience functions
export const forceSave = (canvasState: any) =>
  storageMiddleware.forceSave(canvasState);
export const skipNextSave = () => storageMiddleware.skipNextSave();
export const setRestorationMode = (isRestoring: boolean) =>
  storageMiddleware.setRestorationMode(isRestoring);
export const getStorageMiddlewareStats = () =>
  storageMiddleware.getStatistics();

export default createStorageMiddleware;
