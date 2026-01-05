/**
 * Development JSX Runtime
 *
 * In development mode, React uses jsx-dev-runtime instead of jsx-runtime.
 * This file re-exports our custom runtime to ensure consistency.
 */

export { jsx, jsxs, jsxDEV, Fragment } from './index';
