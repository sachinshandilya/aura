import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CanvasState, HistoryState, HistoryEntry } from '@/store/types';
import { MAX_HISTORY_SIZE } from '@/store/types';

// Create initial history entry
const createInitialHistoryEntry = (canvasState: CanvasState): HistoryEntry => ({
  canvasState: JSON.parse(JSON.stringify(canvasState)), // Deep clone
  timestamp: Date.now(),
  actionType: 'INITIAL_STATE',
});

// Initial state with empty canvas
const initialCanvasState: CanvasState = {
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

const initialState: HistoryState = {
  past: [],
  present: createInitialHistoryEntry(initialCanvasState),
  future: [],
  maxHistorySize: MAX_HISTORY_SIZE,
};

// Payload interfaces
interface PushHistoryPayload {
  canvasState: CanvasState;
  actionType: string;
}

const historySlice = createSlice({
  name: 'history',
  initialState,
  reducers: {
    // Push new state to history
    pushHistory: (state, action: PayloadAction<PushHistoryPayload>) => {
      const { canvasState, actionType } = action.payload;

      // Create new history entry
      const newEntry: HistoryEntry = {
        canvasState: JSON.parse(JSON.stringify(canvasState)), // Deep clone to prevent mutations
        timestamp: Date.now(),
        actionType,
      };

      // Move current present to past
      const newPast = [...state.past, state.present];

      // Limit past history size
      if (newPast.length > state.maxHistorySize) {
        newPast.shift(); // Remove oldest entry
      }

      // Update state
      state.past = newPast;
      state.present = newEntry;
      state.future = []; // Clear future when new action is performed
    },

    // Undo operation
    undo: state => {
      if (state.past.length === 0) return;

      // Move current present to future
      const newFuture = [state.present, ...state.future];

      // Limit future history size
      if (newFuture.length > state.maxHistorySize) {
        newFuture.pop(); // Remove oldest future entry
      }

      // Move last past entry to present
      const newPresent = state.past[state.past.length - 1];
      const newPast = state.past.slice(0, -1);

      state.past = newPast;
      state.present = newPresent;
      state.future = newFuture;
    },

    // Redo operation
    redo: state => {
      if (state.future.length === 0) return;

      // Move current present to past
      const newPast = [...state.past, state.present];

      // Limit past history size
      if (newPast.length > state.maxHistorySize) {
        newPast.shift(); // Remove oldest entry
      }

      // Move first future entry to present
      const newPresent = state.future[0];
      const newFuture = state.future.slice(1);

      state.past = newPast;
      state.present = newPresent;
      state.future = newFuture;
    },

    // Clear all history (useful when loading new project)
    clearHistory: (state, action: PayloadAction<CanvasState>) => {
      const canvasState = action.payload;
      state.past = [];
      state.present = createInitialHistoryEntry(canvasState);
      state.future = [];
    },

    // Set max history size (for configuration)
    setMaxHistorySize: (state, action: PayloadAction<number>) => {
      const newSize = Math.max(1, Math.min(action.payload, 100)); // Clamp between 1 and 100
      state.maxHistorySize = newSize;

      // Trim past and future if necessary
      if (state.past.length > newSize) {
        state.past = state.past.slice(-newSize);
      }
      if (state.future.length > newSize) {
        state.future = state.future.slice(0, newSize);
      }
    },

    // Initialize history with a specific canvas state
    initializeHistory: (state, action: PayloadAction<CanvasState>) => {
      const canvasState = action.payload;
      state.past = [];
      state.present = createInitialHistoryEntry(canvasState);
      state.future = [];
    },

    // Get history statistics (for debugging/monitoring)
    // This reducer doesn't modify state, it's a no-op
    getHistoryStats: _state => {
      // No-op reducer for potential future use
    },

    // Compress history by removing every nth entry to save memory
    compressHistory: (state, action: PayloadAction<number>) => {
      const compressionRatio = Math.max(2, action.payload); // At least keep every 2nd entry

      if (state.past.length > compressionRatio * 2) {
        const compressedPast = state.past.filter(
          (_, index) =>
            index % compressionRatio === 0 || index === state.past.length - 1
        );
        state.past = compressedPast;
      }

      if (state.future.length > compressionRatio * 2) {
        const compressedFuture = state.future.filter(
          (_, index) => index % compressionRatio === 0 || index === 0
        );
        state.future = compressedFuture;
      }
    },
  },
});

export const {
  pushHistory,
  undo,
  redo,
  clearHistory,
  setMaxHistorySize,
  initializeHistory,
  getHistoryStats,
  compressHistory,
} = historySlice.actions;

export default historySlice.reducer;

// Helper function to create a trackable action creator
export const createTrackableAction = <T>(
  actionCreator: (payload: T) => { type: string; payload: T },
  actionType: string
) => {
  return (payload: T) => ({
    ...actionCreator(payload),
    meta: {
      trackable: true,
      actionType,
    },
  });
};

// Selectors for history state
export const selectCanUndo = (state: { history: HistoryState }) =>
  state.history.past.length > 0;
export const selectCanRedo = (state: { history: HistoryState }) =>
  state.history.future.length > 0;
export const selectHistoryStats = (state: { history: HistoryState }) => ({
  futureCount: state.history.future.length,
  canUndo: state.history.past.length > 0,
  canRedo: state.history.future.length > 0,
  currentActionType: state.history.present.actionType,
});
export const selectCurrentCanvasState = (state: { history: HistoryState }) =>
  state.history.present.canvasState;
