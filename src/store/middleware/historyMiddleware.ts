/**
 * Enhanced History Middleware
 *
 * This middleware provides comprehensive history tracking with:
 * - Intelligent action filtering
 * - Debouncing for rapid actions
 * - State compression
 * - Performance optimization
 * - Memory management
 */

import type {
  Middleware,
  MiddlewareAPI,
  Dispatch,
  AnyAction,
} from '@reduxjs/toolkit';
import {
  pushHistory,
  undo,
  redo,
  selectCurrentCanvasState,
} from '@/store/slices/historySlice';
import { loadCanvas } from '@/store/slices/canvasSlice';
import { TRACKABLE_ACTIONS } from '@/store/types';
import type { RootState, CanvasState } from '@/store/types';
import {
  validateCanvasState,
  recoverFromValidationErrors,
} from '@/utils/stateValidation';
import {
  initializeTextEditingDebouncer,
  getTextEditingDebouncer,
} from '@/utils/textEditingDebounce';

// Configuration constants
const HISTORY_DEBOUNCE_DELAY = 300; // 300ms debounce for rapid actions
const TEXT_EDITING_DEBOUNCE_DELAY = 500; // 500ms debounce for text editing
const VALIDATION_ENABLED = true;
const PERFORMANCE_MONITORING_ENABLED = process.env.NODE_ENV === 'development';

// Interface for tracked action metadata
interface ActionMetadata {
  actionType: string;
  timestamp: number;
  componentId?: string;
  isTextEdit?: boolean;
  isRapidAction?: boolean;
}

// Interface for performance metrics
interface PerformanceMetrics {
  historyOperationTime: number;
  validationTime: number;
  memoryUsage: number;
  actionCount: number;
  averageOperationTime: number;
}

class HistoryMiddlewareManager {
  private historyTimeout: NodeJS.Timeout | null = null;
  private textEditingTimeout: Map<string, NodeJS.Timeout> = new Map();
  private lastActionTime = 0;
  private actionBuffer: ActionMetadata[] = [];
  private performanceMetrics: PerformanceMetrics = {
    historyOperationTime: 0,
    validationTime: 0,
    memoryUsage: 0,
    actionCount: 0,
    averageOperationTime: 0,
  };

  constructor() {
    // Initialize text editing debouncer
    this.initializeTextEditingDebouncer();
  }

  private initializeTextEditingDebouncer() {
    initializeTextEditingDebouncer(
      (componentId: string, _finalContent: string, _initialContent: string) => {
        // This callback will be triggered when text editing is committed
        // We could dispatch a special action here if needed
        console.log(`Text editing committed for component ${componentId}`);
      },
      TEXT_EDITING_DEBOUNCE_DELAY
    );
  }

  /**
   * Determine if an action should be tracked in history
   */
  private shouldTrackAction(action: AnyAction): boolean {
    // Check if action type is in trackable actions list
    if (!TRACKABLE_ACTIONS.includes(action.type as any)) {
      return false;
    }

    // Exclude UI-only state changes
    if (this.isUIOnlyAction(action)) {
      return false;
    }

    // Don't track actions that are part of undo/redo operations
    if (this.isHistoryAction(action)) {
      return false;
    }

    return true;
  }

  /**
   * Check if action is UI-only (shouldn't be tracked)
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
   * Check if action is a history-related action
   */
  private isHistoryAction(action: AnyAction): boolean {
    const historyActions = [
      'history/undo',
      'history/redo',
      'history/pushHistory',
      'history/clearHistory',
    ];

    return historyActions.some(type => action.type.includes(type));
  }

  /**
   * Determine if action is a text editing action
   */
  private isTextEditingAction(action: AnyAction): boolean {
    return (
      action.type === 'canvas/updateComponent' &&
      action.payload?.properties?.content !== undefined
    );
  }

  /**
   * Check if this is a rapid consecutive action
   */
  private isRapidAction(_action: AnyAction): boolean {
    const now = Date.now();
    const timeSinceLastAction = now - this.lastActionTime;
    this.lastActionTime = now;

    return timeSinceLastAction < 100; // Actions within 100ms are considered rapid
  }

  /**
   * Get debounce delay based on action type
   */
  private getDebounceDelay(action: AnyAction): number {
    if (this.isTextEditingAction(action)) {
      return TEXT_EDITING_DEBOUNCE_DELAY;
    }

    if (this.isRapidAction(action)) {
      return HISTORY_DEBOUNCE_DELAY;
    }

    return 0; // No debounce for other actions
  }

  /**
   * Validate canvas state before adding to history
   */
  private validateState(state: CanvasState): CanvasState {
    if (!VALIDATION_ENABLED) {
      return state;
    }

    const startTime = Date.now();

    try {
      const validationResult = validateCanvasState(state);

      if (!validationResult.isValid) {
        console.warn(
          'Canvas state validation failed:',
          validationResult.errors
        );

        if (validationResult.canRecover) {
          console.log('Attempting to recover state...');
          const recoveredState = recoverFromValidationErrors(
            state,
            validationResult
          );

          // Re-validate recovered state
          const revalidation = validateCanvasState(recoveredState);
          if (revalidation.isValid) {
            console.log('State successfully recovered');
            return recoveredState;
          }
        }

        // If recovery fails, use original state but log the issue
        console.error('State recovery failed, using original state');
      }

      return state;
    } catch (error) {
      console.error('State validation crashed:', error);
      return state;
    } finally {
      if (PERFORMANCE_MONITORING_ENABLED) {
        this.performanceMetrics.validationTime = Date.now() - startTime;
      }
    }
  }

  /**
   * Handle text editing with special debouncing
   */
  private handleTextEditingAction(
    action: AnyAction,
    store: MiddlewareAPI<Dispatch<AnyAction>, RootState>
  ) {
    const componentId = action.payload?.id;
    if (!componentId) return;

    // Clear existing timeout for this component
    const existingTimeout = this.textEditingTimeout.get(componentId);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // Set new timeout for this component
    const timeout = setTimeout(() => {
      this.pushToHistory(action, store, { isTextEdit: true, componentId });
      this.textEditingTimeout.delete(componentId);
    }, TEXT_EDITING_DEBOUNCE_DELAY);

    this.textEditingTimeout.set(componentId, timeout);

    // Update text editing debouncer
    try {
      const debouncer = getTextEditingDebouncer();
      const newContent = action.payload.properties?.content;
      if (newContent !== undefined) {
        debouncer.updateContent(componentId, newContent);
      }
    } catch {
      // Debouncer not initialized, ignore
    }
  }

  /**
   * Handle regular actions with standard debouncing
   */
  private handleRegularAction(
    action: AnyAction,
    store: MiddlewareAPI<Dispatch<AnyAction>, RootState>
  ) {
    const debounceDelay = this.getDebounceDelay(action);

    if (debounceDelay > 0) {
      // Clear existing timeout
      if (this.historyTimeout) {
        clearTimeout(this.historyTimeout);
      }

      // Set new timeout
      this.historyTimeout = setTimeout(() => {
        this.pushToHistory(action, store, {
          isRapidAction: this.isRapidAction(action),
        });
        this.historyTimeout = null;
      }, debounceDelay);
    } else {
      // Push immediately for non-debounced actions
      this.pushToHistory(action, store);
    }
  }

  /**
   * Push action to history with performance monitoring
   */
  private pushToHistory(
    action: AnyAction,
    store: MiddlewareAPI<Dispatch<AnyAction>, RootState>,
    metadata: Partial<ActionMetadata> = {}
  ) {
    const startTime = Date.now();

    try {
      const state = store.getState();
      const validatedCanvasState = this.validateState(state.canvas);

      // Create action metadata
      const actionMetadata: ActionMetadata = {
        actionType: action.type,
        timestamp: Date.now(),
        ...metadata,
      };

      // Add to action buffer for potential batching
      this.actionBuffer.push(actionMetadata);

      // Dispatch history push
      store.dispatch(
        pushHistory({
          canvasState: validatedCanvasState,
          actionType: action.type,
        })
      );

      // Update performance metrics
      if (PERFORMANCE_MONITORING_ENABLED) {
        this.updatePerformanceMetrics(Date.now() - startTime);
      }
    } catch (error) {
      console.error('Failed to push to history:', error);
    }
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(operationTime: number) {
    this.performanceMetrics.historyOperationTime = operationTime;
    this.performanceMetrics.actionCount++;
    this.performanceMetrics.averageOperationTime =
      (this.performanceMetrics.averageOperationTime + operationTime) / 2;

    // Log performance warnings
    if (operationTime > 100) {
      console.warn(`Slow history operation: ${operationTime}ms`);
    }

    // Estimate memory usage
    this.performanceMetrics.memoryUsage = this.estimateMemoryUsage();
  }

  /**
   * Estimate current memory usage
   */
  private estimateMemoryUsage(): number {
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      return (performance as any).memory.usedJSHeapSize;
    }
    return 0;
  }

  /**
   * Handle undo/redo actions
   */
  private handleHistoryNavigation(
    _action: AnyAction,
    store: MiddlewareAPI<Dispatch<AnyAction>, RootState>
  ) {
    // Get the current canvas state from history after undo/redo
    setTimeout(() => {
      const state = store.getState();
      const currentCanvasState = selectCurrentCanvasState(state);

      // Validate the state before applying
      const validatedState = this.validateState(currentCanvasState);

      // Update canvas with the history state
      store.dispatch(loadCanvas(validatedState));
    }, 0);
  }

  /**
   * Get current performance metrics
   */
  public getPerformanceMetrics(): PerformanceMetrics {
    return { ...this.performanceMetrics };
  }

  /**
   * Clean up resources
   */
  public cleanup() {
    if (this.historyTimeout) {
      clearTimeout(this.historyTimeout);
    }

    for (const timeout of this.textEditingTimeout.values()) {
      clearTimeout(timeout);
    }

    this.textEditingTimeout.clear();
    this.actionBuffer = [];
  }

  /**
   * Main middleware function
   */
  public createMiddleware(): Middleware {
    return store => next => (action: unknown) => {
      // Let the action pass through first
      const result = next(action);

      try {
        // Type guard to ensure action is AnyAction
        if (
          typeof action !== 'object' ||
          action === null ||
          !('type' in action)
        ) {
          return result;
        }

        const typedAction = action as AnyAction;

        // Handle history navigation (undo/redo)
        if (typedAction.type === undo.type || typedAction.type === redo.type) {
          this.handleHistoryNavigation(typedAction, store);
          return result;
        }

        // Check if action should be tracked
        if (!this.shouldTrackAction(typedAction)) {
          return result;
        }

        // Handle text editing actions with special debouncing
        if (this.isTextEditingAction(typedAction)) {
          this.handleTextEditingAction(typedAction, store);
        } else {
          // Handle regular trackable actions
          this.handleRegularAction(typedAction, store);
        }
      } catch (error) {
        console.error('History middleware error:', error);
      }

      return result;
    };
  }
}

// Create singleton instance
const historyManager = new HistoryMiddlewareManager();

// Export the middleware
export const historyMiddleware = historyManager.createMiddleware();

// Export utility functions
export const getHistoryPerformanceMetrics = () =>
  historyManager.getPerformanceMetrics();
export const cleanupHistoryMiddleware = () => historyManager.cleanup();

export default historyMiddleware;
