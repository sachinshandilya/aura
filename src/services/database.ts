/**
 * IndexedDB Database Service using Dexie.js
 *
 * This service provides a robust interface for storing and retrieving
 * canvas states, history entries, user preferences, and metadata
 * with TypeScript support and automatic schema management.
 */

import Dexie, { type Table, type Transaction } from 'dexie';
import type { CanvasState, HistoryEntry } from '@/store/types';

// Database interfaces
export interface StoredCanvasState {
  id: string;
  timestamp: number;
  version: string;
  canvasState: CanvasState;
  isAutoSave: boolean;
  compressed: boolean;
  originalSize: number;
  compressedSize?: number;
}

export interface StoredHistoryEntry extends HistoryEntry {
  id: string;
  canvasStateId: string; // Reference to stored canvas state
  compressed: boolean;
}

export interface UserPreference {
  id: string;
  key: string;
  value: any;
  timestamp: number;
  type: 'string' | 'number' | 'boolean' | 'object';
}

export interface DatabaseMetadata {
  id: string;
  key: string;
  value: any;
  timestamp: number;
  description?: string;
}

export interface SessionInfo {
  id: string;
  sessionId: string;
  startTime: number;
  endTime?: number;
  totalActions: number;
  totalSaves: number;
  isActive: number; // Using number instead of boolean for IndexedDB compatibility
}

export interface StorageQuota {
  id: string;
  used: number;
  total: number;
  percentage: number;
  timestamp: number;
  warnings: string[];
}

// Main database interface
export interface AuraDatabase extends Dexie {
  canvasStates: Table<StoredCanvasState, string>;
  historyEntries: Table<StoredHistoryEntry, string>;
  userPreferences: Table<UserPreference, string>;
  metadata: Table<DatabaseMetadata, string>;
  sessions: Table<SessionInfo, string>;
  quotaInfo: Table<StorageQuota, string>;
}

// Database configuration
const DATABASE_NAME = 'AuraEditor';
const DATABASE_VERSION = 1;
const APP_VERSION = '1.0.0';

class AuraEditorDatabase extends Dexie implements AuraDatabase {
  canvasStates!: Table<StoredCanvasState, string>;
  historyEntries!: Table<StoredHistoryEntry, string>;
  userPreferences!: Table<UserPreference, string>;
  metadata!: Table<DatabaseMetadata, string>;
  sessions!: Table<SessionInfo, string>;
  quotaInfo!: Table<StorageQuota, string>;

  constructor() {
    super(DATABASE_NAME);

    // Define database schema
    this.version(DATABASE_VERSION).stores({
      canvasStates: 'id, timestamp, version, isAutoSave, compressed',
      historyEntries: 'id, canvasStateId, timestamp, actionType',
      userPreferences: 'id, key, timestamp, type',
      metadata: 'id, key, timestamp',
      sessions: 'id, sessionId, startTime, endTime, isActive',
      quotaInfo: 'id, timestamp, percentage, used',
    });

    // Note: Hooks temporarily disabled due to TypeScript compatibility issues
    // Will be re-enabled in a future update
  }

  /**
   * Initialize the database and set up default metadata
   */
  async initialize(): Promise<void> {
    try {
      await this.open();

      // Set up default metadata
      await this.setMetadata('version', APP_VERSION);
      await this.setMetadata('initialized', Date.now());
      await this.setMetadata('lastAccess', Date.now());

      // Initialize current session
      await this.initializeSession();

      console.log('Aura Editor database initialized successfully');
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  /**
   * Save a canvas state to the database
   */
  async saveCanvasState(
    canvasState: CanvasState,
    isAutoSave = true,
    options: {
      compress?: boolean;
      originalSize?: number;
      compressedSize?: number;
    } = {}
  ): Promise<string> {
    const id = `canvas_${Date.now()}_${Math.random().toString(36).substring(2)}`;

    const storedState: StoredCanvasState = {
      id,
      timestamp: Date.now(),
      version: APP_VERSION,
      canvasState,
      isAutoSave,
      compressed: options.compress || false,
      originalSize: options.originalSize || 0,
      compressedSize: options.compressedSize,
    };

    await this.canvasStates.add(storedState);
    await this.updateMetadata('lastSave', Date.now());

    return id;
  }

  /**
   * Load the most recent canvas state
   */
  async loadLatestCanvasState(): Promise<StoredCanvasState | null> {
    const latest = await this.canvasStates
      .orderBy('timestamp')
      .reverse()
      .first();

    if (latest) {
      await this.updateMetadata('lastLoad', Date.now());
    }

    return latest || null;
  }

  /**
   * Load a specific canvas state by ID
   */
  async loadCanvasState(id: string): Promise<StoredCanvasState | null> {
    const state = await this.canvasStates.get(id);

    if (state) {
      await this.updateMetadata('lastLoad', Date.now());
    }

    return state || null;
  }

  /**
   * Get all canvas states with pagination
   */
  async getCanvasStates(
    limit = 10,
    offset = 0,
    autoSaveOnly = false
  ): Promise<StoredCanvasState[]> {
    let query = this.canvasStates.orderBy('timestamp').reverse();

    if (autoSaveOnly) {
      query = query.filter(state => state.isAutoSave);
    }

    return await query.offset(offset).limit(limit).toArray();
  }

  /**
   * Delete old canvas states to maintain storage limits
   */
  async cleanupOldStates(trans?: Transaction): Promise<void> {
    const MAX_STORED_STATES = 10;

    const collection = trans ? trans.table('canvasStates') : this.canvasStates;
    const count = await collection.count();

    if (count >= MAX_STORED_STATES) {
      const deleteCount = count - MAX_STORED_STATES + 1;
      const oldStates = await collection
        .orderBy('timestamp')
        .limit(deleteCount)
        .toArray();

      for (const state of oldStates) {
        await collection.delete(state.id);
        // Also delete associated history entries
        await this.historyEntries
          .where('canvasStateId')
          .equals(state.id)
          .delete();
      }

      console.log(`Cleaned up ${deleteCount} old canvas states`);
    }
  }

  /**
   * Save a history entry
   */
  async saveHistoryEntry(
    historyEntry: HistoryEntry,
    canvasStateId: string,
    compressed = false
  ): Promise<string> {
    const id = `history_${Date.now()}_${Math.random().toString(36).substring(2)}`;

    const storedEntry: StoredHistoryEntry = {
      id,
      ...historyEntry,
      canvasStateId,
      compressed,
    };

    await this.historyEntries.add(storedEntry);
    return id;
  }

  /**
   * Load history entries for a canvas state
   */
  async loadHistoryEntries(
    canvasStateId: string
  ): Promise<StoredHistoryEntry[]> {
    return await this.historyEntries
      .where('canvasStateId')
      .equals(canvasStateId)
      .sortBy('timestamp');
  }

  /**
   * Set user preference
   */
  async setUserPreference(key: string, value: any): Promise<void> {
    const type = typeof value;
    const preference: UserPreference = {
      id: key,
      key,
      value,
      timestamp: Date.now(),
      type: Array.isArray(value) ? 'object' : (type as any),
    };

    await this.userPreferences.put(preference);
  }

  /**
   * Get user preference
   */
  async getUserPreference<T = any>(
    key: string,
    defaultValue?: T
  ): Promise<T | undefined> {
    const preference = await this.userPreferences.get(key);
    return preference ? preference.value : defaultValue;
  }

  /**
   * Set metadata
   */
  async setMetadata(
    key: string,
    value: any,
    trans?: Transaction
  ): Promise<void> {
    const metadata: DatabaseMetadata = {
      id: key,
      key,
      value,
      timestamp: Date.now(),
    };

    const collection = trans ? trans.table('metadata') : this.metadata;
    await collection.put(metadata);
  }

  /**
   * Get metadata
   */
  async getMetadata<T = any>(
    key: string,
    defaultValue?: T
  ): Promise<T | undefined> {
    const metadata = await this.metadata.get(key);
    return metadata ? metadata.value : defaultValue;
  }

  /**
   * Update metadata
   */
  async updateMetadata(
    key: string,
    value: any,
    trans?: Transaction
  ): Promise<void> {
    await this.setMetadata(key, value, trans);
  }

  /**
   * Initialize session tracking
   */
  async initializeSession(): Promise<string> {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2)}`;

    // End any previous active sessions
    await this.sessions.where('isActive').equals(1).modify({
      isActive: 0,
      endTime: Date.now(),
    });

    const session: SessionInfo = {
      id: sessionId,
      sessionId,
      startTime: Date.now(),
      totalActions: 0,
      totalSaves: 0,
      isActive: 1,
    };

    await this.sessions.add(session);
    return sessionId;
  }

  /**
   * Update session activity
   */
  async updateSessionActivity(): Promise<void> {
    const activeSession = await this.sessions
      .where('isActive')
      .equals(1)
      .first();

    if (activeSession) {
      await this.sessions.update(activeSession.id, {
        totalSaves: activeSession.totalSaves + 1,
      });
    }
  }

  /**
   * End current session
   */
  async endSession(): Promise<void> {
    await this.sessions.where('isActive').equals(1).modify({
      isActive: 0,
      endTime: Date.now(),
    });
  }

  /**
   * Get storage quota information
   */
  async updateStorageQuota(): Promise<StorageQuota | null> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        const used = estimate.usage || 0;
        const total = estimate.quota || 0;
        const percentage = total > 0 ? (used / total) * 100 : 0;

        const warnings: string[] = [];
        if (percentage > 95) {
          warnings.push('critical');
        } else if (percentage > 90) {
          warnings.push('high');
        } else if (percentage > 80) {
          warnings.push('medium');
        }

        const quotaInfo: StorageQuota = {
          id: 'current',
          used,
          total,
          percentage,
          timestamp: Date.now(),
          warnings,
        };

        await this.quotaInfo.put(quotaInfo);
        return quotaInfo;
      } catch (error) {
        console.error('Failed to get storage quota:', error);
      }
    }

    return null;
  }

  /**
   * Get database statistics
   */
  async getStatistics() {
    const [
      canvasStateCount,
      historyEntryCount,
      preferenceCount,
      sessionCount,
      quotaInfo,
    ] = await Promise.all([
      this.canvasStates.count(),
      this.historyEntries.count(),
      this.userPreferences.count(),
      this.sessions.count(),
      this.updateStorageQuota(),
    ]);

    const oldestState = await this.canvasStates.orderBy('timestamp').first();
    const newestState = await this.canvasStates
      .orderBy('timestamp')
      .reverse()
      .first();

    return {
      canvasStates: canvasStateCount,
      historyEntries: historyEntryCount,
      userPreferences: preferenceCount,
      sessions: sessionCount,
      storage: quotaInfo,
      timeRange: {
        oldest: oldestState?.timestamp,
        newest: newestState?.timestamp,
      },
      totalSize: quotaInfo?.used || 0,
    };
  }

  /**
   * Clear all data (emergency cleanup)
   */
  async clearAllData(): Promise<void> {
    await Promise.all([
      this.canvasStates.clear(),
      this.historyEntries.clear(),
      this.userPreferences.clear(),
      this.metadata.clear(),
      this.sessions.clear(),
      this.quotaInfo.clear(),
    ]);

    // Reinitialize
    await this.initialize();
  }

  /**
   * Export all data for backup
   */
  async exportData() {
    const [
      canvasStates,
      historyEntries,
      userPreferences,
      metadata,
      sessions,
      quotaInfo,
    ] = await Promise.all([
      this.canvasStates.toArray(),
      this.historyEntries.toArray(),
      this.userPreferences.toArray(),
      this.metadata.toArray(),
      this.sessions.toArray(),
      this.quotaInfo.toArray(),
    ]);

    return {
      version: APP_VERSION,
      exportDate: Date.now(),
      data: {
        canvasStates,
        historyEntries,
        userPreferences,
        metadata,
        sessions,
        quotaInfo,
      },
    };
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    await this.endSession();
    super.close();
  }
}

// Create singleton instance
export const database = new AuraEditorDatabase();

// Initialize on import
database.initialize().catch(error => {
  console.error('Failed to initialize Aura Editor database:', error);
});

export default database;
