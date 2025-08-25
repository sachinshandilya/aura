import { configureStore } from '@reduxjs/toolkit';
import canvasReducer from './slices/canvasSlice';
import historyReducer from './slices/historySlice';
import uiReducer from './slices/uiSlice';
import { historyMiddleware } from './middleware/historyMiddleware';
// import { createStorageMiddleware } from './middleware/storageMiddleware'; // Disabled for fresh start

// Configure the store
export const store = configureStore({
  reducer: {
    canvas: canvasReducer,
    history: historyReducer,
    ui: uiReducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types for serializable check
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
        // Ignore these field paths in all actions
        ignoredActionsPaths: ['meta.arg', 'payload.timestamp'],
        // Ignore these paths in the state
        ignoredPaths: ['items.dates'],
      },
    }).concat(historyMiddleware), // Removed createStorageMiddleware() for fresh start
  devTools: process.env.NODE_ENV !== 'production' && {
    name: 'Aura No-Code Editor',
    trace: true,
    traceLimit: 25,
  },
});

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Export typed hooks
export { useAppDispatch, useAppSelector } from '@/hooks/redux';
