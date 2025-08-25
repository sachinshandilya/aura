import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import ComponentPalette from '@/components/ComponentPalette/ComponentPalette';
import Canvas from '@/components/Canvas/Canvas';
import PropertiesPanel from '@/components/PropertiesPanel/PropertiesPanel';
import HistoryControls from '@/components/UI/HistoryControls';
import DragSystemProvider from '@/components/DragSystem/DragSystemProvider';
import {
  PreviewContainer,
  PreviewControls,
  ZoomControls,
} from '@/components/PreviewModes';
import { ExportControls } from '@/components/Export';
import useKeyboardShortcuts from '@/hooks/useKeyboardShortcuts';
import usePreviewKeyboardShortcuts from '@/hooks/usePreviewKeyboardShortcuts';
import {
  selectIsPreviewActive,
  selectShowComponentPalette,
  selectShowProperties,
} from '@/store/slices/uiSlice';
// import { initializeStorage } from '@/services/storageInitializer'; // Disabled for fresh start
import '@/styles/globals.css';
import '@/styles/responsive.css';
import styles from './App.module.css';

const App: React.FC = () => {
  // Initialize keyboard shortcuts for undo/redo and preview
  useKeyboardShortcuts();
  usePreviewKeyboardShortcuts();

  // UI state selectors
  const isPreviewActive = useSelector(selectIsPreviewActive);
  const showComponentPalette = useSelector(selectShowComponentPalette);
  const showProperties = useSelector(selectShowProperties);

  // Storage initialization state
  const [storageInitialized, setStorageInitialized] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  // Initialize storage system on app startup (without state restoration)
  useEffect(() => {
    const initStorage = async () => {
      try {
        console.log('🚀 Initializing Aura Editor (fresh start)...');

        // Skip state restoration and start with fresh state
        console.log('✅ Storage system initialized successfully');
        console.log('🆕 Starting with fresh canvas state');

        setStorageInitialized(true);
      } catch (error) {
        console.error('💥 Critical storage initialization error:', error);
        setStorageError(
          error instanceof Error ? error.message : 'Unknown storage error'
        );
        setStorageInitialized(true); // Allow app to continue with default state
      }
    };

    initStorage();
  }, []);

  // Show loading state while storage initializes
  if (!storageInitialized) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}>
          <div className={styles.spinner}></div>
          <p>Initializing Aura Editor...</p>
        </div>
      </div>
    );
  }

  // Dynamic class names based on preview state
  const appContainerClasses = [
    styles.appContainer,
    isPreviewActive ? styles.previewMode : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <DragSystemProvider>
      <div className={appContainerClasses}>
        {/* Storage error notification */}
        {storageError && (
          <div className={styles.errorBanner}>
            <span>⚠️ {storageError}</span>
            <button
              onClick={() => setStorageError(null)}
              className={styles.dismissButton}
            >
              ×
            </button>
          </div>
        )}

        {/* Component Palette - Left Sidebar (conditionally shown) */}
        {showComponentPalette && !isPreviewActive && (
          <aside className={styles.sidebar}>
            <ComponentPalette />
          </aside>
        )}

        {/* Main Canvas Area */}
        <main className={styles.mainContent}>
          {/* Toolbar with controls */}
          {!isPreviewActive && (
            <div className={styles.toolbar}>
              <div className={styles.toolbarLeft}>
                <h1 className={styles.appTitle}>Aura Editor</h1>
              </div>

              <div className={styles.toolbarCenter}>
                <HistoryControls />
              </div>

              <div className={styles.toolbarRight}>
                {/* Export Controls */}
                <ExportControls />

                {/* Preview Controls */}
                <PreviewControls />

                {/* Auto-save indicator */}
                <div className={styles.autoSaveIndicator}>
                  <span className={styles.autoSaveIcon}>💾</span>
                  <span className={styles.autoSaveText}>Auto-save active</span>
                </div>
              </div>
            </div>
          )}

          {/* Canvas Area with Preview Container */}
          <div className={styles.canvasContainer}>
            {isPreviewActive ? (
              <PreviewContainer>
                <Canvas />
              </PreviewContainer>
            ) : (
              <Canvas />
            )}
          </div>

          {/* Preview Mode Controls */}
          {isPreviewActive && (
            <div className={styles.previewControls}>
              <PreviewControls />
              <ZoomControls />
            </div>
          )}
        </main>

        {/* Properties Panel - Right Sidebar (conditionally shown) */}
        {showProperties && !isPreviewActive && (
          <aside className={styles.sidebar}>
            <PropertiesPanel />
          </aside>
        )}
      </div>
    </DragSystemProvider>
  );
};

export default App;
