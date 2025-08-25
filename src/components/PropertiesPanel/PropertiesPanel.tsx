import React, { memo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  selectSelectedComponent,
  selectPanelVisibility,
} from '@/store/selectors';
import { selectComponent } from '@/store/slices/canvasSlice';
import PropertyRouter from './PropertyRouter';
import styles from './PropertiesPanel.module.css';

const PropertiesPanel: React.FC = memo(() => {
  const dispatch = useDispatch();
  const selectedComponent = useSelector(selectSelectedComponent);
  const { showProperties } = useSelector(selectPanelVisibility);

  const handleDeselect = () => {
    dispatch(selectComponent(null));
  };

  if (!showProperties) {
    return null;
  }

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h2 className={styles.title}>Properties</h2>
          {selectedComponent && (
            <div className={styles.componentInfo}>
              <span className={styles.componentType}>
                {selectedComponent.type}
              </span>
              <span className={styles.componentId}>
                #{selectedComponent.id.slice(-6)}
              </span>
            </div>
          )}
        </div>

        {selectedComponent && (
          <button
            className={styles.deselectButton}
            onClick={handleDeselect}
            aria-label='Deselect component'
            title='Deselect component'
          >
            <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
              <path
                d='M12 4L4 12M4 4l8 8'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            </svg>
          </button>
        )}
      </div>

      {/* Content */}
      <div className={styles.content}>
        <PropertyRouter />
      </div>
    </div>
  );
});

PropertiesPanel.displayName = 'PropertiesPanel';

export default PropertiesPanel;
