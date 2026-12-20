'use client';

import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';

function tryPlay(video: HTMLVideoElement, onFail?: () => void): void {
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return;
  const maybePlay = video.play?.();
  if (maybePlay && typeof maybePlay.catch === 'function') {
    void maybePlay.catch(() => { onFail?.(); });
  }
}

function useHeroFilmPlayback(videoRef: RefObject<HTMLVideoElement | null>) {
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      video.pause?.(); setPaused(true); return;
    }
    tryPlay(video, () => setPaused(true));
  }, [videoRef]);

  const togglePlay = (): void => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) { tryPlay(video); setPaused(false); }
    else { video.pause?.(); setPaused(true); }
  };

  const toggleMute = (): void => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !muted;
    video.muted = nextMuted; setMuted(nextMuted);
    if (!nextMuted && video.paused) { tryPlay(video); setPaused(false); }
  };

  return { paused, muted, togglePlay, toggleMute };
}

function FilmControls({ paused, muted, onTogglePlay, onToggleMute }: {
  paused: boolean; muted: boolean; onTogglePlay: () => void; onToggleMute: () => void;
}): ReactElement {
  const btn = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#364054] bg-[#10131A]/90 px-3 py-1.5 text-xs font-medium text-[#F2F5F8] backdrop-blur-sm transition-colors hover:border-[#6097FD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6097FD]';
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onTogglePlay} aria-label={paused ? 'Play product film' : 'Pause product film'} aria-pressed={!paused} className={btn}>
        {paused ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
        <span>{paused ? 'Play' : 'Pause'}</span>
      </button>
      <button type="button" onClick={onToggleMute} aria-label={muted ? 'Sound on — product film' : 'Mute product film'} aria-pressed={!muted} className={btn}>
        {muted ? <VolumeX className="size-3.5" aria-hidden="true" /> : <Volume2 className="size-3.5" aria-hidden="true" />}
        <span>{muted ? 'Sound on' : 'Mute'}</span>
      </button>
    </div>
  );
}

function FilmHeader({ paused, muted, onTogglePlay, onToggleMute }: {
  paused: boolean; muted: boolean; onTogglePlay: () => void; onToggleMute: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232936] bg-[#10131A] px-4 py-2.5 text-start">
      <div className="min-w-0">
        <h2 id="product-film-heading" className="font-mono text-xs font-semibold uppercase tracking-wider text-[#6097FD]">
          Watch JobsAutopilot in 22 seconds
        </h2>
        <p className="text-xs text-[#C2C8D4]">
          Real fact-locked tailoring, honest match scores, and human-confirmed submissions.
        </p>
      </div>
      <FilmControls paused={paused} muted={muted} onTogglePlay={onTogglePlay} onToggleMute={onToggleMute} />
    </div>
  );
}

export function HeroProductFilm(): ReactElement {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ctrl = useHeroFilmPlayback(videoRef);

  return (
    <section aria-labelledby="product-film-heading" className="bg-canvas pb-10 pt-2 sm:pb-12 sm:pt-4">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-[#232936] bg-[#090C10] shadow-modal">
          <FilmHeader paused={ctrl.paused} muted={ctrl.muted} onTogglePlay={ctrl.togglePlay} onToggleMute={ctrl.toggleMute} />
          <div className="relative aspect-video w-full bg-[#090C10]">
            <video
              ref={videoRef}
              src="/media/brag.mp4"
              poster="/media/brag.jpg"
              playsInline muted loop autoPlay preload="metadata"
              aria-label="JobsAutopilot 22-second product overview film"
              className="block h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
