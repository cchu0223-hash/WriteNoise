import React, { useState, useRef, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PanelLeft, Plus } from 'lucide-react';

import { RainCanvas } from './components/RainCanvas';
import { WeatherPanel } from './components/WeatherPanel';
import { TextEditor } from './components/TextEditor';
import { BackgroundLayer } from './components/BackgroundLayer';
import { NoteCard } from './components/NoteCard';
import { useWeather } from './hooks/useWeather';
import { useWeatherAudio } from './hooks/useWeatherAudio';
import { fetchNotes, deleteNote } from './lib/api';
import type { Note } from './types';

export default function App() {
  const {
    config,
    setWeatherType,
    setRainIntensity,
    setFogAmount,
    setRefraction,
  } = useWeather();

  const { enabled: soundEnabled, toggle: toggleSound, tracks, trackId, setTrackId } =
    useWeatherAudio(config.weatherType, config.rainIntensity);

  const [backgroundSrc, setBackgroundSrc] = useState<string | null>('/default-bg.jpg');
  const [isVideo, setIsVideo] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Load notes from API on mount
  useEffect(() => {
    fetchNotes()
      .then((data) => setNotes(data))
      .catch(console.error);
  }, []);

  const handleFileSelect = useCallback(
    (file: File, url: string, isVid: boolean) => {
      setBackgroundSrc(url);
      setIsVideo(isVid);
    },
    [],
  );

  const handleNoteSaved = useCallback((note: Note) => {
    setActiveNote(note);
    setNotes((prev) => {
      const idx = prev.findIndex((n) => n.id === note.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = note;
        return next;
      }
      return [note, ...prev];
    });
  }, []);

  const handleNoteDelete = useCallback(async (id: number) => {
    try {
      await deleteNote(id);
    } catch (e) {
      console.error(e);
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
    setActiveNote((prev) => (prev?.id === id ? null : prev));
  }, []);

  const handleNoteRestore = useCallback((note: Note) => {
    setActiveNote(note);
    setSidebarOpen(false);
    if (note.weatherConfig) {
      setWeatherType(note.weatherConfig.weatherType);
      setRainIntensity(note.weatherConfig.rainIntensity);
      setFogAmount(note.weatherConfig.fogAmount);
      setRefraction(note.weatherConfig.refraction);
    }
  }, [setWeatherType, setRainIntensity, setFogAmount, setRefraction]);

  const handleNewNote = useCallback(() => {
    setActiveNote(null);
    setSidebarOpen(false);
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden select-none">
      {/* ── Layer 0: Background image/video + gradient ──────────────────────── */}
      <BackgroundLayer
        src={backgroundSrc}
        isVideo={isVideo}
        videoRef={videoRef}
        onFileSelect={handleFileSelect}
      />

      {/* ── Layer 1: WebGL Rain Canvas ──────────────────────────────────────── */}
      <RainCanvas
        weather={config}
        backgroundSrc={backgroundSrc}
        videoRef={isVideo ? videoRef : undefined}
      />

      {/* ── Layer 2: UI ─────────────────────────────────────────────────────── */}

      {/* Sidebar toggle */}
      <motion.button
        onClick={() => setSidebarOpen((o) => !o)}
        className="fixed top-5 left-5 flex items-center justify-center w-10 h-10 rounded-xl text-white/70 hover:text-white transition-colors"
        style={{
          zIndex: 30,
          background: 'rgba(255,255,255,0.04)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.07)',
        }}
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.93 }}
        aria-label="Toggle notes sidebar"
      >
        <PanelLeft size={17} />
      </motion.button>

      {/* Notes Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            key="sidebar"
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed top-0 left-0 h-full w-72 pt-16 pb-6 px-3 flex flex-col gap-2 overflow-y-auto"
            style={{
              zIndex: 25,
              background: 'rgba(10,12,24,0.40)',
              backdropFilter: 'blur(28px) saturate(160%)',
              borderRight: '1px solid rgba(255,255,255,0.05)',
            }}
          >
            <motion.button
              onClick={handleNewNote}
              className="flex items-center gap-2 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:text-white transition-colors mb-1"
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Plus size={14} />
              New Note
            </motion.button>

            {notes.length === 0 && (
              <p className="text-xs text-white/25 text-center mt-6 px-2">
                No saved notes yet. Start writing and save to see them here.
              </p>
            )}

            <AnimatePresence>
              {notes.map((note) => (
                <motion.div
                  key={note.id}
                  layout
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                >
                  <NoteCard
                    note={note}
                    onDelete={handleNoteDelete}
                    onRestore={handleNoteRestore}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main editor area */}
      <main
        className="fixed inset-0 flex items-start justify-center pt-24 pb-16 px-4"
        style={{ zIndex: 20 }}
      >
        <motion.div
          className="w-full max-w-2xl rounded-2xl flex flex-col"
          style={{
            background: 'rgba(255,255,255,0.006)',
            backdropFilter: 'blur(20px) saturate(140%)',
            border: '1px solid rgba(255,255,255,0.04)',
            boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
            minHeight: 520,
            maxHeight: 'calc(100vh - 120px)',
            overflow: 'hidden',
          }}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <TextEditor
            activeNote={activeNote}
            weatherConfig={config}
            onNoteSaved={handleNoteSaved}
            onDelete={activeNote ? () => handleNoteDelete(activeNote.id) : undefined}
          />
        </motion.div>
      </main>

      {/* Weather control panel */}
      <WeatherPanel
        config={config}
        onWeatherType={setWeatherType}
        onRainIntensity={setRainIntensity}
        onFogAmount={setFogAmount}
        onRefraction={setRefraction}
        soundEnabled={soundEnabled}
        onSoundToggle={toggleSound}
        tracks={tracks}
        trackId={trackId}
        onTrackChange={setTrackId}
      />
    </div>
  );
}
