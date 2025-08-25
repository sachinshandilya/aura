import React, { memo } from 'react';
import styles from './ToolbarButton.module.css';

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}

export const ToolbarButton: React.FC<ToolbarButtonProps> = memo(
  ({
    icon,
    label,
    shortcut,
    active = false,
    disabled = false,
    onClick,
    className = '',
  }) => {
    const buttonClasses = [
      styles.toolbarButton,
      active ? styles.active : '',
      disabled ? styles.disabled : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    const handleClick = () => {
      if (!disabled) {
        onClick();
      }
    };

    const handleMouseDown = (event: React.MouseEvent) => {
      // Prevent focus loss from editor
      event.preventDefault();
    };

    return (
      <button
        type='button'
        className={buttonClasses}
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        disabled={disabled}
        aria-label={label}
        aria-pressed={active}
        title={shortcut ? `${label} (${shortcut})` : label}
        data-testid={`toolbar-button-${label.toLowerCase().replace(/\s+/g, '-')}`}
      >
        <span className={styles.buttonIcon} aria-hidden='true'>
          {icon}
        </span>
      </button>
    );
  }
);

ToolbarButton.displayName = 'ToolbarButton';
