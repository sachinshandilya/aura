/**
 * Storage Monitoring Service
 *
 * This service provides real-time monitoring of storage usage, quota tracking,
 * performance metrics, and automated warnings when storage limits are approached.
 */

import { database } from './database';

// Configuration constants
const MONITORING_INTERVAL = 1000; // 1 second monitoring interval
const WARNING_THRESHOLDS = {
  low: 80, // 80% - Show warning
  medium: 90, // 90% - Prompt for cleanup
  high: 95, // 95% - Prevent new saves
  critical: 98, // 98% - Emergency cleanup
} as const;

const PERFORMANCE_SAMPLE_SIZE = 100; // Keep last 100 performance samples

// Storage quota information
export interface StorageQuotaInfo {
  used: number;
  total: number;
  available: number;
  percentage: number;
  unit: 'bytes' | 'KB' | 'MB' | 'GB';
  formattedUsed: string;
  formattedTotal: string;
  formattedAvailable: string;
}

// Storage warning levels
export type StorageWarningLevel = keyof typeof WARNING_THRESHOLDS;

// Storage warning information
export interface StorageWarning {
  level: StorageWarningLevel;
  percentage: number;
  message: string;
  recommendations: string[];
  timestamp: number;
  threshold: number;
}

// Performance metrics
export interface StoragePerformanceMetrics {
  averageReadTime: number;
  averageWriteTime: number;
  totalOperations: number;
  successRate: number;
  errorRate: number;
  lastOperationTime: number;
  operationsPerSecond: number;
}

// Storage health status
export interface StorageHealthStatus {
  overall: 'excellent' | 'good' | 'warning' | 'critical';
  quota: StorageQuotaInfo;
  warnings: StorageWarning[];
  performance: StoragePerformanceMetrics;
  browserSupport: {
    indexedDB: boolean;
    storageAPI: boolean;
    persistentStorage: boolean;
  };
  lastUpdate: number;
}

// Event types
type StorageEventType =
  | 'quota-warning'
  | 'performance-degraded'
  | 'error'
  | 'cleanup-needed';
type StorageEventListener = (data: any) => void;

class StorageMonitorService {
  private monitoringInterval: NodeJS.Timeout | null = null;
  private isMonitoring = false;
  private quotaInfo: StorageQuotaInfo | null = null;
  private currentWarnings: StorageWarning[] = [];
  private performanceSamples: Array<{
    operation: string;
    time: number;
    success: boolean;
    timestamp: number;
  }> = [];
  private eventListeners = new Map<
    StorageEventType,
    Set<StorageEventListener>
  >();
  private lastQuotaCheck = 0;
  private operationCount = 0;

  constructor() {
    // Initialize event listener sets
    this.eventListeners.set('quota-warning', new Set());
    this.eventListeners.set('performance-degraded', new Set());
    this.eventListeners.set('error', new Set());
    this.eventListeners.set('cleanup-needed', new Set());

    // Check browser support
    this.checkBrowserSupport();
  }

  /**
   * Start storage monitoring
   */
  startMonitoring(): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;

    // Initial quota check
    this.updateQuotaInfo();

    // Set up monitoring interval
    this.monitoringInterval = setInterval(() => {
      this.performMonitoringCycle();
    }, MONITORING_INTERVAL);

    console.log('Storage monitoring started');
  }

  /**
   * Stop storage monitoring
   */
  stopMonitoring(): void {
    if (!this.isMonitoring) {
      return;
    }

    this.isMonitoring = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    console.log('Storage monitoring stopped');
  }

  /**
   * Perform a monitoring cycle
   */
  private async performMonitoringCycle(): Promise<void> {
    try {
      // Update quota info every few cycles to avoid excessive API calls
      const now = Date.now();
      if (now - this.lastQuotaCheck > 5000) {
        // Every 5 seconds
        await this.updateQuotaInfo();
        this.lastQuotaCheck = now;
      }

      // Check for warnings
      this.checkForWarnings();

      // Monitor performance
      this.checkPerformance();

      // Cleanup old data if needed
      await this.checkForCleanupNeeds();
    } catch (error) {
      console.error('Storage monitoring cycle error:', error);
      this.emit('error', {
        message: 'Monitoring cycle failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now(),
      });
    }
  }

  /**
   * Update storage quota information
   */
  private async updateQuotaInfo(): Promise<void> {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const used = estimate.usage || 0;
        const total = estimate.quota || 0;
        const available = total - used;
        const percentage = total > 0 ? (used / total) * 100 : 0;

        // Determine appropriate unit
        const unit = this.getAppropriateUnit(total);

        this.quotaInfo = {
          used,
          total,
          available,
          percentage,
          unit,
          formattedUsed: this.formatBytes(used, unit),
          formattedTotal: this.formatBytes(total, unit),
          formattedAvailable: this.formatBytes(available, unit),
        };

        // Update database quota info
        await database.updateStorageQuota();
      } else {
        // Fallback for browsers without Storage API
        this.quotaInfo = {
          used: 0,
          total: 0,
          available: 0,
          percentage: 0,
          unit: 'bytes',
          formattedUsed: 'Unknown',
          formattedTotal: 'Unknown',
          formattedAvailable: 'Unknown',
        };
      }
    } catch (error) {
      console.error('Failed to update quota info:', error);
    }
  }

  /**
   * Check for storage warnings
   */
  private checkForWarnings(): void {
    if (!this.quotaInfo) return;

    const { percentage } = this.quotaInfo;
    const existingWarnings = new Set(this.currentWarnings.map(w => w.level));

    // Check each warning threshold
    Object.entries(WARNING_THRESHOLDS).forEach(([level, threshold]) => {
      const warningLevel = level as StorageWarningLevel;

      if (percentage >= threshold && !existingWarnings.has(warningLevel)) {
        const warning = this.createWarning(warningLevel, percentage, threshold);
        this.currentWarnings.push(warning);
        this.emit('quota-warning', warning);
      }
    });

    // Remove warnings that are no longer applicable
    this.currentWarnings = this.currentWarnings.filter(
      warning => percentage >= WARNING_THRESHOLDS[warning.level]
    );
  }

  /**
   * Create a storage warning
   */
  private createWarning(
    level: StorageWarningLevel,
    percentage: number,
    threshold: number
  ): StorageWarning {
    const recommendations: string[] = [];
    let message: string;

    switch (level) {
      case 'low':
        message = `Storage usage is at ${percentage.toFixed(1)}%. Consider cleaning up old data.`;
        recommendations.push('Review and delete old canvas states');
        recommendations.push('Clear browser cache if needed');
        break;

      case 'medium':
        message = `Storage usage is at ${percentage.toFixed(1)}%. Cleanup recommended.`;
        recommendations.push('Delete older auto-saves');
        recommendations.push('Export important projects');
        recommendations.push('Clear history entries');
        break;

      case 'high':
        message = `Storage usage is critically high at ${percentage.toFixed(1)}%. New saves may fail.`;
        recommendations.push('Immediate cleanup required');
        recommendations.push('Export current work');
        recommendations.push('Delete non-essential data');
        break;

      case 'critical':
        message = `Storage usage is at ${percentage.toFixed(1)}%. Emergency cleanup initiated.`;
        recommendations.push('Automatic cleanup in progress');
        recommendations.push('Save work externally');
        recommendations.push('Consider using export functionality');
        break;

      default:
        message = `Storage usage is at ${percentage.toFixed(1)}%.`;
    }

    return {
      level,
      percentage,
      message,
      recommendations,
      timestamp: Date.now(),
      threshold,
    };
  }

  /**
   * Check performance metrics
   */
  private checkPerformance(): void {
    if (this.performanceSamples.length === 0) return;

    const recentSamples = this.performanceSamples.slice(-20); // Last 20 operations
    const averageTime =
      recentSamples.reduce((sum, sample) => sum + sample.time, 0) /
      recentSamples.length;
    const errorRate =
      recentSamples.filter(sample => !sample.success).length /
      recentSamples.length;

    // Check for performance degradation
    if (averageTime > 1000) {
      // Over 1 second average
      this.emit('performance-degraded', {
        type: 'slow-operations',
        averageTime,
        threshold: 1000,
        timestamp: Date.now(),
      });
    }

    if (errorRate > 0.1) {
      // Over 10% error rate
      this.emit('performance-degraded', {
        type: 'high-error-rate',
        errorRate: errorRate * 100,
        threshold: 10,
        timestamp: Date.now(),
      });
    }
  }

  /**
   * Check if cleanup is needed
   */
  private async checkForCleanupNeeds(): Promise<void> {
    if (!this.quotaInfo) return;

    // Trigger cleanup recommendations at medium warning level
    if (this.quotaInfo.percentage >= WARNING_THRESHOLDS.medium) {
      try {
        const stats = await database.getStatistics();

        const cleanupSuggestions = [];

        if (stats.canvasStates > 20) {
          cleanupSuggestions.push({
            type: 'old-canvas-states',
            count: stats.canvasStates - 10,
            estimatedSavings: 'Unknown',
          });
        }

        if (stats.historyEntries > 50) {
          cleanupSuggestions.push({
            type: 'old-history-entries',
            count: stats.historyEntries - 25,
            estimatedSavings: 'Unknown',
          });
        }

        if (cleanupSuggestions.length > 0) {
          this.emit('cleanup-needed', {
            suggestions: cleanupSuggestions,
            currentUsage: this.quotaInfo.percentage,
            timestamp: Date.now(),
          });
        }
      } catch (error) {
        console.error('Failed to check cleanup needs:', error);
      }
    }
  }

  /**
   * Record a storage operation for performance monitoring
   */
  recordOperation(operation: string, time: number, success: boolean): void {
    this.operationCount++;

    this.performanceSamples.push({
      operation,
      time,
      success,
      timestamp: Date.now(),
    });

    // Keep only recent samples
    if (this.performanceSamples.length > PERFORMANCE_SAMPLE_SIZE) {
      this.performanceSamples = this.performanceSamples.slice(
        -PERFORMANCE_SAMPLE_SIZE
      );
    }
  }

  /**
   * Get current storage health status
   */
  async getHealthStatus(): Promise<StorageHealthStatus> {
    // Ensure quota info is up to date
    await this.updateQuotaInfo();

    const performance = this.getPerformanceMetrics();
    const overall = this.calculateOverallHealth();

    return {
      overall,
      quota: this.quotaInfo || {
        used: 0,
        total: 0,
        available: 0,
        percentage: 0,
        unit: 'bytes',
        formattedUsed: 'Unknown',
        formattedTotal: 'Unknown',
        formattedAvailable: 'Unknown',
      },
      warnings: [...this.currentWarnings],
      performance,
      browserSupport: this.checkBrowserSupport(),
      lastUpdate: Date.now(),
    };
  }

  /**
   * Get performance metrics
   */
  private getPerformanceMetrics(): StoragePerformanceMetrics {
    if (this.performanceSamples.length === 0) {
      return {
        averageReadTime: 0,
        averageWriteTime: 0,
        totalOperations: this.operationCount,
        successRate: 100,
        errorRate: 0,
        lastOperationTime: 0,
        operationsPerSecond: 0,
      };
    }

    const readSamples = this.performanceSamples.filter(
      s => s.operation.includes('read') || s.operation.includes('load')
    );
    const writeSamples = this.performanceSamples.filter(
      s => s.operation.includes('write') || s.operation.includes('save')
    );
    const successfulSamples = this.performanceSamples.filter(s => s.success);
    const lastSample =
      this.performanceSamples[this.performanceSamples.length - 1];

    // Calculate operations per second (last 60 seconds)
    const oneMinuteAgo = Date.now() - 60000;
    const recentOperations = this.performanceSamples.filter(
      s => s.timestamp > oneMinuteAgo
    );

    return {
      averageReadTime:
        readSamples.length > 0
          ? readSamples.reduce((sum, s) => sum + s.time, 0) / readSamples.length
          : 0,
      averageWriteTime:
        writeSamples.length > 0
          ? writeSamples.reduce((sum, s) => sum + s.time, 0) /
            writeSamples.length
          : 0,
      totalOperations: this.operationCount,
      successRate:
        (successfulSamples.length / this.performanceSamples.length) * 100,
      errorRate:
        ((this.performanceSamples.length - successfulSamples.length) /
          this.performanceSamples.length) *
        100,
      lastOperationTime: lastSample.timestamp,
      operationsPerSecond: recentOperations.length / 60,
    };
  }

  /**
   * Calculate overall health status
   */
  private calculateOverallHealth(): StorageHealthStatus['overall'] {
    if (!this.quotaInfo) return 'warning';

    const { percentage } = this.quotaInfo;
    const performance = this.getPerformanceMetrics();

    // Check for critical conditions
    if (
      percentage >= WARNING_THRESHOLDS.critical ||
      performance.errorRate > 50
    ) {
      return 'critical';
    }

    // Check for warning conditions
    if (
      percentage >= WARNING_THRESHOLDS.medium ||
      performance.errorRate > 10 ||
      performance.averageWriteTime > 1000
    ) {
      return 'warning';
    }

    // Check for good conditions
    if (
      percentage < WARNING_THRESHOLDS.low &&
      performance.errorRate < 5 &&
      performance.averageWriteTime < 500
    ) {
      return 'excellent';
    }

    return 'good';
  }

  /**
   * Check browser support for storage features
   */
  private checkBrowserSupport() {
    return {
      indexedDB: 'indexedDB' in window,
      storageAPI: 'storage' in navigator && 'estimate' in navigator.storage,
      persistentStorage:
        'storage' in navigator && 'persist' in navigator.storage,
    };
  }

  /**
   * Format bytes to appropriate unit
   */
  private formatBytes(bytes: number, unit: string): string {
    if (bytes === 0) return '0 ' + unit;

    const sizes = ['bytes', 'KB', 'MB', 'GB'];
    const targetIndex = sizes.indexOf(unit);
    const divisor = Math.pow(1024, targetIndex);

    return (bytes / divisor).toFixed(2) + ' ' + unit;
  }

  /**
   * Get appropriate unit for storage size
   */
  private getAppropriateUnit(bytes: number): 'bytes' | 'KB' | 'MB' | 'GB' {
    if (bytes >= 1024 * 1024 * 1024) return 'GB';
    if (bytes >= 1024 * 1024) return 'MB';
    if (bytes >= 1024) return 'KB';
    return 'bytes';
  }

  /**
   * Event listener management
   */
  on(event: StorageEventType, listener: StorageEventListener): void {
    this.eventListeners.get(event)?.add(listener);
  }

  off(event: StorageEventType, listener: StorageEventListener): void {
    this.eventListeners.get(event)?.delete(listener);
  }

  private emit(event: StorageEventType, data: any): void {
    this.eventListeners.get(event)?.forEach(listener => {
      try {
        listener(data);
      } catch (error) {
        console.error(
          `Storage monitor event listener error for ${event}:`,
          error
        );
      }
    });
  }

  /**
   * Get current quota information
   */
  getQuotaInfo(): StorageQuotaInfo | null {
    return this.quotaInfo;
  }

  /**
   * Get current warnings
   */
  getCurrentWarnings(): StorageWarning[] {
    return [...this.currentWarnings];
  }

  /**
   * Clear all warnings
   */
  clearWarnings(): void {
    this.currentWarnings = [];
  }

  /**
   * Force quota update
   */
  async forceQuotaUpdate(): Promise<void> {
    await this.updateQuotaInfo();
  }

  /**
   * Reset performance metrics
   */
  resetPerformanceMetrics(): void {
    this.performanceSamples = [];
    this.operationCount = 0;
  }
}

// Create singleton instance
export const storageMonitor = new StorageMonitorService();

// Convenience functions
export const startStorageMonitoring = () => storageMonitor.startMonitoring();
export const stopStorageMonitoring = () => storageMonitor.stopMonitoring();
export const getStorageHealth = () => storageMonitor.getHealthStatus();
export const recordStorageOperation = (
  operation: string,
  time: number,
  success: boolean
) => storageMonitor.recordOperation(operation, time, success);

export default storageMonitor;
