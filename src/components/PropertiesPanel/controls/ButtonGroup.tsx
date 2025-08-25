import React, { memo } from 'react';
import styles from './ButtonGroup.module.css';

export interface ButtonGroupOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  ariaLabel?: string;
}

interface ButtonGroupProps {
  value: string;
  onChange: (value: string) => void;
  options: ButtonGroupOption[];
  label?: string;
  disabled?: boolean;
  className?: string;
  orientation?: 'horizontal' | 'vertical';
  size?: 'small' | 'medium' | 'large';
}

const ButtonGroup: React.FC<ButtonGroupProps> = memo(
  ({
    value,
    onChange,
    options,
    label,
    disabled = false,
    className = '',
    orientation = 'horizontal',
    size = 'medium',
  }) => {
    const handleOptionClick = (optionValue: string) => {
      if (!disabled && optionValue !== value) {
        onChange(optionValue);
      }
    };

    const handleKeyDown = (event: React.KeyboardEvent, optionValue: string) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleOptionClick(optionValue);
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        const currentIndex = options.findIndex(opt => opt.value === value);
        const nextIndex = (currentIndex + 1) % options.length;
        onChange(options[nextIndex].value);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        const currentIndex = options.findIndex(opt => opt.value === value);
        const prevIndex =
          currentIndex === 0 ? options.length - 1 : currentIndex - 1;
        onChange(options[prevIndex].value);
      }
    };

    const buttonGroupClasses = [
      styles.buttonGroup,
      styles[orientation],
      styles[size],
      disabled ? styles.disabled : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const groupId = `button-group-${label?.replace(/\s+/g, '-').toLowerCase() || 'group'}`;

    return (
      <div className={buttonGroupClasses}>
        {label && (
          <label className={styles.label} htmlFor={groupId}>
            {label}
          </label>
        )}

        <div
          className={styles.optionsContainer}
          role='radiogroup'
          aria-labelledby={label ? `${groupId}-label` : undefined}
          aria-disabled={disabled}
          id={groupId}
        >
          {options.map(option => {
            const isSelected = option.value === value;
            const buttonClasses = [
              styles.option,
              isSelected ? styles.selected : '',
              disabled ? styles.disabled : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={option.value}
                type='button'
                className={buttonClasses}
                onClick={() => handleOptionClick(option.value)}
                onKeyDown={e => handleKeyDown(e, option.value)}
                disabled={disabled}
                role='radio'
                aria-checked={isSelected}
                aria-label={option.ariaLabel || option.label}
                aria-describedby={label ? `${groupId}-label` : undefined}
                tabIndex={isSelected ? 0 : -1}
                data-value={option.value}
              >
                {option.icon && (
                  <span className={styles.icon} aria-hidden='true'>
                    {option.icon}
                  </span>
                )}
                <span className={styles.optionLabel}>{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
);

ButtonGroup.displayName = 'ButtonGroup';

export default ButtonGroup;
