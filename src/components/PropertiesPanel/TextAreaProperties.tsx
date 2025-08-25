import React, { memo } from 'react';
import type { TextAreaComponent } from '@/store/types';
import { usePropertyUpdates } from '@/hooks/usePropertyUpdates';
import ColorPicker from './controls/ColorPicker';
import RangeSlider from './controls/RangeSlider';
import ButtonGroup, { type ButtonGroupOption } from './controls/ButtonGroup';
import ContainerProperties from './ContainerProperties';
import styles from './ComponentProperties.module.css';

interface TextAreaPropertiesProps {
  component: TextAreaComponent;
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

const TextAreaProperties: React.FC<TextAreaPropertiesProps> = memo(
  ({ component }) => {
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

    const handleColorChange = (color: string) => {
      updateProperty('color', color);
    };

    const handleTextAlignChange = (align: string) => {
      updateProperty('textAlign', align as 'left' | 'center' | 'right');
    };

    const handleRowsChange = (value: number) => {
      updateProperty('rows', value);
    };

    const currentContent = getOptimisticProperty('content') || '';
    const currentFontSize = getOptimisticProperty('fontSize') || 14;
    const currentColor = getOptimisticProperty('color') || '#000000';
    const currentTextAlign = getOptimisticProperty('textAlign') || 'left';
    const currentRows = getOptimisticProperty('rows') || 4;

    return (
      <div className={styles.propertiesContainer}>
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Content</h3>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor='textarea-content'>
              Text Content
            </label>
            <textarea
              id='textarea-content'
              className={styles.textarea}
              value={currentContent}
              onChange={handleContentChange}
              placeholder='Enter your text here...'
              rows={Math.max(3, currentRows)}
              maxLength={5000}
              aria-describedby='textarea-content-help'
            />
            <div id='textarea-content-help' className={styles.fieldHelp}>
              {currentContent.length}/5000 characters
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Appearance</h3>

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

        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Layout</h3>

          <div className={styles.field}>
            <RangeSlider
              label='Rows'
              value={currentRows}
              onChange={handleRowsChange}
              min={1}
              max={20}
              step={1}
              unit=''
            />
          </div>
        </div>

        {/* Preview */}
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Preview</h3>
          <div className={styles.preview}>
            <textarea
              className={styles.textAreaPreview}
              value={currentContent || 'Enter your text here...'}
              readOnly
              rows={currentRows}
              style={{
                fontSize: `${currentFontSize}px`,
                color: currentColor,
                textAlign: currentTextAlign,
              }}
            />
          </div>
        </div>

        {/* Container Properties */}
        <ContainerProperties component={component} />
      </div>
    );
  }
);

TextAreaProperties.displayName = 'TextAreaProperties';

export default TextAreaProperties;
