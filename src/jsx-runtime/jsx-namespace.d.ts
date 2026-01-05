/**
 * JSX namespace declarations for the custom runtime
 *
 * This file extends React's JSX types to allow custom element tags
 * created by our debug wrapper (x-prefixed kebab-case component tags).
 *
 * The 'app-' prefix is used to avoid browser warnings about unrecognized tags.
 * Custom elements with 'app-' prefix are recognized as valid experimental elements.
 */

import type { DetailedHTMLProps, HTMLAttributes, CSSProperties, ReactNode } from 'react';

declare module 'react' {
  namespace JSX {
    /**
     * Extend IntrinsicElements to allow any x-prefixed custom element
     * These are our debug wrapper tags like <x-app>, <x-sidebar>, etc.
     */
    interface IntrinsicElements {
      [tagName: `x-${string}`]: DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & {
          style?: CSSProperties;
          children?: ReactNode;
        },
        HTMLElement
      >;
    }
  }
}

export {};
