import type { CanvasState } from '@/store/types';

// Simple compression utilities
// In a real app, you might want to use a library like pako for better compression

export interface CompressionResult {
  compressed: string;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
}

export interface CompressionService {
  compress(data: string): CompressionResult;
  decompress(compressed: string): string;
}

/**
 * Simple compression service using basic string compression
 */
export const compressionService: CompressionService = {
  compress(data: string): CompressionResult {
    try {
      // For now, just return the original data with basic JSON minification
      const minified = JSON.stringify(JSON.parse(data));
      const originalSize = data.length;
      const compressedSize = minified.length;

      return {
        compressed: minified,
        originalSize,
        compressedSize,
        compressionRatio:
          originalSize > 0 ? (originalSize - compressedSize) / originalSize : 0,
      };
    } catch (error) {
      console.warn('Compression failed, returning original:', error);
      return {
        compressed: data,
        originalSize: data.length,
        compressedSize: data.length,
        compressionRatio: 0,
      };
    }
  },

  decompress(compressed: string): string {
    try {
      // For basic compression, just return the data as-is
      return compressed;
    } catch (error) {
      console.warn('Decompression failed, returning original:', error);
      return compressed;
    }
  },
};

/**
 * Test compression performance
 */
export function testCompression(data: string): {
  canCompress: boolean;
  performance: number;
  error?: string;
} {
  try {
    const start = performance.now();
    const result = compressionService.compress(data);
    const decompressed = compressionService.decompress(result.compressed);
    const end = performance.now();

    const canCompress = decompressed === data;
    const performanceMs = end - start;

    return {
      canCompress,
      performance: performanceMs,
    };
  } catch (error) {
    return {
      canCompress: false,
      performance: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Compress canvas state
 */
export function compressCanvasState(
  canvasState: CanvasState
): CompressionResult {
  try {
    const serialized = JSON.stringify(canvasState);
    return compressionService.compress(serialized);
  } catch (error) {
    console.error('Failed to compress canvas state:', error);
    const fallback = JSON.stringify(canvasState);
    return {
      compressed: fallback,
      originalSize: fallback.length,
      compressedSize: fallback.length,
      compressionRatio: 0,
    };
  }
}

/**
 * Decompress canvas state
 */
export function decompressCanvasState(compressed: string): CanvasState | null {
  try {
    const decompressed = compressionService.decompress(compressed);
    return JSON.parse(decompressed) as CanvasState;
  } catch (error) {
    console.error('Failed to decompress canvas state:', error);
    return null;
  }
}
