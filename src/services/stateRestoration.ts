/**
 * State Restoration Service
 *
 * This service handles loading and restoring canvas states from IndexedDB
 * with version compatibility checking, corruption detection, and graceful
 * fallback mechanisms to ensure reliable application startup.
 */

import type { CanvasState, HistoryEntry } from '@/store/types';
import { database, type StoredCanvasState } from './database';
import { decompressCanvasState } from '@/utils/storageCompression';
import {
  validateCanvasState,
  recoverFromValidationErrors,
} from '@/utils/stateValidation';

// Restoration configuration
const RESTORATION_TIMEOUT = 500; // 500ms timeout as per requirements
const SUPPORTED_VERSIONS = ['1.0.0']; // Add more versions as needed
const MAX_RESTORATION_ATTEMPTS = 3;

// Restoration result interface
export interface RestorationResult {
  success: boolean;
  canvasState?: CanvasState;
  historyEntries?: HistoryEntry[];
  source: 'database' | 'default' | 'recovered';
  version?: string;
  compressed: boolean;
  restorationTime: number;
  warnings: string[];
  errors: string[];
  metadata?: {
    originalStateId?: string;
    lastSaveTime?: number;
    isAutoSave?: boolean;
    compressionRatio?: number;
  };
}

// Migration interface for future version compatibility
export interface StateMigration {
  fromVersion: string;
  toVersion: string;
  migrate: (oldState: any) => CanvasState;
  validate?: (state: any) => boolean;
}

class StateRestorationService {
  private migrations: Map<string, StateMigration> = new Map();
  private restorationAttempts = 0;

  constructor() {
    this.setupMigrations();
  }

  /**
   * Restore canvas state on application startup
   */
  async restoreState(): Promise<RestorationResult> {
    const startTime = Date.now();
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      // Set timeout for restoration operation
      const restorationPromise = this.performRestoration(warnings, errors);
      const timeoutPromise = new Promise<RestorationResult>((_, reject) => {
        setTimeout(
          () => reject(new Error('Restoration timeout')),
          RESTORATION_TIMEOUT
        );
      });

      const result = await Promise.race([restorationPromise, timeoutPromise]);
      result.restorationTime = Date.now() - startTime;

      return result;
    } catch (error) {
      const restorationTime = Date.now() - startTime;
      errors.push(
        error instanceof Error ? error.message : 'Unknown restoration error'
      );

      // Return default state on timeout or critical error
      return {
        success: true,
        canvasState: this.getDefaultCanvasState(),
        source: 'default',
        compressed: false,
        restorationTime,
        warnings,
        errors,
      };
    }
  }

  /**
   * Perform the actual restoration process
   */
  private async performRestoration(
    warnings: string[],
    errors: string[]
  ): Promise<RestorationResult> {
    try {
      // Try to load the latest canvas state
      const storedState = await database.loadLatestCanvasState();

      if (!storedState) {
        warnings.push('No saved state found, using default state');
        return {
          success: true,
          canvasState: this.getDefaultCanvasState(),
          source: 'default',
          compressed: false,
          restorationTime: 0,
          warnings,
          errors,
        };
      }

      // Validate version compatibility
      const versionCheck = this.checkVersionCompatibility(storedState.version);
      if (!versionCheck.compatible) {
        if (versionCheck.canMigrate) {
          warnings.push(
            `Migrating from version ${storedState.version} to current version`
          );
          return await this.migrateAndRestore(storedState, warnings, errors);
        } else {
          errors.push(`Incompatible version: ${storedState.version}`);
          return {
            success: true,
            canvasState: this.getDefaultCanvasState(),
            source: 'default',
            compressed: false,
            restorationTime: 0,
            warnings,
            errors,
          };
        }
      }

      // Restore the canvas state
      return await this.restoreCanvasState(storedState, warnings, errors);
    } catch (error) {
      errors.push(
        `Restoration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );

      // Try recovery if this is not the final attempt
      if (this.restorationAttempts < MAX_RESTORATION_ATTEMPTS) {
        this.restorationAttempts++;
        warnings.push(
          `Attempting recovery (attempt ${this.restorationAttempts})`
        );
        return await this.attemptRecovery(warnings, errors);
      }

      // Final fallback to default state
      return {
        success: true,
        canvasState: this.getDefaultCanvasState(),
        source: 'default',
        compressed: false,
        restorationTime: 0,
        warnings,
        errors,
      };
    }
  }

  /**
   * Restore canvas state from stored data
   */
  private async restoreCanvasState(
    storedState: StoredCanvasState,
    warnings: string[],
    errors: string[]
  ): Promise<RestorationResult> {
    try {
      let canvasState = storedState.canvasState;

      // Handle compressed data
      if (storedState.compressed) {
        try {
          // Decompress the canvas state (assuming it was stored as compressed JSON)
          const compressionResult = decompressCanvasState(
            JSON.stringify(storedState.canvasState)
          );

          if (compressionResult) {
            canvasState = compressionResult;
            warnings.push('Successfully decompressed state');
          } else {
            warnings.push('Decompression failed, using stored state as-is');
          }
        } catch (error) {
          warnings.push(
            `Decompression error: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
        }
      }

      // Validate the restored state
      const validationResult = validateCanvasState(canvasState);

      if (!validationResult.isValid) {
        warnings.push(
          `State validation found ${validationResult.errors.length} errors`
        );

        if (validationResult.canRecover) {
          try {
            canvasState = recoverFromValidationErrors(
              canvasState,
              validationResult
            );
            warnings.push('State recovered from validation errors');
          } catch (recoveryError) {
            errors.push(
              `State recovery failed: ${recoveryError instanceof Error ? recoveryError.message : 'Unknown error'}`
            );
            throw new Error('State validation and recovery failed');
          }
        } else {
          errors.push('State validation failed and cannot be recovered');
          throw new Error('Corrupted state cannot be recovered');
        }
      }

      // Load associated history entries if needed
      let historyEntries: HistoryEntry[] = [];
      try {
        const storedHistoryEntries = await database.loadHistoryEntries(
          storedState.id
        );
        historyEntries = storedHistoryEntries.map(entry => ({
          canvasState: entry.canvasState,
          timestamp: entry.timestamp,
          actionType: entry.actionType,
        }));
      } catch (historyError) {
        warnings.push(
          `Failed to load history entries: ${historyError instanceof Error ? historyError.message : 'Unknown error'}`
        );
      }

      return {
        success: true,
        canvasState,
        historyEntries: historyEntries.length > 0 ? historyEntries : undefined,
        source: 'database',
        version: storedState.version,
        compressed: storedState.compressed,
        restorationTime: 0,
        warnings,
        errors,
        metadata: {
          originalStateId: storedState.id,
          lastSaveTime: storedState.timestamp,
          isAutoSave: storedState.isAutoSave,
          compressionRatio: storedState.compressedSize
            ? storedState.compressedSize / storedState.originalSize
            : undefined,
        },
      };
    } catch (error) {
      errors.push(
        `Canvas state restoration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      throw error;
    }
  }

  /**
   * Attempt to recover from corrupted or failed state
   */
  private async attemptRecovery(
    warnings: string[],
    errors: string[]
  ): Promise<RestorationResult> {
    try {
      // Try to get multiple recent states for recovery
      const recentStates = await database.getCanvasStates(5, 0);

      for (const storedState of recentStates) {
        try {
          const result = await this.restoreCanvasState(storedState, [], []);
          if (result.success) {
            warnings.push(
              `Recovered using state from ${new Date(storedState.timestamp).toLocaleString()}`
            );
            return {
              ...result,
              source: 'recovered',
              warnings: [...warnings, ...result.warnings],
              errors: [...errors, ...result.errors],
            };
          }
        } catch {
          // Continue to next state
          continue;
        }
      }

      // If all recovery attempts failed, return default state
      warnings.push('All recovery attempts failed, using default state');
      return {
        success: true,
        canvasState: this.getDefaultCanvasState(),
        source: 'default',
        compressed: false,
        restorationTime: 0,
        warnings,
        errors,
      };
    } catch (error) {
      errors.push(
        `Recovery attempt failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      throw error;
    }
  }

  /**
   * Check version compatibility
   */
  private checkVersionCompatibility(version: string): {
    compatible: boolean;
    canMigrate: boolean;
    migrationPath?: string;
  } {
    // Check if version is directly supported
    if (SUPPORTED_VERSIONS.includes(version)) {
      return { compatible: true, canMigrate: false };
    }

    // Check if migration is available
    const migrationKey = `${version}->${SUPPORTED_VERSIONS[0]}`;
    if (this.migrations.has(migrationKey)) {
      return {
        compatible: false,
        canMigrate: true,
        migrationPath: migrationKey,
      };
    }

    // Version not compatible and no migration available
    return { compatible: false, canMigrate: false };
  }

  /**
   * Migrate and restore state from older version
   */
  private async migrateAndRestore(
    storedState: StoredCanvasState,
    warnings: string[],
    errors: string[]
  ): Promise<RestorationResult> {
    try {
      const migrationKey = `${storedState.version}->${SUPPORTED_VERSIONS[0]}`;
      const migration = this.migrations.get(migrationKey);

      if (!migration) {
        throw new Error(`No migration available for ${migrationKey}`);
      }

      // Perform migration
      const migratedState = migration.migrate(storedState.canvasState);

      // Validate migrated state
      if (migration.validate && !migration.validate(migratedState)) {
        throw new Error('Migration validation failed');
      }

      // Create new stored state with migrated data
      const migratedStoredState: StoredCanvasState = {
        ...storedState,
        canvasState: migratedState,
        version: SUPPORTED_VERSIONS[0],
      };

      // Save the migrated state
      await database.saveCanvasState(migratedState, false);

      warnings.push(
        `Successfully migrated from version ${storedState.version}`
      );

      return await this.restoreCanvasState(
        migratedStoredState,
        warnings,
        errors
      );
    } catch (error) {
      errors.push(
        `Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      throw error;
    }
  }

  /**
   * Get default canvas state
   */
  private getDefaultCanvasState(): CanvasState {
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
   * Setup state migrations for version compatibility
   */
  private setupMigrations(): void {
    // Example migration (add more as versions evolve)
    // this.addMigration({
    //   fromVersion: '0.9.0',
    //   toVersion: '1.0.0',
    //   migrate: (oldState: any) => {
    //     // Transform old state format to new format
    //     return {
    //       ...oldState,
    //       // Add any new required fields or transform existing ones
    //     };
    //   },
    //   validate: (state: any) => {
    //     // Validate the migrated state
    //     return state && typeof state === 'object';
    //   },
    // });
  }

  /**
   * Add a state migration
   */
  addMigration(migration: StateMigration): void {
    const key = `${migration.fromVersion}->${migration.toVersion}`;
    this.migrations.set(key, migration);
  }

  /**
   * Remove a state migration
   */
  removeMigration(fromVersion: string, toVersion: string): void {
    const key = `${fromVersion}->${toVersion}`;
    this.migrations.delete(key);
  }

  /**
   * Get all available migrations
   */
  getAvailableMigrations(): string[] {
    return Array.from(this.migrations.keys());
  }

  /**
   * Manually restore a specific state by ID
   */
  async restoreSpecificState(stateId: string): Promise<RestorationResult> {
    const startTime = Date.now();
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      const storedState = await database.loadCanvasState(stateId);

      if (!storedState) {
        errors.push(`State with ID ${stateId} not found`);
        return {
          success: false,
          source: 'default',
          compressed: false,
          restorationTime: Date.now() - startTime,
          warnings,
          errors,
        };
      }

      const result = await this.restoreCanvasState(
        storedState,
        warnings,
        errors
      );
      result.restorationTime = Date.now() - startTime;

      return result;
    } catch (error) {
      errors.push(
        `Failed to restore specific state: ${error instanceof Error ? error.message : 'Unknown error'}`
      );

      return {
        success: false,
        source: 'default',
        compressed: false,
        restorationTime: Date.now() - startTime,
        warnings,
        errors,
      };
    }
  }

  /**
   * Get restoration capabilities and status
   */
  async getRestorationInfo() {
    try {
      const [latestState, recentStates, dbStats] = await Promise.all([
        database.loadLatestCanvasState(),
        database.getCanvasStates(5, 0),
        database.getStatistics(),
      ]);

      return {
        hasStoredState: !!latestState,
        latestStateInfo: latestState
          ? {
              id: latestState.id,
              timestamp: latestState.timestamp,
              version: latestState.version,
              isAutoSave: latestState.isAutoSave,
              compressed: latestState.compressed,
              age: Date.now() - latestState.timestamp,
            }
          : null,
        availableStates: recentStates.length,
        supportedVersions: SUPPORTED_VERSIONS,
        availableMigrations: this.getAvailableMigrations(),
        databaseStats: dbStats,
      };
    } catch (error) {
      console.error('Failed to get restoration info:', error);
      return {
        hasStoredState: false,
        latestStateInfo: null,
        availableStates: 0,
        supportedVersions: SUPPORTED_VERSIONS,
        availableMigrations: [],
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Reset restoration attempt counter
   */
  resetRestorationAttempts(): void {
    this.restorationAttempts = 0;
  }
}

// Create singleton instance
export const stateRestorationService = new StateRestorationService();

// Convenience functions
export const restoreState = () => stateRestorationService.restoreState();
export const restoreSpecificState = (stateId: string) =>
  stateRestorationService.restoreSpecificState(stateId);
export const getRestorationInfo = () =>
  stateRestorationService.getRestorationInfo();

export default stateRestorationService;
