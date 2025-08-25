# Task 001: Project Setup & Foundation

## Overview
Set up the complete React 18 + TypeScript + Vite development environment with all necessary tooling and project structure.

## Objectives
- Initialize Vite project with React 18 and TypeScript
- Configure development tooling (ESLint, Prettier)
- Set up CSS Modules
- Create basic project structure
- Install all required dependencies

## Prerequisites
- Node.js 18+ installed
- npm or yarn package manager

## Implementation Steps

### 1. Initialize Vite Project
```bash
npm create vite@latest . -- --template react-ts
```

### 2. Install Core Dependencies
```bash
npm install react@^18.2.0 react-dom@^18.2.0
npm install @reduxjs/toolkit react-redux
npm install dexie  # IndexedDB wrapper with TypeScript support
```

### 3. Install Development Dependencies
```bash
npm install -D @types/react@^18.2.0 @types/react-dom@^18.2.0
npm install -D eslint @typescript-eslint/eslint-plugin @typescript-eslint/parser
npm install -D prettier eslint-config-prettier eslint-plugin-prettier
npm install -D @types/uuid uuid
```

### 4. Configure TypeScript (tsconfig.json)
- Enable strict mode
- Configure path aliases for clean imports
- Set target to ES2020
- Enable CSS Modules typing

### 5. Configure ESLint (.eslintrc.json)
- Extend TypeScript recommended rules
- Add React hooks rules
- Configure Prettier integration
- Set up import/export rules

### 6. Configure Prettier (.prettierrc)
- Set consistent code formatting rules
- Configure for TypeScript and CSS

### 7. Setup CSS Modules
- Configure Vite for CSS Modules
- Create global CSS variables for design system
- Set up 8px grid system and color palette

### 8. Create Project Structure
```
src/
├── components/
│   ├── Canvas/
│   ├── ComponentPalette/
│   ├── PropertiesPanel/
│   ├── InlineTextEditor/
│   ├── PreviewModes/
│   └── UI/
├── store/
│   ├── slices/
│   ├── types/
│   └── index.ts
├── utils/
├── hooks/
├── services/
└── styles/
    ├── globals.css
    ├── variables.css
    └── components/
```

### 9. Create Basic App Shell
- Update App.tsx with basic layout structure
- Create placeholder components for main areas
- Set up CSS reset and base styles

### 10. Configure Vite (vite.config.ts)
- Set up CSS Modules configuration
- Configure path aliases
- Set up development server options

## Deliverables
- ✅ Fully configured development environment
- ✅ All dependencies installed and configured
- ✅ TypeScript strict mode enabled
- ✅ ESLint and Prettier configured
- ✅ Basic project structure created
- ✅ CSS Modules ready for use
- ✅ Development server running successfully

## Acceptance Criteria
1. `npm run dev` starts development server without errors
2. TypeScript compilation passes with strict mode
3. ESLint shows no configuration errors
4. Prettier formats code consistently
5. CSS Modules are properly configured
6. All folder structure is in place
7. Basic App component renders successfully

## Dependencies
None - This is the foundation task

## Next Tasks
- 002-redux-store-setup
- 003-component-palette

## Notes
- Use React 18 specifically (not React 19)
- Ensure all configurations support the upcoming drag-and-drop implementation
- Set up development environment for optimal TypeScript experience
- Configure hot reload for efficient development

