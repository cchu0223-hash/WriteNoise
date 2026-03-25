import React, { useRef, useEffect } from 'react';
import { useWebGL } from '../hooks/useWebGL';
import type { WeatherConfig } from '../types';

interface RainCanvasProps {
  weather: WeatherConfig;
  backgroundSrc: string | null;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export const RainCanvas: React.FC<RainCanvasProps> = ({
  weather,
  backgroundSrc,
  videoRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { updateBackground } = useWebGL(canvasRef, weather, backgroundSrc);

  // For video backgrounds, update texture every frame
  useEffect(() => {
    if (!videoRef?.current) return;
    const video = videoRef.current;
    let rafId: number;

    const update = () => {
      if (video.readyState >= 2) {
        updateBackground(video);
      }
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [videoRef, updateBackground]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full"
      style={{ pointerEvents: 'none', zIndex: 10 }}
      aria-hidden="true"
    />
  );
};
