import React, { useMemo } from 'react';
import { useAppSelector } from '@/hooks/redux';
import { selectHistoryStats } from '@/store/slices/historySlice';
import type { HistoryState } from '@/store/types';
import styles from './HistoryTimeline.module.css';

interface HistoryTimelineProps {
  className?: string;
  maxVisibleEntries?: number;
  showActionIcons?: boolean;
  onEntryClick?: (index: number) => void;
}

interface TimelineEntry {
  index: number;
  actionType: string;
  timestamp: number;
  isCurrent: boolean;
  isPast: boolean;
  isFuture: boolean;
}

export const HistoryTimeline: React.FC<HistoryTimelineProps> = ({
  className = '',
  maxVisibleEntries = 20,
  showActionIcons = true,
  onEntryClick,
}) => {
  // const dispatch = useAppDispatch(); // TODO: Use for navigation to specific history entries
  const historyStats = useAppSelector(selectHistoryStats);
  const historyState = useAppSelector(
    (state: { history: HistoryState }) => state.history
  );

  // Generate timeline entries
  const timelineEntries = useMemo(() => {
    const entries: TimelineEntry[] = [];

    // Add past entries (in reverse order, most recent first)
    historyState.past.forEach((entry, index) => {
      entries.unshift({
        index: -(historyState.past.length - index),
        actionType: entry.actionType,
        timestamp: entry.timestamp,
        isCurrent: false,
        isPast: true,
        isFuture: false,
      });
    });

    // Add current entry
    entries.push({
      index: 0,
      actionType: historyState.present.actionType,
      timestamp: historyState.present.timestamp,
      isCurrent: true,
      isPast: false,
      isFuture: false,
    });

    // Add future entries
    historyState.future.forEach((entry, index) => {
      entries.push({
        index: index + 1,
        actionType: entry.actionType,
        timestamp: entry.timestamp,
        isCurrent: false,
        isPast: false,
        isFuture: true,
      });
    });

    // Limit visible entries if specified
    if (maxVisibleEntries && entries.length > maxVisibleEntries) {
      const currentIndex = entries.findIndex(e => e.isCurrent);
      const start = Math.max(
        0,
        currentIndex - Math.floor(maxVisibleEntries / 2)
      );
      const end = Math.min(entries.length, start + maxVisibleEntries);
      return entries.slice(start, end);
    }

    return entries;
  }, [historyState, maxVisibleEntries]);

  const handleEntryClick = (entry: TimelineEntry) => {
    if (onEntryClick) {
      onEntryClick(entry.index);
    }
    // TODO: Implement navigation to specific history entry
    // This would require additional actions in the history slice
  };

  const getActionIcon = (actionType: string): string => {
    const cleanActionType = actionType.replace('canvas/', '');

    switch (cleanActionType) {
      case 'addComponent':
        return '➕';
      case 'removeComponent':
        return '🗑️';
      case 'updateComponent':
        return '✏️';
      case 'moveComponent':
        return '↔️';
      case 'duplicateComponent':
        return '📋';
      case 'clearCanvas':
        return '🧹';
      case 'loadCanvas':
        return '📁';
      case 'INITIAL_STATE':
        return '🏁';
      default:
        return '⚡';
    }
  };

  const getActionLabel = (actionType: string): string => {
    const cleanActionType = actionType.replace('canvas/', '');

    switch (cleanActionType) {
      case 'addComponent':
        return 'Add Component';
      case 'removeComponent':
        return 'Remove Component';
      case 'updateComponent':
        return 'Update Component';
      case 'moveComponent':
        return 'Move Component';
      case 'duplicateComponent':
        return 'Duplicate Component';
      case 'clearCanvas':
        return 'Clear Canvas';
      case 'loadCanvas':
        return 'Load Canvas';
      case 'INITIAL_STATE':
        return 'Initial State';
      default:
        return cleanActionType;
    }
  };

  const formatTimestamp = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;

    if (diff < 60000) {
      // Less than 1 minute
      return 'Just now';
    } else if (diff < 3600000) {
      // Less than 1 hour
      return `${Math.floor(diff / 60000)}m ago`;
    } else if (diff < 86400000) {
      // Less than 1 day
      return `${Math.floor(diff / 3600000)}h ago`;
    } else {
      return new Date(timestamp).toLocaleDateString();
    }
  };

  if (timelineEntries.length === 0) {
    return (
      <div className={`${styles.historyTimeline} ${styles.empty} ${className}`}>
        <p className={styles.emptyMessage}>No history available</p>
      </div>
    );
  }

  return (
    <div className={`${styles.historyTimeline} ${className}`}>
      <div className={styles.timelineHeader}>
        <h3 className={styles.title}>History Timeline</h3>
        <div className={styles.stats}>
          <span className={styles.statItem}>
            Past: {historyStats.futureCount}
          </span>
          <span className={styles.statItem}>
            Future: {historyStats.futureCount}
          </span>
        </div>
      </div>

      <div className={styles.timelineContainer}>
        <div className={styles.timelineTrack}>
          {timelineEntries.map((entry, _visualIndex) => (
            <div
              key={`${entry.index}-${entry.timestamp}`}
              className={`
                ${styles.timelineEntry}
                ${entry.isCurrent ? styles.current : ''}
                ${entry.isPast ? styles.past : ''}
                ${entry.isFuture ? styles.future : ''}
              `}
              onClick={() => handleEntryClick(entry)}
              title={`${getActionLabel(entry.actionType)} - ${formatTimestamp(entry.timestamp)}`}
            >
              <div className={styles.entryDot}>
                {showActionIcons && (
                  <span className={styles.actionIcon}>
                    {getActionIcon(entry.actionType)}
                  </span>
                )}
              </div>

              <div className={styles.entryContent}>
                <div className={styles.actionLabel}>
                  {getActionLabel(entry.actionType)}
                </div>
                <div className={styles.timestamp}>
                  {formatTimestamp(entry.timestamp)}
                </div>
              </div>

              {entry.isCurrent && (
                <div className={styles.currentIndicator}>Current</div>
              )}
            </div>
          ))}
        </div>

        {/* Timeline line connecting entries */}
        <div className={styles.timelineLine} />
      </div>

      <div className={styles.timelineFooter}>
        <div className={styles.legend}>
          <div className={styles.legendItem}>
            <div className={`${styles.legendDot} ${styles.past}`} />
            <span>Past</span>
          </div>
          <div className={styles.legendItem}>
            <div className={`${styles.legendDot} ${styles.current}`} />
            <span>Current</span>
          </div>
          <div className={styles.legendItem}>
            <div className={`${styles.legendDot} ${styles.future}`} />
            <span>Future</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryTimeline;
