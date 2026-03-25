import React, { useRef, useCallback } from 'react';
import { Upload } from 'lucide-react';
import { motion } from 'framer-motion';

interface BackgroundLayerProps {
  src: string | null;
  isVideo: boolean;
  videoRef: React.RefObject<HTMLVideoElement>;
  onFileSelect: (file: File, url: string, isVideo: boolean) => void;
}

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({
  src,
  isVideo,
  videoRef,
  onFileSelect,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const isVid = file.type.startsWith('video/');
      onFileSelect(file, url, isVid);
    },
    [onFileSelect],
  );

  const handleButtonClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  return (
    <>
      {/* Background image / video */}
      <div className="fixed inset-0" style={{ zIndex: 0 }}>
        {/* Default animated gradient (always rendered; hidden behind media if src present) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 30% 40%, #0d1b4b 0%, #1a0a3c 50%, #0a2a2a 100%)',
          }}
        />

        {src && !isVideo && (
          <img
            src={src}
            alt="background"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {src && isVideo && (
          <video
            ref={videoRef as React.RefObject<HTMLVideoElement>}
            src={src}
            className="absolute inset-0 w-full h-full object-cover"
            autoPlay
            loop
            muted
            playsInline
          />
        )}
      </div>

      {/* Upload button */}
      <motion.button
        onClick={handleButtonClick}
        className="fixed bottom-6 left-6 flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-white/70 hover:text-white transition-colors"
        style={{
          zIndex: 30,
          background: 'rgba(255,255,255,0.07)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.12)',
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        title="Upload background image or video"
      >
        <Upload size={15} />
        <span>Background</span>
      </motion.button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </>
  );
};
