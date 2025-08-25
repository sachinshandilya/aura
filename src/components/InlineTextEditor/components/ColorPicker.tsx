import React, { useState, useRef, useEffect } from 'react';
import styles from './ColorPicker.module.css';

interface ColorPickerProps {
  type: 'text' | 'background';
  onColorSelect: (color: string) => void;
  onClose: () => void;
  currentColor?: string;
}

const PRESET_COLORS = [
  // Basic colors
  '#000000',
  '#ffffff',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#6b7280',

  // Text colors (darker variants)
  '#1f2937',
  '#374151',
  '#dc2626',
  '#ea580c',
  '#ca8a04',
  '#16a34a',
  '#2563eb',
  '#7c3aed',
  '#db2777',
  '#4b5563',

  // Background/highlight colors (lighter variants)
  '#f9fafb',
  '#f3f4f6',
  '#fef2f2',
  '#fff7ed',
  '#fefce8',
  '#f0fdf4',
  '#eff6ff',
  '#f5f3ff',
  '#fdf2f8',
  '#f8fafc',
];

export const ColorPicker: React.FC<ColorPickerProps> = ({
  type,
  onColorSelect,
  onClose,
  currentColor,
}) => {
  const [customColor, setCustomColor] = useState(currentColor || '#000000');
  const pickerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handlePresetColorClick = (color: string) => {
    onColorSelect(color);
  };

  const handleCustomColorChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setCustomColor(event.target.value);
  };

  const handleCustomColorSelect = () => {
    onColorSelect(customColor);
  };

  const handleRemoveColor = () => {
    onColorSelect('transparent');
  };

  const isTextColor = type === 'text';
  const title = isTextColor ? 'Text Color' : 'Background Color';

  return (
    <div ref={pickerRef} className={styles.colorPicker}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
        <button
          type='button'
          className={styles.closeButton}
          onClick={onClose}
          aria-label='Close color picker'
        >
          <svg width='14' height='14' viewBox='0 0 14 14' fill='none'>
            <path
              d='M10.5 3.5L3.5 10.5M3.5 3.5l7 7'
              stroke='currentColor'
              strokeWidth='1.5'
              strokeLinecap='round'
              strokeLinejoin='round'
            />
          </svg>
        </button>
      </div>

      <div className={styles.content}>
        {/* Preset Colors */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>Preset Colors</h4>
          <div className={styles.colorGrid}>
            {PRESET_COLORS.map(color => (
              <button
                key={color}
                type='button'
                className={styles.colorSwatch}
                style={{ backgroundColor: color }}
                onClick={() => handlePresetColorClick(color)}
                title={color}
                aria-label={`Select color ${color}`}
                data-color={color}
                data-current={currentColor === color}
              >
                {currentColor === color && (
                  <svg width='12' height='12' viewBox='0 0 12 12' fill='none'>
                    <path
                      d='M10 3L4.5 8.5L2 6'
                      stroke={
                        color === '#ffffff' || color === '#f9fafb'
                          ? '#000'
                          : '#fff'
                      }
                      strokeWidth='2'
                      strokeLinecap='round'
                      strokeLinejoin='round'
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Color */}
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>Custom Color</h4>
          <div className={styles.customColorSection}>
            <div className={styles.customColorInput}>
              <input
                type='color'
                value={customColor}
                onChange={handleCustomColorChange}
                className={styles.colorInput}
                aria-label='Choose custom color'
              />
              <input
                type='text'
                value={customColor}
                onChange={handleCustomColorChange}
                className={styles.hexInput}
                placeholder='#000000'
                pattern='^#[0-9A-Fa-f]{6}$'
                maxLength={7}
              />
            </div>
            <button
              type='button'
              className={styles.applyButton}
              onClick={handleCustomColorSelect}
              disabled={!customColor || !/^#[0-9A-Fa-f]{6}$/.test(customColor)}
            >
              Apply
            </button>
          </div>
        </div>

        {/* Remove Color */}
        <div className={styles.section}>
          <button
            type='button'
            className={styles.removeButton}
            onClick={handleRemoveColor}
          >
            <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
              <path
                d='M2 14L14 2M2 2l12 12'
                stroke='currentColor'
                strokeWidth='1.5'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            </svg>
            Remove {isTextColor ? 'Text' : 'Background'} Color
          </button>
        </div>
      </div>
    </div>
  );
};
