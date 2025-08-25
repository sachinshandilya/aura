import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UIState, PreviewMode, DeviceOrientation } from '@/store/types';

const initialState: UIState = {
  previewMode: 'desktop',
  isInlineEditing: false,
  inlineEditingComponentId: null,
  showProperties: true,
  showComponentPalette: true,
  isLoading: false,
  error: null,
  preview: {
    currentMode: 'desktop',
    isPreviewActive: false,
    deviceOrientation: 'portrait',
    showDeviceFrame: true,
    zoomLevel: 100,
  },
};

// Payload interfaces
interface SetInlineEditingPayload {
  isEditing: boolean;
  componentId?: string | null;
}

interface SetErrorPayload {
  error: string | null;
}

interface SetLoadingPayload {
  isLoading: boolean;
  loadingMessage?: string;
}

interface SetPreviewPayload {
  mode?: PreviewMode;
  isActive?: boolean;
  orientation?: DeviceOrientation;
  showFrame?: boolean;
  zoomLevel?: number;
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // Preview Mode Management
    setPreviewMode: (state, action: PayloadAction<PreviewMode>) => {
      state.previewMode = action.payload;
      state.preview.currentMode = action.payload;
      // Exit inline editing when changing preview mode
      state.isInlineEditing = false;
      state.inlineEditingComponentId = null;
    },

    togglePreviewMode: state => {
      const modes: PreviewMode[] = ['desktop', 'tablet', 'mobile'];
      const currentIndex = modes.indexOf(state.previewMode);
      const nextIndex = (currentIndex + 1) % modes.length;
      state.previewMode = modes[nextIndex];
      state.preview.currentMode = modes[nextIndex];
      // Exit inline editing when changing preview mode
      state.isInlineEditing = false;
      state.inlineEditingComponentId = null;
    },

    // Enhanced Preview Controls
    setPreviewState: (state, action: PayloadAction<SetPreviewPayload>) => {
      const { mode, isActive, orientation, showFrame, zoomLevel } =
        action.payload;

      if (mode !== undefined) {
        state.previewMode = mode;
        state.preview.currentMode = mode;
      }
      if (isActive !== undefined) {
        state.preview.isPreviewActive = isActive;
        if (isActive) {
          // Hide panels when entering preview mode
          state.showProperties = false;
          state.showComponentPalette = false;
        }
      }
      if (orientation !== undefined) {
        state.preview.deviceOrientation = orientation;
      }
      if (showFrame !== undefined) {
        state.preview.showDeviceFrame = showFrame;
      }
      if (zoomLevel !== undefined) {
        state.preview.zoomLevel = Math.max(25, Math.min(200, zoomLevel));
      }

      // Exit inline editing when changing preview
      state.isInlineEditing = false;
      state.inlineEditingComponentId = null;
    },

    togglePreviewActive: state => {
      state.preview.isPreviewActive = !state.preview.isPreviewActive;
      if (state.preview.isPreviewActive) {
        // Hide panels when entering preview mode
        state.showProperties = false;
        state.showComponentPalette = false;
      } else {
        // Restore panels when exiting preview mode
        state.showProperties = true;
        state.showComponentPalette = true;
      }
      state.isInlineEditing = false;
      state.inlineEditingComponentId = null;
    },

    toggleDeviceOrientation: state => {
      state.preview.deviceOrientation =
        state.preview.deviceOrientation === 'portrait'
          ? 'landscape'
          : 'portrait';
    },

    toggleDeviceFrame: state => {
      state.preview.showDeviceFrame = !state.preview.showDeviceFrame;
    },

    setZoomLevel: (state, action: PayloadAction<number>) => {
      state.preview.zoomLevel = Math.max(25, Math.min(200, action.payload));
    },

    adjustZoom: (state, action: PayloadAction<number>) => {
      const newZoom = state.preview.zoomLevel + action.payload;
      state.preview.zoomLevel = Math.max(25, Math.min(200, newZoom));
    },

    resetZoom: state => {
      state.preview.zoomLevel = 100;
    },

    // Inline Editing Management
    setInlineEditing: (
      state,
      action: PayloadAction<SetInlineEditingPayload>
    ) => {
      const { isEditing, componentId = null } = action.payload;
      state.isInlineEditing = isEditing;
      state.inlineEditingComponentId = isEditing ? componentId : null;
    },

    startInlineEditing: (state, action: PayloadAction<string>) => {
      state.isInlineEditing = true;
      state.inlineEditingComponentId = action.payload;
    },

    stopInlineEditing: state => {
      state.isInlineEditing = false;
      state.inlineEditingComponentId = null;
    },

    // Panel Visibility Management
    togglePropertiesPanel: state => {
      state.showProperties = !state.showProperties;
    },

    setPropertiesPanelVisibility: (state, action: PayloadAction<boolean>) => {
      state.showProperties = action.payload;
    },

    toggleComponentPalette: state => {
      state.showComponentPalette = !state.showComponentPalette;
    },

    setComponentPaletteVisibility: (state, action: PayloadAction<boolean>) => {
      state.showComponentPalette = action.payload;
    },

    // Toggle all panels for focus mode
    toggleFocusMode: state => {
      const isCurrentlyFocused =
        !state.showProperties && !state.showComponentPalette;

      if (isCurrentlyFocused) {
        // Exit focus mode - show both panels
        state.showProperties = true;
        state.showComponentPalette = true;
      } else {
        // Enter focus mode - hide both panels
        state.showProperties = false;
        state.showComponentPalette = false;
      }

      // Exit inline editing in focus mode
      if (!isCurrentlyFocused) {
        state.isInlineEditing = false;
        state.inlineEditingComponentId = null;
      }
    },

    // Loading State Management
    setLoading: (state, action: PayloadAction<SetLoadingPayload>) => {
      const { isLoading } = action.payload;
      state.isLoading = isLoading;

      // Clear error when starting to load
      if (isLoading) {
        state.error = null;
      }
    },

    startLoading: state => {
      state.isLoading = true;
      state.error = null;
    },

    stopLoading: state => {
      state.isLoading = false;
    },

    // Error Management
    setError: (state, action: PayloadAction<SetErrorPayload>) => {
      const { error } = action.payload;
      state.error = error;

      // Stop loading when error occurs
      if (error) {
        state.isLoading = false;
      }
    },

    clearError: state => {
      state.error = null;
    },

    // Bulk UI Reset
    resetUI: state => {
      state.previewMode = 'desktop';
      state.isInlineEditing = false;
      state.inlineEditingComponentId = null;
      state.showProperties = true;
      state.showComponentPalette = true;
      state.isLoading = false;
      state.error = null;
      state.preview = {
        currentMode: 'desktop',
        isPreviewActive: false,
        deviceOrientation: 'portrait',
        showDeviceFrame: true,
        zoomLevel: 100,
      };
    },

    // Responsive Layout Adjustments
    setResponsiveLayout: (
      state,
      action: PayloadAction<{ screenWidth: number }>
    ) => {
      const { screenWidth } = action.payload;

      // Auto-adjust panel visibility based on screen size
      if (screenWidth < 1024) {
        // Tablet and below - hide component palette by default
        state.showComponentPalette = false;
      } else if (screenWidth < 768) {
        // Mobile - hide both panels by default
        state.showComponentPalette = false;
        state.showProperties = false;
      }

      // Exit inline editing on very small screens
      if (screenWidth < 480) {
        state.isInlineEditing = false;
        state.inlineEditingComponentId = null;
      }
    },

    // Keyboard Shortcuts Handler
    handleKeyboardShortcut: (
      state,
      action: PayloadAction<{
        key: string;
        ctrlKey: boolean;
        shiftKey: boolean;
      }>
    ) => {
      const { key, ctrlKey, shiftKey } = action.payload;

      // Handle common UI shortcuts
      if (ctrlKey && !shiftKey) {
        switch (key.toLowerCase()) {
          case '1':
            state.previewMode = 'desktop';
            state.preview.currentMode = 'desktop';
            break;
          case '2':
            state.previewMode = 'tablet';
            state.preview.currentMode = 'tablet';
            break;
          case '3':
            state.previewMode = 'mobile';
            state.preview.currentMode = 'mobile';
            break;
          case 'h':
            state.showComponentPalette = !state.showComponentPalette;
            break;
          case 'j':
            state.showProperties = !state.showProperties;
            break;
          case 'k':
            // Toggle focus mode
            const isCurrentlyFocused =
              !state.showProperties && !state.showComponentPalette;
            state.showProperties = isCurrentlyFocused;
            state.showComponentPalette = isCurrentlyFocused;
            break;
          case 'p':
            // Toggle preview mode
            state.preview.isPreviewActive = !state.preview.isPreviewActive;
            if (state.preview.isPreviewActive) {
              state.showProperties = false;
              state.showComponentPalette = false;
            } else {
              state.showProperties = true;
              state.showComponentPalette = true;
            }
            break;
        }
      }

      // Handle single-key shortcuts (without modifiers)
      if (!ctrlKey && !shiftKey) {
        switch (key.toLowerCase()) {
          case 'd':
            if (!state.isInlineEditing) {
              state.previewMode = 'desktop';
              state.preview.currentMode = 'desktop';
            }
            break;
          case 't':
            if (!state.isInlineEditing) {
              state.previewMode = 'tablet';
              state.preview.currentMode = 'tablet';
            }
            break;
          case 'm':
            if (!state.isInlineEditing) {
              state.previewMode = 'mobile';
              state.preview.currentMode = 'mobile';
            }
            break;
          case '+':
          case '=':
            state.preview.zoomLevel = Math.min(
              200,
              state.preview.zoomLevel + 25
            );
            break;
          case '-':
            state.preview.zoomLevel = Math.max(
              25,
              state.preview.zoomLevel - 25
            );
            break;
          case '0':
            state.preview.zoomLevel = 100;
            break;
        }
      }

      // Handle escape key
      if (key === 'Escape') {
        state.isInlineEditing = false;
        state.inlineEditingComponentId = null;
        state.error = null;
        // Exit preview mode on escape
        if (state.preview.isPreviewActive) {
          state.preview.isPreviewActive = false;
          state.showProperties = true;
          state.showComponentPalette = true;
        }
      }
    },
  },
});

export const {
  setPreviewMode,
  togglePreviewMode,
  setPreviewState,
  togglePreviewActive,
  toggleDeviceOrientation,
  toggleDeviceFrame,
  setZoomLevel,
  adjustZoom,
  resetZoom,
  setInlineEditing,
  startInlineEditing,
  stopInlineEditing,
  togglePropertiesPanel,
  setPropertiesPanelVisibility,
  toggleComponentPalette,
  setComponentPaletteVisibility,
  toggleFocusMode,
  setLoading,
  startLoading,
  stopLoading,
  setError,
  clearError,
  resetUI,
  setResponsiveLayout,
  handleKeyboardShortcut,
} = uiSlice.actions;

export default uiSlice.reducer;

// Selectors for UI state
export const selectPreviewMode = (state: { ui: UIState }) =>
  state.ui.previewMode;
export const selectIsInlineEditing = (state: { ui: UIState }) =>
  state.ui.isInlineEditing;
export const selectInlineEditingComponentId = (state: { ui: UIState }) =>
  state.ui.inlineEditingComponentId;
export const selectShowProperties = (state: { ui: UIState }) =>
  state.ui.showProperties;
export const selectShowComponentPalette = (state: { ui: UIState }) =>
  state.ui.showComponentPalette;
export const selectIsLoading = (state: { ui: UIState }) => state.ui.isLoading;
export const selectError = (state: { ui: UIState }) => state.ui.error;
export const selectIsFocusMode = (state: { ui: UIState }) =>
  !state.ui.showProperties && !state.ui.showComponentPalette;

// Preview state selectors
export const selectPreviewState = (state: { ui: UIState }) => state.ui.preview;
export const selectIsPreviewActive = (state: { ui: UIState }) =>
  state.ui.preview.isPreviewActive;
export const selectDeviceOrientation = (state: { ui: UIState }) =>
  state.ui.preview.deviceOrientation;
export const selectShowDeviceFrame = (state: { ui: UIState }) =>
  state.ui.preview.showDeviceFrame;
export const selectZoomLevel = (state: { ui: UIState }) =>
  state.ui.preview.zoomLevel;
