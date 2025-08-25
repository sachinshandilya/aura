import { createContext } from 'react';
import type { DragState as DragManagerState } from '@/services/dragManager';
import type { DropDetectionResult } from '@/utils/dropZoneDetection';

export interface DragSystemContextValue {
  isDragging: boolean;
  dragState: DragManagerState;
  dropDetection: DropDetectionResult | null;
  isValidDrop: boolean;
}

export const DragSystemContext = createContext<DragSystemContextValue | null>(
  null
);
