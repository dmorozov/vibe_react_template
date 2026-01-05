/**
 * Custom JSX Runtime that wraps React components in semantic custom HTML tags
 * based on the component's function/class name.
 *
 * This enables Angular-style DOM inspection where you can see component boundaries
 * directly in the browser DevTools.
 *
 * Example:
 *   function UserProfile() { return <div>...</div> }
 *
 * Renders as:
 *   <x-user-profile style="display: contents">
 *     <div>...</div>
 *   </x-user-profile>
 *
 * The 'app-' prefix is used to avoid browser warnings about unrecognized tags.
 * Custom elements with 'app-' prefix are recognized as valid experimental elements.
 */

import type {
  ReactElement,
  ComponentType,
  FunctionComponent,
  ComponentClass,
  JSX as ReactJSX,
  JSXElementConstructor,
} from 'react';
import ReactJSXRuntime from 'react/jsx-runtime';

// Type the imported functions properly
const reactJsx = ReactJSXRuntime.jsx as <T extends keyof ReactJSX.IntrinsicElements | JSXElementConstructor<unknown>>(
  type: T,
  props: Record<string, unknown>,
  key?: string
) => ReactElement;

const reactJsxs = ReactJSXRuntime.jsxs as <T extends keyof ReactJSX.IntrinsicElements | JSXElementConstructor<unknown>>(
  type: T,
  props: Record<string, unknown>,
  key?: string
) => ReactElement;

const Fragment = ReactJSXRuntime.Fragment;

// Re-export Fragment as-is
export { Fragment };

/**
 * Union of all possible JSX element types
 */
type JSXElementType =
  | keyof ReactJSX.IntrinsicElements
  | ComponentType<Record<string, unknown>>
  | string;

/**
 * The shape of props passed to jsx/jsxs functions
 */
interface JSXProps {
  children?: unknown;
  [key: string]: unknown;
}

/**
 * Style object type for the wrapper element
 */
interface WrapperStyle {
  display: 'contents';
}

/**
 * Props for the wrapper custom element
 */
interface WrapperProps {
  style: WrapperStyle;
  children: ReactElement;
  [key: string]: unknown;
}

/**
 * Shape of React internal types that have $$typeof
 */
interface ReactInternalObject {
  $$typeof?: symbol;
  type?: unknown;
  render?: unknown;
  displayName?: string;
}

/**
 * Converts PascalCase to kebab-case with 'app-' prefix
 *
 * @example
 * toKebabCase('UserProfile') // 'app-user-profile'
 * toKebabCase('App') // 'app-app'
 */
const toKebabCase = (str: string): string =>
  'app-' + str
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, '');

/**
 * Set of component names to exclude from wrapping.
 * These include React internals, router components, and library components.
 */
const EXCLUDED_NAMES: ReadonlySet<string> = new Set([
  // React internals
  'Fragment',
  'Suspense',
  'StrictMode',
  'Profiler',
  'Provider',
  'Consumer',
  // React Router
  'Route',
  'Routes',
  'BrowserRouter',
  'HashRouter',
  'MemoryRouter',
  'Router',
  'RouterProvider',
  'Outlet',
  'Link',
  'NavLink',
  'Navigate',
  'RenderedRoute',
  // React Query
  'QueryClientProvider',
  // Mantine core
  'MantineProvider',
  'MantineThemeProvider',
  'ModalsProvider',
  'Notifications',
  'Polymorphic',
  // Layout
  'AppShell',
  'AspectRatio',
  'Center',
  'Container',
  'Flex',
  'Grid',
  'Group',
  'SimpleGrid',
  'Space',
  'Stack',
  // Inputs
  'AngleSlider',
  'Checkbox',
  'Chip',
  'ColorInput',
  'ColorPicker',
  'Fieldset',
  'FileInput',
  'Input',
  'JsonInput',
  'NativeSelect',
  'NumberInput',
  'PasswordInput',
  'PinInput',
  'Radio',
  'RangeSlider',
  'Rating',
  'SegmentedControl',
  'Slider',
  'Switch',
  'Textarea',
  'TextInput',
  // Combobox
  'Autocomplete',
  'Combobox',
  'MultiSelect',
  'Pill',
  'PillsInput',
  'Select',
  'TagsInput',
  // Buttons
  'ActionIcon',
  'Button',
  'CloseButton',
  'CopyButton',
  'FileButton',
  'UnstyledButton',
  // Navigation
  'Anchor',
  'Breadcrumbs',
  'Burger',
  'NavLink',
  'Pagination',
  'Stepper',
  'TableOfContents',
  'Tabs',
  'Tree',
  // Feedback
  'Alert',
  'Loader',
  'Notification',
  'Progress',
  'RingProgress',
  'SemiCircleProgress',
  'Skeleton',
  // Overlays
  'Affix',
  'Dialog',
  'Drawer',
  'FloatingIndicator',
  'HoverCard',
  'LoadingOverlay',
  'Menu',
  'Modal',
  'Overlay',
  'Popover',
  'Tooltip',
  // Data display
  'Accordion',
  'Avatar',
  'BackgroundImage',
  'Badge',
  'Card',
  'ColorSwatch',
  'Image',
  'Indicator',
  'Kbd',
  'NumberFormatter',
  'Spoiler',
  'ThemeIcon',
  'Timeline',
  // Typography
  'Blockquote',
  'Code',
  'Highlight',
  'List',
  'Mark',
  'Table',
  'Text',
  'Title',
  'Typography',
  // Miscellaneous
  'Box',
  'Collapse',
  'Divider',
  'FocusTrap',
  'Paper',
  'Portal',
  'ScrollArea',
  'Transition',
  'VisuallyHidden'
]);

/**
 * Patterns that indicate a component is from a library (not user code)
 * These components should not be wrapped.
 *
 * IMPORTANT: Wrapping library components can cause React key warnings
 * because we intercept the element creation, and React's dev mode
 * validates children for keys at creation time.
 */
const LIBRARY_PATTERNS: readonly RegExp[] = [
  /^Icon[A-Z]/,           // Tabler icons: IconHome, IconUser, etc.
  /^use[A-Z]/,            // Hooks (shouldn't be components, but just in case)
  /^_/,                   // Internal/private components
  /^Mantine/,             // Mantine components
  /^Radix/,               // Radix UI
  /^Chakra/,              // Chakra UI
  /^Styled/,              // Styled components
  /^Transition/,          // Transition components
  /^Motion/,              // Framer Motion
  /^Portal/,              // Portal components
  /^Floating/,            // Floating UI
  /^Popper/,              // Popper
  /^Tooltip/,             // Tooltips
  /^Popover/,             // Popovers
  /^Modal/,               // Modals
  /^Dialog/,              // Dialogs
  /^Menu$/,               // Menu (exact match)
  /^Dropdown/,            // Dropdowns
  /^Select$/,             // Select (exact match)
  /^Combobox/,            // Combobox
  /^Autocomplete/,        // Autocomplete
  /^DatePicker/,          // Date pickers
  /^Calendar/,            // Calendars
  /^Table$/,              // Table (exact match)
  /^DataTable/,           // Data tables
  /^Virtualized/,         // Virtualized components
  /^Scroll/,              // Scroll components
  /^Lazy/,                // Lazy components
  /^Async/,               // Async components
  /^Error/,               // Error boundaries
  /^Suspense/,            // Suspense related
  /^Loading/,             // Loading components
  /^Skeleton/,            // Skeletons
  /^Placeholder/,         // Placeholders
  /Context$/,             // Context providers
  /Provider$/,            // Providers
  /Consumer$/,            // Consumers
  /Boundary$/,            // Boundaries
  /Wrapper$/,             // Wrappers (from libraries)
  /^Internal/,            // Internal components
  /^Base/,                // Base components
  /^Abstract/,            // Abstract components
  /^Pure/,                // Pure components
  /^With[A-Z]/,           // HOCs: WithRouter, WithStyles, etc.
  /^Forward/,             // ForwardRef components
  /HOC$/,                 // HOC suffixed components
  // Common Mantine component names (not prefixed with Mantine)
  /^(App)?Shell$/,        // AppShell, Shell
  /^(Nav)?Link$/,         // NavLink, Link (Mantine's)
  /^Stack$/,              // Stack
  /^Group$/,              // Group
  /^Flex$/,               // Flex
  /^Grid$/,               // Grid
  /^SimpleGrid$/,         // SimpleGrid
  /^Container$/,          // Container
  /^Center$/,             // Center
  /^Space$/,              // Space
  /^Divider$/,            // Divider
  /^Paper$/,              // Paper
  /^Card$/,               // Card
  /^Accordion$/,          // Accordion
  /^Tabs$/,               // Tabs
  /^Badge$/,              // Badge
  /^Button$/,             // Button
  /^ActionIcon$/,         // ActionIcon
  /^Avatar$/,             // Avatar
  /^Image$/,              // Image
  /^Text$/,               // Text
  /^Title$/,              // Title
  /^Anchor$/,             // Anchor
  /^Highlight$/,          // Highlight
  /^List$/,               // List
  /^Code$/,               // Code
  /^Kbd$/,                // Kbd
  /^Blockquote$/,         // Blockquote
  /^ThemeIcon$/,          // ThemeIcon
  /^Alert$/,              // Alert
  /^Notification$/,       // Notification
  /^Progress$/,           // Progress
  /^RingProgress$/,       // RingProgress
  /^Loader$/,             // Loader
  /^Overlay$/,            // Overlay
  /^LoadingOverlay$/,     // LoadingOverlay
  /^Burger$/,             // Burger
  /^TextInput$/,          // TextInput
  /^PasswordInput$/,      // PasswordInput
  /^NumberInput$/,        // NumberInput
  /^Textarea$/,           // Textarea
  /^Checkbox$/,           // Checkbox
  /^Radio$/,              // Radio
  /^Switch$/,             // Switch
  /^Slider$/,             // Slider
  /^RangeSlider$/,        // RangeSlider
  /^Rating$/,             // Rating
  /^FileInput$/,          // FileInput
  /^ColorInput$/,         // ColorInput
  /^ColorPicker$/,        // ColorPicker
  /^JsonInput$/,          // JsonInput
  /^PinInput$/,           // PinInput
  /^Chip$/,               // Chip
  /^SegmentedControl$/,   // SegmentedControl
  /^MultiSelect$/,        // MultiSelect
  /^TransferList$/,       // TransferList
  /^Fieldset$/,           // Fieldset
  /^Stepper$/,            // Stepper
  /^Timeline$/,           // Timeline
  /^Pagination$/,         // Pagination
  /^Breadcrumbs$/,        // Breadcrumbs
  /^NavLink$/,            // NavLink (also for Mantine's NavLink)
  /^Drawer$/,             // Drawer
  /^Affix$/,              // Affix
  /^HoverCard$/,          // HoverCard
  /^Indicator$/,          // Indicator
  /^Spoiler$/,            // Spoiler
  /^ScrollArea$/,         // ScrollArea
  /^AspectRatio$/,        // AspectRatio
  /^BackgroundImage$/,    // BackgroundImage
  /^CloseButton$/,        // CloseButton
  /^CopyButton$/,         // CopyButton
  /^FileButton$/,         // FileButton
  /^UnstyledButton$/,     // UnstyledButton
  /^Input$/,              // Input
  /^NativeSelect$/,       // NativeSelect
  /^Collapse$/,           // Collapse
  /^FocusTrap$/,          // FocusTrap
  /^VisuallyHidden$/,     // VisuallyHidden
];

/**
 * Check if a component name matches any library pattern
 */
const isLibraryComponent = (name: string): boolean =>
  LIBRARY_PATTERNS.some(pattern => pattern.test(name));

/**
 * React uses Symbol.for() to create unique type identifiers.
 */
const REACT_CONTEXT_TYPE = Symbol.for('react.context');
const REACT_PROVIDER_TYPE = Symbol.for('react.provider');
const REACT_CONSUMER_TYPE = Symbol.for('react.consumer');
const REACT_FORWARD_REF_TYPE = Symbol.for('react.forward_ref');
const REACT_MEMO_TYPE = Symbol.for('react.memo');
const REACT_LAZY_TYPE = Symbol.for('react.lazy');

const REACT_INTERNAL_TYPES: ReadonlySet<symbol> = new Set([
  REACT_CONTEXT_TYPE,
  REACT_PROVIDER_TYPE,
  REACT_CONSUMER_TYPE,
  REACT_FORWARD_REF_TYPE,
  REACT_MEMO_TYPE,
  REACT_LAZY_TYPE,
]);

/**
 * Type guard to check if a value is a React internal type
 */
const isReactInternalType = (type: unknown): boolean => {
  if (type === null || typeof type !== 'object') {
    return false;
  }
  const internalType = type as ReactInternalObject;
  return !!(internalType.$$typeof && REACT_INTERNAL_TYPES.has(internalType.$$typeof));
};

/**
 * Type guard to check if a value is a class component
 */
const isClassComponent = (
  type: unknown
): type is ComponentClass<Record<string, unknown>> =>
  typeof type === 'function' &&
  type.prototype !== undefined &&
  typeof type.prototype.isReactComponent === 'object';

/**
 * Type guard to check if a value is a function component
 */
const isFunctionComponent = (
  type: unknown
): type is FunctionComponent<Record<string, unknown>> =>
  typeof type === 'function' && !isClassComponent(type);

/**
 * Type guard to check if a value is any React component
 */
const isReactComponent = (
  type: unknown
): type is ComponentType<Record<string, unknown>> =>
  isFunctionComponent(type) || isClassComponent(type);

/**
 * Extracts the display name from a React component
 */
const getComponentDisplayName = (
  component: ComponentType<Record<string, unknown>>
): string | undefined => component.displayName ?? component.name;

/**
 * Determines if a component should be wrapped based on its name
 */
const shouldWrapComponent = (name: string | undefined): name is string => {
  if (name === undefined || name.length === 0) {
    return false;
  }
  // Must start with uppercase (PascalCase convention)
  if (!/^[A-Z]/.test(name)) {
    return false;
  }
  // Must not be in excluded list
  if (EXCLUDED_NAMES.has(name)) {
    return false;
  }
  // Must not match library patterns
  if (isLibraryComponent(name)) {
    return false;
  }
  return true;
};

/**
 * Extracts the custom tag name from a component type, if applicable
 */
const extractCustomTagName = (type: unknown): string | null => {
  if (isReactInternalType(type)) {
    return null;
  }
  if (!isReactComponent(type)) {
    return null;
  }
  const displayName = getComponentDisplayName(type);
  if (!shouldWrapComponent(displayName)) {
    return null;
  }
  return toKebabCase(displayName);
};

/**
 * The style applied to wrapper elements to make them layout-invisible
 */
const WRAPPER_STYLE: WrapperStyle = { display: 'contents' } as const;

/**
 * Wraps a React element in a custom HTML tag if applicable
 */
const wrapElementIfNeeded = (
  type: JSXElementType,
  element: ReactElement,
  key?: string
): ReactElement => {
  const customTag = extractCustomTagName(type);

  if (customTag === null) {
    return element;
  }

  const wrapperProps: WrapperProps = {
    style: WRAPPER_STYLE,
    children: element,
  };

  return reactJsx(
    customTag as keyof ReactJSX.IntrinsicElements,
    wrapperProps as Record<string, unknown>,
    key
  );
};

/**
 * Custom jsx function that wraps component output in semantic custom tags
 */
export function jsx(
  type: JSXElementType,
  props: JSXProps,
  key?: string
): ReactElement {
  // Always pass the key to the inner element to prevent React dev mode validation warnings.
  // When wrapped, the key will also be on the wrapper for proper list reconciliation.
  const element = reactJsx(
    type as keyof ReactJSX.IntrinsicElements,
    props as Record<string, unknown>,
    key
  );

  return wrapElementIfNeeded(type, element, key);
}

/**
 * Custom jsxs function that wraps component output in semantic custom tags
 */
export function jsxs(
  type: JSXElementType,
  props: JSXProps,
  key?: string
): ReactElement {
  // Always pass the key to the inner element to prevent React dev mode validation warnings.
  // When wrapped, the key will also be on the wrapper for proper list reconciliation.
  const element = reactJsxs(
    type as keyof ReactJSX.IntrinsicElements,
    props as Record<string, unknown>,
    key
  );

  return wrapElementIfNeeded(type, element, key);
}

/**
 * Development-only jsx function
 *
 * In development mode, React's JSX transform calls jsxDEV with additional parameters:
 * - isStaticChildren: boolean - when true, children are static (from jsxs), no key validation needed
 * - source: object - source location info for error messages
 * - self: any - the 'this' context
 *
 * We use isStaticChildren to choose between jsx and jsxs behavior.
 */
export function jsxDEV(
  type: JSXElementType,
  props: JSXProps,
  key?: string,
  isStaticChildren?: boolean,
  _source?: unknown,
  _self?: unknown
): ReactElement {
  // Use jsxs for static children to match React's internal behavior
  if (isStaticChildren) {
    return jsxs(type, props, key);
  }
  return jsx(type, props, key);
}
