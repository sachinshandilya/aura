import React, { useCallback } from 'react';
import { usePanelVisibility, useComponentStats } from '@/hooks/redux';
import {
  COMPONENT_DISPLAY_NAMES,
  COMPONENT_DESCRIPTIONS,
} from '@/utils/defaultComponents';
import type { ComponentType } from '@/store/types';
import PaletteItem from './PaletteItem';
import styles from './ComponentPalette.module.css';

const ComponentPalette: React.FC = () => {
  const { showComponentPalette } = usePanelVisibility();
  const componentStats = useComponentStats();

  const componentTypes: ComponentType[] = [
    'Text',
    'TextArea',
    'Image',
    'Button',
  ];

  const handleDragStart = useCallback((componentType: ComponentType) => {
    console.log(`Started dragging ${componentType} component`);
  }, []);

  const handleDragEnd = useCallback(() => {
    console.log('Drag ended');
  }, []);

  if (!showComponentPalette) {
    return null;
  }

  return (
    <div
      className={styles.palette}
      role='complementary'
      aria-label='Component palette'
    >
      <header className={styles.header}>
        <h2 className={styles.title}>Components</h2>
        <div className={styles.stats} aria-live='polite'>
          <span className={styles.statsText}>
            {componentStats.total} components on canvas
          </span>
        </div>
      </header>

      <div className={styles.content}>
        <section
          className={styles.componentSection}
          aria-labelledby='basic-components'
        >
          <h3 id='basic-components' className={styles.sectionTitle}>
            Basic Components
          </h3>

          <div className={styles.componentList} role='list'>
            {componentTypes.map(componentType => (
              <div key={componentType} role='listitem'>
                <PaletteItem
                  componentType={componentType}
                  title={COMPONENT_DISPLAY_NAMES[componentType]}
                  description={COMPONENT_DESCRIPTIONS[componentType]}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  disabled={componentStats.total >= 200} // Max components limit
                />
              </div>
            ))}
          </div>
        </section>

        {componentStats.total >= 200 && (
          <div className={styles.maxComponentsWarning} role='alert'>
            <p>
              Maximum component limit reached (200). Remove components to add
              new ones.
            </p>
          </div>
        )}
      </div>

      <footer className={styles.footer}>
        <div className={styles.instructions}>
          <p className={styles.instructionText}>
            Drag components to the canvas to start building
          </p>
          <div className={styles.keyboardHint}>
            <span>Tip: Use Tab to navigate, Enter to select</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ComponentPalette;
