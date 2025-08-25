import type { Component, CanvasState } from '@/store/types';
import { generateComponentHTML } from './componentGenerators';
import { generateCSS } from './cssGenerator';
import { generateHTMLTemplate } from './htmlTemplate';
import { optimizeExport } from './exportOptimizer';
import { validateHTML } from './htmlValidator';

export interface ExportOptions {
  includeResponsiveCSS?: boolean;
  minifyCSS?: boolean;
  includeComments?: boolean;
  optimizeForProduction?: boolean;
  validateOutput?: boolean;
}

export interface ExportResult {
  html: string;
  css: string;
  fullDocument: string;
  size: number;
  errors: string[];
  warnings: string[];
  metrics: {
    exportTime: number;
    componentCount: number;
    cssRules: number;
  };
}

export class HTMLExportService {
  private static instance: HTMLExportService;

  public static getInstance(): HTMLExportService {
    if (!HTMLExportService.instance) {
      HTMLExportService.instance = new HTMLExportService();
    }
    return HTMLExportService.instance;
  }

  /**
   * Export canvas state to HTML
   */
  async exportToHTML(
    canvasState: CanvasState,
    options: ExportOptions = {}
  ): Promise<ExportResult> {
    const startTime = performance.now();

    try {
      const {
        includeResponsiveCSS = true,
        minifyCSS = true,
        includeComments = false,
        optimizeForProduction = true,
        validateOutput = true,
      } = options;

      // Get root components
      const components = this.getRootComponents(canvasState);

      // Generate HTML for each component
      const htmlContent = await this.generateHTMLContent(
        components,
        canvasState.components
      );

      // Generate CSS
      const css = await this.generateCSS(canvasState.components, {
        includeResponsiveCSS,
        minifyCSS,
        includeComments,
      });

      // Create full HTML document
      let fullDocument = generateHTMLTemplate({
        title: 'Aura Generated Content',
        css,
        htmlContent,
        includeComments,
      });

      // Optimize if requested
      if (optimizeForProduction) {
        fullDocument = optimizeExport(fullDocument);
      }

      // Validate if requested
      const errors: string[] = [];
      const warnings: string[] = [];

      if (validateOutput) {
        const validation = await validateHTML(fullDocument);
        errors.push(...validation.errors);
        warnings.push(...validation.warnings);
      }

      const endTime = performance.now();
      const size = new Blob([fullDocument]).size;

      return {
        html: htmlContent,
        css,
        fullDocument,
        size,
        errors,
        warnings,
        metrics: {
          exportTime: endTime - startTime,
          componentCount: Object.keys(canvasState.components).length,
          cssRules: this.countCSSRules(css),
        },
      };
    } catch (error) {
      console.error('HTML export failed:', error);
      throw new Error(
        `Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get root level components from canvas state
   */
  private getRootComponents(canvasState: CanvasState): Component[] {
    return canvasState.rootComponents
      .map(id => canvasState.components[id])
      .filter(Boolean)
      .sort((a, b) => a.order - b.order);
  }

  /**
   * Generate HTML content for components
   */
  private async generateHTMLContent(
    rootComponents: Component[],
    allComponents: Record<string, Component>
  ): Promise<string> {
    const htmlParts: string[] = [];

    for (const component of rootComponents) {
      const componentHTML = await this.generateComponentHTMLRecursive(
        component,
        allComponents
      );
      htmlParts.push(componentHTML);
    }

    return htmlParts.join('\n');
  }

  /**
   * Recursively generate HTML for a component and its children
   */
  private async generateComponentHTMLRecursive(
    component: Component,
    allComponents: Record<string, Component>
  ): Promise<string> {
    // Generate HTML for current component
    const componentHTML = await generateComponentHTML(component);

    // Find child components
    const childComponents = Object.values(allComponents)
      .filter(child => child.parentId === component.id)
      .sort((a, b) => a.order - b.order);

    // If no children, return component HTML
    if (childComponents.length === 0) {
      return componentHTML;
    }

    // Generate HTML for children
    const childrenHTML: string[] = [];
    for (const child of childComponents) {
      const childHTML = await this.generateComponentHTMLRecursive(
        child,
        allComponents
      );
      childrenHTML.push(childHTML);
    }

    // Inject children into component HTML
    return this.injectChildrenIntoComponent(
      componentHTML,
      childrenHTML.join('\n')
    );
  }

  /**
   * Inject children HTML into parent component
   */
  private injectChildrenIntoComponent(
    parentHTML: string,
    childrenHTML: string
  ): string {
    // Look for a container element or closing tag to inject children
    const containerMatch = parentHTML.match(
      /(<div[^>]*class="[^"]*container[^"]*"[^>]*>)(.*?)(<\/div>)/i
    );

    if (containerMatch) {
      // Inject into container div
      return parentHTML.replace(
        containerMatch[0],
        `${containerMatch[1]}${containerMatch[2]}${childrenHTML}${containerMatch[3]}`
      );
    }

    // Look for any closing tag to inject children before it
    const tagMatch = parentHTML.match(/^(.*>)([^<]*?)(<\/[^>]+>)$/);

    if (tagMatch) {
      return `${tagMatch[1]}${tagMatch[2]}${childrenHTML}${tagMatch[3]}`;
    }

    // If no suitable location found, wrap in a container
    return `<div class="component-container">${parentHTML}${childrenHTML}</div>`;
  }

  /**
   * Generate CSS for all components
   */
  private async generateCSS(
    components: Record<string, Component>,
    options: {
      includeResponsiveCSS: boolean;
      minifyCSS: boolean;
      includeComments: boolean;
    }
  ): Promise<string> {
    return generateCSS(components, options);
  }

  /**
   * Count CSS rules for metrics
   */
  private countCSSRules(css: string): number {
    // Simple rule counter - counts opening braces
    return (css.match(/{/g) || []).length;
  }

  /**
   * Export specific component to HTML
   */
  async exportComponentToHTML(
    component: Component,
    allComponents: Record<string, Component>,
    options: ExportOptions = {}
  ): Promise<ExportResult> {
    const mockCanvasState: CanvasState = {
      components: allComponents,
      rootComponents: [component.id],
      selectedComponent: null,
      dragState: {
        isDragging: false,
        draggedComponentType: null,
        draggedComponentId: null,
        startPosition: null,
        currentPosition: null,
        dropZoneId: null,
        insertPosition: null,
      },
      componentCount: Object.keys(allComponents).length,
    };

    return this.exportToHTML(mockCanvasState, options);
  }

  /**
   * Export to HTML string only (no full document)
   */
  async exportToHTMLString(
    canvasState: CanvasState,
    options: ExportOptions = {}
  ): Promise<string> {
    const result = await this.exportToHTML(canvasState, options);
    return result.html;
  }

  /**
   * Export to CSS string only
   */
  async exportToCSSString(
    canvasState: CanvasState,
    options: ExportOptions = {}
  ): Promise<string> {
    const result = await this.exportToHTML(canvasState, options);
    return result.css;
  }
}

// Export singleton instance
export const htmlExportService = HTMLExportService.getInstance();
