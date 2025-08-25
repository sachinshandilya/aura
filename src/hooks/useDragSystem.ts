import { useContext } from 'react';
import { DragSystemContext } from '@/contexts/DragSystemContext';

// Hook to use drag system
export const useDragSystem = () => {
  const context = useContext(DragSystemContext);
  if (!context) {
    throw new Error('useDragSystem must be used within DragSystemProvider');
  }
  return context;
};
