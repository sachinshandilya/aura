import React, { memo, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { selectChildComponents } from '@/store/selectors';
import { updateComponent } from '@/store/slices/canvasSlice';
import type { Component } from '@/store/types';
import { canAcceptChildren } from '@/utils/nestingValidation';
import RangeSlider from './controls/RangeSlider';
import ButtonGroup from './controls/ButtonGroup';
import styles from './ContainerProperties.module.css';

interface ContainerPropertiesProps {
  component: Component;
}

type FlexDirection = 'column' | 'row';
type AlignItems = 'flex-start' | 'center' | 'flex-end' | 'stretch';
type JustifyContent =
  | 'flex-start'
  | 'center'
  | 'flex-end'
  | 'space-between'
  | 'space-around'
  | 'space-evenly';

interface ContainerStyle {
  padding?: {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
  };
  flexDirection?: FlexDirection;
  alignItems?: AlignItems;
  justifyContent?: JustifyContent;
  gap?: number;
  minHeight?: number;
  backgroundColor?: string;
  borderRadius?: number;
}

const ContainerProperties: React.FC<ContainerPropertiesProps> = memo(
  ({ component }) => {
    const dispatch = useDispatch();
    const childComponents = useSelector((state: any) =>
      selectChildComponents(state, component.id)
    );

    const hasChildren = useMemo(() => {
      return childComponents.length > 0;
    }, [childComponents]);

    const canContainer = useMemo(() => {
      return canAcceptChildren({}, component.id);
    }, [component.id]);

    const containerStyle = useMemo(() => {
      const style =
        ((component.properties as any).containerStyle as ContainerStyle) || {};
      return {
        padding: style.padding || { top: 16, right: 16, bottom: 16, left: 16 },
        flexDirection: style.flexDirection || 'column',
        alignItems: style.alignItems || 'stretch',
        justifyContent: style.justifyContent || 'flex-start',
        gap: style.gap || 8,
        minHeight: style.minHeight || 60,
        backgroundColor: style.backgroundColor || 'transparent',
        borderRadius: style.borderRadius || 0,
      };
    }, [component.properties]);

    const handleContainerStyleUpdate = (updates: Partial<ContainerStyle>) => {
      const currentStyle = (component.properties as any).containerStyle || {};
      const newStyle = { ...currentStyle, ...updates };

      dispatch(
        updateComponent({
          id: component.id,
          properties: {
            ...component.properties,
            containerStyle: newStyle,
          } as any,
        })
      );
    };

    const handlePaddingUpdate = (
      side: 'top' | 'right' | 'bottom' | 'left',
      value: number
    ) => {
      const newPadding = { ...containerStyle.padding, [side]: value };
      handleContainerStyleUpdate({ padding: newPadding });
    };

    if (!canContainer && !hasChildren) {
      return null;
    }

    return (
      <div className={styles.containerProperties}>
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>
            Container Properties
            {hasChildren && (
              <span className={styles.childrenCount}>
                {childComponents.length} child
                {childComponents.length !== 1 ? 'ren' : ''}
              </span>
            )}
          </h3>

          {!hasChildren && canContainer && (
            <div className={styles.emptyHint}>
              <div className={styles.emptyIcon}>📦</div>
              <p>
                This component can contain other components. Drag components
                here to create a container.
              </p>
            </div>
          )}

          {(hasChildren || canContainer) && (
            <>
              {/* Padding Controls */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>
                  Container Padding
                </label>
                <div className={styles.paddingGrid}>
                  <div className={styles.paddingControl}>
                    <label className={styles.paddingLabel}>Top</label>
                    <RangeSlider
                      value={containerStyle.padding.top || 0}
                      min={0}
                      max={50}
                      step={1}
                      onChange={value => handlePaddingUpdate('top', value)}
                    />
                    <span className={styles.paddingValue}>
                      {containerStyle.padding.top || 0}px
                    </span>
                  </div>

                  <div className={styles.paddingControl}>
                    <label className={styles.paddingLabel}>Right</label>
                    <RangeSlider
                      value={containerStyle.padding.right || 0}
                      min={0}
                      max={50}
                      step={1}
                      onChange={value => handlePaddingUpdate('right', value)}
                    />
                    <span className={styles.paddingValue}>
                      {containerStyle.padding.right || 0}px
                    </span>
                  </div>

                  <div className={styles.paddingControl}>
                    <label className={styles.paddingLabel}>Bottom</label>
                    <RangeSlider
                      value={containerStyle.padding.bottom || 0}
                      min={0}
                      max={50}
                      step={1}
                      onChange={value => handlePaddingUpdate('bottom', value)}
                    />
                    <span className={styles.paddingValue}>
                      {containerStyle.padding.bottom || 0}px
                    </span>
                  </div>

                  <div className={styles.paddingControl}>
                    <label className={styles.paddingLabel}>Left</label>
                    <RangeSlider
                      value={containerStyle.padding.left || 0}
                      min={0}
                      max={50}
                      step={1}
                      onChange={value => handlePaddingUpdate('left', value)}
                    />
                    <span className={styles.paddingValue}>
                      {containerStyle.padding.left || 0}px
                    </span>
                  </div>
                </div>
              </div>

              {/* Layout Direction */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>Layout Direction</label>
                <ButtonGroup
                  value={containerStyle.flexDirection}
                  options={[
                    { value: 'column', label: 'Vertical', icon: '↕️' },
                    { value: 'row', label: 'Horizontal', icon: '↔️' },
                  ]}
                  onChange={value =>
                    handleContainerStyleUpdate({
                      flexDirection: value as FlexDirection,
                    })
                  }
                />
              </div>

              {/* Alignment */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>Child Alignment</label>
                <ButtonGroup
                  value={containerStyle.alignItems}
                  options={[
                    { value: 'flex-start', label: 'Start', icon: '⬅️' },
                    { value: 'center', label: 'Center', icon: '⬌' },
                    { value: 'flex-end', label: 'End', icon: '➡️' },
                    { value: 'stretch', label: 'Stretch', icon: '⬌' },
                  ]}
                  onChange={value =>
                    handleContainerStyleUpdate({
                      alignItems: value as AlignItems,
                    })
                  }
                />
              </div>

              {/* Justification */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>
                  Child Distribution
                </label>
                <ButtonGroup
                  value={containerStyle.justifyContent}
                  options={[
                    { value: 'flex-start', label: 'Start', icon: '⬆️' },
                    { value: 'center', label: 'Center', icon: '⬌' },
                    { value: 'flex-end', label: 'End', icon: '⬇️' },
                    { value: 'space-between', label: 'Between', icon: '⬍' },
                    { value: 'space-around', label: 'Around', icon: '⬍' },
                    { value: 'space-evenly', label: 'Evenly', icon: '⬍' },
                  ]}
                  onChange={value =>
                    handleContainerStyleUpdate({
                      justifyContent: value as JustifyContent,
                    })
                  }
                />
              </div>

              {/* Gap */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>
                  Spacing Between Children
                  <span className={styles.propertyValue}>
                    {containerStyle.gap}px
                  </span>
                </label>
                <RangeSlider
                  value={containerStyle.gap}
                  min={0}
                  max={50}
                  step={1}
                  onChange={value => handleContainerStyleUpdate({ gap: value })}
                />
              </div>

              {/* Min Height */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>
                  Minimum Height
                  <span className={styles.propertyValue}>
                    {containerStyle.minHeight}px
                  </span>
                </label>
                <RangeSlider
                  value={containerStyle.minHeight}
                  min={20}
                  max={200}
                  step={5}
                  onChange={value =>
                    handleContainerStyleUpdate({ minHeight: value })
                  }
                />
              </div>

              {/* Background */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>
                  Container Background
                </label>
                <div className={styles.backgroundControls}>
                  <input
                    type='color'
                    value={
                      containerStyle.backgroundColor === 'transparent'
                        ? '#ffffff'
                        : containerStyle.backgroundColor
                    }
                    onChange={e =>
                      handleContainerStyleUpdate({
                        backgroundColor: e.target.value,
                      })
                    }
                    className={styles.colorInput}
                  />
                  <button
                    className={styles.transparentButton}
                    onClick={() =>
                      handleContainerStyleUpdate({
                        backgroundColor: 'transparent',
                      })
                    }
                    data-active={
                      containerStyle.backgroundColor === 'transparent'
                    }
                  >
                    Transparent
                  </button>
                </div>
              </div>

              {/* Border Radius */}
              <div className={styles.property}>
                <label className={styles.propertyLabel}>
                  Corner Radius
                  <span className={styles.propertyValue}>
                    {containerStyle.borderRadius}px
                  </span>
                </label>
                <RangeSlider
                  value={containerStyle.borderRadius}
                  min={0}
                  max={20}
                  step={1}
                  onChange={value =>
                    handleContainerStyleUpdate({ borderRadius: value })
                  }
                />
              </div>
            </>
          )}
        </div>

        {/* Children List */}
        {hasChildren && (
          <div className={styles.section}>
            <h4 className={styles.subsectionTitle}>Child Components</h4>
            <div className={styles.childrenList}>
              {childComponents.map((child, index) => (
                <div key={child.id} className={styles.childItem}>
                  <div className={styles.childInfo}>
                    <span className={styles.childType}>{child.type}</span>
                    <span className={styles.childId}>
                      #{child.id.slice(-6)}
                    </span>
                    <span className={styles.childOrder}>
                      Order: {index + 1}
                    </span>
                  </div>
                  <div className={styles.childLevel}>
                    Level {child.nestingLevel}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

ContainerProperties.displayName = 'ContainerProperties';

export default ContainerProperties;
