import React, { useState, useMemo, useRef } from 'react';
import type { ExportResult } from '@/services/htmlExportService';
import styles from './ExportPreview.module.css';

interface ExportPreviewProps {
  exportResult: ExportResult;
  className?: string;
}

type PreviewMode = 'iframe' | 'code' | 'split';
type CodeView = 'html' | 'css' | 'full';

const ExportPreview: React.FC<ExportPreviewProps> = ({
  exportResult,
  className = '',
}) => {
  const [previewMode, setPreviewMode] = useState<PreviewMode>('iframe');
  const [codeView, setCodeView] = useState<CodeView>('full');
  const [iframeDimensions, setIframeDimensions] = useState({
    width: '100%',
    height: '400px',
  });
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Prepare code content based on view
  const codeContent = useMemo(() => {
    switch (codeView) {
      case 'html':
        return exportResult.html;
      case 'css':
        return exportResult.css;
      case 'full':
      default:
        return exportResult.fullDocument;
    }
  }, [exportResult, codeView]);

  // Syntax highlighting (basic implementation)
  const highlightedCode = useMemo(() => {
    return highlightSyntax(codeContent, codeView === 'css' ? 'css' : 'html');
  }, [codeContent, codeView]);

  const handleIframeLoad = () => {
    if (iframeRef.current?.contentWindow) {
      // Update iframe content
      const doc = iframeRef.current.contentWindow.document;
      doc.open();
      doc.write(exportResult.fullDocument);
      doc.close();
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeContent);
      // Show success feedback (you could add a toast here)
      console.log('Code copied to clipboard');
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([codeContent], {
      type: codeView === 'css' ? 'text/css' : 'text/html',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `export.${codeView === 'css' ? 'css' : 'html'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const previewClasses = [
    styles.exportPreview,
    styles[`mode-${previewMode}`],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={previewClasses}>
      {/* Preview Controls */}
      <div className={styles.previewControls}>
        <div className={styles.modeButtons}>
          <button
            className={`${styles.modeButton} ${previewMode === 'iframe' ? styles.active : ''}`}
            onClick={() => setPreviewMode('iframe')}
            title='Live Preview'
          >
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
            >
              <rect x='2' y='3' width='20' height='14' rx='2' ry='2' />
              <line x1='8' y1='21' x2='16' y2='21' />
              <line x1='12' y1='17' x2='12' y2='21' />
            </svg>
            Preview
          </button>

          <button
            className={`${styles.modeButton} ${previewMode === 'code' ? styles.active : ''}`}
            onClick={() => setPreviewMode('code')}
            title='Code View'
          >
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
            >
              <polyline points='16,18 22,12 16,6' />
              <polyline points='8,6 2,12 8,18' />
            </svg>
            Code
          </button>

          <button
            className={`${styles.modeButton} ${previewMode === 'split' ? styles.active : ''}`}
            onClick={() => setPreviewMode('split')}
            title='Split View'
          >
            <svg
              width='16'
              height='16'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
            >
              <rect x='3' y='3' width='18' height='18' rx='2' ry='2' />
              <line x1='12' y1='3' x2='12' y2='21' />
            </svg>
            Split
          </button>
        </div>

        {/* Code View Options */}
        {(previewMode === 'code' || previewMode === 'split') && (
          <div className={styles.codeOptions}>
            <select
              value={codeView}
              onChange={e => setCodeView(e.target.value as CodeView)}
              className={styles.codeSelect}
            >
              <option value='full'>Full Document</option>
              <option value='html'>HTML Only</option>
              <option value='css'>CSS Only</option>
            </select>

            <button
              className={styles.codeAction}
              onClick={handleCopyCode}
              title='Copy Code'
            >
              <svg
                width='14'
                height='14'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
              >
                <rect x='9' y='9' width='13' height='13' rx='2' ry='2' />
                <path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' />
              </svg>
            </button>

            <button
              className={styles.codeAction}
              onClick={handleDownloadCode}
              title='Download Code'
            >
              <svg
                width='14'
                height='14'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
              >
                <path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' />
                <polyline points='7,10 12,15 17,10' />
                <line x1='12' y1='15' x2='12' y2='3' />
              </svg>
            </button>
          </div>
        )}

        {/* Export Stats */}
        <div className={styles.exportStats}>
          <span className={styles.stat}>
            Size: {formatBytes(exportResult.size)}
          </span>
          <span className={styles.stat}>
            Components: {exportResult.metrics.componentCount}
          </span>
          <span className={styles.stat}>
            Time: {formatTime(exportResult.metrics.exportTime)}
          </span>
        </div>
      </div>

      {/* Preview Content */}
      <div className={styles.previewContent}>
        {/* Iframe Preview */}
        {(previewMode === 'iframe' || previewMode === 'split') && (
          <div className={styles.iframeContainer}>
            <div className={styles.iframeHeader}>
              <span>Live Preview</span>
              <div className={styles.iframeControls}>
                <button
                  className={styles.dimensionButton}
                  onClick={() =>
                    setIframeDimensions({ width: '375px', height: '600px' })
                  }
                  title='Mobile View'
                >
                  📱
                </button>
                <button
                  className={styles.dimensionButton}
                  onClick={() =>
                    setIframeDimensions({ width: '768px', height: '500px' })
                  }
                  title='Tablet View'
                >
                  📋
                </button>
                <button
                  className={styles.dimensionButton}
                  onClick={() =>
                    setIframeDimensions({ width: '100%', height: '400px' })
                  }
                  title='Desktop View'
                >
                  🖥️
                </button>
              </div>
            </div>

            <iframe
              ref={iframeRef}
              className={styles.iframe}
              style={{
                width: iframeDimensions.width,
                height: iframeDimensions.height,
              }}
              onLoad={handleIframeLoad}
              sandbox='allow-same-origin'
              title='Export Preview'
            />
          </div>
        )}

        {/* Code Preview */}
        {(previewMode === 'code' || previewMode === 'split') && (
          <div className={styles.codeContainer}>
            <div className={styles.codeHeader}>
              <span>
                {codeView === 'full'
                  ? 'Full Document'
                  : codeView === 'html'
                    ? 'HTML Content'
                    : 'CSS Styles'}
              </span>
              <span className={styles.codeSize}>
                {formatBytes(new Blob([codeContent]).size)}
              </span>
            </div>

            <div className={styles.codeWrapper}>
              <pre className={styles.codeBlock}>
                <code
                  className={styles.code}
                  dangerouslySetInnerHTML={{ __html: highlightedCode }}
                />
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper functions
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTime(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

// Basic syntax highlighting
function highlightSyntax(code: string, language: 'html' | 'css'): string {
  if (language === 'html') {
    return code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/(&lt;\/?[^&\s]*&gt;)/g, '<span class="tag">$1</span>')
      .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="comment">$1</span>')
      .replace(
        /(=")([^"]*)"/g,
        (_, p1, p2) => `${p1}<span class="string">${p2}</span>"`
      )
      .replace(
        /(&lt;style[^&]*&gt;)([\s\S]*?)(&lt;\/style&gt;)/g,
        '$1<span class="css">$2</span>$3'
      );
  } else {
    return code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="comment">$1</span>')
      .replace(
        /([.#]?[a-zA-Z-_][a-zA-Z0-9-_]*)\s*\{/g,
        '<span class="selector">$1</span> {'
      )
      .replace(/([a-zA-Z-]+)\s*:/g, '<span class="property">$1</span>:')
      .replace(/:\s*([^;}]+)/g, ': <span class="value">$1</span>');
  }
}

export default ExportPreview;
