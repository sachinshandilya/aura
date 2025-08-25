import { useCallback, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { updateComponent } from '@/store/slices/canvasSlice';
import type { Component } from '@/store/types';

interface UsePropertyUpdatesOptions {
  component: Component;
  debounceMs?: number;
  optimisticUpdates?: boolean;
}

interface PropertyUpdate {
  [key: string]: any;
}

export const usePropertyUpdates = ({
  component,
  debounceMs = 100,
  optimisticUpdates = true,
}: UsePropertyUpdatesOptions) => {
  const dispatch = useDispatch();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pendingUpdatesRef = useRef<PropertyUpdate>({});
  const optimisticStateRef = useRef<PropertyUpdate>({});

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Apply pending updates when component changes (for consistency)
  useEffect(() => {
    if (Object.keys(pendingUpdatesRef.current).length > 0) {
      flushUpdates();
    }
  }, [component.id]);

  const flushUpdates = useCallback(() => {
    if (Object.keys(pendingUpdatesRef.current).length === 0) return;

    console.log(`🚀 TEXT EDIT LOG: flushUpdates called`, {
      componentId: component.id,
      pendingUpdates: pendingUpdatesRef.current,
      currentProperties: component.properties,
    });

    try {
      dispatch(
        updateComponent({
          id: component.id,
          properties: { ...pendingUpdatesRef.current },
        })
      );

      console.log(`✅ TEXT EDIT LOG: Redux updateComponent dispatched`, {
        componentId: component.id,
        updates: pendingUpdatesRef.current,
      });

      // Clear pending updates
      pendingUpdatesRef.current = {};
      optimisticStateRef.current = {};
    } catch (error) {
      console.error('Failed to update component properties:', error);

      // Revert optimistic updates on error
      optimisticStateRef.current = {};
    }
  }, [dispatch, component.id]);

  const scheduleUpdate = useCallback(() => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Schedule new update
    timeoutRef.current = setTimeout(() => {
      flushUpdates();
    }, debounceMs);
  }, [flushUpdates, debounceMs]);

  const updateProperty = useCallback(
    (key: string, value: any) => {
      console.log(`🔧 TEXT EDIT LOG: updateProperty called`, {
        componentId: component.id,
        componentType: component.type,
        key,
        value,
        currentValue: (component.properties as any)[key],
        optimisticValue: optimisticStateRef.current[key],
      });

      // Validate the property key exists in the component type
      if (!(key in component.properties)) {
        console.warn(
          `Property '${key}' does not exist on component type '${component.type}'`
        );
        return;
      }

      // Add to pending updates
      pendingUpdatesRef.current = {
        ...pendingUpdatesRef.current,
        [key]: value,
      };

      // Store optimistic state for immediate UI feedback
      if (optimisticUpdates) {
        optimisticStateRef.current = {
          ...optimisticStateRef.current,
          [key]: value,
        };
      }

      console.log(`📝 TEXT EDIT LOG: After update`, {
        pendingUpdates: pendingUpdatesRef.current,
        optimisticState: optimisticStateRef.current,
      });

      // Schedule the debounced update
      scheduleUpdate();
    },
    [component.properties, component.type, optimisticUpdates, scheduleUpdate]
  );

  const updateProperties = useCallback(
    (updates: Partial<Component['properties']>) => {
      // Validate all property keys
      const validUpdates: PropertyUpdate = {};
      for (const [key, value] of Object.entries(updates)) {
        if (key in component.properties) {
          validUpdates[key] = value;
        } else {
          console.warn(
            `Property '${key}' does not exist on component type '${component.type}'`
          );
        }
      }

      if (Object.keys(validUpdates).length === 0) return;

      // Add to pending updates
      pendingUpdatesRef.current = {
        ...pendingUpdatesRef.current,
        ...validUpdates,
      };

      // Store optimistic state for immediate UI feedback
      if (optimisticUpdates) {
        optimisticStateRef.current = {
          ...optimisticStateRef.current,
          ...validUpdates,
        };
      }

      // Schedule the debounced update
      scheduleUpdate();
    },
    [component.properties, component.type, optimisticUpdates, scheduleUpdate]
  );

  const getOptimisticProperty = useCallback(
    (key: string): any => {
      // Return optimistic value if available, otherwise current value
      if (optimisticUpdates && key in optimisticStateRef.current) {
        return optimisticStateRef.current[key];
      }
      return (component.properties as any)[key];
    },
    [component.properties, optimisticUpdates]
  );

  const getOptimisticProperties = useCallback((): any => {
    if (
      !optimisticUpdates ||
      Object.keys(optimisticStateRef.current).length === 0
    ) {
      return component.properties;
    }

    return {
      ...component.properties,
      ...optimisticStateRef.current,
    };
  }, [component.properties, optimisticUpdates]);

  const hasPendingUpdates = useCallback((): boolean => {
    return Object.keys(pendingUpdatesRef.current).length > 0;
  }, []);

  const cancelPendingUpdates = useCallback(() => {
    // Clear timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // Clear pending updates
    pendingUpdatesRef.current = {};
    optimisticStateRef.current = {};
  }, []);

  const forceUpdate = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    flushUpdates();
  }, [flushUpdates]);

  return {
    updateProperty,
    updateProperties,
    getOptimisticProperty,
    getOptimisticProperties,
    hasPendingUpdates,
    cancelPendingUpdates,
    forceUpdate,
  };
};

// Utility hook for simple property updates with validation
export const useSimplePropertyUpdate = (
  component: Component,
  debounceMs: number = 100
) => {
  const { updateProperty, getOptimisticProperty } = usePropertyUpdates({
    component,
    debounceMs,
    optimisticUpdates: true,
  });

  return { updateProperty, getOptimisticProperty };
};

// Utility hook for batch property updates
export const useBatchPropertyUpdate = (
  component: Component,
  debounceMs: number = 300
) => {
  const { updateProperties, getOptimisticProperties, forceUpdate } =
    usePropertyUpdates({
      component,
      debounceMs,
      optimisticUpdates: true,
    });

  return { updateProperties, getOptimisticProperties, forceUpdate };
};
