import React, { memo } from 'react';
import type { TextComponent } from '@/store/types';
import { usePropertyUpdates } from '@/hooks/usePropertyUpdates';
import ColorPicker from './controls/ColorPicker';
import RangeSlider from './controls/RangeSlider';
import ButtonGroup, { type ButtonGroupOption } from './controls/ButtonGroup';
import ContainerProperties from './ContainerProperties';
import styles from './ComponentProperties.module.css';

interface TextPropertiesProps {
  component: TextComponent;
}

const TEXT_ALIGN_OPTIONS: ButtonGroupOption[] = [
  {
    value: 'left',
    label: 'Left',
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
    ariaLabel: 'Align text to the left',
  },
  {
    value: 'center',
    label: 'Center',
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
    ariaLabel: 'Center align text',
  },
  {
    value: 'right',
    label: 'Right',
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
    ariaLabel: 'Align text to the right',
  },
];

const FONT_WEIGHT_OPTIONS: ButtonGroupOption[] = [
  {
    value: '400',
    label: 'Normal',
    ariaLabel: 'Normal font weight',
  },
  {
    value: '700',
    label: 'Bold',
    ariaLabel: 'Bold font weight',
  },
];

const TextProperties: React.FC<TextPropertiesProps> = memo(({ component }) => {
  const { updateProperty, getOptimisticProperty } = usePropertyUpdates({
    component,
    debounceMs: 100,
    optimisticUpdates: true,
  });

  const handleContentChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    updateProperty('content', event.target.value);
  };

  const handleFontSizeChange = (value: number) => {
    updateProperty('fontSize', value);
  };

  const handleFontWeightChange = (value: string) => {
    updateProperty('fontWeight', parseInt(value, 10) as 400 | 700);
  };

  const handleColorChange = (color: string) => {
    updateProperty('color', color);
  };

  const handleTextAlignChange = (align: string) => {
    updateProperty('textAlign', align as 'left' | 'center' | 'right');
  };

  const handleLineHeightChange = (value: number) => {
    updateProperty('lineHeight', value);
  };

  const currentContent = getOptimisticProperty('content') || '';
  const currentFontSize = getOptimisticProperty('fontSize') || 16;
  const currentFontWeight = getOptimisticProperty('fontWeight') || 400;
  const currentColor = getOptimisticProperty('color') || '#000000';
  const currentTextAlign = getOptimisticProperty('textAlign') || 'left';
  const currentLineHeight = getOptimisticProperty('lineHeight') || 1.5;

  return (
    <div className={styles.propertiesContainer}>
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Content</h3>

        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor='text-content'>
            Text Content
          </label>
          <textarea
            id='text-content'
            className={styles.textarea}
            value={currentContent}
            onChange={handleContentChange}
            placeholder='Enter your text here...'
            rows={3}
            maxLength={1000}
            aria-describedby='text-content-help'
          />
          <div id='text-content-help' className={styles.fieldHelp}>
            {currentContent.length}/1000 characters
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Typography</h3>

        <div className={styles.field}>
          <RangeSlider
            label='Font Size'
            value={currentFontSize}
            onChange={handleFontSizeChange}
            min={8}
            max={72}
            step={1}
            unit='px'
          />
        </div>

        <div className={styles.field}>
          <ButtonGroup
            label='Font Weight'
            value={currentFontWeight.toString()}
            onChange={handleFontWeightChange}
            options={FONT_WEIGHT_OPTIONS}
            size='small'
          />
        </div>

        <div className={styles.field}>
          <RangeSlider
            label='Line Height'
            value={currentLineHeight}
            onChange={handleLineHeightChange}
            min={0.5}
            max={3}
            step={0.1}
            unit=''
          />
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Appearance</h3>

        <div className={styles.field}>
          <ColorPicker
            label='Text Color'
            value={currentColor}
            onChange={handleColorChange}
          />
        </div>

        <div className={styles.field}>
          <ButtonGroup
            label='Text Alignment'
            value={currentTextAlign}
            onChange={handleTextAlignChange}
            options={TEXT_ALIGN_OPTIONS}
            size='small'
          />
        </div>
      </div>

      {/* Preview */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Preview</h3>
        <div className={styles.preview}>
          <div
            className={styles.textPreview}
            style={{
              fontSize: `${currentFontSize}px`,
              fontWeight: currentFontWeight,
              color: currentColor,
              textAlign: currentTextAlign,
              lineHeight: currentLineHeight,
            }}
          >
            {currentContent || 'Sample Text'}
          </div>
        </div>
      </div>

      {/* Container Properties */}
      <ContainerProperties component={component} />
    </div>
  );
});

TextProperties.displayName = 'TextProperties';

export default TextProperties;
