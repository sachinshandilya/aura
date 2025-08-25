/**
 * Storage Initialization Service
 *
 * This service handles the initialization of the storage system,
 * state restoration, and sets up monitoring for the application.
 */

import { store } from '@/store';
import { loadCanvas } from '@/store/slices/canvasSlice';
import { initializeHistory } from '@/store/slices/historySlice';
import { stateRestorationService } from './stateRestoration';
import { storageMonitor, startStorageMonitoring } from './storageMonitor';
import { autoSaveService } from './autoSaveService';
import { setRestorationMode } from '@/store/middleware/storageMiddleware';

// Initialization result
export interface StorageInitializationResult {
  success: boolean;
  restored: boolean;
  source: 'database' | 'default' | 'recovered';
  warnings: string[];
  errors: string[];
  metadata?: {
    restorationTime: number;
    storageHealth: string;
    autoSaveEnabled: boolean;
    monitoringActive: boolean;
  };
}

class StorageInitializationService {
  private isInitialized = false;
  private initializationPromise: Promise<StorageInitializationResult> | null =
    null;

  /**
   * Initialize the storage system
   */
  async initialize(): Promise<StorageInitializationResult> {
    // Return existing promise if already initializing
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    // Return success if already initialized
    if (this.isInitialized) {
      return {
        success: true,
        restored: false,
        source: 'default',
        warnings: ['Storage system already initialized'],
        errors: [],
      };
    }

    // Create initialization promise
    this.initializationPromise = this.performInitialization();
    return this.initializationPromise;
  }

  /**
   * Perform the actual initialization
   */
  private async performInitialization(): Promise<StorageInitializationResult> {
    const startTime = Date.now();
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      console.log('Initializing Aura Editor storage system...');

      // Step 1: Start storage monitoring
      startStorageMonitoring();
      warnings.push('Storage monitoring started');

      // Step 2: Check storage health
      const healthStatus = await storageMonitor.getHealthStatus();

      if (healthStatus.overall === 'critical') {
        warnings.push(
          'Storage is in critical state - some features may be limited'
        );
      } else if (healthStatus.overall === 'warning') {
        warnings.push('Storage warnings detected - monitoring closely');
      }

      // Step 3: Attempt state restoration
      setRestorationMode(true);

      let restorationResult;
      try {
        restorationResult = await stateRestorationService.restoreState();
        warnings.push(...restorationResult.warnings);
        errors.push(...restorationResult.errors);
      } catch (error) {
        errors.push(
          `State restoration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
        );

        // Create default restoration result
        restorationResult = {
          success: true,
          canvasState: this.getDefaultCanvasState(),
          source: 'default' as const,
          compressed: false,
          restorationTime: 0,
          warnings: [],
          errors: [],
        };
      }

      // Step 4: Apply restored state to store
      if (restorationResult.canvasState) {
        // Mark the action as restoration to prevent auto-save
        store.dispatch({
          ...loadCanvas(restorationResult.canvasState),
          meta: { isRestoration: true },
        });

        // Initialize history with the restored state
        store.dispatch(initializeHistory(restorationResult.canvasState));

        warnings.push(`Canvas state restored from ${restorationResult.source}`);
      }

      setRestorationMode(false);

      // Step 5: Set up auto-save event listeners
      this.setupAutoSaveEventListeners();

      // Step 6: Set up storage monitoring event listeners
      this.setupStorageEventListeners();

      // Mark as initialized
      this.isInitialized = true;
      const restorationTime = Date.now() - startTime;

      console.log(
        `Storage system initialized successfully in ${restorationTime}ms`
      );

      return {
        success: true,
        restored: restorationResult.source !== 'default',
        source: restorationResult.source,
        warnings,
        errors,
        metadata: {
          restorationTime,
          storageHealth: healthStatus.overall,
          autoSaveEnabled: autoSaveService.isAutoSaveEnabled(),
          monitoringActive: true,
        },
      };
    } catch (error) {
      errors.push(
        `Storage initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );

      console.error('Storage system initialization failed:', error);

      // Try to initialize with default state
      try {
        const defaultState = this.getDefaultCanvasState();
        store.dispatch(loadCanvas(defaultState));
        store.dispatch(initializeHistory(defaultState));

        warnings.push('Initialized with default state due to errors');
      } catch (fallbackError) {
        errors.push(
          `Fallback initialization failed: ${fallbackError instanceof Error ? fallbackError.message : 'Unknown error'}`
        );
      }

      return {
        success: false,
        restored: false,
        source: 'default',
        warnings,
        errors,
        metadata: {
          restorationTime: Date.now() - startTime,
          storageHealth: 'unknown',
          autoSaveEnabled: false,
          monitoringActive: false,
        },
      };
    }
  }

  /**
   * Setup auto-save event listeners
   */
  private setupAutoSaveEventListeners(): void {
    autoSaveService.on('save-completed', result => {
      console.log(`💾 Auto-save completed: ${result.operationId}`);

      // Record performance metrics
      storageMonitor.recordOperation('auto-save', result.saveTime, true);
    });

    autoSaveService.on('save-failed', result => {
      console.error(
        `❌ Auto-save failed: ${result.operationId} - ${result.error}`
      );

      // Record performance metrics
      storageMonitor.recordOperation('auto-save', result.saveTime, false);
    });

    autoSaveService.on('queue-full', data => {
      console.warn(`⚠️ Auto-save queue is full: ${data.queueSize} operations`);
    });
  }

  /**
   * Setup storage monitoring event listeners
   */
  private setupStorageEventListeners(): void {
    storageMonitor.on('quota-warning', warning => {
      console.warn(`⚠️ Storage warning (${warning.level}): ${warning.message}`);

      // You could show a toast notification here
      // toast.warning(warning.message, { recommendations: warning.recommendations });
    });

    storageMonitor.on('performance-degraded', data => {
      console.warn(`🐌 Storage performance degraded: ${data.type}`);
    });

    storageMonitor.on('cleanup-needed', data => {
      console.warn(
        `🧹 Storage cleanup recommended: ${data.suggestions.length} suggestions`
      );
    });

    storageMonitor.on('error', error => {
      console.error(`💥 Storage monitor error: ${error.message}`);
    });
  }

  /**
   * Get default canvas state
   */
  private getDefaultCanvasState() {
    return {
      components: {},
      rootComponents: [],
      selectedComponent: null,
      dragState: {
        isDragging: false,
        draggedComponentType: null,
        draggedComponentId: null,
        startPosition: null,
        currentPosition: null,
        dropZoneId: null,
        insertPosition: null,
      },
      componentCount: 0,
    };
  }

  /**
   * Check if storage system is initialized
   */
  isStorageInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Get storage system status
   */
  async getSystemStatus() {
    if (!this.isInitialized) {
      return {
        initialized: false,
        message: 'Storage system not initialized',
      };
    }

    try {
      const [healthStatus, autoSaveStats, restorationInfo] = await Promise.all([
        storageMonitor.getHealthStatus(),
        Promise.resolve(autoSaveService.getStatistics()),
        stateRestorationService.getRestorationInfo(),
      ]);

      return {
        initialized: true,
        storage: {
          health: healthStatus.overall,
          quota: healthStatus.quota,
          warnings: healthStatus.warnings.length,
        },
        autoSave: {
          enabled: autoSaveService.isAutoSaveEnabled(),
          totalSaves: autoSaveStats.totalSaves,
          successRate:
            autoSaveStats.totalSaves > 0
              ? (autoSaveStats.successfulSaves / autoSaveStats.totalSaves) * 100
              : 100,
          queueSize: autoSaveStats.queueSize,
        },
        restoration: {
          hasStoredState: restorationInfo.hasStoredState,
          availableStates: restorationInfo.availableStates,
          supportedVersions: restorationInfo.supportedVersions.length,
        },
      };
    } catch (error) {
      return {
        initialized: true,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Shutdown the storage system
   */
  async shutdown(): Promise<void> {
    try {
      console.log('Shutting down storage system...');

      // Stop monitoring
      storageMonitor.stopMonitoring();

      // Clear auto-save queue
      autoSaveService.clearQueue();

      // Close database connections
      await import('./database').then(({ database }) => database.close());

      this.isInitialized = false;
      this.initializationPromise = null;

      console.log('Storage system shutdown complete');
    } catch (error) {
      console.error('Storage system shutdown error:', error);
    }
  }

  /**
   * Force a manual save of current state
   */
  async forceSave(): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Storage system not initialized');
    }

    const currentState = store.getState().canvas;
    await autoSaveService.forceSave(currentState);
  }

  /**
   * Export current storage data
   */
  async exportData() {
    if (!this.isInitialized) {
      throw new Error('Storage system not initialized');
    }

    const { database } = await import('./database');
    return await database.exportData();
  }
}

// Create singleton instance
export const storageInitializer = new StorageInitializationService();

// Convenience functions
export const initializeStorage = () => storageInitializer.initialize();
export const isStorageInitialized = () =>
  storageInitializer.isStorageInitialized();
export const getStorageSystemStatus = () =>
  storageInitializer.getSystemStatus();
export const shutdownStorage = () => storageInitializer.shutdown();
export const forceSaveCurrentState = () => storageInitializer.forceSave();
export const exportStorageData = () => storageInitializer.exportData();

export default storageInitializer;
