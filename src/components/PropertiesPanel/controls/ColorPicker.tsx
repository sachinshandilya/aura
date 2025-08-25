import React, { useState, useRef, useEffect, memo } from 'react';
import styles from './ColorPicker.module.css';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

const PRESET_COLORS = [
  '#000000',
  '#ffffff',
  '#ff0000',
  '#00ff00',
  '#0000ff',
  '#ffff00',
  '#ff00ff',
  '#00ffff',
  '#c0c0c0',
  '#808080',
  '#800000',
  '#808000',
  '#008000',
  '#800080',
  '#008080',
  '#000080',
  '#ff8c00',
  '#ffd700',
  '#ff69b4',
  '#9370db',
];

const ColorPicker: React.FC<ColorPickerProps> = memo(
  ({ value, onChange, label, disabled = false, className = '' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [inputValue, setInputValue] = useState(value);
    const colorPickerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Update input value when prop changes
    useEffect(() => {
      setInputValue(value);
    }, [value]);

    // Close picker when clicking outside
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          colorPickerRef.current &&
          !colorPickerRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false);
        }
      };

      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
          document.removeEventListener('mousedown', handleClickOutside);
      }
    }, [isOpen]);

    const handleColorChange = (color: string) => {
      setInputValue(color);
      onChange(color);
    };

    const handlePresetClick = (color: string) => {
      handleColorChange(color);
      setIsOpen(false);
    };

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = event.target.value;
      setInputValue(newValue);

      // Validate hex color format
      if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(newValue)) {
        onChange(newValue);
      }
    };

    const handleInputBlur = () => {
      // Revert to last valid value if invalid
      if (!/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(inputValue)) {
        setInputValue(value);
      }
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
      if (event.key === 'Enter') {
        setIsOpen(!isOpen);
      } else if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const colorPickerClasses = [
      styles.colorPicker,
      disabled ? styles.disabled : '',
      isOpen ? styles.open : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div ref={colorPickerRef} className={colorPickerClasses}>
        {label && (
          <label className={styles.label} htmlFor={`color-input-${label}`}>
            {label}
          </label>
        )}

        <div className={styles.inputContainer}>
          {/* Color preview */}
          <button
            type='button'
            className={styles.colorPreview}
            style={{ backgroundColor: value }}
            onClick={() => !disabled && setIsOpen(!isOpen)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            aria-label={`Selected color: ${value}`}
            aria-expanded={isOpen}
            aria-haspopup='true'
          />

          {/* Hex input */}
          <input
            ref={inputRef}
            id={`color-input-${label}`}
            type='text'
            className={styles.hexInput}
            value={inputValue}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            disabled={disabled}
            placeholder='#000000'
            maxLength={7}
            aria-label='Hex color value'
          />

          {/* Dropdown arrow */}
          <button
            type='button'
            className={styles.dropdownButton}
            onClick={() => !disabled && setIsOpen(!isOpen)}
            disabled={disabled}
            aria-label='Open color palette'
          >
            <svg width='12' height='8' viewBox='0 0 12 8' fill='none'>
              <path
                d='M1 1L6 6L11 1'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            </svg>
          </button>
        </div>

        {/* Color palette */}
        {isOpen && (
          <div
            className={styles.palette}
            role='listbox'
            aria-label='Color palette'
          >
            <div className={styles.presetColors}>
              {PRESET_COLORS.map(color => (
                <button
                  key={color}
                  type='button'
                  className={`${styles.presetColor} ${value === color ? styles.selected : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => handlePresetClick(color)}
                  aria-label={`Select color ${color}`}
                  role='option'
                  aria-selected={value === color}
                />
              ))}
            </div>

            {/* Native color picker */}
            <div className={styles.nativePickerContainer}>
              <label className={styles.nativePickerLabel}>
                Custom Color
                <input
                  type='color'
                  className={styles.nativePicker}
                  value={value}
                  onChange={e => handleColorChange(e.target.value)}
                  disabled={disabled}
                />
              </label>
            </div>
          </div>
        )}
      </div>
    );
  }
);

ColorPicker.displayName = 'ColorPicker';

export default ColorPicker;
