/**
 * Text Editing Debounce System
 *
 * This module provides debouncing functionality specifically for text editing operations
 * to group rapid consecutive text changes into single history entries.
 */

interface TextEditingSession {
  componentId: string;
  startTime: number;
  lastActivity: number;
  initialContent: string;
  currentContent: string;
  isActive: boolean;
}

type TextEditingCallback = (
  componentId: string,
  finalContent: string,
  initialContent: string
) => void;

class TextEditingDebouncer {
  private sessions = new Map<string, TextEditingSession>();
  private timeouts = new Map<string, NodeJS.Timeout>();
  private callback: TextEditingCallback;
  private debounceDelay: number;
  private sessionTimeout: number;

  constructor(
    callback: TextEditingCallback,
    debounceDelay = 500, // 500ms debounce delay
    sessionTimeout = 2000 // 2 second session timeout
  ) {
    this.callback = callback;
    this.debounceDelay = debounceDelay;
    this.sessionTimeout = sessionTimeout;
  }

  /**
   * Start a text editing session for a component
   */
  startSession(componentId: string, initialContent: string): void {
    // Clear any existing timeout for this component
    this.clearTimeout(componentId);

    // Create or update session
    const session: TextEditingSession = {
      componentId,
      startTime: Date.now(),
      lastActivity: Date.now(),
      initialContent,
      currentContent: initialContent,
      isActive: true,
    };

    this.sessions.set(componentId, session);
  }

  /**
   * Update the content during an active editing session
   */
  updateContent(componentId: string, newContent: string): void {
    const session = this.sessions.get(componentId);

    if (!session || !session.isActive) {
      // Start new session if none exists
      this.startSession(componentId, newContent);
      return;
    }

    // Update session with new content and activity time
    session.currentContent = newContent;
    session.lastActivity = Date.now();

    // Clear existing timeout
    this.clearTimeout(componentId);

    // Set new debounced timeout
    const timeout = setTimeout(() => {
      this.commitSession(componentId);
    }, this.debounceDelay);

    this.timeouts.set(componentId, timeout);

    // Set session timeout to prevent indefinite sessions
    setTimeout(() => {
      if (this.sessions.get(componentId)?.isActive) {
        this.commitSession(componentId);
      }
    }, this.sessionTimeout);
  }

  /**
   * Force commit a session (e.g., when component loses focus)
   */
  commitSession(componentId: string): void {
    const session = this.sessions.get(componentId);

    if (!session || !session.isActive) {
      return;
    }

    // Clear timeout
    this.clearTimeout(componentId);

    // Mark session as inactive
    session.isActive = false;

    // Only commit if content actually changed
    if (session.initialContent !== session.currentContent) {
      this.callback(
        componentId,
        session.currentContent,
        session.initialContent
      );
    }

    // Clean up session after a delay
    setTimeout(() => {
      this.sessions.delete(componentId);
    }, 1000);
  }

  /**
   * Cancel an active session without committing
   */
  cancelSession(componentId: string): void {
    const session = this.sessions.get(componentId);

    if (!session || !session.isActive) {
      return;
    }

    // Clear timeout
    this.clearTimeout(componentId);

    // Mark session as inactive
    session.isActive = false;

    // Clean up session
    this.sessions.delete(componentId);
  }

  /**
   * Check if a component has an active editing session
   */
  hasActiveSession(componentId: string): boolean {
    const session = this.sessions.get(componentId);
    return session?.isActive ?? false;
  }

  /**
   * Get information about an active session
   */
  getSessionInfo(componentId: string): TextEditingSession | null {
    return this.sessions.get(componentId) ?? null;
  }

  /**
   * Clear all active sessions (useful for cleanup)
   */
  clearAllSessions(): void {
    // Commit all active sessions
    for (const [componentId, session] of this.sessions.entries()) {
      if (session.isActive) {
        this.commitSession(componentId);
      }
    }

    // Clear all timeouts
    for (const timeout of this.timeouts.values()) {
      clearTimeout(timeout);
    }

    this.sessions.clear();
    this.timeouts.clear();
  }

  /**
   * Get statistics about current sessions
   */
  getStats() {
    const activeSessions = Array.from(this.sessions.values()).filter(
      s => s.isActive
    );

    return {
      totalSessions: this.sessions.size,
      activeSessions: activeSessions.length,
      oldestActiveSession:
        activeSessions.length > 0
          ? Math.min(...activeSessions.map(s => s.startTime))
          : null,
      sessionsInfo: activeSessions.map(s => ({
        componentId: s.componentId,
        duration: Date.now() - s.startTime,
        timeSinceLastActivity: Date.now() - s.lastActivity,
        hasChanges: s.initialContent !== s.currentContent,
      })),
    };
  }

  private clearTimeout(componentId: string): void {
    const timeout = this.timeouts.get(componentId);
    if (timeout) {
      clearTimeout(timeout);
      this.timeouts.delete(componentId);
    }
  }
}

// Singleton instance for global text editing debouncing
let globalDebouncer: TextEditingDebouncer | null = null;

/**
 * Initialize the global text editing debouncer
 */
export const initializeTextEditingDebouncer = (
  callback: TextEditingCallback,
  debounceDelay?: number,
  sessionTimeout?: number
): TextEditingDebouncer => {
  globalDebouncer = new TextEditingDebouncer(
    callback,
    debounceDelay,
    sessionTimeout
  );
  return globalDebouncer;
};

/**
 * Get the global text editing debouncer instance
 */
export const getTextEditingDebouncer = (): TextEditingDebouncer => {
  if (!globalDebouncer) {
    throw new Error(
      'Text editing debouncer not initialized. Call initializeTextEditingDebouncer first.'
    );
  }
  return globalDebouncer;
};

/**
 * Utility functions for React components
 */
export const textEditingUtils = {
  /**
   * Start a text editing session
   */
  startEditing: (componentId: string, initialContent: string): void => {
    getTextEditingDebouncer().startSession(componentId, initialContent);
  },

  /**
   * Update content during editing
   */
  updateContent: (componentId: string, newContent: string): void => {
    getTextEditingDebouncer().updateContent(componentId, newContent);
  },

  /**
   * Commit current editing session
   */
  commitEditing: (componentId: string): void => {
    getTextEditingDebouncer().commitSession(componentId);
  },

  /**
   * Cancel current editing session
   */
  cancelEditing: (componentId: string): void => {
    getTextEditingDebouncer().cancelSession(componentId);
  },

  /**
   * Check if component is being edited
   */
  isEditing: (componentId: string): boolean => {
    return getTextEditingDebouncer().hasActiveSession(componentId);
  },
};

export default TextEditingDebouncer;
