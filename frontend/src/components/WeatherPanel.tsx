import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CloudRain,
  Snowflake,
  X,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Slider } from './ui/slider';
import type { WeatherConfig, WeatherType } from '../types';
import type { BgmTrack } from '../hooks/useWeatherAudio';

interface WeatherPanelProps {
  config: WeatherConfig;
  onWeatherType: (t: WeatherType) => void;
  onRainIntensity: (v: number) => void;
  onFogAmount: (v: number) => void;
  onRefraction: (v: number) => void;
  soundEnabled: boolean;
  onSoundToggle: () => void;
  tracks: BgmTrack[];
  trackId: string;
  onTrackChange: (id: string) => void;
}

const WEATHER_OPTIONS: { type: WeatherType; icon: React.ReactNode; label: string }[] = [
  { type: 0, icon: <CloudRain size={18} />, label: 'Rain' },
  { type: 1, icon: <Snowflake size={18} />, label: 'Snow' },
];

const glass: React.CSSProperties = {
  background: 'rgba(255,255,255,0.03)',
  backdropFilter: 'blur(24px) saturate(160%)',
  border: '1px solid rgba(255,255,255,0.08)',
  boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
};

export const WeatherPanel: React.FC<WeatherPanelProps> = ({
  config,
  onWeatherType,
  onRainIntensity,
  onFogAmount,
  onRefraction,
  soundEnabled,
  onSoundToggle,
  tracks,
  trackId,
  onTrackChange,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 flex flex-col items-end gap-3" style={{ zIndex: 40 }}>

      {/* ── Expandable content panel — appears above the button ─────────── */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            style={{
              ...glass,
              width: 260,
              maxHeight: 'calc(100vh - 100px)',
              borderRadius: 18,
              overflowY: 'auto',
            }}
            className="px-4 pb-4 pt-4"
          >
            {/* Title + sound toggle */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-white/50 tracking-widest"
                 style={{ fontFamily: '"Caveat", cursive' }}>
                Settings
              </p>
              <motion.button
                onClick={onSoundToggle}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.9 }}
                title={soundEnabled ? 'Mute' : 'Play ambient'}
                className="flex items-center justify-center w-7 h-7 rounded-lg"
                style={{
                  background: soundEnabled ? 'rgba(180,210,255,0.18)' : 'rgba(255,255,255,0.06)',
                  border: soundEnabled ? '1px solid rgba(180,210,255,0.35)' : '1px solid rgba(255,255,255,0.10)',
                  color: soundEnabled ? 'rgba(180,210,255,0.9)' : 'rgba(255,255,255,0.35)',
                }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {soundEnabled ? (
                    <motion.span key="on"
                      initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.12 }}>
                      <Volume2 size={14} />
                    </motion.span>
                  ) : (
                    <motion.span key="off"
                      initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.12 }}>
                      <VolumeX size={14} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>

            {/* BGM track selector */}
            <div className="mb-4">
              <p className="text-xs text-white/35 mb-1.5 tracking-wider"
                 style={{ fontFamily: '"Caveat", cursive' }}>音乐</p>
              <div className="flex flex-col gap-1">
                {tracks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onTrackChange(t.id)}
                    className="text-left px-3 py-1.5 rounded-lg text-xs transition-all duration-150"
                    style={{
                      background: trackId === t.id ? 'rgba(180,210,255,0.15)' : 'rgba(255,255,255,0.04)',
                      color: trackId === t.id ? 'rgba(180,210,255,0.9)' : 'rgba(255,255,255,0.45)',
                      border: trackId === t.id ? '1px solid rgba(180,210,255,0.25)' : '1px solid transparent',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Weather type */}
            <div className="flex gap-2 mb-4">
              {WEATHER_OPTIONS.map(({ type, icon, label }) => (
                <button
                  key={type}
                  onClick={() => onWeatherType(type)}
                  title={label}
                  className="flex flex-col items-center gap-1 flex-1 py-2 rounded-lg text-xs font-medium transition-all duration-150"
                  style={{
                    background: config.weatherType === type ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.04)',
                    color: config.weatherType === type ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.40)',
                    border: config.weatherType === type ? '1px solid rgba(255,255,255,0.25)' : '1px solid transparent',
                  }}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Sliders */}
            <div className="space-y-4">
              <SliderRow label="Intensity" value={config.rainIntensity} min={0} max={1} step={0.01} onChange={onRainIntensity} />
              <SliderRow label="Fog"       value={config.fogAmount}     min={0} max={1} step={0.01} onChange={onFogAmount} />
              <SliderRow label="Refraction" value={config.refraction}   min={0} max={2} step={0.01} onChange={onRefraction} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Toggle button — always visible ──────────────────────────────── */}
      <motion.button
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        aria-label={open ? 'Close settings' : 'Open settings'}
        style={{ ...glass, width: 48, height: 48, borderRadius: 24, flexShrink: 0 }}
        className="flex items-center justify-center text-white/70 hover:text-white transition-colors"
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="close"
              initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X size={18} />
            </motion.span>
          ) : (
            <motion.span key="open"
              initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <SlidersHorizontal size={18} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

    </div>
  );
};

// ── SliderRow ──────────────────────────────────────────────────────────────

interface SliderRowProps {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({ label, value, min, max, step, onChange }) => (
  <div>
    <div className="flex justify-between mb-1.5">
      <span className="text-xs text-white/50">{label}</span>
      <span className="text-xs text-white/35 tabular-nums">{value.toFixed(2)}</span>
    </div>
    <Slider min={min} max={max} step={step} value={[value]}
      onValueChange={([v]) => onChange(v)} className="w-full" />
  </div>
);
