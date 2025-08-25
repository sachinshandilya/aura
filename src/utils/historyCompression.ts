/**
 * History Compression Utilities
 *
 * This module provides state compression functionality to optimize memory usage
 * in the undo/redo history system by calculating and storing state diffs instead
 * of full state snapshots.
 */

import type { CanvasState, Component, HistoryEntry } from '@/store/types';

// Types for compressed history
export interface StateDiff {
  type: 'full' | 'diff';
  timestamp: number;
  actionType: string;
  // For diff type
  componentsAdded?: Record<string, Component>;
  componentsRemoved?: string[];
  componentsModified?: Record<string, Partial<Component>>;
  rootComponentsChanged?: {
    before: string[];
    after: string[];
  };
  selectedComponentChanged?: {
    before: string | null;
    after: string | null;
  };
  componentCountChanged?: {
    before: number;
    after: number;
  };
  // For full type
  fullState?: CanvasState;
}

export interface CompressedHistoryEntry {
  diff: StateDiff;
  timestamp: number;
  actionType: string;
  memorySize: number; // Estimated memory usage in bytes
}

/**
 * Calculate the difference between two canvas states
 */
export const calculateStateDiff = (
  previous: CanvasState,
  current: CanvasState,
  actionType: string
): StateDiff => {
  const diff: StateDiff = {
    type: 'diff',
    timestamp: Date.now(),
    actionType,
  };

  // Calculate component differences
  const componentsAdded: Record<string, Component> = {};
  const componentsRemoved: string[] = [];
  const componentsModified: Record<string, Partial<Component>> = {};

  // Find added components
  for (const [id, component] of Object.entries(current.components)) {
    if (!previous.components[id]) {
      componentsAdded[id] = component;
    }
  }

  // Find removed components
  for (const id of Object.keys(previous.components)) {
    if (!current.components[id]) {
      componentsRemoved.push(id);
    }
  }

  // Find modified components
  for (const [id, currentComponent] of Object.entries(current.components)) {
    const previousComponent = previous.components[id];
    if (previousComponent && !deepEqual(previousComponent, currentComponent)) {
      // Calculate the diff for this component
      const componentDiff: Partial<Component> = {};

      if (currentComponent.parentId !== previousComponent.parentId) {
        componentDiff.parentId = currentComponent.parentId;
      }
      if (currentComponent.order !== previousComponent.order) {
        componentDiff.order = currentComponent.order;
      }
      if (currentComponent.nestingLevel !== previousComponent.nestingLevel) {
        componentDiff.nestingLevel = currentComponent.nestingLevel;
      }
      if (
        !deepEqual(currentComponent.properties, previousComponent.properties)
      ) {
        componentDiff.properties = currentComponent.properties;
      }
      if (currentComponent.updatedAt !== previousComponent.updatedAt) {
        componentDiff.updatedAt = currentComponent.updatedAt;
      }

      if (Object.keys(componentDiff).length > 0) {
        componentsModified[id] = componentDiff as Partial<Component>;
      }
    }
  }

  // Add component diffs if they exist
  if (Object.keys(componentsAdded).length > 0) {
    diff.componentsAdded = componentsAdded;
  }
  if (componentsRemoved.length > 0) {
    diff.componentsRemoved = componentsRemoved;
  }
  if (Object.keys(componentsModified).length > 0) {
    diff.componentsModified = componentsModified;
  }

  // Check root components changes
  if (!arrayEqual(previous.rootComponents, current.rootComponents)) {
    diff.rootComponentsChanged = {
      before: previous.rootComponents,
      after: current.rootComponents,
    };
  }

  // Check selected component changes
  if (previous.selectedComponent !== current.selectedComponent) {
    diff.selectedComponentChanged = {
      before: previous.selectedComponent,
      after: current.selectedComponent,
    };
  }

  // Check component count changes
  if (previous.componentCount !== current.componentCount) {
    diff.componentCountChanged = {
      before: previous.componentCount,
      after: current.componentCount,
    };
  }

  return diff;
};

/**
 * Apply a state diff to reconstruct a canvas state
 */
export const applyStateDiff = (
  baseState: CanvasState,
  diff: StateDiff
): CanvasState => {
  if (diff.type === 'full' && diff.fullState) {
    return diff.fullState;
  }

  // Clone the base state
  const newState: CanvasState = JSON.parse(JSON.stringify(baseState));

  // Apply component additions
  if (diff.componentsAdded) {
    for (const [id, component] of Object.entries(diff.componentsAdded)) {
      newState.components[id] = component;
    }
  }

  // Apply component removals
  if (diff.componentsRemoved) {
    for (const id of diff.componentsRemoved) {
      delete newState.components[id];
    }
  }

  // Apply component modifications
  if (diff.componentsModified) {
    for (const [id, modifications] of Object.entries(diff.componentsModified)) {
      if (newState.components[id]) {
        newState.components[id] = {
          ...newState.components[id],
          ...modifications,
        } as Component;
      }
    }
  }

  // Apply root components changes
  if (diff.rootComponentsChanged) {
    newState.rootComponents = diff.rootComponentsChanged.after;
  }

  // Apply selected component changes
  if (diff.selectedComponentChanged) {
    newState.selectedComponent = diff.selectedComponentChanged.after;
  }

  // Apply component count changes
  if (diff.componentCountChanged) {
    newState.componentCount = diff.componentCountChanged.after;
  }

  return newState;
};

/**
 * Compress a history entry using state diff
 */
export const compressHistoryEntry = (
  previousState: CanvasState | null,
  currentEntry: HistoryEntry,
  forceFullSnapshot = false
): CompressedHistoryEntry => {
  let diff: StateDiff;

  if (!previousState || forceFullSnapshot) {
    // Create full snapshot
    diff = {
      type: 'full',
      timestamp: currentEntry.timestamp,
      actionType: currentEntry.actionType,
      fullState: currentEntry.canvasState,
    };
  } else {
    // Create diff
    diff = calculateStateDiff(
      previousState,
      currentEntry.canvasState,
      currentEntry.actionType
    );
  }

  const memorySize = estimateMemoryUsage(diff);

  return {
    diff,
    timestamp: currentEntry.timestamp,
    actionType: currentEntry.actionType,
    memorySize,
  };
};

/**
 * Decompress a compressed history entry
 */
export const decompressHistoryEntry = (
  compressedEntry: CompressedHistoryEntry,
  baseState?: CanvasState
): HistoryEntry => {
  let canvasState: CanvasState;

  if (compressedEntry.diff.type === 'full' && compressedEntry.diff.fullState) {
    canvasState = compressedEntry.diff.fullState;
  } else if (baseState) {
    canvasState = applyStateDiff(baseState, compressedEntry.diff);
  } else {
    throw new Error('Cannot decompress diff-based entry without base state');
  }

  return {
    canvasState,
    timestamp: compressedEntry.timestamp,
    actionType: compressedEntry.actionType,
  };
};

/**
 * Calculate compression ratio for a set of history entries
 */
export const calculateCompressionRatio = (
  originalEntries: HistoryEntry[],
  compressedEntries: CompressedHistoryEntry[]
): number => {
  const originalSize = originalEntries.reduce(
    (sum, entry) => sum + estimateMemoryUsage(entry.canvasState),
    0
  );

  const compressedSize = compressedEntries.reduce(
    (sum, entry) => sum + entry.memorySize,
    0
  );

  return originalSize > 0 ? 1 - compressedSize / originalSize : 0;
};

/**
 * Estimate memory usage of a data structure in bytes
 */
export const estimateMemoryUsage = (obj: any): number => {
  const seen = new WeakSet();

  const calculate = (value: any): number => {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'boolean') return 4;
    if (typeof value === 'number') return 8;
    if (typeof value === 'string') return value.length * 2; // UTF-16

    if (typeof value === 'object') {
      if (seen.has(value)) return 0;
      seen.add(value);

      if (Array.isArray(value)) {
        return value.reduce((sum, item) => sum + calculate(item), 0);
      }

      return Object.entries(value).reduce(
        (sum, [key, val]) => sum + calculate(key) + calculate(val),
        0
      );
    }

    return 0;
  };

  return calculate(obj);
};

/**
 * Optimize history by creating strategic full snapshots
 */
export const optimizeHistory = (
  entries: CompressedHistoryEntry[],
  fullSnapshotInterval = 10
): CompressedHistoryEntry[] => {
  const optimized: CompressedHistoryEntry[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    // Create full snapshot every N entries or if it would reduce memory usage
    if (
      i % fullSnapshotInterval === 0 ||
      entry.diff.type === 'full' ||
      shouldCreateFullSnapshot(entry, optimized)
    ) {
      optimized.push(entry);
    } else {
      optimized.push(entry);
    }
  }

  return optimized;
};

/**
 * Determine if a full snapshot should be created based on diff complexity
 */
const shouldCreateFullSnapshot = (
  entry: CompressedHistoryEntry,
  previousEntries: CompressedHistoryEntry[]
): boolean => {
  // If the diff is very large, it might be better to store a full snapshot
  const diffSize = entry.memorySize;
  const averageSize =
    previousEntries.length > 0
      ? previousEntries.reduce((sum, e) => sum + e.memorySize, 0) /
        previousEntries.length
      : diffSize;

  return diffSize > averageSize * 3; // If diff is 3x larger than average
};

// Utility functions
const deepEqual = (a: any, b: any): boolean => {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return arrayEqual(a, b);
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every(key => deepEqual(a[key], b[key]));
  }
  return false;
};

const arrayEqual = (a: any[], b: any[]): boolean => {
  return a.length === b.length && a.every((val, idx) => deepEqual(val, b[idx]));
};

export default {
  calculateStateDiff,
  applyStateDiff,
  compressHistoryEntry,
  decompressHistoryEntry,
  calculateCompressionRatio,
  estimateMemoryUsage,
  optimizeHistory,
};
