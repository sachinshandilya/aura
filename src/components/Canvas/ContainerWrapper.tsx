import React, { memo, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  selectChildComponents,
  selectIsValidDropZone,
} from '@/store/selectors';
import type { Component } from '@/store/types';
import ComponentRenderer from './ComponentRenderer';
import DropZone from './DropZone';
import NestingIndicators from './NestingIndicators';
import styles from './ContainerWrapper.module.css';

interface ContainerWrapperProps {
  component: Component;
  isSelected: boolean;
  children?: React.ReactNode;
}

const ContainerWrapper: React.FC<ContainerWrapperProps> = memo(
  ({ component, isSelected, children }) => {
    const childComponents = useSelector((state: any) =>
      selectChildComponents(state, component.id)
    );
    const isValidDropZone = useSelector((state: any) =>
      selectIsValidDropZone(state, component.id)
    );

    const hasChildren = useMemo(() => {
      return childComponents.length > 0;
    }, [childComponents]);

    const canAcceptChildren = useMemo(() => {
      // All component types can be containers, but check nesting depth
      return component.nestingLevel < 3; // MAX_NESTING_DEPTH - 1
    }, [component.nestingLevel]);

    const containerClasses = useMemo(() => {
      const classes = [styles.containerWrapper];

      if (isSelected) {
        classes.push(styles.selected);
      }

      if (hasChildren) {
        classes.push(styles.hasChildren);
      }

      if (canAcceptChildren) {
        classes.push(styles.canAcceptChildren);
      }

      if (isValidDropZone) {
        classes.push(styles.validDropZone);
      }

      // Add nesting level class for styling
      classes.push(styles[`nestingLevel${component.nestingLevel}`]);

      return classes.join(' ');
    }, [
      isSelected,
      hasChildren,
      canAcceptChildren,
      isValidDropZone,
      component.nestingLevel,
    ]);

    const containerStyle = useMemo(() => {
      const defaultPadding = hasChildren ? 16 : 8;
      const padding = component.properties.padding || {
        top: defaultPadding,
        right: defaultPadding,
        bottom: defaultPadding,
        left: defaultPadding,
      };

      return {
        paddingTop: `${padding.top || 0}px`,
        paddingRight: `${padding.right || 0}px`,
        paddingBottom: `${padding.bottom || 0}px`,
        paddingLeft: `${padding.left || 0}px`,
        minHeight: hasChildren ? '60px' : 'auto',
      };
    }, [component.properties.padding, hasChildren]);

    return (
      <div
        className={containerClasses}
        style={containerStyle}
        data-component-id={component.id}
        data-container='true'
        data-nesting-level={component.nestingLevel}
        data-can-accept-children={canAcceptChildren}
      >
        {/* Nesting indicators */}
        <NestingIndicators
          component={component}
          isSelected={isSelected}
          hasChildren={hasChildren}
        />

        {/* Original component content */}
        <div className={styles.componentContent}>{children}</div>

        {/* Children container */}
        {canAcceptChildren && (
          <div className={styles.childrenContainer}>
            {hasChildren ? (
              <>
                {/* Drop zone before first child */}
                <DropZone
                  parentId={component.id}
                  insertPosition={0}
                  isFirst={true}
                />

                {/* Render all child components with drop zones */}
                {childComponents.map((child, index) => (
                  <React.Fragment key={child.id}>
                    <ComponentRenderer
                      component={child}
                      isSelected={false} // Child selection handled separately
                    />
                    <DropZone
                      parentId={component.id}
                      insertPosition={index + 1}
                      isLast={index === childComponents.length - 1}
                    />
                  </React.Fragment>
                ))}
              </>
            ) : (
              /* Empty container drop zone */
              <DropZone
                parentId={component.id}
                insertPosition={0}
                isEmpty={true}
              />
            )}
          </div>
        )}
      </div>
    );
  }
);

ContainerWrapper.displayName = 'ContainerWrapper';

export default ContainerWrapper;
