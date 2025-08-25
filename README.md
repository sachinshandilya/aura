# Aura - No-Code Visual Content Editor

Aura is an internal no-code visual editor designed to empower Marketing and Product teams to create web layouts and promotional materials independently, without engineering support.

## ⚡ Quick Start

### Prerequisites

- **Node.js version 22 or higher** (required for `npm run dev` to work)
- npm or yarn package manager

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd aura

# Install dependencies
npm install

# Start development server
npm run dev
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🚀 Features

### Core Functionality
- **Visual Drag & Drop**: Intuitive component placement with real-time feedback
- **Component Palette**: Pre-built Text, TextArea, Image, and Button components
- **Properties Panel**: Real-time property editing with instant visual updates
- **Inline Text Editor**: Rich text formatting with floating toolbar
- **Component Nesting**: Create complex layouts with container support
- **Auto-Save**: Automatic content persistence with IndexedDB storage

### Text Editing
- Rich text formatting (Bold, Italic, Underline, Strikethrough)
- Text selection and partial formatting
- Full text selection on format button click
- Persistent formatting when switching between components
- Clean markdown-style output for TextArea components

### Layout System
- Flow-based positioning with automatic organization
- Visual drop zone indicators
- Component selection with keyboard navigation
- Undo/Redo functionality with complete history tracking
- Responsive preview modes (Desktop, Tablet, Mobile)

### Export & Preview
- HTML export with embedded CSS
- Multiple device preview modes
- Export optimization and validation
- Real-time preview updates

## 🏗️ Architecture

### Technology Stack
- **Frontend**: React 18 + TypeScript
- **State Management**: Redux Toolkit
- **Styling**: CSS Modules with responsive design
- **Build Tool**: Vite
- **Storage**: IndexedDB (via Dexie)
- **Code Quality**: ESLint + Prettier

### Project Structure
```
src/
├── components/           # React components
│   ├── Canvas/          # Main editor canvas
│   ├── ComponentPalette/ # Component selection panel
│   ├── PropertiesPanel/ # Property editing panel
│   ├── InlineTextEditor/ # Rich text editing
│   ├── PreviewModes/    # Device preview components
│   └── Export/          # Export functionality
├── store/               # Redux store configuration
│   ├── slices/         # Redux slices
│   ├── middleware/     # Custom middleware
│   └── selectors/      # Reusable selectors
├── hooks/              # Custom React hooks
├── services/           # Business logic services
├── utils/              # Utility functions
└── styles/             # Global styles and variables
```

### Key Components
- **Canvas**: Main editing surface with drag-drop support
- **ComponentRenderer**: Handles component rendering and selection
- **InlineTextEditor**: Rich text editing with formatting toolbar
- **DragSystem**: Native HTML5 drag-and-drop implementation
- **AutoSave**: Automatic content persistence system

## 🎯 Usage Guide

### Adding Components
1. Select component from the left palette
2. Drag to desired position on canvas
3. Drop to place component in layout

### Editing Text
1. Click on text component to select
2. Click "Format" button to enable rich text editing
3. Use floating toolbar for formatting options
4. Click outside to save changes

### Configuring Properties
1. Select any component on canvas
2. Use right properties panel to modify:
   - Text: Font size, weight, color, alignment
   - Images: URL, alt text, dimensions, border radius
   - Buttons: Text, URL, colors, padding, border radius
   - TextArea: Font size, color, text alignment

### Preview & Export
1. Use preview controls to test responsive design
2. Click "Export" to generate HTML/CSS output
3. Copy generated code for use in other projects

## 🔧 Development

### Code Style
- TypeScript for type safety
- CSS Modules for component-scoped styling
- ESLint + Prettier for code formatting
- Functional components with hooks

### State Management
- Redux Toolkit for global state
- Local component state for UI interactions
- Persistent storage with IndexedDB
- Optimistic updates for better UX

### Performance
- Debounced auto-save (500ms)
- Optimized re-renders with memoization
- Lazy loading for non-critical components
- Compressed storage with LZ-string

## 📱 Browser Support

- Chrome 90+ (recommended)
- Firefox 88+
- Safari 14+
- Edge 90+

## 🤝 Contributing

1. Follow existing code patterns and TypeScript conventions
2. Use CSS Modules for styling
3. Add proper type definitions
4. Test in multiple browsers
5. Ensure accessibility compliance

## 📄 License

Private internal project - All rights reserved

## 🐛 Troubleshooting

### Common Issues

**Development server won't start:**
- Ensure Node.js version 22 or higher is installed
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`

**Formatting lost on component deselection:**
- Fixed in latest version with force-save mechanism
- Content is automatically saved before deactivation

**Drag and drop not working:**
- Ensure browser supports HTML5 drag and drop
- Check console for JavaScript errors

**Preview mode not responsive:**
- Verify CSS viewport meta tag is present
- Check for conflicting CSS rules

### Performance Tips
- Use Chrome DevTools to monitor performance
- Clear IndexedDB storage if experiencing slowness
- Limit nesting depth to 3 levels maximum

For technical issues, check the browser console for error messages and refer to the technical requirements document.