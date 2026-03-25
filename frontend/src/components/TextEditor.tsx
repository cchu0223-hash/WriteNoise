import React, {
  useRef,
  useEffect,
  useCallback,
  useState,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, CheckCheck, Loader2, Trash2 } from 'lucide-react';
import { createNote, updateNote } from '../lib/api';
import type { Note, WeatherConfig } from '../types';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface TextEditorProps {
  activeNote: Note | null;
  weatherConfig: WeatherConfig;
  onNoteSaved: (note: Note) => void;
  onDelete?: () => void;
}

export const TextEditor: React.FC<TextEditorProps> = ({
  activeNote,
  weatherConfig,
  onNoteSaved,
  onDelete,
}) => {
  const editorRef      = useRef<HTMLDivElement>(null);
  const debounceRef    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeNoteRef  = useRef<Note | null>(activeNote);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef         = useRef<number>(0);
  const composingRef   = useRef(false); // IME composition guard
  const ownSaveRef     = useRef(false); // prevent cursor reset after our own save

  const [saveState,   setSaveState]   = useState<SaveState>('idle');
  const [evaporating, setEvaporating] = useState(false);

  useEffect(() => { activeNoteRef.current = activeNote; }, [activeNote]);

  // Only reset editor content when switching to a DIFFERENT note from outside.
  // Skip the reset when the ID change comes from our own createNote call.
  useEffect(() => {
    if (!editorRef.current) return;
    if (ownSaveRef.current) {
      ownSaveRef.current = false;
      return;
    }
    editorRef.current.innerHTML = activeNote ? activeNote.content : '';
  }, [activeNote?.id]);

  useEffect(() => () => {
    if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    cancelAnimationFrame(rafRef.current);
  }, []);

  // ── 晕染消散：墨迹向外渗透扩散，文字模糊消融 ─────────────────────────
  useEffect(() => {
    const el = editorRef.current;
    if (!evaporating || !el) return;

    const DURATION = 2200;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min((now - start) / DURATION, 1);

      // 三段式缓动：前段慢（墨迹初渗）→ 中段加速（扩散）→ 末段平滑收尾
      const e = t < 0.5
        ? 2 * t * t
        : 1 - Math.pow(-2 * t + 2, 2) / 2;

      // blur：0 → 18px，模拟墨迹向外晕开
      const blur = e * 18;
      // 轻微放大：1 → 1.06，配合 blur 产生向外渗透感
      const scale = 1 + e * 0.06;
      // opacity：前 30% 几乎不变，之后快速消融
      const opacity = t < 0.3 ? 1 : 1 - ((t - 0.3) / 0.7) * (e * 1.1);

      el.style.filter    = `blur(${blur.toFixed(2)}px)`;
      el.style.transform = `scale(${scale.toFixed(4)})`;
      el.style.opacity   = Math.max(0, opacity).toFixed(4);

      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      if (editorRef.current) {
        editorRef.current.style.filter    = '';
        editorRef.current.style.transform = '';
        editorRef.current.style.opacity   = '';
      }
    };
  }, [evaporating]);

  // ── Persistence ─────────────────────────────────────────────────────────
  const persist = useCallback(async (html: string) => {
    setSaveState('saving');
    try {
      if (activeNoteRef.current) {
        const updated = await updateNote(activeNoteRef.current.id, { content: html, weatherConfig });
        activeNoteRef.current = updated;
        onNoteSaved(updated);
      } else {
        const created = await createNote({ content: html, weatherConfig });
        activeNoteRef.current = created;
        ownSaveRef.current = true; // tell the ID-change effect to skip the innerHTML reset
        onNoteSaved(created);
      }
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2000);
    } catch {
      setSaveState('error');
      setTimeout(() => setSaveState('idle'), 3000);
    }
  }, [weatherConfig, onNoteSaved]);

  const handleCompositionStart = useCallback(() => {
    composingRef.current = true;
  }, []);

  const handleCompositionEnd = useCallback(() => {
    // In Chrome the `input` event fires *after* compositionend in the same
    // microtask tick. Keep the guard true through that event by deferring
    // to the next task, then schedule the save.
    setTimeout(() => {
      composingRef.current = false;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        const html = editorRef.current?.innerHTML ?? '';
        if (html.trim()) persist(html);
      }, 500);
    }, 0);
  }, [persist]);

  const handleInput = useCallback(() => {
    if (composingRef.current) return; // skip mid-composition keystrokes
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const html = editorRef.current?.innerHTML ?? '';
      if (html.trim()) persist(html);
    }, 500);
  }, [persist]);

  const handleSave = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    persist(editorRef.current?.innerHTML ?? '');
  }, [persist]);

  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  }, []);

  const handleDelete = useCallback(() => {
    if (!onDelete || evaporating) return;
    setEvaporating(true);
    deleteTimerRef.current = setTimeout(() => {
      setEvaporating(false);
      onDelete();
    }, 2600);
  }, [onDelete, evaporating]);

  return (
    <div className="relative w-full flex flex-col" style={{ minHeight: 'inherit' }}>

      {/* Editable area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onPaste={handlePaste}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
        className="flex-1 outline-none overflow-y-auto px-8 pt-10 pb-16 text-white/90 leading-relaxed"
        style={{
          fontSize: '1.25rem',
          fontFamily: '"Ma Shan Zheng", "Kalam", cursive',
          fontWeight: 300,
          letterSpacing: '0.02em',
          lineHeight: '1.9',
          caretColor: 'rgba(180,210,255,0.9)',
          minHeight: 460,
        }}
        data-placeholder="Begin writing… the rain keeps time."
        aria-label="Note editor"
        spellCheck
      />

      {/* Floating action buttons — bottom-right */}
      <div
        className="absolute bottom-4 right-5 flex items-center gap-2"
        style={{ zIndex: 30 }}
      >
        <AnimatePresence mode="wait">
          {saveState === 'saving' && (
            <motion.span key="saving"
              initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }}
              className="flex items-center gap-1 text-sm text-white/35"
              style={{ fontFamily: '"Caveat", cursive' }}
            >
              <Loader2 size={11} className="animate-spin" /> saving…
            </motion.span>
          )}
          {saveState === 'saved' && (
            <motion.span key="saved"
              initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }}
              className="flex items-center gap-1 text-sm text-emerald-400/60"
              style={{ fontFamily: '"Caveat", cursive' }}
            >
              <CheckCheck size={11} /> saved
            </motion.span>
          )}
          {saveState === 'error' && (
            <motion.span key="error"
              initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }}
              className="text-sm text-red-400/60"
              style={{ fontFamily: '"Caveat", cursive' }}
            >
              save failed
            </motion.span>
          )}
        </AnimatePresence>

        {activeNote && onDelete && (
          <motion.button
            onClick={handleDelete}
            disabled={evaporating}
            whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm text-white/35 hover:text-red-400 transition-colors"
            style={{
              fontFamily: '"Caveat", cursive',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <Trash2 size={13} /> Delete
          </motion.button>
        )}

        <motion.button
          onClick={handleSave}
          whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm text-white/65 hover:text-white transition-colors"
          style={{
            fontFamily: '"Caveat", cursive',
            background: 'rgba(255,255,255,0.07)',
            border: '1px solid rgba(255,255,255,0.12)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <Save size={13} /> Save
        </motion.button>
      </div>

      {/* CSS for placeholder */}
      <style>{`
        [contenteditable][data-placeholder]:empty:before {
          content: attr(data-placeholder);
          color: rgba(255,255,255,0.18);
          pointer-events: none;
        }
      `}</style>
    </div>
  );
};
