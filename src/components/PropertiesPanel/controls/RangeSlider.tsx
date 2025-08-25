import React, { useState, useRef, useCallback, memo } from 'react';
import styles from './RangeSlider.module.css';

interface RangeSliderProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  label?: string;
  unit?: string;
  disabled?: boolean;
  className?: string;
  showInput?: boolean;
}

const RangeSlider: React.FC<RangeSliderProps> = memo(
  ({
    value,
    onChange,
    min,
    max,
    step = 1,
    label,
    unit = '',
    disabled = false,
    className = '',
    showInput = true,
  }) => {
    const [inputValue, setInputValue] = useState(value.toString());
    const [isDragging, setIsDragging] = useState(false);
    const sliderRef = useRef<HTMLInputElement>(null);

    // Update input value when prop changes
    React.useEffect(() => {
      setInputValue(value.toString());
    }, [value]);

    const handleSliderChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = parseFloat(event.target.value);
        onChange(newValue);
        setInputValue(newValue.toString());
      },
      [onChange]
    );

    const handleInputChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = event.target.value;
        setInputValue(newValue);

        // Validate and apply the value
        const numValue = parseFloat(newValue);
        if (!isNaN(numValue) && numValue >= min && numValue <= max) {
          onChange(numValue);
        }
      },
      [onChange, min, max]
    );

    const handleInputBlur = useCallback(() => {
      const numValue = parseFloat(inputValue);

      if (isNaN(numValue) || numValue < min || numValue > max) {
        // Revert to current valid value
        setInputValue(value.toString());
      } else {
        // Ensure the value is within step increments
        const steppedValue = Math.round(numValue / step) * step;
        const clampedValue = Math.max(min, Math.min(max, steppedValue));

        if (clampedValue !== value) {
          onChange(clampedValue);
        }
        setInputValue(clampedValue.toString());
      }
    }, [inputValue, value, min, max, step, onChange]);

    const handleKeyDown = useCallback(
      (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          const newValue = Math.min(max, value + step);
          onChange(newValue);
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          const newValue = Math.max(min, value - step);
          onChange(newValue);
        } else if (event.key === 'Enter') {
          event.currentTarget.blur();
        }
      },
      [value, min, max, step, onChange]
    );

    const handleMouseDown = useCallback(() => {
      setIsDragging(true);
    }, []);

    const handleMouseUp = useCallback(() => {
      setIsDragging(false);
    }, []);

    // Calculate percentage for styling
    const percentage = ((value - min) / (max - min)) * 100;

    const sliderClasses = [
      styles.rangeSlider,
      disabled ? styles.disabled : '',
      isDragging ? styles.dragging : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div className={sliderClasses}>
        {label && (
          <div className={styles.labelContainer}>
            <label className={styles.label} htmlFor={`slider-${label}`}>
              {label}
            </label>
            {showInput && (
              <div className={styles.inputContainer}>
                <input
                  type='number'
                  className={styles.numberInput}
                  value={inputValue}
                  onChange={handleInputChange}
                  onBlur={handleInputBlur}
                  onKeyDown={handleKeyDown}
                  min={min}
                  max={max}
                  step={step}
                  disabled={disabled}
                  aria-label={`${label} value`}
                />
                {unit && <span className={styles.unit}>{unit}</span>}
              </div>
            )}
          </div>
        )}

        <div className={styles.sliderContainer}>
          <input
            ref={sliderRef}
            id={`slider-${label}`}
            type='range'
            className={styles.slider}
            value={value}
            onChange={handleSliderChange}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            aria-label={label || 'Range slider'}
            style={
              {
                '--progress': `${percentage}%`,
              } as React.CSSProperties
            }
          />

          {/* Custom track with progress indicator */}
          <div className={styles.track}>
            <div
              className={styles.progress}
              style={{ width: `${percentage}%` }}
            />
          </div>

          {/* Custom thumb */}
          <div className={styles.thumb} style={{ left: `${percentage}%` }} />
        </div>

        {/* Min/Max labels */}
        <div className={styles.minMaxLabels}>
          <span className={styles.minLabel}>
            {min}
            {unit}
          </span>
          <span className={styles.maxLabel}>
            {max}
            {unit}
          </span>
        </div>
      </div>
    );
  }
);

RangeSlider.displayName = 'RangeSlider';

export default RangeSlider;
