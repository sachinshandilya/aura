/**
 * Auto-save Service
 *
 * This service provides automatic saving functionality for canvas states
 * with intelligent debouncing, queue management, and error handling
 * to ensure data persistence without impacting user experience.
 */

import type { CanvasState } from '@/store/types';
import { database } from './database';
import {
  compressionService,
  testCompression,
} from '@/utils/storageCompression';

// Configuration constants
const AUTO_SAVE_DEBOUNCE_DELAY = 300; // 300ms debounce
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY_BASE = 1000; // 1 second base delay
const MAX_QUEUE_SIZE = 10;
const SAVE_TIMEOUT = 5000; // 5 second timeout

// Auto-save operation interface
export interface AutoSaveOperation {
  id: string;
  canvasState: CanvasState;
  timestamp: number;
  retryCount: number;
  priority: 'high' | 'normal' | 'low';
  compress?: boolean;
}

// Auto-save result interface
export interface AutoSaveResult {
  success: boolean;
  operationId: string;
  savedStateId?: string;
  error?: string;
  compressionUsed: boolean;
  compressionRatio?: number;
  saveTime: number;
  queuePosition?: number;
}

// Auto-save statistics
export interface AutoSaveStatistics {
  totalSaves: number;
  successfulSaves: number;
  failedSaves: number;
  averageSaveTime: number;
  totalCompressionSavings: number;
  queueSize: number;
  isProcessing: boolean;
  lastSaveTime?: number;
  errorRate: number;
}

// Event listeners
type AutoSaveEventType =
  | 'save-started'
  | 'save-completed'
  | 'save-failed'
  | 'queue-full';
type AutoSaveEventListener = (data: any) => void;

class AutoSaveService {
  private debounceTimeout: NodeJS.Timeout | null = null;
  private saveQueue: AutoSaveOperation[] = [];
  private isProcessing = false;
  private statistics: AutoSaveStatistics = {
    totalSaves: 0,
    successfulSaves: 0,
    failedSaves: 0,
    averageSaveTime: 0,
    totalCompressionSavings: 0,
    queueSize: 0,
    isProcessing: false,
    errorRate: 0,
  };

  private eventListeners = new Map<
    AutoSaveEventType,
    Set<AutoSaveEventListener>
  >();
  private saveTimes: number[] = [];
  private isEnabled = true;

  constructor() {
    // Initialize event listener sets
    this.eventListeners.set('save-started', new Set());
    this.eventListeners.set('save-completed', new Set());
    this.eventListeners.set('save-failed', new Set());
    this.eventListeners.set('queue-full', new Set());

    // Set up cleanup interval
    setInterval(() => this.cleanupOldOperations(), 60000); // Every minute
  }

  /**
   * Queue a canvas state for auto-saving with debouncing
   */
  async queueAutoSave(
    canvasState: CanvasState,
    options: {
      priority?: 'high' | 'normal' | 'low';
      compress?: boolean;
      immediate?: boolean;
    } = {}
  ): Promise<string> {
    if (!this.isEnabled) {
      throw new Error('Auto-save is disabled');
    }

    const operationId = `autosave_${Date.now()}_${Math.random().toString(36).substring(2)}`;
    const { priority = 'normal', compress, immediate = false } = options;

    // Test compression if not explicitly set
    let shouldCompress = compress;
    if (shouldCompress === undefined) {
      try {
        const compressionTest = await testCompression(
          JSON.stringify(canvasState)
        );
        shouldCompress = compressionTest.canCompress;
      } catch (error) {
        console.warn(
          'Compression test failed, defaulting to no compression:',
          error
        );
        shouldCompress = false;
      }
    }

    const operation: AutoSaveOperation = {
      id: operationId,
      canvasState: { ...canvasState }, // Clone to prevent mutations
      timestamp: Date.now(),
      retryCount: 0,
      priority,
      compress: shouldCompress,
    };

    // Check queue size
    if (this.saveQueue.length >= MAX_QUEUE_SIZE) {
      this.emit('queue-full', { operation, queueSize: this.saveQueue.length });

      // Remove lowest priority, oldest operation
      this.removeLowestPriorityOperation();
    }

    // Add to queue
    this.saveQueue.push(operation);
    this.updateQueueStatistics();

    if (immediate) {
      // Process immediately
      this.processQueue();
    } else {
      // Debounce the processing
      this.debouncedProcess();
    }

    return operationId;
  }

  /**
   * Force immediate save without debouncing
   */
  async forceSave(canvasState: CanvasState): Promise<AutoSaveResult> {
    const operationId = await this.queueAutoSave(canvasState, {
      priority: 'high',
      immediate: true,
    });

    // Wait for the operation to complete
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Save operation timed out'));
      }, SAVE_TIMEOUT);

      const onCompleted = (result: AutoSaveResult) => {
        if (result.operationId === operationId) {
          clearTimeout(timeout);
          this.off('save-completed', onCompleted);
          this.off('save-failed', onFailed);
          resolve(result);
        }
      };

      const onFailed = (result: AutoSaveResult) => {
        if (result.operationId === operationId) {
          clearTimeout(timeout);
          this.off('save-completed', onCompleted);
          this.off('save-failed', onFailed);
          reject(new Error(result.error || 'Save operation failed'));
        }
      };

      this.on('save-completed', onCompleted);
      this.on('save-failed', onFailed);
    });
  }

  /**
   * Debounced queue processing
   */
  private debouncedProcess(): void {
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }

    this.debounceTimeout = setTimeout(() => {
      this.processQueue();
      this.debounceTimeout = null;
    }, AUTO_SAVE_DEBOUNCE_DELAY);
  }

  /**
   * Process the save queue
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.saveQueue.length === 0) {
      return;
    }

    this.isProcessing = true;
    this.statistics.isProcessing = true;

    try {
      // Sort queue by priority and timestamp
      this.saveQueue.sort((a, b) => {
        const priorityOrder = { high: 0, normal: 1, low: 2 };
        const priorityDiff =
          priorityOrder[a.priority] - priorityOrder[b.priority];

        if (priorityDiff !== 0) {
          return priorityDiff;
        }

        return a.timestamp - b.timestamp; // Older first for same priority
      });

      // Process operations one by one
      while (this.saveQueue.length > 0) {
        const operation = this.saveQueue.shift()!;
        await this.processSingleOperation(operation);
      }
    } finally {
      this.isProcessing = false;
      this.statistics.isProcessing = false;
      this.updateQueueStatistics();
    }
  }

  /**
   * Process a single save operation
   */
  private async processSingleOperation(
    operation: AutoSaveOperation
  ): Promise<void> {
    const startTime = Date.now();

    this.emit('save-started', {
      operationId: operation.id,
      priority: operation.priority,
      timestamp: operation.timestamp,
    });

    try {
      const result = await this.executeSave(operation);

      const saveTime = Date.now() - startTime;
      this.updateSaveStatistics(saveTime, true);

      const successResult: AutoSaveResult = {
        success: true,
        operationId: operation.id,
        savedStateId: result.stateId,
        compressionUsed: result.compressionUsed,
        compressionRatio: result.compressionRatio,
        saveTime,
      };

      this.emit('save-completed', successResult);
    } catch (error) {
      const saveTime = Date.now() - startTime;
      this.updateSaveStatistics(saveTime, false);

      // Handle retries
      if (operation.retryCount < MAX_RETRY_ATTEMPTS) {
        operation.retryCount++;

        // Exponential backoff
        const delay = RETRY_DELAY_BASE * Math.pow(2, operation.retryCount - 1);

        setTimeout(() => {
          this.saveQueue.unshift(operation); // Add back to front of queue
          this.processQueue();
        }, delay);

        console.warn(
          `Auto-save retry ${operation.retryCount}/${MAX_RETRY_ATTEMPTS} for operation ${operation.id} in ${delay}ms`
        );
        return;
      }

      // Max retries exceeded
      const failedResult: AutoSaveResult = {
        success: false,
        operationId: operation.id,
        error: error instanceof Error ? error.message : 'Unknown save error',
        compressionUsed: false,
        saveTime,
      };

      this.emit('save-failed', failedResult);
      console.error(`Auto-save failed for operation ${operation.id}:`, error);
    }
  }

  /**
   * Execute the actual save operation
   */
  private async executeSave(operation: AutoSaveOperation): Promise<{
    stateId: string;
    compressionUsed: boolean;
    compressionRatio?: number;
  }> {
    let stateId: string;
    let compressionUsed = false;
    let compressionRatio: number | undefined;

    if (operation.compress) {
      try {
        const compressionResult = compressionService.compress(
          JSON.stringify(operation.canvasState)
        );

        if (compressionResult.compressionRatio > 0) {
          stateId = await database.saveCanvasState(
            operation.canvasState,
            true, // isAutoSave
            {
              compress: true,
              originalSize: compressionResult.originalSize,
              compressedSize: compressionResult.compressedSize,
            }
          );

          compressionUsed = true;
          compressionRatio = compressionResult.compressionRatio;
          this.statistics.totalCompressionSavings +=
            compressionResult.originalSize - compressionResult.compressedSize;
        } else {
          // Fallback to uncompressed save
          stateId = await database.saveCanvasState(operation.canvasState, true);
        }
      } catch (error) {
        console.warn('Compression failed, saving uncompressed:', error);
        stateId = await database.saveCanvasState(operation.canvasState, true);
      }
    } else {
      stateId = await database.saveCanvasState(operation.canvasState, true);
    }

    return { stateId, compressionUsed, compressionRatio };
  }

  /**
   * Remove the lowest priority, oldest operation from queue
   */
  private removeLowestPriorityOperation(): void {
    if (this.saveQueue.length === 0) return;

    const priorityOrder = { low: 0, normal: 1, high: 2 };

    let lowestIndex = 0;
    let lowestPriority = priorityOrder[this.saveQueue[0].priority];
    let oldestTime = this.saveQueue[0].timestamp;

    for (let i = 1; i < this.saveQueue.length; i++) {
      const operation = this.saveQueue[i];
      const priority = priorityOrder[operation.priority];

      if (
        priority < lowestPriority ||
        (priority === lowestPriority && operation.timestamp < oldestTime)
      ) {
        lowestIndex = i;
        lowestPriority = priority;
        oldestTime = operation.timestamp;
      }
    }

    const removed = this.saveQueue.splice(lowestIndex, 1)[0];
    console.warn(
      `Removed operation ${removed.id} from queue due to size limit`
    );
  }

  /**
   * Clean up old operations that might be stuck
   */
  private cleanupOldOperations(): void {
    const now = Date.now();
    const oldOperations = this.saveQueue.filter(
      op => now - op.timestamp > SAVE_TIMEOUT * 2
    );

    if (oldOperations.length > 0) {
      this.saveQueue = this.saveQueue.filter(
        op => now - op.timestamp <= SAVE_TIMEOUT * 2
      );

      console.warn(
        `Cleaned up ${oldOperations.length} old auto-save operations`
      );
      this.updateQueueStatistics();
    }
  }

  /**
   * Update save statistics
   */
  private updateSaveStatistics(saveTime: number, success: boolean): void {
    this.statistics.totalSaves++;
    this.saveTimes.push(saveTime);

    if (success) {
      this.statistics.successfulSaves++;
      this.statistics.lastSaveTime = Date.now();
    } else {
      this.statistics.failedSaves++;
    }

    // Calculate average save time
    this.statistics.averageSaveTime =
      this.saveTimes.reduce((sum, time) => sum + time, 0) /
      this.saveTimes.length;

    // Calculate error rate
    this.statistics.errorRate =
      this.statistics.failedSaves / this.statistics.totalSaves;

    // Keep only recent save times for accurate averages
    if (this.saveTimes.length > 100) {
      this.saveTimes = this.saveTimes.slice(-50);
    }
  }

  /**
   * Update queue statistics
   */
  private updateQueueStatistics(): void {
    this.statistics.queueSize = this.saveQueue.length;
  }

  /**
   * Event listener management
   */
  on(event: AutoSaveEventType, listener: AutoSaveEventListener): void {
    this.eventListeners.get(event)?.add(listener);
  }

  off(event: AutoSaveEventType, listener: AutoSaveEventListener): void {
    this.eventListeners.get(event)?.delete(listener);
  }

  private emit(event: AutoSaveEventType, data: any): void {
    this.eventListeners.get(event)?.forEach(listener => {
      try {
        listener(data);
      } catch (error) {
        console.error(`Auto-save event listener error for ${event}:`, error);
      }
    });
  }

  /**
   * Get current statistics
   */
  getStatistics(): AutoSaveStatistics {
    return { ...this.statistics };
  }

  /**
   * Get queue status
   */
  getQueueStatus() {
    return {
      size: this.saveQueue.length,
      isProcessing: this.isProcessing,
      operations: this.saveQueue.map(op => ({
        id: op.id,
        priority: op.priority,
        timestamp: op.timestamp,
        retryCount: op.retryCount,
        age: Date.now() - op.timestamp,
      })),
    };
  }

  /**
   * Clear the save queue
   */
  clearQueue(): void {
    this.saveQueue = [];
    this.updateQueueStatistics();

    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
      this.debounceTimeout = null;
    }
  }

  /**
   * Enable or disable auto-save
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;

    if (!enabled) {
      this.clearQueue();
    }
  }

  /**
   * Check if auto-save is enabled
   */
  isAutoSaveEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary() {
    const stats = this.getStatistics();

    return {
      performance: {
        totalOperations: stats.totalSaves,
        successRate: `${((stats.successfulSaves / stats.totalSaves) * 100).toFixed(1)}%`,
        averageSaveTime: `${stats.averageSaveTime.toFixed(2)}ms`,
        errorRate: `${(stats.errorRate * 100).toFixed(2)}%`,
      },
      queue: {
        currentSize: stats.queueSize,
        isProcessing: stats.isProcessing,
        maxSize: MAX_QUEUE_SIZE,
      },
      storage: {
        compressionSavings: `${(stats.totalCompressionSavings / 1024).toFixed(2)}KB`,
        lastSave: stats.lastSaveTime
          ? new Date(stats.lastSaveTime).toLocaleString()
          : 'Never',
      },
    };
  }

  /**
   * Reset all statistics
   */
  resetStatistics(): void {
    this.statistics = {
      totalSaves: 0,
      successfulSaves: 0,
      failedSaves: 0,
      averageSaveTime: 0,
      totalCompressionSavings: 0,
      queueSize: this.saveQueue.length,
      isProcessing: this.isProcessing,
      errorRate: 0,
    };

    this.saveTimes = [];
  }
}

// Create singleton instance
export const autoSaveService = new AutoSaveService();

// Convenience functions
export const queueAutoSave = (canvasState: CanvasState, options?: any) =>
  autoSaveService.queueAutoSave(canvasState, options);

export const forceSave = (canvasState: CanvasState) =>
  autoSaveService.forceSave(canvasState);

export const getAutoSaveStatistics = () => autoSaveService.getStatistics();

export const getAutoSaveQueueStatus = () => autoSaveService.getQueueStatus();

export default autoSaveService;
