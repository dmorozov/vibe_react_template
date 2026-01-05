# React Debug Tags: Custom JSX Runtime Implementation Guide

## Overview

This document describes a custom JSX runtime implementation for React that automatically wraps component output in semantic custom HTML tags based on component names. This enables Angular-style DOM inspection where component boundaries are clearly visible in browser DevTools.

### The Problem

React renders all components to standard DOM elements (`div`, `span`, etc.), making it difficult to identify which component owns a specific piece of rendered HTML:

```html
<!-- Standard React output - hard to debug -->
<div>
  <div>
    <div>
      <ul>
        <li><a href="/">Home</a></li>
      </ul>
    </div>
  </div>
</div>
```

### The Solution

This custom JSX runtime wraps each component's output in a custom HTML tag derived from its name:

```html
<!-- With custom JSX runtime - easy to debug -->
<app>
  <header>
    <navigation>
      <nav>
        <ul>
          <nav-item><li><a href="/">Home</a></li></nav-item>
        </ul>
      </nav>
    </navigation>
  </header>
</app>
```

---

## How It Works

### React 17+ JSX Transform

React 17 introduced a new JSX transform that no longer requires importing React in every file. Instead of converting JSX to `React.createElement()` calls, the compiler imports `jsx` and `jsxs` functions from a configurable "JSX import source":

```tsx
// Your code
function App() {
  return <div>Hello</div>;
}

// Compiled output (React 17+)
import { jsx } from 'react/jsx-runtime';
function App() {
  return jsx('div', { children: 'Hello' });
}
```

By providing a custom JSX import source, we can intercept every JSX element creation and wrap component output in custom tags.

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        JSX Source Code                       │
│                  <UserProfile name="John" />                 │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Vite/TypeScript Compiler                  │
│         Configured with jsxImportSource: "@jsx-runtime"      │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Custom JSX Runtime                        │
│                                                              │
│  1. Receive type (UserProfile) and props ({ name: "John" }) │
│  2. Call React's original jsx() to create element            │
│  3. Check if type is a user component (not div, span, etc.) │
│  4. If yes, wrap in <user-profile style="display:contents"> │
│  5. Return the wrapped element                               │
└─────────────────────────────┬───────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                        DOM Output                            │
│  <user-profile style="display: contents">                   │
│    <div class="profile">John</div>                          │
│  </user-profile>                                            │
└─────────────────────────────────────────────────────────────┘
```

---

## Implementation Details

### File Structure

```
src/jsx-runtime/
├── index.ts              # Main JSX runtime (jsx, jsxs, Fragment exports)
├── jsx-dev-runtime.ts    # Development runtime (re-exports index.ts)
└── jsx-namespace.d.ts    # TypeScript JSX type declarations
```

### Core Algorithm

The `jsx` and `jsxs` functions follow this logic:

```typescript
export function jsx(type, props, key) {
  // 1. Create the React element normally
  const element = reactJsx(type, props, key);
  
  // 2. Determine if we should wrap this element
  const customTag = extractCustomTagName(type);
  
  // 3. If no custom tag needed, return as-is
  if (customTag === null) {
    return element;
  }
  
  // 4. Wrap in custom tag with display:contents
  return reactJsx(customTag, {
    style: { display: 'contents' },
    children: element
  });
}
```

### Component Detection Logic

The `extractCustomTagName` function determines whether a component should be wrapped:

```typescript
const extractCustomTagName = (type: unknown): string | null => {
  // Skip React internal types (Context.Provider, memo, forwardRef, etc.)
  if (isReactInternalType(type)) {
    return null;
  }

  // Skip non-components (strings like 'div', 'span')
  if (!isReactComponent(type)) {
    return null;
  }

  // Get the component name
  const displayName = getComponentDisplayName(type);

  // Skip excluded names and non-PascalCase
  if (!shouldWrapComponent(displayName)) {
    return null;
  }

  // Convert PascalCase to kebab-case
  return toKebabCase(displayName);
};
```

### What Gets Wrapped vs. Skipped

| Type | Wrapped? | Reason |
|------|----------|--------|
| `function UserProfile() {}` | ✅ Yes | User-defined function component |
| `class UserProfile extends Component {}` | ✅ Yes | User-defined class component |
| `'div'`, `'span'`, `'button'` | ❌ No | Intrinsic HTML elements (strings) |
| `React.Fragment` | ❌ No | In excluded names list |
| `React.Suspense` | ❌ No | In excluded names list |
| `React.StrictMode` | ❌ No | In excluded names list |
| `MyContext.Provider` | ❌ No | React internal type (has `$$typeof`) |
| `MyContext.Consumer` | ❌ No | React internal type (has `$$typeof`) |
| `React.memo(Component)` | ❌ No | React internal type (has `$$typeof`) |
| `React.forwardRef(...)` | ❌ No | React internal type (has `$$typeof`) |
| `React.lazy(...)` | ❌ No | React internal type (has `$$typeof`) |
| Anonymous functions | ❌ No | No name to convert |
| `function helper() {}` (lowercase) | ❌ No | Not PascalCase (not a component by convention) |

### React Internal Type Detection

React uses `Symbol.for()` to create unique type identifiers for internal constructs. We detect these by checking the `$$typeof` property:

```typescript
const REACT_INTERNAL_TYPES: ReadonlySet<symbol> = new Set([
  Symbol.for('react.context'),
  Symbol.for('react.provider'),
  Symbol.for('react.consumer'),
  Symbol.for('react.forward_ref'),
  Symbol.for('react.memo'),
  Symbol.for('react.lazy'),
]);

const isReactInternalType = (type: unknown): boolean => {
  if (type === null || typeof type !== 'object') {
    return false;
  }

  const internalType = type as { $$typeof?: symbol };
  
  if (internalType.$$typeof && REACT_INTERNAL_TYPES.has(internalType.$$typeof)) {
    return true;
  }

  return false;
};
```

### The `display: contents` CSS Property

Custom HTML elements are inline by default, which would break layouts. We use `display: contents` to make the wrapper element "invisible" to CSS layout:

```css
/* With display: contents, the element's children are treated 
   as if they were direct children of the element's parent */
user-profile {
  display: contents;
}
```

This means:
- The custom tag appears in the DOM (visible in DevTools)
- The tag doesn't affect CSS layout (flexbox, grid, etc. work normally)
- The tag doesn't create a new stacking context or box

### PascalCase to kebab-case Conversion

Component names are converted using a simple regex:

```typescript
const toKebabCase = (str: string): string =>
  str
    .replace(/([A-Z])/g, '-$1')  // Insert hyphen before capitals
    .toLowerCase()               // Convert to lowercase
    .replace(/^-/, '');          // Remove leading hyphen

// Examples:
// UserProfile      → user-profile
// NavigationMenu   → navigation-menu
// XMLParser        → x-m-l-parser
// App              → app
```

---

## Configuration

### TypeScript Configuration (tsconfig.json)

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@jsx-runtime",
    "baseUrl": ".",
    "paths": {
      "@jsx-runtime/jsx-runtime": ["./src/jsx-runtime/index.ts"],
      "@jsx-runtime/jsx-dev-runtime": ["./src/jsx-runtime/jsx-dev-runtime.ts"]
    }
  }
}
```

Key settings:
- `jsx: "react-jsx"` - Use the new JSX transform (React 17+)
- `jsxImportSource` - Where to import `jsx`/`jsxs` from
- `paths` - Map the import source to actual files

### Vite Configuration (vite.config.ts)

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [
    react({
      jsxImportSource: '@jsx-runtime',
    }),
  ],
  resolve: {
    alias: {
      '@jsx-runtime/jsx-runtime': path.resolve(__dirname, 'src/jsx-runtime/index.ts'),
      '@jsx-runtime/jsx-dev-runtime': path.resolve(__dirname, 'src/jsx-runtime/jsx-dev-runtime.ts'),
    },
  },
});
```

---

## TypeScript Type Safety

### JSX Namespace Extension

To allow custom element tags in TypeScript, we extend the JSX namespace:

```typescript
declare global {
  namespace JSX {
    interface IntrinsicElements extends React.JSX.IntrinsicElements {
      // Allow any kebab-case custom element
      [tagName: `${string}-${string}`]: React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          style?: React.CSSProperties;
          children?: React.ReactNode;
        },
        HTMLElement
      >;
    }
  }
}
```

This tells TypeScript that any tag containing a hyphen (e.g., `<user-profile>`) is valid JSX.

### Strong Typing for jsx/jsxs Functions

The runtime uses TypeScript generics and type guards to maintain type safety:

```typescript
type JSXElementType =
  | keyof ReactJSX.IntrinsicElements  // 'div', 'span', etc.
  | ComponentType<Record<string, unknown>>  // Function/class components
  | string;  // Custom elements

// Type guards for component detection
const isFunctionComponent = (type: unknown): type is FunctionComponent<...> => ...
const isClassComponent = (type: unknown): type is ComponentClass<...> => ...
const isReactComponent = (type: unknown): type is ComponentType<...> => ...
```

---

## Usage

### Zero Configuration Required

Once set up, no changes to component code are needed:

```tsx
// Write normal React components
function UserProfile({ name }: { name: string }) {
  return <div className="profile">{name}</div>;
}

function App() {
  return <UserProfile name="John" />;
}

// DOM output:
// <app>
//   <user-profile style="display: contents">
//     <div class="profile">John</div>
//   </user-profile>
// </app>
```

### Using displayName for Custom Tags

If a component's function name is minified or you want a specific tag name:

```tsx
function MyComponent() {
  return <div>...</div>;
}
MyComponent.displayName = 'CustomTagName';

// DOM output: <custom-tag-name>...</custom-tag-name>
```

---

## Caveats and Considerations

### 1. Minification

If your production build minifies function names, component tags will reflect the minified names. Solutions:
- Use `displayName` for important components
- Configure your minifier to preserve function names
- Use this primarily in development

### 2. Performance

The overhead is minimal:
- One additional function call per component render
- One extra DOM element per component (with `display: contents`, no layout cost)
- Symbol comparison for React internal type detection (O(1))

### 3. Custom Element Naming Rules

Custom elements must contain a hyphen per HTML spec. Single-word components like `App` become `<app>`, which is technically not a custom element but a valid unknown HTML element (browsers treat it as inline).

### 4. Third-Party Components

Components from libraries (Material-UI, etc.) will also be wrapped if they're passed as the `type` argument to JSX. This is usually desirable for debugging.

---

## Comparison with Alternatives

| Approach | Pros | Cons |
|----------|------|------|
| **Custom JSX Runtime** (this) | Zero component changes, works everywhere | Requires build config |
| **HOC Wrapper** | No build changes | Must wrap every component manually |
| **Babel Plugin** | Can add source location | Complex AST manipulation, Babel-specific |
| **React DevTools** | Official tool, rich features | Separate panel, not in DOM |
| **data-component attributes** | Simple | Doesn't create visual DOM hierarchy |

---

## Summary

This custom JSX runtime provides Angular-style component visibility in the DOM by:

1. Intercepting JSX element creation via a custom `jsxImportSource`
2. Detecting user-defined React components (function or class)
3. Excluding React internals (Context, memo, forwardRef, etc.) via `$$typeof` symbol detection
4. Wrapping component output in kebab-case custom HTML tags
5. Using `display: contents` to prevent layout interference

The result is a debugging experience where you can inspect the DOM and immediately see which component owns each piece of rendered HTML, without installing browser extensions or modifying component code.
