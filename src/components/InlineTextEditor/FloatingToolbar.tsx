import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { createPortal } from 'react-dom';
import type {
  SelectionState,
  FormatState,
  ToolbarPosition,
  CommandType,
} from './types';
import { ToolbarButton } from './components/ToolbarButton';
import { ColorPicker } from './components/ColorPicker';
import { LinkCreator } from './components/LinkCreator';
import styles from './FloatingToolbar.module.css';

interface FloatingToolbarProps {
  selection: SelectionState | null;
  formatState: FormatState;
  onCommand: (command: CommandType, value?: string) => void;
  onLinkCreate: (url: string, text?: string) => void;
  container?: HTMLElement;
  disabled?: boolean;
}

interface ToolbarConfig {
  command: CommandType;
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  toggle?: boolean;
  group?: string;
}

const TOOLBAR_CONFIG: ToolbarConfig[] = [
  // Text formatting group
  {
    command: 'bold',
    icon: <strong>B</strong>,
    label: 'Bold',
    shortcut: 'Ctrl+B',
    toggle: true,
    group: 'format',
  },
  {
    command: 'italic',
    icon: <em>I</em>,
    label: 'Italic',
    shortcut: 'Ctrl+I',
    toggle: true,
    group: 'format',
  },
  {
    command: 'underline',
    icon: <u>U</u>,
    label: 'Underline',
    shortcut: 'Ctrl+U',
    toggle: true,
    group: 'format',
  },
  {
    command: 'strikethrough',
    icon: <s>S</s>,
    label: 'Strikethrough',
    toggle: true,
    group: 'format',
  },

  // Color group
  {
    command: 'textColor',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <path
          d='M3 12h10M5 4l3 8 3-8'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
          strokeLinejoin='round'
        />
      </svg>
    ),
    label: 'Text Color',
    group: 'color',
  },
  {
    command: 'backgroundColor',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <rect
          x='2'
          y='4'
          width='12'
          height='8'
          rx='1'
          stroke='currentColor'
          strokeWidth='1.5'
          fill='none'
        />
        <path d='M4 6h8M4 8h6M4 10h4' stroke='currentColor' strokeWidth='1' />
      </svg>
    ),
    label: 'Background Color',
    group: 'color',
  },

  // Typography group
  {
    command: 'fontSize',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <text x='2' y='12' fontSize='10' fill='currentColor'>
          A
        </text>
        <text x='8' y='10' fontSize='6' fill='currentColor'>
          A
        </text>
      </svg>
    ),
    label: 'Font Size',
    group: 'typography',
  },
  {
    command: 'lineHeight',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <path
          d='M3 3h10M3 8h10M3 13h10'
          stroke='currentColor'
          strokeWidth='1'
        />
        <path
          d='M14 2v12M13 3l1-1 1 1M13 13l1 1 1-1'
          stroke='currentColor'
          strokeWidth='1'
        />
      </svg>
    ),
    label: 'Line Height',
    group: 'typography',
  },

  // Alignment group
  {
    command: 'alignLeft',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <path
          d='M2 3h12M2 7h8M2 11h12'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
      </svg>
    ),
    label: 'Align Left',
    toggle: true,
    group: 'align',
  },
  {
    command: 'alignCenter',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <path
          d='M2 3h12M4 7h8M2 11h12'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
      </svg>
    ),
    label: 'Align Center',
    toggle: true,
    group: 'align',
  },
  {
    command: 'alignRight',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <path
          d='M2 3h12M6 7h8M2 11h12'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
      </svg>
    ),
    label: 'Align Right',
    toggle: true,
    group: 'align',
  },

  // List group
  {
    command: 'bulletList',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <circle cx='3' cy='4' r='1' fill='currentColor' />
        <circle cx='3' cy='8' r='1' fill='currentColor' />
        <circle cx='3' cy='12' r='1' fill='currentColor' />
        <path
          d='M6 4h8M6 8h8M6 12h8'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
      </svg>
    ),
    label: 'Bullet List',
    toggle: true,
    group: 'list',
  },
  {
    command: 'numberList',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <text x='1' y='5' fontSize='6' fill='currentColor'>
          1.
        </text>
        <text x='1' y='9' fontSize='6' fill='currentColor'>
          2.
        </text>
        <text x='1' y='13' fontSize='6' fill='currentColor'>
          3.
        </text>
        <path
          d='M6 4h8M6 8h8M6 12h8'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
      </svg>
    ),
    label: 'Numbered List',
    toggle: true,
    group: 'list',
  },

  // Link group
  {
    command: 'link',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <path
          d='M6.5 9.5a2.5 2.5 0 003.5 0l2-2a2.5 2.5 0 00-3.5-3.5l-1 1'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
        <path
          d='M9.5 6.5a2.5 2.5 0 00-3.5 0l-2 2a2.5 2.5 0 003.5 3.5l1-1'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
      </svg>
    ),
    label: 'Insert Link',
    shortcut: 'Ctrl+K',
    group: 'link',
  },

  // Utility group
  {
    command: 'removeFormat',
    icon: (
      <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
        <path
          d='M4 4l8 8M4 12l8-8'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
        />
        <path
          d='M2 6h12M2 10h6'
          stroke='currentColor'
          strokeWidth='1'
          opacity='0.5'
        />
      </svg>
    ),
    label: 'Remove Formatting',
    group: 'utility',
  },
];

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  selection,
  formatState,
  onCommand,
  onLinkCreate,
  container,
  disabled = false,
}) => {
  const [position, setPosition] = useState<ToolbarPosition>({
    top: 0,
    left: 0,
    visible: false,
  });
  const [showColorPicker, setShowColorPicker] = useState<
    'text' | 'background' | null
  >(null);
  const [showLinkCreator, setShowLinkCreator] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  // Calculate toolbar position based on selection
  const calculatePosition = useCallback(() => {
    if (!selection || !selection.range || selection.isCollapsed) {
      setPosition(prev => ({ ...prev, visible: false }));
      return;
    }

    const range = selection.range;
    const rect = range.getBoundingClientRect();
    const toolbarElement = toolbarRef.current;

    if (!toolbarElement) return;

    const toolbarRect = toolbarElement.getBoundingClientRect();
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
    };

    // Calculate initial position (above selection)
    let top = rect.top + viewport.scrollY - toolbarRect.height - 10;
    let left =
      rect.left + viewport.scrollX + rect.width / 2 - toolbarRect.width / 2;

    // Adjust for viewport boundaries
    if (top < viewport.scrollY) {
      // If toolbar would be above viewport, position it below selection
      top = rect.bottom + viewport.scrollY + 10;
    }

    if (left < 0) {
      left = 10;
    } else if (left + toolbarRect.width > viewport.width) {
      left = viewport.width - toolbarRect.width - 10;
    }

    setPosition({
      top,
      left,
      visible: true,
    });
  }, [selection]);

  // Update position when selection changes
  useEffect(() => {
    calculatePosition();
  }, [calculatePosition]);

  // Recalculate position on window resize/scroll
  useEffect(() => {
    const handleResize = () => calculatePosition();
    const handleScroll = () => calculatePosition();

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [calculatePosition]);

  // Handle command execution
  const handleCommand = useCallback(
    (command: CommandType, value?: string) => {
      if (disabled) return;

      // Handle special commands
      switch (command) {
        case 'textColor':
          setShowColorPicker('text');
          return;
        case 'backgroundColor':
          setShowColorPicker('background');
          return;
        case 'link':
          setShowLinkCreator(true);
          return;
        case 'removeLink':
          onCommand('removeLink');
          return;
      }

      // Execute regular command
      onCommand(command, value);
    },
    [disabled, onCommand]
  );

  // Handle color selection
  const handleColorSelect = useCallback(
    (color: string) => {
      if (showColorPicker === 'text') {
        onCommand('textColor', color);
      } else if (showColorPicker === 'background') {
        onCommand('backgroundColor', color);
      }
      setShowColorPicker(null);
    },
    [showColorPicker, onCommand]
  );

  // Handle link creation
  const handleLinkCreate = useCallback(
    (url: string, text?: string) => {
      onLinkCreate(url, text);
      setShowLinkCreator(false);
    },
    [onLinkCreate]
  );

  // Check if command is active
  const isCommandActive = useCallback(
    (command: CommandType): boolean => {
      switch (command) {
        case 'bold':
          return formatState.bold;
        case 'italic':
          return formatState.italic;
        case 'underline':
          return formatState.underline;
        case 'strikethrough':
          return formatState.strikethrough;
        case 'alignLeft':
          return formatState.alignment === 'left';
        case 'alignCenter':
          return formatState.alignment === 'center';
        case 'alignRight':
          return formatState.alignment === 'right';
        case 'alignJustify':
          return formatState.alignment === 'justify';
        case 'bulletList':
          return formatState.listType === 'bullet';
        case 'numberList':
          return formatState.listType === 'number';
        case 'link':
          return formatState.hasLink;
        default:
          return false;
      }
    },
    [formatState]
  );

  // Group buttons by category
  const buttonGroups = useMemo(() => {
    const groups: Record<string, ToolbarConfig[]> = {};

    TOOLBAR_CONFIG.forEach(config => {
      const group = config.group || 'default';
      if (!groups[group]) {
        groups[group] = [];
      }
      groups[group].push(config);
    });

    return groups;
  }, []);

  // Don't render if no selection or disabled
  if (!position.visible || disabled) {
    return null;
  }

  const toolbarContent = (
    <div
      ref={toolbarRef}
      className={styles.floatingToolbar}
      style={{
        position: 'absolute',
        top: position.top,
        left: position.left,
        zIndex: 1000,
      }}
      role='toolbar'
      aria-label='Text formatting toolbar'
    >
      <div className={styles.toolbarContainer}>
        {/* Render button groups */}
        {Object.entries(buttonGroups).map(
          ([groupName, buttons], groupIndex) => (
            <div key={groupName} className={styles.buttonGroup}>
              {buttons.map(config => (
                <ToolbarButton
                  key={config.command}
                  icon={config.icon}
                  label={config.label}
                  shortcut={config.shortcut}
                  active={
                    config.toggle ? isCommandActive(config.command) : false
                  }
                  disabled={disabled}
                  onClick={() => handleCommand(config.command)}
                />
              ))}
              {groupIndex < Object.keys(buttonGroups).length - 1 && (
                <div className={styles.separator} />
              )}
            </div>
          )
        )}

        {/* Special case: Remove link button when link is active */}
        {formatState.hasLink && (
          <>
            <div className={styles.separator} />
            <ToolbarButton
              icon={
                <svg width='16' height='16' viewBox='0 0 16 16' fill='none'>
                  <path
                    d='M6.5 9.5a2.5 2.5 0 003.5 0l2-2a2.5 2.5 0 00-3.5-3.5l-1 1'
                    stroke='currentColor'
                    strokeWidth='1.5'
                    strokeLinecap='round'
                  />
                  <path
                    d='M9.5 6.5a2.5 2.5 0 00-3.5 0l-2 2a2.5 2.5 0 003.5 3.5l1-1'
                    stroke='currentColor'
                    strokeWidth='1.5'
                    strokeLinecap='round'
                  />
                  <path
                    d='M12 4l-8 8'
                    stroke='currentColor'
                    strokeWidth='1.5'
                    strokeLinecap='round'
                  />
                </svg>
              }
              label='Remove Link'
              onClick={() => handleCommand('removeLink')}
            />
          </>
        )}
      </div>

      {/* Color picker popup */}
      {showColorPicker && (
        <ColorPicker
          type={showColorPicker}
          onColorSelect={handleColorSelect}
          onClose={() => setShowColorPicker(null)}
        />
      )}

      {/* Link creator popup */}
      {showLinkCreator && (
        <LinkCreator
          selectedText={selection?.selectedText || ''}
          onLinkCreate={handleLinkCreate}
          onClose={() => setShowLinkCreator(false)}
        />
      )}

      {/* Toolbar arrow */}
      <div className={styles.toolbarArrow} />
    </div>
  );

  // Render in portal to avoid z-index issues
  const portalContainer = container || document.body;
  return createPortal(toolbarContent, portalContainer);
};

export default FloatingToolbar;
