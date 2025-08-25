import React, { useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { selectCanvasState } from '@/store/selectors';
import { htmlExportService } from '@/services/htmlExportService';
import { copyWithFeedback, downloadAsFile } from '@/services/clipboardService';
import type { ExportOptions, ExportResult } from '@/services/htmlExportService';
import styles from './ExportControls.module.css';

interface ExportControlsProps {
  className?: string;
}

const ExportControls: React.FC<ExportControlsProps> = ({ className = '' }) => {
  const canvasState = useSelector(selectCanvasState);
  const [isExporting, setIsExporting] = useState(false);
  const [, setLastExportResult] = useState<ExportResult | null>(null);
  const [exportOptions] = useState<ExportOptions>({
    includeResponsiveCSS: true,
    minifyCSS: true,
    includeComments: false,
    optimizeForProduction: true,
    validateOutput: true,
  });

  const handleCopyToClipboard = useCallback(async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const result = await htmlExportService.exportToHTML(
        canvasState,
        exportOptions
      );
      setLastExportResult(result);

      await copyWithFeedback(result.fullDocument, {
        onSuccess: () => console.log('HTML copied to clipboard'),
        onError: error => console.error('Copy failed:', error),
      });

      if (result.errors.length > 0) {
        console.warn('Copy completed with errors:', result.errors);
      }
    } catch (error) {
      console.error('Copy failed:', error);
    } finally {
      setIsExporting(false);
    }
  }, [canvasState, exportOptions, isExporting]);

  const handleDownloadFull = useCallback(async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const result = await htmlExportService.exportToHTML(
        canvasState,
        exportOptions
      );
      setLastExportResult(result);

      const filename = `aura-export-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.html`;
      downloadAsFile(result.fullDocument, filename, 'text/html');

      if (result.errors.length > 0) {
        console.warn('Download completed with errors:', result.errors);
      }
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setIsExporting(false);
    }
  }, [canvasState, exportOptions, isExporting]);

  const controlsClasses = [styles.exportControls, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={controlsClasses}>
      {/* Export Actions - Two main options */}
      <div className={styles.mainActions}>
        <button
          className={`${styles.exportButton} ${styles.copyButton} ${isExporting ? styles.loading : ''}`}
          onClick={handleCopyToClipboard}
          disabled={isExporting}
          title='Copy full HTML document to clipboard'
        >
          {isExporting ? (
            <>
              <div className={styles.spinner} />
              Copying...
            </>
          ) : (
            <>
              <svg
                width='18'
                height='18'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
              >
                <rect x='9' y='9' width='13' height='13' rx='2' ry='2' />
                <path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' />
              </svg>
              Copy Full HTML
            </>
          )}
        </button>

        <button
          className={`${styles.exportButton} ${styles.downloadButton} ${isExporting ? styles.loading : ''}`}
          onClick={handleDownloadFull}
          disabled={isExporting}
          title='Download complete HTML file with CSS and JS'
        >
          {isExporting ? (
            <>
              <div className={styles.spinner} />
              Preparing...
            </>
          ) : (
            <>
              <svg
                width='18'
                height='18'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
              >
                <path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' />
                <polyline points='7,10 12,15 17,10' />
                <line x1='12' y1='15' x2='12' y2='3' />
              </svg>
              Download
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default ExportControls;
