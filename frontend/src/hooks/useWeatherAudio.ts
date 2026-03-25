import { useRef, useEffect, useCallback, useState } from 'react';

export interface BgmTrack {
  id: string;
  label: string;
  url: string;
}

export const BGM_TRACKS: BgmTrack[] = [
  { id: '乡间自然',   label: '乡间自然',   url: '/bgm/乡间自然.mp3' },
  { id: '大自然-舒缓', label: '大自然·舒缓', url: '/bgm/大自然-舒缓.mp3' },
  { id: '山川溪流',   label: '山川溪流',   url: '/bgm/山川溪流.mp3' },
  { id: '木头燃烧',   label: '木头燃烧',   url: '/bgm/木头燃烧.mp3' },
  { id: '深山森林',   label: '深山森林',   url: '/bgm/深山森林.mp3' },
  { id: '猫咪eat',   label: '猫咪 Eat',   url: '/bgm/猫咪eat.mp3' },
  { id: '猫咪呼噜',   label: '猫咪呼噜',   url: '/bgm/猫咪呼噜.mp3' },
];

export function useWeatherAudio(_weatherType: number, intensity: number) {
  const [enabled, setEnabled] = useState(false);
  const [trackId, setTrackId] = useState(BGM_TRACKS[0].id);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = BGM_TRACKS.find((t) => t.id === trackId) ?? BGM_TRACKS[0];

  // Volume: map intensity (0–1) → 0.15–0.80
  const targetVolume = 0.15 + intensity * 0.65;

  // Create / recreate audio element when track changes
  useEffect(() => {
    const audio = new Audio(currentTrack.url);
    audio.loop = true;
    audio.volume = 0;
    audioRef.current = audio;

    if (enabled) {
      audio.play().catch(() => {/* autoplay blocked — user must click */});
      // Fade in
      const start = performance.now();
      const FADE = 1500;
      const tick = () => {
        const t = Math.min((performance.now() - start) / FADE, 1);
        audio.volume = targetVolume * t;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    return () => {
      audio.pause();
      audio.src = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackId]);

  // Play / pause when enabled toggles
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (enabled) {
      audio.play().catch(() => {});
      // Fade in
      const start = performance.now();
      const FADE = 1500;
      const tick = () => {
        const t = Math.min((performance.now() - start) / FADE, 1);
        audio.volume = targetVolume * t;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } else {
      // Fade out then pause
      const startVol = audio.volume;
      const start = performance.now();
      const FADE = 800;
      const tick = () => {
        const t = Math.min((performance.now() - start) / FADE, 1);
        audio.volume = startVol * (1 - t);
        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          audio.pause();
        }
      };
      requestAnimationFrame(tick);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  // Volume ramp on intensity change
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !enabled) return;
    const startVol = audio.volume;
    const endVol = targetVolume;
    const start = performance.now();
    const RAMP = 400;
    const tick = () => {
      const t = Math.min((performance.now() - start) / RAMP, 1);
      audio.volume = startVol + (endVol - startVol) * t;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intensity]);

  const toggle = useCallback(() => setEnabled((e) => !e), []);

  return { enabled, toggle, trackId, setTrackId, tracks: BGM_TRACKS };
}
