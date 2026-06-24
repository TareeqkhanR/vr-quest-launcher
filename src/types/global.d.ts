import React from 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string;
        alt?: string;
        'camera-controls'?: boolean | string;
        'auto-rotate'?: boolean | string;
        ar?: boolean | string;
        'ar-modes'?: string;
        'ios-src'?: string;
        'shadow-intensity'?: string | number;
        'shadow-softness'?: string | number;
        'environment-image'?: string;
        'skybox-image'?: string;
        exposure?: string | number;
        'interaction-prompt'?: string;
        'camera-orbit'?: string;
        'camera-target'?: string;
        'field-of-view'?: string;
        'min-camera-orbit'?: string;
        'max-camera-orbit'?: string;
        'min-field-of-view'?: string;
        'max-field-of-view'?: string;
        'interpolation-decay'?: string | number;
        'auto-rotate-delay'?: string | number;
        'rotation-per-second'?: string;
        'touch-action'?: string;
      };
    }
  }
}
