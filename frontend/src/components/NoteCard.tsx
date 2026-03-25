import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, CloudRain, Snowflake } from 'lucide-react';
import type { Note } from '../types';

const WEATHER_ICONS: Record<number, React.ReactNode> = {
  0: <CloudRain size={12} />,
  1: <Snowflake size={12} />,
};

const WEATHER_LABELS: Record<number, string> = {
  0: 'Rain',
  1: 'Snow',
};

interface NoteCardProps {
  note: Note;
  onDelete: (id: number) => void;
  onRestore: (note: Note) => void;
}

// ── Rain-fog dissipation particles ─────────────────────────────────────────

interface Particle {
  id: number;
  x: number;   // % from left
  y: number;   // % from top
  vx: number;  // drift velocity
  size: number;
  delay: number;
}

function generateParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: 10 + Math.random() * 80,
    y: 10 + Math.random() * 80,
    vx: (Math.random() - 0.5) * 24,
    size: 2 + Math.random() * 4,
    delay: Math.random() * 0.4,
  }));
}

const PARTICLES = generateParticles(18);

// Rain streaks — diagonal lines that sweep through
const STREAKS = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  x: 5 + i * 12,
  length: 12 + Math.random() * 16,
  delay: i * 0.07,
}));

// ── Main component ──────────────────────────────────────────────────────────

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onDelete,
  onRestore,
}) => {
  const [evaporating, setEvaporating] = useState(false);
  const [gone, setGone] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const handleDelete = () => {
    setEvaporating(true);
    timerRef.current = setTimeout(() => {
      setGone(true);
      onDelete(note.id);
    }, 2200);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const weatherType = note.weatherConfig?.weatherType ?? 0;
  const preview =
    note.content.replace(/<[^>]*>/g, '').slice(0, 120) || 'Empty note';

  if (gone) return null;

  return (
    <motion.div
      layout
      animate={
        evaporating
          ? {
              opacity: [1, 0.85, 0.5, 0.15, 0],
              filter: [
                'blur(0px) saturate(100%)',
                'blur(2px) saturate(120%)',
                'blur(6px) saturate(60%)',
                'blur(14px) saturate(20%)',
                'blur(22px) saturate(0%)',
              ],
              y: [0, -6, -16, -28, -40],
              x: [0, 3, 7, 10, 14],
              scale: [1, 1.01, 1.04, 1.07, 1.1],
              transition: { duration: 2.0, ease: 'easeOut' },
            }
          : { opacity: 1, filter: 'blur(0px) saturate(100%)', y: 0, x: 0, scale: 1 }
      }
      initial={{ opacity: 1 }}
      className="group relative rounded-xl overflow-hidden cursor-pointer"
      style={{
        background: 'rgba(255,255,255,0.05)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
      onClick={() => !evaporating && onRestore(note)}
    >
      {/* Weather badge */}
      <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-0 text-white/40 text-xs">
        {WEATHER_ICONS[weatherType]}
        <span>{WEATHER_LABELS[weatherType]}</span>
        <span className="ml-auto">{formatDate(note.updatedAt)}</span>
      </div>

      {/* Content preview */}
      <p className="px-3 py-2 text-sm text-white/75 leading-relaxed line-clamp-3">
        {preview}
      </p>

      {/* Delete button */}
      <motion.button
        onClick={(e) => { e.stopPropagation(); handleDelete(); }}
        className="absolute top-2 right-2 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-white/40 hover:text-red-400"
        style={{ background: 'rgba(0,0,0,0.25)' }}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.9 }}
        aria-label="Delete note"
      >
        <Trash2 size={13} />
      </motion.button>

      {/* ── Rain-fog dissipation overlay ───────────────────────────────────── */}
      <AnimatePresence>
        {evaporating && (
          <motion.div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Expanding mist rings */}
            {[0, 0.2, 0.45].map((delay, i) => (
              <motion.div
                key={`ring-${i}`}
                className="absolute rounded-full"
                style={{
                  left: '50%',
                  top: '50%',
                  translateX: '-50%',
                  translateY: '-50%',
                  border: '1px solid rgba(180,220,255,0.35)',
                }}
                initial={{ width: 0, height: 0, opacity: 0.7 }}
                animate={{ width: 220, height: 220, opacity: 0 }}
                transition={{ duration: 1.6, delay, ease: 'easeOut' }}
              />
            ))}

            {/* Fog wash */}
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.45, 0.6, 0] }}
              transition={{ duration: 2.0, ease: 'easeInOut' }}
              style={{
                background:
                  'radial-gradient(ellipse at 50% 40%, rgba(160,200,255,0.55) 0%, rgba(100,160,240,0.25) 45%, transparent 75%)',
              }}
            />

            {/* Rain streaks */}
            {STREAKS.map((s) => (
              <motion.div
                key={`streak-${s.id}`}
                className="absolute"
                style={{
                  left: `${s.x}%`,
                  top: '-8px',
                  width: 1,
                  height: s.length,
                  background:
                    'linear-gradient(180deg, transparent, rgba(180,220,255,0.7), transparent)',
                  borderRadius: 1,
                  rotate: '15deg',
                  transformOrigin: 'top center',
                }}
                initial={{ y: -s.length, opacity: 0 }}
                animate={{ y: 120, opacity: [0, 0.9, 0.7, 0] }}
                transition={{ duration: 0.9, delay: s.delay, ease: 'easeIn' }}
              />
            ))}

            {/* Water-vapor particles */}
            {PARTICLES.map((p) => (
              <motion.div
                key={`p-${p.id}`}
                className="absolute rounded-full"
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: p.size,
                  height: p.size,
                  background: 'rgba(180,220,255,0.75)',
                  boxShadow: '0 0 4px rgba(140,190,255,0.6)',
                }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{
                  opacity: [0, 0.9, 0.5, 0],
                  scale: [0, 1, 1.4, 0.6],
                  x: [0, p.vx * 0.5, p.vx],
                  y: [0, -8, -18],
                }}
                transition={{ duration: 1.4, delay: p.delay, ease: 'easeOut' }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
