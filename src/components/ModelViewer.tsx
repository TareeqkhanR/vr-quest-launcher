'use client';

import React, { useEffect, useRef } from 'react';

interface ModelViewerProps {
  src: string;
  alt?: string;
  autoRotate?: boolean;
  cameraControls?: boolean;
  ar?: boolean;
  shadowIntensity?: number | string;
  shadowSoftness?: number | string;
  exposure?: number | string;
  className?: string;
  style?: React.CSSProperties;
  cameraOrbit?: string;
  cameraTarget?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

export default function ModelViewer({
  src,
  alt = '3D Model',
  autoRotate = false,
  cameraControls = true,
  ar = false,
  shadowIntensity = 1,
  shadowSoftness = 0.5,
  exposure = 1,
  className,
  style,
  cameraOrbit,
  cameraTarget,
  onClick,
}: ModelViewerProps) {
  const viewerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // Dynamically import the custom element script only in the browser
    import('@google/model-viewer').catch((err) => {
      console.error('Failed to import @google/model-viewer:', err);
    });
  }, []);

  const handleViewerClick = (event: React.MouseEvent<HTMLElement>) => {
    const el = viewerRef.current as any;
    if (el && el.canActivateAR) {
      try {
        el.activateAR();
      } catch (err) {
        console.warn('Failed to programmatically activate AR:', err);
      }
    }
    if (onClick) {
      onClick(event);
    }
  };

  return (
    <model-viewer
      ref={viewerRef}
      src={src}
      alt={alt}
      camera-controls={cameraControls ? true : undefined}
      auto-rotate={autoRotate ? true : undefined}
      ar={ar ? true : undefined}
      ar-modes="webxr scene-viewer quick-look"
      shadow-intensity={shadowIntensity}
      shadow-softness={shadowSoftness}
      exposure={exposure}
      camera-orbit={cameraOrbit}
      camera-target={cameraTarget}
      className={className}
      onClick={handleViewerClick}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        ...style,
      }}
    />
  );
}
